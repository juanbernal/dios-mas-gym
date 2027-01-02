import crypto from 'crypto';
import { dbGuardarDoc, dbLeerDoc } from './_db.js';

// ── Publicar en Instagram, Facebook y TikTok por medio de Buffer (plan gratis) ──
// Bernal conecta sus redes en buffer.com y pega su clave de API en Admin > Redes en Automático.
// La clave se guarda cifrada en la base de datos y nunca vuelve al navegador.
// Hay una sola cuenta de cada red para los dos artistas.
export class ErrorRedes extends Error {}
export type Red = 'ig' | 'fb' | 'tt';
export const NOMBRE_RED: Record<Red, string> = { ig: 'Instagram', fb: 'Facebook', tt: 'TikTok' };
export const REDES: Red[] = ['ig', 'fb', 'tt'];
// pendiente: Buffer la acepto y todavia no confirma que salio
export interface Resultado { ok: boolean; id?: string; url?: string; error?: string; pendiente?: boolean }
export type Resultados = Partial<Record<Red, Resultado>>;
export interface Canal { id: string; red: Red; nombre: string; org: string; problema: string }

const DOC = 'redes/buffer';
const SERVICIOS: Record<string, Red> = { instagram: 'ig', facebook: 'fb', tiktok: 'tt' };
const CLAVE_MALA = 'Buffer ya no acepta la clave (venció o se borró). Crea otra en Buffer y pégala en el panel';
const NINGUNA = 'no'; // red apagada desde el panel
const ESPERA_MS = 45000;
const dormir = (ms: number) => new Promise(r => setTimeout(r, ms));
const txt = (v: unknown) => JSON.stringify(String(v)); // texto dentro de una consulta GraphQL

const limpio = (v?: string) => (v || '').trim().replace(/^["']|["']$/g, '');
function llave(): Buffer {
  const secreto = limpio(process.env.SESSION_SECRET) || limpio(process.env.ADMIN_PASSWORD);
  if (!secreto) throw new ErrorRedes('Falta ADMIN_PASSWORD en el servidor');
  return crypto.createHash('sha256').update(`redes-buffer:${secreto}`).digest();
}
export function cifrar(texto: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', llave(), iv);
  const datos = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), datos].map(b => b.toString('base64url')).join('.');
}
// '' si no se puede leer (p. ej. cambio la clave del panel): hay que volver a pegarla
export function descifrar(valor: string): string {
  try {
    const [iv, tag, datos] = valor.split('.').map(p => Buffer.from(p, 'base64url'));
    const d = crypto.createDecipheriv('aes-256-gcm', llave(), iv, { authTagLength: 16 });
    d.setAuthTag(tag);
    return Buffer.concat([d.update(datos), d.final()]).toString('utf8');
  } catch { return ''; }
}

interface Guardado { clave: string; elegidos: Partial<Record<Red, string>> }
async function leer(): Promise<Guardado> {
  const g = await dbLeerDoc<any>(DOC);
  return { clave: g?.clave ? descifrar(String(g.clave)) : '', elegidos: g?.elegidos || {} };
}
const guardar = (g: Guardado) => dbGuardarDoc(DOC, { clave: g.clave && cifrar(g.clave), elegidos: g.elegidos });
export const hayClave = async (): Promise<boolean> => !!(await leer()).clave;

async function pedir(clave: string, query: string, variables: Record<string, unknown> = {}): Promise<any> {
  const r = await fetch('https://api.buffer.com', {
    method: 'POST', headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(30000),
  });
  const j: any = await r.json().catch(() => ({}));
  const e = j?.errors?.[0];
  if (r.status === 401 || e?.extensions?.code === 'UNAUTHORIZED') throw new ErrorRedes(CLAVE_MALA);
  if (r.status === 429 || e?.extensions?.code === 'RATE_LIMIT_EXCEEDED') throw new ErrorRedes('Buffer pide esperar un rato: se llegó al límite de uso del plan');
  if (!r.ok || e || !j?.data) throw new ErrorRedes(`Buffer: ${e?.message || `respondió ${r.status}`}`);
  return j.data;
}

