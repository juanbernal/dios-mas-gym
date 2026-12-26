// Más variedad de ejercicios. Se compara por "familia" (el movimiento, sin agarres ni pausas):
// en una rutina cada movimiento sale una vez y máximo 2 del mismo tipo (2 remos, 2 press);
// en un nivel una familia sale máximo 2 veces y en toda la parte y lugar máximo 4.
// Solo se queda el ejercicio que da nombre a la rutina; el primero se cambia por otro principal.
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
const norm = (nombre: string) => sinAcentos(partes(nombre).base).replace(/-/g, '').split(' ').map(w => (w.length > 3 ? w.replace(/(es|s)$/, '') : w)).join(' ');
const esEstiramiento = (e: Ejercicio) => /estiramiento|postura del|movilidad|respiraci|rodillo de espuma|colgado pasivo|enfriar|calentar/.test(sinAcentos(e.nombre));
const porTiempo = (e: Ejercicio) => /\d\s*(s|seg|min)\b/.test(sinAcentos(e.reps));
const distanciaNivel = (a: Nivel, b: Nivel) => Math.abs(NIVELES.indexOf(a) - NIVELES.indexOf(b));

// Familia de un ejercicio: el movimiento sin agarres, pesos, pausas ni aclaraciones entre paréntesis.
// "Remo invertido con pausa de 2 s", "Remo invertido agarre ancho" y "Remo invertido bajo mesa"
// son la misma familia ("remo invertido"): cuentan como repetidos aunque se llamen distinto.
const VACIAS = new Set(['con', 'en', 'a', 'de', 'del', 'al', 'el', 'la', 'las', 'los', 'una', 'un', 'y', 'o', 'sin', 'por', 'para', 'sobre', 'bajo', 'tipo']);
const MODIFICADORES = /^(agarre|ancho|abierto|cerrado|neutro|supino|supinas?|prono|pronacion|mixto|pesad[oa]s?|lastre|cargad[oa]|pausa|pausas|lent[oa]s?|fallo|explosiv[oa]s?|negativ[oa]s?|asistid[oa]s?|alternando|alterno|alternas?|isometric[oa]|sostenid[oa]|parciales|descendente|piramide|cluster|1\.5|\d+|s|seg|mano|manos|brazo|brazos|pierna|piernas|lado|dos|tres|pies|elevad[oa]s?|rectos?|estirad[oa]s?|inclinad[oa]|torso|alto|alta|muy|mas|v|w|y|t|frente|frontal|lateral)$/;
const familia = (nombre: string) => {
  const t = sinAcentos(partes(nombre).base).replace(/\([^)]*\)/g, ' ').replace(/-/g, '').replace(/[^a-z0-9. ]/g, ' ').split(' ')
    .filter(w => w && !VACIAS.has(w) && !MODIFICADORES.test(w));
  // Singular: "dominadas asistidas" y "dominada asistida" son lo mismo
  return t.slice(0, 2).map(w => (w.length > 3 ? w.replace(/(es|s)$/, '') : w)).join(' ') || sinAcentos(nombre);
};

interface Candidato { e: Ejercicio; nivel: Nivel; clave: string; fam: string; principal: boolean }
const MAX_FAM_NIVEL = 2;   // veces que una familia puede salir entre las rutinas de un mismo nivel
const MAX_FAM_LUGAR = 4;   // y entre todas las rutinas de esa parte y lugar
const MAX_FAM_RUTINA = 1;  // dentro de una rutina, cada movimiento una vez (o 3 si la rutina es de ese tema)
// y del mismo tipo: hasta 2 de los básicos (2 remos, 2 jalones, 2 press...), 1 de lo demás
const TIPOS_BASICOS = new Set(['remo', 'jalon', 'pre', 'pres', 'curl', 'sentadilla', 'lagartija', 'dominada', 'elevacion', 'extension', 'peso', 'zancada', 'plancha', 'apertura', 'fondo']);
const maxTipo = (tipo: string) => (TIPOS_BASICOS.has(tipo) ? 2 : 1);
const tipoDe = (fam: string) => fam.split(' ')[0];
// Rutinas de un aparato ("en máquinas", "con kettlebell", "con liga"): el cambio usa ese aparato
const APARATOS = ['maquina', 'polea', 'kettlebell', 'liga', 'mochila', 'sabana', 'toalla', 'mancuerna', 'barra', 'landmine', 'trap bar', 'smith', 'garrafa', 'parque', 'silla', 'puerta'];

