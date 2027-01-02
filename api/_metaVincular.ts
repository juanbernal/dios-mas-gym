import crypto from 'crypto';
import { dbGuardarDoc, dbLeerDoc } from './_db.js';
import { graph, versionMeta } from './_meta.js';

// ── Vincular Facebook e Instagram desde el panel ──
// Bernal guarda una vez los datos de su app de Meta y luego conecta con el boton de Facebook.
// La clave de la app y los tokens se guardan cifrados en la base de datos y nunca vuelven al navegador.
export class ErrorRedes extends Error {}

// Tiene que estar igual en "Valid OAuth Redirect URIs" de la app de Meta
export const REGRESO = 'https://www.diosmasgym.com/admin/redes';
const DOC_APP = 'redes/meta-app';
const DOC_ESTADO = 'redes/meta-estado';
const DOC_PAGINAS = 'redes/meta-paginas';
const PERMISOS = ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'business_management', 'instagram_basic', 'instagram_content_publish'];
const ESTADO_MS = 15 * 60 * 1000;

interface Pagina { id: string; nombre: string; ig: string; token: string }
interface Guardado { paginas: Pagina[]; elegida: string }

const limpio = (v?: string) => (v || '').trim().replace(/^["']|["']$/g, '');
function llave(): Buffer {
  const secreto = limpio(process.env.SESSION_SECRET) || limpio(process.env.ADMIN_PASSWORD);
  if (!secreto) throw new ErrorRedes('Falta ADMIN_PASSWORD en el servidor');
  return crypto.createHash('sha256').update(`redes-meta:${secreto}`).digest();
}
export function cifrar(texto: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', llave(), iv);
  const datos = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), datos].map(b => b.toString('base64url')).join('.');
}
// '' si no se puede leer (p. ej. cambio la clave del panel): hay que volver a vincular
export function descifrar(valor: string): string {
  try {
    const [iv, tag, datos] = valor.split('.').map(p => Buffer.from(p, 'base64url'));
    const d = crypto.createDecipheriv('aes-256-gcm', llave(), iv, { authTagLength: 16 });
    d.setAuthTag(tag);
    return Buffer.concat([d.update(datos), d.final()]).toString('utf8');
  } catch { return ''; }
}

async function leerApp(): Promise<{ id: string; secreto: string } | null> {
  const a = await dbLeerDoc<any>(DOC_APP);
  const secreto = a?.secreto ? descifrar(a.secreto) : '';
  return a?.id && secreto ? { id: a.id, secreto } : null;
}
async function leerPaginas(): Promise<Guardado> {
  const g = await dbLeerDoc<any>(DOC_PAGINAS);
  const paginas = (Array.isArray(g?.paginas) ? g.paginas : [])
    .map((p: any) => ({ ...p, token: descifrar(String(p.token || '')) })).filter((p: Pagina) => p.token);
  return { paginas, elegida: String(g?.elegida || '') };
}
const guardarPaginas = (g: Guardado) => dbGuardarDoc(DOC_PAGINAS, { ...g, paginas: g.paginas.map(p => ({ ...p, token: cifrar(p.token) })) });

export async function tokenVinculado(): Promise<string> {
  const { paginas, elegida } = await leerPaginas();
  return paginas.find(p => p.id === elegida)?.token || '';
}

export async function estadoVinculo() {
  const [app, { paginas, elegida }] = await Promise.all([leerApp(), leerPaginas()]);
  return { app: app?.id || '', regreso: REGRESO, paginas: paginas.map(({ id, nombre, ig }) => ({ id, nombre, ig })), elegida };
}

export async function guardarApp(id: string, secreto: string): Promise<void> {
  id = id.trim(); secreto = secreto.trim();
  if (!/^\d{8,20}$/.test(id)) throw new ErrorRedes('El identificador de la app son solo números');
  if (!/^[a-f0-9]{32}$/i.test(secreto)) throw new ErrorRedes('La clave secreta tiene 32 letras y números. Cópiala completa');
  try {
    await graph('/oauth/access_token', '', 'GET', { client_id: id, client_secret: secreto, grant_type: 'client_credentials' });
  } catch (e: any) { throw new ErrorRedes(`Meta no aceptó esos datos: ${e?.message}`); }
  await dbGuardarDoc(DOC_APP, { id, secreto: cifrar(secreto) });
}

export async function urlConexion(): Promise<string> {
  const app = await leerApp();
  if (!app) throw new ErrorRedes('Primero guarda los datos de tu app de Meta');
  const state = crypto.randomBytes(24).toString('base64url');
  await dbGuardarDoc(DOC_ESTADO, { state, vence: Date.now() + ESTADO_MS });
  return `https://www.facebook.com/${versionMeta()}/dialog/oauth?${new URLSearchParams({
    client_id: app.id, redirect_uri: REGRESO, state, response_type: 'code', scope: PERMISOS.join(','),
  })}`;
}

// La que ya estaba; si no, la de Diosmasgym; si no, la unica que haya. Si hay duda se elige en el panel
export function elegirPorNombre(paginas: Pick<Pagina, 'id' | 'nombre' | 'ig'>[], antes: string): string {
  const busca = (f: (p: Pick<Pagina, 'id' | 'nombre' | 'ig'>) => boolean) => paginas.find(f)?.id;
  const re = /dios\s*mas\s*gym/i;
  return busca(p => p.id === antes) || busca(p => re.test(p.ig)) || busca(p => re.test(p.nombre)) || (paginas.length === 1 ? paginas[0].id : '');
}

export async function terminarConexion(code: string, state: string): Promise<void> {
  const e = await dbLeerDoc<any>(DOC_ESTADO);
  await dbGuardarDoc(DOC_ESTADO, {}); // sirve una sola vez
  if (!code || !state || e?.state !== state || !(e.vence > Date.now())) throw new ErrorRedes('La conexión venció. Toca otra vez "Conectar con Facebook"');
  const app = await leerApp();
  if (!app) throw new ErrorRedes('Primero guarda los datos de tu app de Meta');
  const datosApp = { client_id: app.id, client_secret: app.secreto };
  let lista: any[] = [];
  try {
    const corto = await graph('/oauth/access_token', '', 'GET', { ...datosApp, redirect_uri: REGRESO, code });
    const largo = await graph('/oauth/access_token', '', 'GET', { ...datosApp, grant_type: 'fb_exchange_token', fb_exchange_token: corto.access_token });
    lista = (await graph('/me/accounts', largo.access_token, 'GET', { fields: 'id,name,access_token,instagram_business_account{id,username}', limit: '100' })).data || [];
  } catch (err: any) { throw new ErrorRedes(`Facebook no terminó la conexión: ${err?.message}`); }
  const paginas: Pagina[] = lista.filter(p => p?.id && p.access_token)
    .map(p => ({ id: String(p.id), nombre: String(p.name || ''), ig: String(p.instagram_business_account?.username || ''), token: p.access_token }));
  if (!paginas.length) throw new ErrorRedes('Facebook no dio acceso a ninguna página. Conecta otra vez y marca tus páginas en la ventana de Facebook');
  await guardarPaginas({ paginas, elegida: elegirPorNombre(paginas, (await leerPaginas()).elegida) });
}

export async function elegirPagina(id: string): Promise<void> {
  const g = await leerPaginas();
  if (!g.paginas.some(p => p.id === id)) throw new ErrorRedes('Esa página ya no está conectada');
  await guardarPaginas({ ...g, elegida: id });
}

export async function desvincular(): Promise<void> {
  await dbGuardarDoc(DOC_PAGINAS, { paginas: [], elegida: '' });
}
