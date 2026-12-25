import { get as blobGet, put as blobPut } from '@vercel/blob';
import { dbGuardarLanzamiento, type LanzamientoFila } from './_db.js';

// ── Lanzamientos guardados mientras la base de datos falla ──
// Si Neon no responde (p. ej. se acabo la transferencia gratis del mes), el lanzamiento se anota en
// Blob y el sitio lo muestra desde ahi junto con los de la hoja. Cuando la base vuelve, la primera
// lectura o escritura lo pasa a la base.
const RUTA = 'snapshots/lanzamientos-pendientes.json';
const PREFIJO = 'pend-';
const CACHE_MS = 60 * 1000;

type Lanzamiento = Omit<LanzamientoFila, 'id'>;
// idBase: id que ya tenia en la base, si se estaba editando uno que ya existia
type Pendiente = LanzamientoFila & { idBase?: string };

let acceso: 'private' | 'public' | null = null;
let copia: { at: number; lista: Pendiente[] } | null = null;
let subidos = false;

const modos = (): Array<'private' | 'public'> => (acceso ? [acceso] : ['private', 'public']);
export const esIdPendiente = (id?: string): boolean => !!id && id.startsWith(PREFIJO);
const mismo = (a: any, b: any) =>
  String(a?.Artista || '').trim().toLowerCase() === String(b?.Artista || '').trim().toLowerCase()
  && String(a?.name || '').trim().toLowerCase() === String(b?.name || '').trim().toLowerCase();

// Lanza si Blob falla: escribir sobre una lista que no se pudo leer borraria los demas pendientes
async function leer(): Promise<Pendiente[]> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return [];
  let error: any = null;
  for (const access of modos()) {
    try {
      const r: any = await blobGet(RUTA, { access, useCache: false });
      if (r === null) return [];
      if (r?.statusCode === 200 && r.stream) {
        const lista = JSON.parse(await new Response(r.stream).text());
        acceso = access;
        return Array.isArray(lista) ? lista : [];
      }
      error = new Error(`Blob respondio ${r?.statusCode}`);
    } catch (e) { error = e; }
  }
  throw error;
}

async function escribir(lista: Pendiente[]): Promise<void> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error('No hay donde guardar el lanzamiento: la base de datos no responde');
  let error: any = null;
  for (const access of modos()) {
    try {
      await blobPut(RUTA, JSON.stringify(lista), { access, contentType: 'application/json', allowOverwrite: true, addRandomSuffix: false });
      acceso = access;
      copia = { at: Date.now(), lista };
      return;
    } catch (e) { error = e; }
  }
  throw error;
}

export async function anotarLanzamientoPendiente(l: Lanzamiento, id?: string): Promise<LanzamientoFila> {
  const lista = await leer();
  const previo = lista.find(p => (id && (p.id === id || p.idBase === id)) || mismo(p, l));
  const nuevo: Pendiente = {
    Artista: l.Artista, name: l.name, releaseDate: l.releaseDate,
    preSaveLink: l.preSaveLink || '', audioUrl: l.audioUrl || '', coverImageUrl: l.coverImageUrl || '',
    id: previo?.id || `${PREFIJO}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    idBase: previo?.idBase || (id && !esIdPendiente(id) ? id : undefined),
  };
  await escribir([nuevo, ...lista.filter(p => p !== previo)]);
  subidos = false;
  return nuevo;
}

// true si estaba en la lista de pendientes (y ya se quito)
export async function borrarLanzamientoPendiente(id: string): Promise<boolean> {
  if (!esIdPendiente(id)) return false;
  const lista = await leer();
  const queda = lista.filter(p => p.id !== id);
  if (queda.length === lista.length) return false;
  await escribir(queda);
  return true;
}

// Filas de la hoja + pendientes (mandan los pendientes). Nunca falla: es para mostrar el sitio.
export async function conLanzamientosPendientes(filas: any[]): Promise<any[]> {
  if (!copia || Date.now() - copia.at > CACHE_MS) {
    try { copia = { at: Date.now(), lista: await leer() }; }
    catch (e: any) {
      console.error('[lanzamientos] pendientes:', e?.message);
      copia = { at: Date.now(), lista: copia?.lista || [] };
    }
  }
  const { lista } = copia;
  return [
    ...lista.map(({ idBase: _idBase, ...p }) => ({ ...p, rowId: p.id })),
    ...filas.filter(f => !lista.some(p => mismo(p, f))),
  ];
}

// Pasa los pendientes a la base. Si la base falla, lanza y la lista queda igual para la proxima vez.
export async function subirLanzamientosPendientes(): Promise<void> {
  if (subidos) return;
  let lista: Pendiente[];
  try { lista = await leer(); }
  catch (e: any) { console.error('[lanzamientos] pendientes:', e?.message); return; }
  // Del mas viejo al mas nuevo, para que queden en el orden en que se guardaron
  for (const { id: _id, idBase, ...l } of [...lista].reverse()) await dbGuardarLanzamiento({ ...l, id: idBase });
  if (lista.length) {
    await escribir([]);
    console.log(`[lanzamientos] ${lista.length} pendiente(s) pasaron a la base de datos`);
  }
  subidos = true;
}
