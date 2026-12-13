// Sesión del panel /admin iniciada con Google.
// Vercel no publica como función los archivos de api/ que empiezan con "_": este solo se importa.
//
// Flujo: el navegador manda el "ID token" que da el botón de Google -> verifyGoogleIdToken lo
// valida con Google y revisa que el correo sea el del dueño -> createAdminSessionToken firma una
// sesión de 8 horas. El panel la guarda donde antes guardaba la clave (sessionStorage) y la manda en el mismo encabezado x-admin-password, así que las herramientas
// del panel no cambian. La clave maestra (ADMIN_PASSWORD) sigue sirviendo como respaldo.
//
// Variables en Vercel (ninguna lleva la palabra ADMIN a propósito: el código viejo toma cualquier
// variable con "ADMIN" en el nombre si falta ADMIN_PASSWORD):
//   GOOGLE_CLIENT_ID   ID de cliente OAuth "Aplicación web" de Google Cloud
//   OWNER_EMAILS       correo(s) que pueden entrar, separados por coma
//   SESSION_SECRET     opcional; si falta se firma con ADMIN_PASSWORD
import crypto from 'crypto';

const TOKEN_PREFIX = 'gs1.';
// Corta a propósito: el panel además la guarda solo mientras la pestaña esté abierta.
const SESSION_HOURS = 8;
// Marca de las sesiones abiertas con la clave maestra (no traen correo de Google).
export const PASSWORD_SESSION = 'clave-maestra';

const clean = (v?: string) => (v || '').trim().replace(/^["']|["']$/g, '');

export const googleClientId = () => clean(process.env.GOOGLE_CLIENT_ID);

const ownerEmails = () =>
  clean(process.env.OWNER_EMAILS)
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);

function signingKey(): string {
  const secret = clean(process.env.SESSION_SECRET) || clean(process.env.ADMIN_PASSWORD);
  return secret ? `admin-session:${secret}` : '';
}

const b64url = (buf: Buffer) => buf.toString('base64url');

export function createAdminSessionToken(email: string): string {
  const key = signingKey();
  if (!key) throw new Error('Falta SESSION_SECRET o ADMIN_PASSWORD para firmar la sesión');
  const payload = b64url(Buffer.from(JSON.stringify({
    e: email.toLowerCase(),
    x: Math.floor(Date.now() / 1000) + SESSION_HOURS * 60 * 60,
  })));
  const sig = b64url(crypto.createHmac('sha256', key).update(payload).digest());
  return `${TOKEN_PREFIX}${payload}.${sig}`;
}

// true si el valor es una sesión de Google firmada por nosotros, vigente y de un correo permitido.
export function isValidAdminSessionToken(value: string): boolean {
  const token = String(value || '').trim();
  if (!token.startsWith(TOKEN_PREFIX)) return false;
  const key = signingKey();
  if (!key) return false;
  const [payload, sig] = token.slice(TOKEN_PREFIX.length).split('.');
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', key).update(payload).digest();
  let given: Buffer;
  try { given = Buffer.from(sig, 'base64url'); } catch { return false; }
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data?.x !== 'number' || data.x < Date.now() / 1000) return false;
    const who = String(data.e || '').toLowerCase();
    return who === PASSWORD_SESSION || ownerEmails().includes(who);
  } catch {
    return false;
  }
}

// Lee x-admin-password o "Authorization: Bearer" y dice si trae una sesión de Google válida.
export function requestHasAdminSession(req: any): boolean {
  let provided = '';
  let auth = '';
  if (typeof req?.headers?.get === 'function') {
    provided = req.headers.get('x-admin-password') || '';
    auth = req.headers.get('authorization') || '';
  } else if (req?.headers) {
    provided = String(req.headers['x-admin-password'] || '');
    auth = String(req.headers['authorization'] || '');
  }
  if (isValidAdminSessionToken(provided)) return true;
  return auth.startsWith('Bearer ') && isValidAdminSessionToken(auth.slice(7));
}

// Valida el ID token del botón de Google y devuelve el correo si es del dueño.
export async function verifyGoogleIdToken(idToken: string): Promise<{ ok: boolean; email?: string; error?: string }> {
  const clientId = googleClientId();
  const allowed = ownerEmails();
  if (!clientId || allowed.length === 0) return { ok: false, error: 'Falta GOOGLE_CLIENT_ID u OWNER_EMAILS en el servidor' };
  if (!idToken || typeof idToken !== 'string') return { ok: false, error: 'Falta el token de Google' };

  let info: any;
  try {
    const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return { ok: false, error: 'Google rechazó el token' };
    info = await r.json();
  } catch {
    return { ok: false, error: 'No se pudo verificar con Google' };
  }

  const email = String(info?.email || '').toLowerCase();
  const issuerOk = info?.iss === 'accounts.google.com' || info?.iss === 'https://accounts.google.com';
  const verified = info?.email_verified === true || info?.email_verified === 'true';
  const notExpired = Number(info?.exp || 0) > Date.now() / 1000;

  if (info?.aud !== clientId || !issuerOk || !notExpired) return { ok: false, error: 'Token de Google no válido' };
  if (!verified || !allowed.includes(email)) return { ok: false, error: 'Esta cuenta de Google no tiene acceso al panel' };
  return { ok: true, email };
}

// Quién hizo la petición: el correo de Google, "clave maestra" o '' si no hay sesión firmada.
export function adminSessionWho(req: any): string {
  let provided = '';
  if (typeof req?.headers?.get === 'function') provided = req.headers.get('x-admin-password') || '';
  else if (req?.headers) provided = String(req.headers['x-admin-password'] || '');
  if (!isValidAdminSessionToken(provided)) return provided ? 'clave maestra' : '';
  try {
    const who = String(JSON.parse(Buffer.from(provided.trim().slice(TOKEN_PREFIX.length).split('.')[0], 'base64url').toString('utf8')).e || '');
    return who === PASSWORD_SESSION ? 'clave maestra' : who;
  } catch {
    return '';
  }
}