async function leerCanales(clave: string): Promise<Canal[]> {
  const orgs: any[] = (await pedir(clave, '{ account { organizations { id } } }')).account?.organizations || [];
  const listas = await Promise.all(orgs.map(async o => {
    const d = await pedir(clave, `{ channels(input: { organizationId: ${txt(o.id)} }) { id name displayName service isDisconnected isLocked } }`);
    return (d.channels || []).filter((c: any) => SERVICIOS[c.service]).map((c: any): Canal => ({
      id: String(c.id), red: SERVICIOS[c.service], org: String(o.id), // En Instagram y TikTok, el usuario: el nombre visible puede ser igual en dos cuentas
      nombre: String((c.service !== 'facebook' ? c.name : c.displayName) || c.name || ''),
      problema: c.isDisconnected ? 'Buffer perdió la conexión: vuelve a conectarla en Buffer' : c.isLocked ? 'bloqueada en Buffer por el límite de 3 cuentas' : '',
    }));
  }));
  return listas.flat();
}

// La que se eligio en el panel; si no, la que se llama Diosmasgym. Con otro nombre (p. ej. dios_masgym) no se publica hasta elegirla
export function elegirCanal(canales: Canal[], red: Red, elegido = ''): Canal | undefined {
  if (elegido === NINGUNA) return undefined;
  const suyos = canales.filter(c => c.red === red);
  const elegida = suyos.find(c => c.id === elegido);
  if (elegida || red === 'tt') return elegida; // TikTok empieza apagado: solo si se elige
  return suyos.find(c => /^dios\s*mas\s*gym$/i.test(c.nombre.trim()));
}

async function leerCuentas(): Promise<{ clave: string; canales: Canal[]; cuentas: Partial<Record<Red, Canal>> }> {
  const { clave, elegidos } = await leer();
  const canales = clave ? await leerCanales(clave) : [];
  return { clave, canales, cuentas: Object.fromEntries(REDES.map(r => [r, elegirCanal(canales, r, elegidos[r])])) };
}

export interface EstadoCuenta { clave: boolean; connected: boolean; error?: string; canales: Omit<Canal, 'org'>[]; elegidos: Record<Red, string>; redes: Red[] }
export async function estadoCuenta(): Promise<EstadoCuenta> {
  const vacio = { connected: false, canales: [], elegidos: { ig: '', fb: '', tt: '' }, redes: [] };
  if (!(await hayClave())) return { clave: false, ...vacio };
  try {
    const { canales, cuentas } = await leerCuentas();
    const redes = REDES.filter(r => cuentas[r] && !cuentas[r]!.problema);
    return {
      clave: true, connected: redes.length > 0, redes, elegidos: { ig: cuentas.ig?.id || '', fb: cuentas.fb?.id || '', tt: cuentas.tt?.id || '' },
      canales: canales.map(({ org: _org, ...c }) => c),
    };
  } catch (e: any) { return { clave: true, ...vacio, error: e?.message || 'Buffer no respondió' }; }
}

// Redes donde toca publicar. Una cuenta con problema cuenta, para que el fallo se avise
export async function redesConectadas(): Promise<Red[]> {
  const { cuentas } = await leerCuentas();
  return REDES.filter(r => cuentas[r]);
}

export async function guardarClave(valor: string): Promise<void> {
  const clave = valor.trim().replace(/^Bearer\s+/i, '');
  if (!/^[\x21-\x7e]{16,4000}$/.test(clave)) throw new ErrorRedes('Esa clave no está completa. Cópiala otra vez en Buffer');
  try { await leerCanales(clave); }
  catch (e: any) { throw new ErrorRedes(e?.message === CLAVE_MALA ? 'Buffer no aceptó esa clave. Cópiala otra vez completa' : e?.message || 'Buffer no respondió'); }
  await guardar({ clave, elegidos: (await leer()).elegidos });
}
export async function elegirCuenta(red: string, id: string): Promise<void> {
  const g = await leer();
  if (!id && REDES.includes(red as Red)) return guardar({ ...g, elegidos: { ...g.elegidos, [red]: NINGUNA } });
  const canal = g.clave ? (await leerCanales(g.clave)).find(c => c.id === id) : undefined;
  if (!canal) throw new ErrorRedes('Esa cuenta ya no está en Buffer');
  await guardar({ ...g, elegidos: { ...g.elegidos, [canal.red]: id } });
}
export const desvincular = (): Promise<void> => guardar({ clave: '', elegidos: {} });

