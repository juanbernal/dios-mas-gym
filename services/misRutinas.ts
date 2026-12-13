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

const escribir = (l: Rutina[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* sin almacenamiento */ }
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
