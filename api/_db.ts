// ── Base de datos (Neon Postgres, plan gratis) ──
// El archivo empieza con "_" para que Vercel no lo publique como funcion.
// Si DATABASE_URL no esta configurada, dbActiva() es false y el sitio sigue usando
// Vercel Blob como antes: nada se rompe mientras no se conecte Neon.
//
// Tablas (se crean solas la primera vez):
//   documentos: un JSON por clave (migracion, canales de YouTube, publicacion diaria,
//               catalogo de la tienda y un registro por pedido).
//   oraciones:  una fila por peticion del muro de oracion; "Estoy orando" suma en la fila.
import { neon } from '@neondatabase/serverless';

type Sql = ReturnType<typeof neon>;
let sqlFn: Sql | null = null;
let tablasListas: Promise<void> | null = null;

const dbUrl = () => (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim().replace(/^["']|["']$/g, '');

export const dbActiva = () => dbUrl().startsWith('postgres');

function sql(): Sql {
  if (!sqlFn) sqlFn = neon(dbUrl());
  return sqlFn;
}

// ── Ahorro de transferencia ──
// El plan gratis de Neon da 5 GB de transferencia al mes por proyecto. En diciembre de 2026 se
// agotaron en dos dias: cada pagina de letra, el sitemap y el catalogo leian TODAS las letras
// (~300 KB) de la base en cada visita. Ahora:
//  - las letras y los lanzamientos se guardan en memoria de la instancia y solo se vuelven a
//    pedir completos si cambiaron (se compara una "firma" de pocos bytes);
//  - si la base falla (p. ej. cuota agotada), se deja de intentar unos minutos y el sitio usa
//    sus respaldos (Sheets / Blob) al instante en vez de esperar a que falle cada consulta.
const PAUSA_SI_FALLA_MS = 5 * 60 * 1000;
let caidaHasta = 0;

async function q(text: string, params: any[] = []): Promise<any[]> {
  if (Date.now() < caidaHasta) throw new Error('Base de datos no disponible por ahora (se reintenta en unos minutos)');
  try {
    return (await sql().query(text, params)) as any[];
  } catch (e: any) {
    const msg = String(e?.message || e);
    // Errores de conexion o de cuota, no de la consulta (esos no deben pausar la base)
    if (!/syntax|violates|duplicate key|does not exist|invalid input/i.test(msg)) caidaHasta = Date.now() + PAUSA_SI_FALLA_MS;
    throw e;
  }
}

function asegurarTablas(): Promise<void> {
  if (!tablasListas) {
    tablasListas = (async () => {
      await q(`CREATE TABLE IF NOT EXISTS documentos (
        clave TEXT PRIMARY KEY,
        valor JSONB NOT NULL,
        actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
      await q(`CREATE TABLE IF NOT EXISTS oraciones (
        id TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        texto TEXT NOT NULL,
        creado BIGINT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'pendiente',
        orando INTEGER NOT NULL DEFAULT 0
      )`);
      await q(`CREATE INDEX IF NOT EXISTS oraciones_creado ON oraciones (creado DESC)`);
    })().catch(e => { tablasListas = null; throw e; });
  }
  return tablasListas;
}

// ── Documentos JSON ──
// Las marcas "migrado/..." no cambian una vez escritas: se recuerdan para no pedirlas en cada visita
const marcasVistas = new Map<string, any>();

export async function dbLeerDoc<T = any>(clave: string): Promise<T | null> {
  await asegurarTablas();
  if (marcasVistas.has(clave)) return marcasVistas.get(clave) as T;
  const rows = await q('SELECT valor FROM documentos WHERE clave = $1', [clave]);
  if (rows.length && clave.startsWith('migrado/')) marcasVistas.set(clave, rows[0].valor);
  return rows.length ? (rows[0].valor as T) : null;
}

export async function dbGuardarDoc(clave: string, valor: unknown): Promise<void> {
  await asegurarTablas();
  await q(
    `INSERT INTO documentos (clave, valor, actualizado) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado = now()`,
    [clave, JSON.stringify(valor)]
  );
}

// Aparta una clave: true solo para quien la crea primero (evita publicar dos veces lo mismo)
export async function dbApartarDoc(clave: string, valor: unknown): Promise<boolean> {
  await asegurarTablas();
  const rows = await q(
    `INSERT INTO documentos (clave, valor, actualizado) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (clave) DO NOTHING RETURNING clave`,
    [clave, JSON.stringify(valor)]
  );
  return rows.length > 0;
}

// Documentos cuya clave empieza con un prefijo (p. ej. todos los pedidos), los mas nuevos primero
export async function dbListarDocs<T = any>(prefijo: string, limite = 2000): Promise<T[]> {
  await asegurarTablas();
  const rows = await q(
    `SELECT valor FROM documentos WHERE clave LIKE $1 ORDER BY actualizado DESC LIMIT $2`,
    [prefijo.replace(/[\\%_]/g, m => '\\' + m) + '%', limite]
  );
  return rows.map(r => r.valor as T);
}

// ── Muro de oracion ──
export interface OracionFila { id: string; name: string; text: string; createdAt: number; status: 'pendiente' | 'aprobada'; count: number }

const aOracion = (r: any): OracionFila => ({
  id: r.id, name: r.nombre, text: r.texto, createdAt: Number(r.creado),
  status: r.estado === 'aprobada' ? 'aprobada' : 'pendiente', count: Number(r.orando) || 0,
});

export async function dbContarOraciones(): Promise<number> {
  await asegurarTablas();
  const rows = await q('SELECT count(*)::int AS n FROM oraciones');
  return rows[0]?.n || 0;
}

export async function dbLeerOraciones(limite = 300): Promise<OracionFila[]> {
  await asegurarTablas();
  const rows = await q('SELECT * FROM oraciones ORDER BY creado DESC LIMIT $1', [limite]);
  return rows.map(aOracion);
}

export async function dbAgregarOraciones(lista: OracionFila[]): Promise<void> {
  await asegurarTablas();
  for (const o of lista) {
    await q(
      `INSERT INTO oraciones (id, nombre, texto, creado, estado, orando) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING`,
      [o.id, o.name, o.text, o.createdAt, o.status, o.count || 0]
    );
  }
}

// Suma un "Estoy orando" sin pisar los de otras personas; null si no existe o no esta aprobada
export async function dbOrar(id: string): Promise<number | null> {
  await asegurarTablas();
  const rows = await q(
    `UPDATE oraciones SET orando = orando + 1 WHERE id = $1 AND estado = 'aprobada' RETURNING orando`,
    [id]
  );
  return rows.length ? Number(rows[0].orando) : null;
}

export async function dbAprobarOracion(id: string): Promise<void> {
  await asegurarTablas();
  await q(`UPDATE oraciones SET estado = 'aprobada' WHERE id = $1`, [id]);
}

export async function dbBorrarOracion(id: string): Promise<void> {
  await asegurarTablas();
  await q('DELETE FROM oraciones WHERE id = $1', [id]);
}

// Para el panel: confirma que la conexion funciona
export async function dbEstado(): Promise<{ activa: boolean; ok?: boolean; error?: string }> {
  if (!dbActiva()) return { activa: false };
  try { await asegurarTablas(); await q('SELECT 1'); return { activa: true, ok: true }; }
  catch (e: any) { return { activa: true, ok: false, error: e?.message }; }
}

// ── Proximos lanzamientos ──
// Antes vivian en la hoja principal de Google Sheets (una fila por artista que el Apps Script
// reemplazaba). Aqui cada lanzamiento es su propia fila y se puede editar o borrar desde el panel.
export interface LanzamientoFila {
  id: string; Artista: string; name: string; releaseDate: string;
  preSaveLink: string; audioUrl: string; coverImageUrl: string;
}

async function asegurarLanzamientos(): Promise<void> {
  await asegurarTablas();
  await q(`CREATE TABLE IF NOT EXISTS lanzamientos (
    id TEXT PRIMARY KEY,
    artista TEXT NOT NULL,
    nombre TEXT NOT NULL,
    fecha TEXT NOT NULL,
    presave TEXT NOT NULL DEFAULT '',
    audio TEXT NOT NULL DEFAULT '',
    portada TEXT NOT NULL DEFAULT '',
    creado BIGINT NOT NULL
  )`);
}

// rowId: la portada y los smart links arman el enlace /link/prx-<rowId> con este campo (en la hoja
// era el numero de fila). Sin el, cada visita inventaba un id distinto y el enlace no abria.
const aLanzamiento = (r: any): LanzamientoFila & { rowId: string } => ({
  id: r.id, rowId: r.id, Artista: r.artista, name: r.nombre, releaseDate: r.fecha,
  preSaveLink: r.presave, audioUrl: r.audio, coverImageUrl: r.portada,
});

// Acepta una fila de la hoja o lo que manda el panel (nombres de columna en ingles o espanol)
export function limpiarLanzamiento(r: any): Omit<LanzamientoFila, 'id'> | null {
  const campo = (keys: string[]) => {
    const k = Object.keys(r || {}).find(key => keys.includes(key.replace(/\s+/g, '').trim().toLowerCase()));
    return k && r[k] != null ? String(r[k]).trim() : '';
  };
  let fecha = campo(['releasedate', 'fecha']);
  if (fecha.includes('/') && !fecha.includes('-')) {
    const [d, m, y] = fecha.split('/');
    if (d && m && y) fecha = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  fecha = fecha.slice(0, 10);
  const out = {
    Artista: campo(['artista']).slice(0, 80) || 'Diosmasgym',
    name: campo(['name', 'nombre', 'titulo', 'título']).slice(0, 200),
    releaseDate: fecha,
    preSaveLink: campo(['presavelink', 'spotify', 'presave']).slice(0, 500),
    audioUrl: campo(['audiourl', 'youtube', 'audio']).slice(0, 500),
    coverImageUrl: campo(['coverimageurl', 'imagen', 'portada']).slice(0, 1000),
  };
  if (!out.name || !/^\d{4}-\d{2}-\d{2}$/.test(out.releaseDate)) return null;
  return out;
}

// La primera vez copia los lanzamientos de la hoja (sin duplicar: guarda por artista + titulo).
// Una marca evita volver a copiarlos despues de que el admin edite o borre.
export async function dbImportarLanzamientosSiFalta(leerFilasDeLaHoja: () => Promise<any[]>): Promise<void> {
  await asegurarLanzamientos();
  if (await dbLeerDoc('migrado/lanzamientos')) return;
  const filas = await leerFilasDeLaHoja();
  for (const r of Array.isArray(filas) ? filas : []) {
    const l = limpiarLanzamiento(r);
    if (l) await dbGuardarLanzamiento(l);
  }
  await dbGuardarDoc('migrado/lanzamientos', { en: Date.now(), filas: Array.isArray(filas) ? filas.length : 0 });
}

// Cache de un minuto por instancia (la tabla es chica pero /api/lanzamientos se pide en cada
// visita de musica.diosmasgym.com y no pasa por la cache de Vercel)
const LANZAMIENTOS_CACHE_MS = 60 * 1000;
let lanzamientosCache: { at: number; filas: LanzamientoFila[] } | null = null;

export async function dbLeerLanzamientos(): Promise<LanzamientoFila[]> {
  if (lanzamientosCache && Date.now() - lanzamientosCache.at < LANZAMIENTOS_CACHE_MS) return lanzamientosCache.filas.map(f => ({ ...f }));
  await asegurarLanzamientos();
  const rows = await q('SELECT * FROM lanzamientos ORDER BY fecha DESC, creado DESC LIMIT 500');
  const filas = rows.map(aLanzamiento);
  lanzamientosCache = { at: Date.now(), filas };
  return filas.map(f => ({ ...f }));
}

// Si ya hay uno con el mismo artista y titulo se actualiza (asi no se duplican al resincronizar)
export async function dbGuardarLanzamiento(l: Omit<LanzamientoFila, 'id'> & { id?: string }): Promise<LanzamientoFila> {
  await asegurarLanzamientos();
  const existente = l.id
    ? await q('SELECT id FROM lanzamientos WHERE id = $1', [l.id])
    : await q('SELECT id, artista, nombre FROM lanzamientos WHERE lower(artista) = lower($1) AND lower(nombre) = lower($2) LIMIT 1', [l.Artista, l.name]);
  const id = existente[0]?.id || l.id || `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  // Al resincronizar uno que ya estaba se respeta como esta escrito el artista y el titulo
  if (!l.id && existente.length) l = { ...l, Artista: existente[0].artista, name: existente[0].nombre };
  const vals = [id, l.Artista, l.name, l.releaseDate, l.preSaveLink || '', l.audioUrl || '', l.coverImageUrl || ''];
  if (existente.length) {
    await q(`UPDATE lanzamientos SET artista=$2, nombre=$3, fecha=$4, presave=$5, audio=$6, portada=$7 WHERE id=$1`, vals);
  } else {
    await q(`INSERT INTO lanzamientos (id, artista, nombre, fecha, presave, audio, portada, creado)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [...vals, Date.now()]);
  }
  lanzamientosCache = null;
  return { id, Artista: l.Artista, name: l.name, releaseDate: l.releaseDate, preSaveLink: l.preSaveLink || '', audioUrl: l.audioUrl || '', coverImageUrl: l.coverImageUrl || '' };
}

export async function dbBorrarLanzamiento(id: string): Promise<void> {
  await asegurarLanzamientos();
  await q('DELETE FROM lanzamientos WHERE id = $1', [id]);
  lanzamientosCache = null;
}

// ── Letras ──
// Antes vivian solo en la hoja del Apps Script de letras (lenta: a veces tardaba mas de 10 s).
// Cada letra es una fila; "clave" (artista + titulo sin acentos ni signos) evita duplicados.
// "datos" guarda la letra completa tal como la usa el sitio (id, title, artist, content, date,
// status, album, track...). "pos" mantiene el orden: la mas nueva primero.
let letrasListas: Promise<void> | null = null;
function asegurarLetras(): Promise<void> {
  if (!letrasListas) {
    letrasListas = (async () => {
      await asegurarTablas();
      await q(`CREATE TABLE IF NOT EXISTS letras (
        clave TEXT PRIMARY KEY,
        datos JSONB NOT NULL,
        pos BIGSERIAL,
        actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
    })().catch(e => { letrasListas = null; throw e; });
  }
  return letrasListas;
}

const sinAcentos = (s: string) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const slugLetra = (s: string) => sinAcentos(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// "Dios Mas Gym" y "Diosmasgym" son el mismo artista
export const claveLetra = (titulo: string, artista: string) => {
  let a = slugLetra(artista || 'Diosmasgym');
  if (/^dios-?mas-?gym$/.test(a)) a = 'diosmasgym';
  return `${a}|${slugLetra(titulo)}`;
};

export async function dbContarLetras(): Promise<number> {
  await asegurarLetras();
  const rows = await q('SELECT count(*)::int AS n FROM letras');
  return rows[0]?.n || 0;
}

// Todas las letras pesan ~300 KB. Se guardan en memoria y, pasado un minuto, solo se pregunta
// la firma (cuantas hay y cuando cambio la ultima: unos bytes). Si no cambio, se reusa la copia.
// Guardar o borrar desde esta instancia la invalida al momento; en otras, a lo mas en un minuto.
const LETRAS_REVISAR_MS = 60 * 1000;
let letrasCache: { at: number; firma: string; datos: any[] } | null = null;

async function firmaLetras(): Promise<string> {
  const rows = await q(`SELECT count(*)::int AS n, COALESCE(max(pos), 0)::text AS p,
    COALESCE(extract(epoch FROM max(actualizado)), 0)::text AS t FROM letras`);
  const r = rows[0] || {};
  return `${r.n}|${r.p}|${r.t}`;
}

export async function dbLeerLetras(): Promise<any[]> {
  if (letrasCache && Date.now() - letrasCache.at < LETRAS_REVISAR_MS) return letrasCache.datos;
  await asegurarLetras();
  const firma = await firmaLetras();
  if (letrasCache && letrasCache.firma === firma) {
    letrasCache.at = Date.now();
    return letrasCache.datos;
  }
  const rows = await q('SELECT datos FROM letras ORDER BY pos DESC LIMIT 5000');
  const datos = rows.map(r => r.datos);
  letrasCache = { at: Date.now(), firma, datos };
  return datos;
}

// Guarda (o actualiza, mezclando con lo que ya tenia) una letra. Devuelve la letra completa.
// porDefecto solo se usa si la letra es nueva (p. ej. id y status)
export async function dbGuardarLetra(letra: any, porDefecto: Record<string, any> = {}): Promise<any> {
  await asegurarLetras();
  const clave = claveLetra(letra?.title, letra?.artist);
  if (clave.endsWith('|')) throw new Error('La letra no tiene titulo');
  const antes = await q('SELECT datos FROM letras WHERE clave = $1', [clave]);
  const datos = { ...porDefecto, ...(antes[0]?.datos || {}), ...letra };
  for (const k of Object.keys(datos)) if (datos[k] === undefined) delete datos[k];
  await q(
    `INSERT INTO letras (clave, datos, actualizado) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (clave) DO UPDATE SET datos = EXCLUDED.datos, actualizado = now()`,
    [clave, JSON.stringify(datos)]
  );
  letrasCache = null;
  return datos;
}

export async function dbBorrarLetra(titulo: string, artista: string): Promise<number> {
  await asegurarLetras();
  const rows = await q('DELETE FROM letras WHERE clave = $1 RETURNING clave', [claveLetra(titulo, artista)]);
  letrasCache = null;
  return rows.length;
}

// La primera vez copia las letras de la hoja. Se guardan de la ultima a la primera para que
// queden en el mismo orden (la primera de la hoja queda arriba). Una marca evita repetirlo.
export async function dbImportarLetrasSiFalta(leerLetrasDeLaHoja: () => Promise<any[]>): Promise<void> {
  await asegurarLetras();
  if (await dbLeerDoc('migrado/letras')) return;
  const lista = await leerLetrasDeLaHoja();
  if (!Array.isArray(lista) || lista.length === 0) throw new Error('La hoja de letras no devolvio letras');
  for (const l of [...lista].reverse()) {
    if (l && typeof l === 'object' && String(l.title || '').trim()) {
      const clave = claveLetra(l.title, l.artist);
      await q(`INSERT INTO letras (clave, datos) VALUES ($1, $2::jsonb) ON CONFLICT (clave) DO NOTHING`, [clave, JSON.stringify(l)]);
    }
  }
  await dbGuardarDoc('migrado/letras', { en: Date.now(), letras: lista.length });
}

// ── Testimonios ──
// Antes eran filas CONFIG_TESTIMONIO (publicado) y CONFIG_TESTIMONIO_PENDIENTE en la hoja
// principal, y para publicar uno habia que editar la celda a mano. Ahora se aprueban en el panel.
export interface TestimonioFila { id: string; name: string; location: string; text: string; createdAt: number; status: 'pendiente' | 'aprobado' }

let testimoniosListos: Promise<void> | null = null;
function asegurarTestimonios(): Promise<void> {
  if (!testimoniosListos) {
    testimoniosListos = (async () => {
      await asegurarTablas();
      await q(`CREATE TABLE IF NOT EXISTS testimonios (
        id TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        lugar TEXT NOT NULL DEFAULT '',
        texto TEXT NOT NULL,
        creado BIGINT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'pendiente'
      )`);
    })().catch(e => { testimoniosListos = null; throw e; });
  }
  return testimoniosListos;
}

const aTestimonio = (r: any): TestimonioFila => ({
  id: r.id, name: r.nombre, location: r.lugar, text: r.texto, createdAt: Number(r.creado),
  status: r.estado === 'aprobado' ? 'aprobado' : 'pendiente',
});

export async function dbLeerTestimonios(soloAprobados: boolean): Promise<TestimonioFila[]> {
  await asegurarTestimonios();
  const rows = await q(
    `SELECT * FROM testimonios ${soloAprobados ? "WHERE estado = 'aprobado'" : ''} ORDER BY creado DESC LIMIT 1000`
  );
  return rows.map(aTestimonio);
}

export async function dbAgregarTestimonio(t: Omit<TestimonioFila, 'id'> & { id?: string }): Promise<TestimonioFila> {
  await asegurarTestimonios();
  const id = t.id || `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  await q(
    `INSERT INTO testimonios (id, nombre, lugar, texto, creado, estado) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (id) DO NOTHING`,
    [id, t.name, t.location || '', t.text, t.createdAt, t.status]
  );
  return { ...t, id };
}

export async function dbAprobarTestimonio(id: string): Promise<void> {
  await asegurarTestimonios();
  await q(`UPDATE testimonios SET estado = 'aprobado' WHERE id = $1`, [id]);
}

export async function dbBorrarTestimonio(id: string): Promise<void> {
  await asegurarTestimonios();
  await q('DELETE FROM testimonios WHERE id = $1', [id]);
}

// La primera vez copia los testimonios de la hoja (publicados y pendientes). Los ids son
// fijos (h1, h2...) por si dos visitas lo intentan a la vez: no se duplican.
export async function dbImportarTestimoniosSiFalta(leerFilasDeLaHoja: () => Promise<any[]>): Promise<void> {
  await asegurarTestimonios();
  if (await dbLeerDoc('migrado/testimonios')) return;
  const filas = await leerFilasDeLaHoja();
  const lista = (Array.isArray(filas) ? filas : []).filter((r: any) =>
    (r?.Artista === 'CONFIG_TESTIMONIO' || r?.Artista === 'CONFIG_TESTIMONIO_PENDIENTE') && String(r?.name || '').trim());
  let i = 0;
  for (const r of lista) {
    i++;
    const [autor, lugar] = String(r.audioUrl || '').split('||');
    const fecha = Date.parse(String(r.releaseDate || ''));
    await dbAgregarTestimonio({
      id: `h${i}`,
      name: (autor || 'Anónimo').trim().slice(0, 60),
      location: (lugar || '').trim().slice(0, 80),
      text: String(r.name).slice(0, 800),
      // Sin fecha valida se respeta el orden de la hoja (la ultima fila es la mas nueva)
      createdAt: Number.isFinite(fecha) ? fecha + i : i,
      status: r.Artista === 'CONFIG_TESTIMONIO' ? 'aprobado' : 'pendiente',
    });
  }
  await dbGuardarDoc('migrado/testimonios', { en: Date.now(), testimonios: lista.length });
}

// ── Registro de cambios del panel ──
// Una fila por cada cosa que se guarda o borra desde /admin (quién, qué y cuándo).
export interface CambioFila { id: number; creado: number; quien: string; area: string; accion: string; detalle: string }
let registroListo: Promise<void> | null = null;
function asegurarRegistro(): Promise<void> {
  if (!registroListo) {
    registroListo = (async () => {
      await asegurarTablas();
      await q(`CREATE TABLE IF NOT EXISTS registro_cambios (
        id BIGSERIAL PRIMARY KEY,
        creado TIMESTAMPTZ NOT NULL DEFAULT now(),
        quien TEXT NOT NULL DEFAULT '',
        area TEXT NOT NULL,
        accion TEXT NOT NULL,
        detalle TEXT NOT NULL DEFAULT ''
      )`);
      await q(`CREATE INDEX IF NOT EXISTS registro_cambios_creado ON registro_cambios (creado DESC)`);
    })().catch(e => { registroListo = null; throw e; });
  }
  return registroListo;
}

export async function dbRegistrarCambio(c: { quien: string; area: string; accion: string; detalle?: string }): Promise<void> {
  await asegurarRegistro();
  await q(`INSERT INTO registro_cambios (quien, area, accion, detalle) VALUES ($1, $2, $3, $4)`,
    [c.quien.slice(0, 120), c.area.slice(0, 60), c.accion.slice(0, 200), (c.detalle || '').slice(0, 500)]);
  // Se guardan los ultimos 2000 cambios; lo mas viejo se borra solo
  if (Math.random() < 0.05) {
    await q(`DELETE FROM registro_cambios WHERE id < (SELECT COALESCE(MIN(id), 0) FROM (SELECT id FROM registro_cambios ORDER BY id DESC LIMIT 2000) t)`);
  }
}

export async function dbLeerCambios(limite = 200, area = ''): Promise<CambioFila[]> {
  await asegurarRegistro();
  const rows = area
    ? await q(`SELECT * FROM registro_cambios WHERE area = $1 ORDER BY id DESC LIMIT $2`, [area, limite])
    : await q(`SELECT * FROM registro_cambios ORDER BY id DESC LIMIT $1`, [limite]);
  return rows.map(r => ({
    id: Number(r.id), creado: new Date(r.creado).getTime(), quien: r.quien, area: r.area, accion: r.accion, detalle: r.detalle,
  }));
}