// Buffer guarda su propia copia de la imagen y la publicacion la usa por su id
async function subirImagen(clave: string, org: string, jpg: Buffer): Promise<string> {
  const b64 = (s: string) => Buffer.from(s).toString('base64');
  const r = await fetch('https://uploads.buffer.com/uploads', {
    method: 'POST', body: new Uint8Array(jpg), signal: AbortSignal.timeout(60000),
    headers: {
      Authorization: `Bearer ${clave}`, 'Tus-Resumable': '1.0.0', 'Content-Type': 'application/offset+octet-stream',
      'Upload-Length': String(jpg.length), 'Upload-Metadata': `filename ${b64('cancion.jpg')},organizationId ${b64(org)}`,
    },
  });
  const j: any = await r.json().catch(() => ({}));
  if (r.status === 401) throw new ErrorRedes(CLAVE_MALA);
  if (r.status === 403) throw new ErrorRedes('La clave de Buffer no tiene permiso para subir imágenes. Crea otra con todos los permisos');
  if (!r.ok || !j?.id) throw new ErrorRedes(`Buffer no recibió la imagen (${j?.error?.message || j?.error || r.status})`);
  for (let estado = j.status, i = 0; estado !== 'ready'; i++) {
    if (estado === 'failed' || i > 5) throw new ErrorRedes('Buffer no pudo procesar la imagen');
    await dormir(5000);
    const d = await pedir(clave, `{ assets(input: { organizationId: ${txt(org)}, ids: [${txt(j.id)}] }) { edges { node { id status } } } }`);
    estado = d.assets?.edges?.[0]?.node?.status;
  }
  return String(j.id);
}

const CAMPOS = 'id status externalLink error { message }';
function leerPost(p: any): Resultado {
  if (p.status === 'error') return { ok: false, id: p.id, error: p.error?.message || 'La red no aceptó la publicación' };
  return { ok: true, id: p.id, url: p.externalLink || undefined, pendiente: p.status === 'sent' ? undefined : true };
}

// TikTok corta el titulo de las fotos a 90 caracteres
const METADATOS: Record<Red, (titulo: string) => object> = {
  ig: () => ({ instagram: { type: 'post', shouldShareToFeed: true } }),
  fb: () => ({ facebook: { type: 'post' } }),
  tt: titulo => ({ tiktok: { title: titulo.slice(0, 90) } }),
};

const CREAR = `mutation($input: CreatePostInput!) { createPost(input: $input) {
  __typename ... on PostActionSuccess { post { ${CAMPOS} } } ... on MutationError { message } } }`;

async function publicarEn(clave: string, canal: Canal, jpg: Buffer, caption: string, titulo: string): Promise<Resultado> {
  if (canal.problema) throw new ErrorRedes(canal.problema);
  const assetId = await subirImagen(clave, canal.org, jpg);
  let d: any;
  try {
    d = (await pedir(clave, CREAR, { input: {
      text: caption, channelId: canal.id, schedulingType: 'automatic', mode: 'shareNow', needsApproval: false,
      assets: [{ image: { id: assetId } }],
      metadata: METADATOS[canal.red](titulo),
    } })).createPost;
  } catch (e: any) {
    if (e instanceof ErrorRedes) throw e;
    throw new ErrorRedes('Buffer no respondió a tiempo. Revisa si salió antes de reintentar');
  }
  if (!d?.post) {
    if (canal.red === 'ig' && /notification/i.test(d?.message || '')) throw new ErrorRedes('Tu Instagram tiene que ser cuenta profesional para publicar solo');
    throw new ErrorRedes(`Buffer: ${d?.message || 'no aceptó la publicación'}`);
  }
  let r = leerPost(d.post);
  for (const fin = Date.now() + ESPERA_MS; r.ok && r.pendiente && Date.now() < fin;) {
    await dormir(5000);
    r = (await consultar(clave, r.id!)) || r;
  }
  return r;
}

// null si Buffer no contesta: se queda como estaba
async function consultar(clave: string, id: string): Promise<Resultado | null> {
  try { return leerPost((await pedir(clave, `{ post(input: { id: ${txt(id)} }) { ${CAMPOS} } }`)).post); } catch { return null; }
}
export async function consultarPost(id: string): Promise<Resultado | null> {
  const { clave } = await leer();
  return clave ? consultar(clave, id) : null;
}

// Los fallos de cada red van en el resultado. Las dos salen a la vez para no tardar el doble
export async function publicarEnRedes(p: { jpg: Buffer; caption: string; titulo?: string; targets: Red[] }): Promise<Resultados> {
  const { clave, cuentas } = await leerCuentas();
  if (!clave) throw new ErrorRedes('Conecta Buffer en Admin > Redes en Automático');
  return Object.fromEntries(await Promise.all(p.targets.map(async (red): Promise<[Red, Resultado]> => {
    try {
      const canal = cuentas[red];
      if (!canal) throw new ErrorRedes(`Falta conectar ${NOMBRE_RED[red]} en Buffer`);
      return [red, await publicarEn(clave, canal, p.jpg, p.caption, p.titulo || p.caption.split('\n')[0])];
    } catch (e: any) { return [red, { ok: false, error: e?.message || 'Error' }]; }
  })));
}
