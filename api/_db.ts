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

async function q(text: string, params: any[] = []): Promise<any[]> {
  return (await sql().query(text, params)) as any[];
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
export async function dbLeerDoc<T = any>(clave: string): Promise<T | null> {
  await asegurarTablas();
  const rows = await q('SELECT valor FROM documentos WHERE clave = $1', [clave]);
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
