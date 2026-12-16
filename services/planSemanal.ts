// "Mi plan semanal": una lista de rutinas que se van turnando, una por semana.
// La semana cambia cada lunes y el sitio dice cuál toca. Se guarda en el teléfono.
import { Rutina } from '../data/rutinas';
import { guardarSeguro } from './misRutinas';

const KEY = 'dg_plan_semanal';
const DIA = 86400000;

export interface PlanSemanal {
  ids: string[];      // rutinas en el orden en que se turnan
  inicio: string;     // lunes (AAAA-MM-DD) de la semana en que toca la primera
}

const pad = (n: number) => String(n).padStart(2, '0');
const fechaLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Lunes de la semana de esa fecha, a medianoche local
const lunesDe = (d: Date) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};
const deFecha = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const semanasDesde = (inicio: string, hoy = new Date()) =>
  Math.round((lunesDe(hoy).getTime() - lunesDe(deFecha(inicio)).getTime()) / (7 * DIA));

export const getPlan = (): PlanSemanal => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (p && Array.isArray(p.ids) && typeof p.inicio === 'string') return { ids: p.ids.filter((x: any) => typeof x === 'string'), inicio: p.inicio };
  } catch { /* nada */ }
  return { ids: [], inicio: fechaLocal(lunesDe(new Date())) };
};

export const guardarPlan = (p: PlanSemanal): PlanSemanal => {
  guardarSeguro(KEY, JSON.stringify(p));
  return p;
};

// Cambia el inicio para que la rutina en esa posición sea la de esta semana
export const conTurnoActual = (ids: string[], indice: number): PlanSemanal => {
  const lunes = lunesDe(new Date());
  lunes.setDate(lunes.getDate() - 7 * Math.max(0, indice));
  return { ids, inicio: fechaLocal(lunes) };
};

export interface Turno {
  rutina: Rutina;
  indice: number;     // posición en el plan (desde 0)
  total: number;
  siguiente?: Rutina;
  diasParaCambio: number;
}

// Las rutinas del plan que todavía existen, en orden
export const rutinasDelPlan = (plan: PlanSemanal, todas: Rutina[]): Rutina[] =>
  plan.ids.map(id => todas.find(r => r.id === id && !r.oculta)).filter((r): r is Rutina => !!r);

export const turnoDeEstaSemana = (plan: PlanSemanal, todas: Rutina[], hoy = new Date()): Turno | null => {
  // Si alguna rutina se borró, el turno se calcula sobre la posición original para no saltarse semanas
  const enPlan = plan.ids.map(id => todas.find(r => r.id === id && !r.oculta));
  const total = enPlan.length;
  if (!total || !enPlan.some(Boolean)) return null;
  const n = semanasDesde(plan.inicio, hoy);
  let i = ((n % total) + total) % total;
  for (let k = 0; k < total && !enPlan[i]; k++) i = (i + 1) % total;
  let j = (i + 1) % total;
  for (let k = 0; k < total && !enPlan[j]; k++) j = (j + 1) % total;
  const vivas = enPlan.filter(Boolean).length;
  const proximoLunes = lunesDe(hoy).getTime() + 7 * DIA;
  const hoy0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime();
  return {
    rutina: enPlan[i] as Rutina,
    indice: enPlan.slice(0, i).filter(Boolean).length,
    total: vivas,
    siguiente: vivas > 1 ? (enPlan[j] as Rutina) : undefined,
    diasParaCambio: Math.round((proximoLunes - hoy0) / DIA),
  };
};