const variarGrupo = (rutinas: Rutina[], extras: Extra[]): Map<string, Ejercicio[]> => {
  // Catálogo de la parte y lugar: cada ejercicio una vez, con el nivel más bajo en que aparece,
  // más el banco de ejercicios extra (otros aparatos y variantes)
  const catalogo = new Map<string, Candidato>();
  const usosOriginales = new Map<string, number>();
  // "Principal": un ejercicio que abre alguna rutina (peso muerto, banca, dominadas...).
  // El primer ejercicio de una rutina solo se cambia por otro principal, no por uno de aislamiento.
  const principales = new Set(rutinas.flatMap(r => r.ejercicios.slice(0, 1).map(e => norm(e.nombre))));
  for (const r of rutinas) for (const e of r.ejercicios) {
    const fam = familia(e.nombre);
    usosOriginales.set(fam, (usosOriginales.get(fam) || 0) + 1);
    const clave = norm(e.nombre);
    const ya = catalogo.get(clave);
    if (!ya || NIVELES.indexOf(r.nivel) < NIVELES.indexOf(ya.nivel)) catalogo.set(clave, { e, nivel: r.nivel, clave, fam, principal: principales.has(clave) });
  }
  for (const x of extras) {
    const clave = norm(x.e.nombre);
    if (!catalogo.has(clave)) catalogo.set(clave, { e: x.e, nivel: x.nivel, clave, fam: familia(x.e.nombre), principal: false });
  }
  // En el catálogo cada ejercicio va con su nombre limpio (sin "A1." ni "(myo-reps)")
  for (const c of catalogo.values()) c.e = { ...c.e, nombre: partes(c.e.nombre).base };

  const sumar = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) || 0) + 1);
  const famLugar = new Map<string, number>();
  const cambios = new Map<string, Ejercicio[]>();
  for (const nivel of NIVELES) {
    const delNivel = rutinas.filter(x => x.nivel === nivel);
    const clavesNivel = new Set<string>();
    const famNivel = new Map<string, number>();
    // Lo que las rutinas de este nivel ya traen se queda para ellas (no se le quita su ejercicio a otra)
    const propiosDelNivel = new Set(delNivel.flatMap(x => x.ejercicios.map(e => norm(e.nombre))));
    for (const r of delNivel) {
      const titulo = sinAcentos(r.titulo);
      const deTema = (fam: string) => titulo.includes(tipoDe(fam).replace(/s$/, ''));
      const tope = (fam: string) => (deTema(fam) ? 2 : MAX_FAM_RUTINA);
      const famEsta = new Map<string, number>();
      const tipoEsta = new Map<string, number>();
      const aparato = APARATOS.find(a => titulo.includes(a));
      const clavesEsta = new Set<string>();
      const cabe = (clave: string, fam: string) =>
        !clavesNivel.has(clave) && !clavesEsta.has(clave) &&
        (famEsta.get(fam) || 0) < tope(fam) &&
        (tipoEsta.get(tipoDe(fam)) || 0) < Math.max(maxTipo(tipoDe(fam)), tope(fam)) &&
        (famNivel.get(fam) || 0) < MAX_FAM_NIVEL &&
        (famLugar.get(fam) || 0) < MAX_FAM_LUGAR;
      const poner = (clave: string, fam: string) => { clavesNivel.add(clave); clavesEsta.add(clave); sumar(famEsta, fam); sumar(tipoEsta, tipoDe(fam)); sumar(famNivel, fam); sumar(famLugar, fam); };
      let cambio = false;
      const ejercicios = r.ejercicios.map((e, i) => {
        const clave = norm(e.nombre), fam = familia(e.nombre);
                // Solo se queda fijo el ejercicio que le da nombre a la rutina (la primera vez que sale); todo lo demás varía
        const firme = deTema(fam) && !tipoEsta.get(tipoDe(fam));
        if (firme || cabe(clave, fam)) { poner(clave, fam); return e; }
        // Bloques combinados ("Bloque 1: dominadas + remo") no sirven de reemplazo
        const opciones = [...catalogo.values()].filter(x => !propiosDelNivel.has(x.clave) && cabe(x.clave, x.fam)
          && !x.e.nombre.includes('+') && !/^bloque/i.test(x.e.nombre)
          && esEstiramiento(x.e) === esEstiramiento(e) && distanciaNivel(x.nivel, nivel) <= 1);
        const conAparato = aparato ? opciones.filter(x => x.clave.includes(aparato)) : [];
        const principales = (l: Candidato[]) => (i === 0 ? l.filter(x => x.principal) : l);
        const lista = [principales(conAparato), principales(opciones)].find(l => l.length) || [];
        const c = lista.sort((a, b) =>
            Number(a.e.musculo !== e.musculo) - Number(b.e.musculo !== e.musculo) ||
            Number(porTiempo(a.e) !== porTiempo(e)) - Number(porTiempo(b.e) !== porTiempo(e)) ||
            (famLugar.get(a.fam) || 0) + (usosOriginales.get(a.fam) || 0) - (famLugar.get(b.fam) || 0) - (usosOriginales.get(b.fam) || 0) ||
            distanciaNivel(a.nivel, nivel) - distanciaNivel(b.nivel, nivel) ||
            a.clave.localeCompare(b.clave))[0];
        if (!c) { poner(clave, fam); return e; }
        poner(c.clave, c.fam);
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

export const familiaDe = familia;

// Las rutinas de pierna también trabajan glúteo: si una no trae ningún ejercicio de glúteo,
// uno de cuádriceps (no el primero) se cambia por uno de glúteo del mismo lugar y nivel cercano,
// tomado de las rutinas de glúteo y del banco extra, sin repetirlo entre rutinas de pierna del mismo nivel.
const esDeGluteo = (e: Ejercicio) =>
  /^glute/.test(sinAcentos(e.musculo || '')) || /hip thrust|puente|patada|abduc|pull-through|pull through|frog|almeja|sumo/.test(sinAcentos(e.nombre));
const esDeCuadriceps = (e: Ejercicio) => /^cuadriceps$|^cuadriceps \(/.test(sinAcentos(e.musculo || '')) || sinAcentos(e.musculo || '') === 'cuadriceps';

const conGluteoEnPierna = (rutinas: Rutina[], deGluteo: Rutina[], extras: Extra[]): Map<string, Ejercicio[]> => {
  const banco = new Map<string, Candidato>();
  for (const r of deGluteo) r.ejercicios.forEach((e, i) => {
    const clave = norm(e.nombre);
    if (esDeGluteo(e) && !esEstiramiento(e) && !banco.has(clave)) banco.set(clave, { e: { ...e, nombre: partes(e.nombre).base }, nivel: r.nivel, clave, fam: familia(e.nombre), principal: i < 2 });
  });
  for (const x of extras) { const clave = norm(x.e.nombre); if (!banco.has(clave)) banco.set(clave, { e: x.e, nivel: x.nivel, clave, fam: familia(x.e.nombre), principal: false }); }
  const cambios = new Map<string, Ejercicio[]>();
  const usadas = new Map<string, Set<string>>();   // familias de glúteo ya puestas en pierna, por nivel
  for (const r of rutinas) {
    const u = usadas.get(r.nivel) || usadas.set(r.nivel, new Set()).get(r.nivel)!;
    r.ejercicios.filter(esDeGluteo).forEach(e => u.add(familia(e.nombre)));
  }
  for (const r of rutinas) {
    if (r.ejercicios.some(esDeGluteo)) continue;
    const enEsta = new Set(r.ejercicios.map(e => familia(e.nombre)));
    // El último de cuádriceps que no sea el primero; si no hay, el último que no sea estiramiento
    let i = -1;
    r.ejercicios.forEach((e, j) => { if (j > 0 && esDeCuadriceps(e)) i = j; });
    if (i < 0) r.ejercicios.forEach((e, j) => { if (j > 0 && !esEstiramiento(e)) i = j; });
    if (i < 0) continue;
    const u = usadas.get(r.nivel)!;
    const e = r.ejercicios[i];
    const c = [...banco.values()]
      .filter(x => !enEsta.has(x.fam) && distanciaNivel(x.nivel, r.nivel) <= 1)
      .sort((a, b) => Number(u.has(a.fam)) - Number(u.has(b.fam)) ||
        Number(porTiempo(a.e) !== porTiempo(e)) - Number(porTiempo(b.e) !== porTiempo(e)) ||
        distanciaNivel(a.nivel, r.nivel) - distanciaNivel(b.nivel, r.nivel) || a.clave.localeCompare(b.clave))[0];
    if (!c) continue;
    u.add(c.fam);
    const { pre, suf } = partes(e.nombre);
    const ejercicios = [...r.ejercicios];
    ejercicios[i] = { ...c.e, nombre: `${pre}${c.e.nombre}${suf}`, series: e.series, descanso: e.descanso, reps: porTiempo(c.e) === porTiempo(e) ? e.reps : c.e.reps };
    cambios.set(r.id, ejercicios);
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
  const ya = (r: Rutina): Rutina => (cambios.has(r.id) ? { ...r, ejercicios: cambios.get(r.id)! } : r);
  for (const lugar of ['casa', 'gym'] as Lugar[]) {
    const pierna = (grupos.get(`piernas|${lugar}`) || []).map(ya);
    const gluteo = (grupos.get(`gluteo|${lugar}`) || []).map(ya);
    for (const [id, ejs] of conGluteoEnPierna(pierna, gluteo, extrasDe('gluteo', lugar))) cambios.set(id, ejs);
  }
  if (!cambios.size) return data;
  return { ...data, rutinas: data.rutinas.map(ya) };
};
