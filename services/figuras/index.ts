import { Cable, Carga, Patron, Pose, dibujar, eq } from './motor';
import { PATRONES, rel } from './patrones';
import { PATRONES_EXTRA } from './patronesExtra';
import { COMBINADOS, REGLAS, Regla } from './reglas';

export const MOVIMIENTOS: Record<string, Patron> = { ...PATRONES, ...PATRONES_EXTRA };

// "A1. ", "3: ", "Minuto 2: "... son de la rutina, no del ejercicio
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
  .replace(/^(?:[a-d]\d?\.|\d+:|(?:minuto|tabata|estacion|parada|circuito|escalera|round|cancion)\b[^:]*:)\s*/, '')
  .replace(/\s*\((?:myo-reps|final|enfriar|calentar|serie descendente|triple descendente|descendente|pre-agotamiento|volumen|sprint)\)$/, '');

// La carga que se ve en las manos: lo que dice el nombre manda sobre lo del movimiento
const cargaDelNombre = (n: string): Carga | 'nada' | undefined => {
  if (/al aire|sin peso|sin salto/.test(n)) return 'nada';
  if (/mochila/.test(n)) return 'mochila';
  if (/garrafa/.test(n)) return 'garrafa';
  if (/botella/.test(n)) return 'botella';
  if (/kettlebell|goblet/.test(n)) return 'kb';
  if (/disco|lastre|con peso|chaleco/.test(n)) return 'disco';
  if (/mancuerna/.test(n)) return 'mancuerna';
  if (/barra|smith|landmine|pendlay|rack pull|remo en t|hack/.test(n)) return 'barra';
  return undefined;
};

const reglaDe = (n: string): Regla | undefined => REGLAS.find(([re, , , tambien]) => re.test(n) && (!tambien || tambien.test(n)));

export const patronDe = (nombre: string): string | null => reglaDe(norm(nombre))?.[1] ?? null;

// Ejercicios que se muestran: casi siempre uno; en una superserie, uno por cada movimiento
const partesDe = (nombre: string): string[] => {
  const n = norm(nombre);
  return COMBINADOS.find(([re]) => re.test(n))?.[1] ?? [n];
};

// Ajusta el equipo de un movimiento a lo que dice el nombre: liga, polea o barra en los hombros
const vestir = (n: string, base: Patron, fija?: Carga | 'nada'): { pat: Patron; carga: Carga | null } => {
  let pat = base;
  const liga = /\bligas?\b|\bbanda( |$)(?!lateral)/.test(n);
  if (liga && pat.cables?.length) pat = { ...pat, cables: pat.cables.map(c => ({ ...c, liga: !c.vara })) };
  if (!pat.carga) return { pat, carga: null };
  const enManos = pat.carga.at === 'manos' || pat.carga.at === 'm';
  if (enManos && !pat.cables?.length && (liga || /\bpolea\b/.test(n))) {
    // La liga se pisa; la polea baja queda al frente (o a un lado si la figura esta de frente)
    const cables: Cable[] = liga ? [{ desde: 'pN', at: 'mN', liga: true }, { desde: 'pF', at: 'mF', liga: true }] : [{ desde: [pat.fr ? 176 : 160, 124], at: 'm' }];
    return { pat: { ...pat, cables, est: liga ? pat.est : eq.columna(pat.fr ? 176 : 160, 124) }, carga: null };
  }
  const delNombre = fija ?? cargaDelNombre(n);
  const carga = liga || delNombre === 'nada' ? null : delNombre ?? pat.carga.def;
  if (carga === 'barra' && pat.sinBarra) return { pat, carga: null };
  if (carga === 'barra' && pat.barraHombros) {
    const k = pat.k.map((p): Pose => ({ ...p, an: rel('h', -4, 2, 1), af: rel('h', -6, 2, 1) }));
    return { pat: { ...pat, k, carga: { at: 'h', def: 'barra', dx: -2, dy: -6 } }, carga };
  }
  return { pat, carga };
};

const svgDe = (n: string, animado: boolean): string | null => {
  const regla = reglaDe(norm(n));
  const base = regla && MOVIMIENTOS[regla[1]];
  if (!base) return null;
  const { pat, carga } = vestir(norm(n), base, regla[2]);
  return dibujar(pat, carga, animado);
};

// Varios ejercicios en un solo dibujo: cada uno sale unos segundos, con su numero abajo.
// Sin animacion se ponen en cuadricula.
const SEGUNDOS = 5;
const combinar = (svgs: string[], animado: boolean): string => {
  const n = svgs.length;
  const dentro = svgs.map((svg, i) => {
    if (!animado) {
      const col = n > 2 ? 2 : n, w = 200 / col, h = 150 / Math.ceil(n / col);
      return svg.replace('<svg ', `<svg x="${(i % col) * w}" y="${Math.floor(i / col) * h}" width="${w}" height="${h}" `);
    }
    const valores = svgs.map((_, j) => (j === i ? 'inline' : 'none'));
    const puntos = svgs.map((_, j) => `<circle cx="${100 + (j - (n - 1) / 2) * 11}" cy="143" r="${j === i ? 4 : 2.8}" fill="${j === i ? '#ff9a3c' : '#4c6a8c'}"/>`).join('');
    return `<g display="${i ? 'none' : 'inline'}"><animate attributeName="display" dur="${n * SEGUNDOS}s" repeatCount="indefinite" calcMode="discrete" values="${valores.join(';')}"/>${svg}${puntos}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" role="img">${dentro}</svg>`;
};

const cache = new Map<string, string | null>();

// SVG del ejercicio (o null si no hay figura para ese nombre)
export function figuraSVG(nombre: string, animado = true, tip = ''): string | null {
  // "Bicicleta" a secas es el abdominal si el consejo habla del codo; si no, la bicicleta fija
  const real = norm(nombre) === 'bicicleta' && !/codo/i.test(tip) ? 'bicicleta estatica' : nombre;
  const key = `${animado ? 1 : 0}|${real}`;
  if (cache.has(key)) return cache.get(key)!;
  const svgs = partesDe(real).map(p => svgDe(p, animado)).filter((x): x is string => !!x);
  const svg = !svgs.length ? null : svgs.length === 1 ? svgs[0] : combinar(svgs, animado);
  cache.set(key, svg);
  return svg;
}
