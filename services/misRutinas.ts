// "Arma tu rutina": rutinas que cada persona crea y guarda en su teléfono.
// Se mezclan con las del sitio, así que funcionan igual (series, pesos, descanso, historial).
import { Ejercicio, Rutina, RutinasData } from '../data/rutinas';

const KEY = 'dg_rutinas_mias';
export const PREFIJO_MIA = 'mia-';
export const esMia = (r?: { id: string } | null) => !!r && r.id.startsWith(PREFIJO_MIA);

export const getMisRutinas = (): Rutina[] => {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(l) ? l.filter(r => r && typeof r.id === 'string' && Array.isArray(r.ejercicios)) : [];
  } catch { return []; }
};

// Copias que el sitio vuelve a bajar solas (canciones, letras, imagenes de admin).
// Si el telefono se queda sin espacio se borran para que las rutinas si se guarden.
const PRESCINDIBLES = ['lyrics_cache_v1', 'last_generated_promo'];
const PREFIJOS_PRESCINDIBLES = ['music_cache_'];

const liberarEspacio = () => {
  try {
    const borrar: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (PRESCINDIBLES.includes(k) || PREFIJOS_PRESCINDIBLES.some(p => k.startsWith(p)))) borrar.push(k);
    }
    borrar.forEach(k => localStorage.removeItem(k));
  } catch { /* nada */ }
};

// Guarda y confirma leyendo de vuelta. Si no hay espacio libera copias prescindibles y reintenta.
// Lanza un error si de plano no se pudo, para avisar en vez de perder la rutina en silencio.
export const guardarSeguro = (clave: string, valor: string) => {
  const intentar = () => { localStorage.setItem(clave, valor); return localStorage.getItem(clave) === valor; };
  let ok = false;
  try { ok = intentar(); } catch { ok = false; }
  if (!ok) {
    liberarEspacio();
    try { ok = intentar(); } catch { ok = false; }
  }
  if (!ok) throw new Error('No se pudo guardar en este teléfono. Si estás en el navegador de Instagram o Facebook, o en modo incógnito, abre diosmasgym.com en Chrome o Safari.');
};

const escribir = (l: Rutina[]) => {
  guardarSeguro(KEY, JSON.stringify(l));
  window.dispatchEvent(new Event('dg:mis-rutinas'));
};

export const guardarMiRutina = (r: Rutina): Rutina[] => {
  const l = getMisRutinas();
  const i = l.findIndex(x => x.id === r.id);
  const next = i >= 0 ? l.map(x => (x.id === r.id ? r : x)) : [...l, r];
  escribir(next);
  return next;
};

export const borrarMiRutina = (id: string): Rutina[] => {
  const next = getMisRutinas().filter(r => r.id !== id);
  escribir(next);
  return next;
};

export const nuevoIdMia = () => `${PREFIJO_MIA}${Date.now().toString(36)}`;

// Minutos aproximados: ~40 s por serie + descansos
export const estimarMinutos = (ejs: Ejercicio[]) =>
  Math.max(5, Math.round(ejs.reduce((a, e) => a + e.series * (40 + (e.descanso || 0)), 0) / 60));

export const conMisRutinas = (data: RutinasData, mias: Rutina[]): RutinasData =>
  mias.length ? { ...data, rutinas: [...data.rutinas, ...mias.filter(m => data.partes.some(p => p.id === m.parte))] } : data;

// Todos los ejercicios del sitio, sin repetir, para elegir al armar la rutina
export const catalogoEjercicios = (data: RutinasData): (Ejercicio & { lugares: Set<string> })[] => {
  const m = new Map<string, Ejercicio & { lugares: Set<string> }>();
  for (const r of data.rutinas) {
    if (r.oculta) continue;
    for (const e of r.ejercicios) {
      const k = e.nombre.toLowerCase();
      const ya = m.get(k);
      if (ya) ya.lugares.add(r.lugar);
      else m.set(k, { ...e, lugares: new Set([r.lugar]) });
    }
  }
  return [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
};
