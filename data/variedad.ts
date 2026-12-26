// Más variedad de ejercicios: dentro de un mismo nivel (por ejemplo, Pecho · Casa · Principiante)
// un ejercicio no se repite de una rutina a otra, y en toda la parte y lugar sale máximo 2 veces.
// El repetido se cambia por otro de la misma parte y lugar (de las rutinas o del banco de
// data/ejerciciosExtra.ts, con más aparatos), del mismo tipo (estiramiento o no, por tiempo o
// por repeticiones), de un nivel cercano y, si se puede, del mismo músculo. Siempre da el mismo resultado,
// así que los pesos que anotas por ejercicio no se mezclan.
import { Ejercicio, Lugar, NIVELES, Nivel, Rutina, RutinasData } from './rutinas';
import { Extra, extrasDe } from './ejerciciosExtra';

const sinAcentos = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
// "A1. " o "3: " al inicio (superseries, circuitos) y "(myo-reps)", "(final)"... al final son parte
// del formato de la rutina: se conservan al cambiar el ejercicio y no cuentan para comparar
const PREFIJO = /^([A-Z]\d?\.\s+|\d+:\s+)/;
const TECNICA = /\s*\((myo-reps|final|enfriar|calentar|serie descendente|triple descendente|pre-agotamiento|maxima tension|volumen|negativas|sprint|cardio)\)\s*$/;
const partes = (nombre: string) => {
  const pre = nombre.match(PREFIJO)?.[0] || '';
  const resto = nombre.slice(pre.length);
  const suf = sinAcentos(resto).match(TECNICA) ? resto.match(/\s*\([^)]*\)\s*$/)?.[0] || '' : '';
  return { pre, base: resto.slice(0, resto.length - suf.length), suf };
};
const norm = (nombre: string) => sinAcentos(partes(nombre).base);
const esEstiramiento = (e: Ejercicio) => /estiramiento|postura del|movilidad|respiraci|rodillo de espuma|colgado pasivo|enfriar|calentar/.test(sinAcentos(e.nombre));
const porTiempo = (e: Ejercicio) => /\d\s*(s|seg|min)\b/.test(sinAcentos(e.reps));
const distanciaNivel = (a: Nivel, b: Nivel) => Math.abs(NIVELES.indexOf(a) - NIVELES.indexOf(b));

interface Candidato { e: Ejercicio; nivel: Nivel; clave: string }
const MAX_POR_LUGAR = 2;   // veces que un ejercicio puede salir entre todas las rutinas de esa parte y lugar

const variarGrupo = (rutinas: Rutina[], extras: Extra[]): Map<string, Ejercicio[]> => {
  // Catálogo de la parte y lugar: cada ejercicio una vez, con el nivel más bajo en que aparece,
  // más el banco de ejercicios extra (otros aparatos y variantes)
  const catalogo = new Map<string, Candidato>();
  const usosOriginales = new Map<string, number>();
  for (const r of rutinas) for (const e of r.ejercicios) {
    const clave = norm(e.nombre);
    usosOriginales.set(clave, (usosOriginales.get(clave) || 0) + 1);
    const ya = catalogo.get(clave);
    if (!ya || NIVELES.indexOf(r.nivel) < NIVELES.indexOf(ya.nivel)) catalogo.set(clave, { e, nivel: r.nivel, clave });
  }
  for (const x of extras) {
    const clave = norm(x.e.nombre);
    if (!catalogo.has(clave)) catalogo.set(clave, { e: x.e, nivel: x.nivel, clave });
  }
  // En el catálogo cada ejercicio va con su nombre limpio (sin "A1." ni "(myo-reps)")
  for (const c of catalogo.values()) c.e = { ...c.e, nombre: partes(c.e.nombre).base };

  const asignados = new Map<string, number>();   // veces que ya quedó puesto cada ejercicio
  const cambios = new Map<string, Ejercicio[]>();
  for (const nivel of NIVELES) {
    const usados = new Set<string>();             // ya puestos en este nivel
    // Lo que las rutinas de este nivel ya traen se queda para ellas (no se le quita su ejercicio a otra)
    const propiosDelNivel = new Set(rutinas.filter(x => x.nivel === nivel).flatMap(x => x.ejercicios.map(e => norm(e.nombre))));
    for (const r of rutinas.filter(x => x.nivel === nivel)) {
      const enEsta = new Set(r.ejercicios.map(e => norm(e.nombre)));
      let cambio = false;
      const ejercicios = r.ejercicios.map(e => {
        const clave = norm(e.nombre);
        const poner = (c: string) => { usados.add(c); enEsta.add(c); asignados.set(c, (asignados.get(c) || 0) + 1); };
        if (!usados.has(clave) && (asignados.get(clave) || 0) < MAX_POR_LUGAR) { poner(clave); return e; }
        const c = [...catalogo.values()]
          .filter(x => !usados.has(x.clave) && !enEsta.has(x.clave) && !propiosDelNivel.has(x.clave) && (asignados.get(x.clave) || 0) < MAX_POR_LUGAR
            && esEstiramiento(x.e) === esEstiramiento(e) && distanciaNivel(x.nivel, nivel) <= 1)
          .sort((a, b) =>
            Number(porTiempo(a.e) !== porTiempo(e)) - Number(porTiempo(b.e) !== porTiempo(e)) ||
            (asignados.get(a.clave) || 0) + (usosOriginales.get(a.clave) || 0) - (asignados.get(b.clave) || 0) - (usosOriginales.get(b.clave) || 0) ||
            distanciaNivel(a.nivel, nivel) - distanciaNivel(b.nivel, nivel) ||
            Number(a.e.musculo !== e.musculo) - Number(b.e.musculo !== e.musculo) ||
            a.clave.localeCompare(b.clave))[0];
        if (!c) { poner(clave); return e; }
        poner(c.clave);
        cambio = true;
        // Se queda con las series y el descanso de la rutina; las repeticiones también si es del mismo tipo
        const { pre, suf } = partes(e.nombre);
        return { ...c.e, nombre: `${pre}${c.e.nombre}${suf}`, series: e.series, descanso: e.descanso, reps: porTiempo(c.e) === porTiempo(e) ? e.reps : c.e.reps };
      });
      if (cambio) cambios.set(r.id, ejercicios);
    }
  }
  return cambios;
};

export const conVariedad = (data: RutinasData): RutinasData => {
  const grupos = new Map<string, Rutina[]>();
  for (const r of data.rutinas) {
    if (r.oculta || r.id.startsWith('mia-')) continue;
    const k = `${r.parte}|${r.lugar}`;
    (grupos.get(k) || grupos.set(k, []).get(k)!).push(r);
  }
  const cambios = new Map<string, Ejercicio[]>();
  for (const [k, l] of grupos) { const [parte, lugar] = k.split('|'); for (const [id, ejs] of variarGrupo(l, extrasDe(parte, lugar as Lugar))) cambios.set(id, ejs); }
  if (!cambios.size) return data;
  return { ...data, rutinas: data.rutinas.map(r => (cambios.has(r.id) ? { ...r, ejercicios: cambios.get(r.id)! } : r)) };
};
