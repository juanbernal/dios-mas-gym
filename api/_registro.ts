// Registro de cambios del panel: anota quién guardó o borró algo y cuándo.
// Vercel no publica como función los archivos de api/ que empiezan con "_": este solo se importa.
//
// Se engancha a la respuesta: solo se anota si la operación salió bien (código < 400), así no
// quedan en el registro los intentos fallidos. Si no hay base de datos, no hace nada.
import { waitUntil } from '@vercel/functions';
import { dbActiva, dbRegistrarCambio } from './_db.js';
import { adminSessionWho } from './_adminSession.js';

export interface Cambio { area: string; accion: string; detalle?: string }

const txt = (v: any, max = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const leerBody = (req: any): any => {
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  return body || {};
};

// Qué cambio es cada petición de api/common.ts. null = no se anota (lecturas, visitantes, etc.).
export function describirCambio(action: string, req: any): Cambio | null {
  const m = String(req.method || 'GET').toUpperCase();
  if (m === 'GET' || m === 'OPTIONS' || m === 'HEAD') return null;
  const b = leerBody(req);
  switch (action) {
    case 'links':
      return { area: 'Links', accion: 'Guardó los links', detalle: Array.isArray(b.links) ? `${b.links.length} links` : '' };
    case 'lyrics': {
      if (b.op === 'borrar' || m === 'DELETE') return { area: 'Letras', accion: 'Borró una letra', detalle: txt(b.title || b.titulo) };
      const una = !Array.isArray(b) && !Array.isArray(b?.lyrics) && (b.title || b.id);
      if (una) return { area: 'Letras', accion: 'Guardó una letra', detalle: txt(b.title || b.id) };
      const n = Array.isArray(b) ? b.length : Array.isArray(b?.lyrics) ? b.lyrics.length : 0;
      return { area: 'Letras', accion: 'Guardó las letras', detalle: n ? `${n} letras` : '' };
    }
    case 'maintenance':
      return { area: 'Mantenimiento', accion: b.enabled ? 'Activó el modo mantenimiento' : 'Quitó el modo mantenimiento' };
    case 'oraciones':
      if (b.op === 'aprobar') return { area: 'Oraciones', accion: 'Aprobó una oración' };
      if (b.op === 'borrar') return { area: 'Oraciones', accion: 'Borró una oración' };
      return null; // "nueva" y "orar" son de los visitantes
    case 'testimonios':
      if (b.op === 'aprobar') return { area: 'Testimonios', accion: 'Publicó un testimonio' };
      if (b.op === 'borrar') return { area: 'Testimonios', accion: 'Borró un testimonio' };
      return null;
    case 'rutinas':
      if (b.op === 'guardar') return { area: 'Rutinas', accion: 'Guardó las rutinas' };
      if (b.op === 'imagen') return { area: 'Rutinas', accion: 'Subió una imagen de rutina' };
      return null;
    case 'migracion':
      return { area: 'Migración', accion: 'Actualizó la migración de TooLost' };
    case 'lanzamientos':
      if (b.op === 'borrar') return { area: 'Lanzamientos', accion: 'Borró un próximo lanzamiento', detalle: txt(b.titulo || b.title || b.id) };
      return { area: 'Lanzamientos', accion: b.id ? 'Editó un próximo lanzamiento' : 'Agregó un próximo lanzamiento', detalle: txt(b.titulo || b.title || b.nombre) };
    case 'arsenal':
      return { area: 'Blog', accion: b.isDraft ? 'Guardó un borrador en el blog' : 'Publicó en el blog', detalle: txt(b.title) };
    case 'generated-images':
      if (m === 'DELETE') return { area: 'Imágenes', accion: 'Borró imágenes generadas', detalle: txt(req.query?.songId) };
      return { area: 'Imágenes', accion: 'Guardó una imagen generada', detalle: txt(b.songId) };
    case 'social-publish':
      return { area: 'Redes', accion: `Publicó en ${(Array.isArray(b.targets) ? b.targets : ['ig', 'fb']).map((t: string) => t === 'ig' ? 'Instagram' : 'Facebook').join(' y ')}` };
    case 'redes-auto':
      if (b.op === 'activar') return { area: 'Redes', accion: 'Encendió la publicación automática' };
      if (b.op === 'desactivar') return { area: 'Redes', accion: 'Apagó la publicación automática' };
      if (b.op === 'terminar') return { area: 'Redes', accion: 'Conectó Facebook e Instagram' };
      if (b.op === 'app') return { area: 'Redes', accion: 'Guardó la app de Meta' };
      if (b.op === 'pagina') return { area: 'Redes', accion: 'Cambió la página vinculada' };
      if (b.op === 'desvincular') return { area: 'Redes', accion: 'Desconectó Facebook e Instagram' };
      if (b.op === 'publicar' || b.op === 'reintentar') return { area: 'Redes', accion: 'Publicó desde Redes en Automático' };
      return null;
    case 'sheet-proxy': {
      if (String(req.query?.script || '') !== 'lyrics') return null;
      const datos = { ...(req.query || {}), ...b };
      const titulo = txt(datos.title || datos.name);
      if (datos.action === 'save') return { area: 'Letras', accion: 'Guardó una letra', detalle: titulo };
      if (datos.action === 'delete') return { area: 'Letras', accion: 'Borró una letra', detalle: titulo };
      return null;
    }
    case 'upload-promo':
      return { area: 'Imágenes', accion: 'Subió una imagen promocional' };
    default:
      return null;
  }
}

// Anota el cambio cuando la respuesta sale bien. Llamar solo si la petición ya es del admin.
export function registrarAlResponder(req: any, res: any, cambio: Cambio | null): void {
  if (!cambio || !dbActiva()) return;
  let hecho = false;
  const anotar = () => {
    if (hecho) return;
    hecho = true;
    if ((res.statusCode || 200) >= 400) return;
    const quien = adminSessionWho(req) || 'panel';
    waitUntil(dbRegistrarCambio({ quien, ...cambio }).catch(e => console.error('[registro]', e?.message)));
  };
  for (const metodo of ['json', 'send', 'end'] as const) {
    const original = res[metodo];
    if (typeof original !== 'function') continue;
    res[metodo] = function (this: any, ...args: any[]) { anotar(); return original.apply(this, args); };
  }
}
