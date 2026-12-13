// Reto de 30 días "Fe + Gym": cada día una rutina, un versículo y una canción.
// El avance vive solo en el teléfono (localStorage), igual que el historial de rutinas.
import { Lugar } from '../data/rutinas';
import { Entreno, hoyLocal } from './rutinaService';

export const RETO_DIAS = 30;
const KEY = 'dmg_reto30_v1';

// Plan de 4 semanas: 6 días de entreno y 1 de descanso; los días 29 y 30 cierran fuerte.
// 'descanso' es un día de oración y estiramiento ligero.
export const PLAN: string[] = [
  'pecho', 'espalda', 'piernas', 'cardio', 'hombros', 'abdomen', 'descanso',
  'brazos', 'gluteo', 'completo', 'movilidad', 'pecho', 'espalda', 'descanso',
  'piernas', 'hombros', 'cardio', 'abdomen', 'brazos', 'completo', 'descanso',
  'espalda', 'pecho', 'gluteo', 'movilidad', 'piernas', 'cardio', 'descanso',
  'abdomen', 'completo',
];

// Versículos (RVR1960), uno por día
export const VERSICULOS: { texto: string; cita: string }[] = [
  { texto: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.', cita: 'Josué 1:9' },
  { texto: 'Todo lo puedo en Cristo que me fortalece.', cita: 'Filipenses 4:13' },
  { texto: 'Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán.', cita: 'Isaías 40:31' },
  { texto: 'Sino que golpeo mi cuerpo, y lo pongo en servidumbre.', cita: '1 Corintios 9:27' },
  { texto: 'Porque el ejercicio corporal para poco es provechoso, pero la piedad para todo aprovecha.', cita: '1 Timoteo 4:8' },
  { texto: 'Dios es el que me ciñe de poder, y quien hace perfecto mi camino.', cita: 'Salmos 18:32' },
  { texto: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.', cita: 'Mateo 11:28' },
  { texto: '¿O ignoráis que vuestro cuerpo es templo del Espíritu Santo, el cual está en vosotros, el cual tenéis de Dios, y que no sois vuestros?', cita: '1 Corintios 6:19' },
  { texto: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.', cita: 'Isaías 41:10' },
  { texto: 'Despojémonos de todo peso y del pecado que nos asedia, y corramos con paciencia la carrera que tenemos por delante.', cita: 'Hebreos 12:1' },
  { texto: 'No nos cansemos, pues, de hacer bien; porque a su tiempo segaremos, si no desmayamos.', cita: 'Gálatas 6:9' },
  { texto: 'Jehová es mi luz y mi salvación; ¿de quién temeré? Jehová es la fortaleza de mi vida; ¿de quién he de atemorizarme?', cita: 'Salmos 27:1' },
  { texto: 'No os entristezcáis, porque el gozo de Jehová es vuestra fuerza.', cita: 'Nehemías 8:10' },
  { texto: 'Estad quietos, y conoced que yo soy Dios.', cita: 'Salmos 46:10' },
  { texto: 'Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.', cita: '2 Timoteo 1:7' },
  { texto: 'Si fueres flojo en el día de trabajo, tu fuerza será reducida.', cita: 'Proverbios 24:10' },
  { texto: 'Por lo demás, hermanos míos, fortaleceos en el Señor, y en el poder de su fuerza.', cita: 'Efesios 6:10' },
  { texto: 'Bástate mi gracia; porque mi poder se perfecciona en la debilidad.', cita: '2 Corintios 12:9' },
  { texto: 'Y todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres.', cita: 'Colosenses 3:23' },
  { texto: 'Que presentéis vuestros cuerpos en sacrificio vivo, santo, agradable a Dios, que es vuestro culto racional.', cita: 'Romanos 12:1' },
  { texto: 'Jehová es mi pastor; nada me faltará. En lugares de delicados pastos me hará descansar.', cita: 'Salmos 23:1-2' },
  { texto: 'Es verdad que ninguna disciplina al presente parece ser causa de gozo, sino de tristeza; pero después da fruto apacible de justicia a los que en ella han sido ejercitados.', cita: 'Hebreos 12:11' },
  { texto: 'Bendito sea Jehová, mi roca, quien adiestra mis manos para la batalla, y mis dedos para la guerra.', cita: 'Salmos 144:1' },
  { texto: 'Esforzaos y cobrad ánimo; no temáis, ni tengáis miedo de ellos, porque Jehová tu Dios es el que va contigo; no te dejará, ni te desamparará.', cita: 'Deuteronomio 31:6' },
  { texto: 'Prosigo a la meta, al premio del supremo llamamiento de Dios en Cristo Jesús.', cita: 'Filipenses 3:14' },
  { texto: 'Jehová es mi fortaleza y mi escudo; en él confió mi corazón, y fui ayudado.', cita: 'Salmos 28:7' },
  { texto: 'Él da esfuerzo al cansado, y multiplica las fuerzas al que no tiene ningunas.', cita: 'Isaías 40:29' },
  { texto: 'Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.', cita: 'Lamentaciones 3:22-23' },
  { texto: 'Velad, estad firmes en la fe; portaos varonilmente, y esforzaos.', cita: '1 Corintios 16:13' },
  { texto: 'He peleado la buena batalla, he acabado la carrera, he guardado la fe.', cita: '2 Timoteo 4:7' },
];

export interface RetoEstado {
  inicio: string;      // YYYY-MM-DD local del día 1
  lugar: Lugar;
  hechos: number[];    // días cumplidos (1..30)
}

export const getReto = (): RetoEstado | null => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (r && typeof r.inicio === 'string' && Array.isArray(r.hechos)) return { ...r, lugar: r.lugar === 'gym' ? 'gym' : 'casa' };
  } catch { /* nada */ }
  return null;
};

export const guardarReto = (r: RetoEstado | null) => {
  try {
    if (r) localStorage.setItem(KEY, JSON.stringify(r));
    else localStorage.removeItem(KEY);
  } catch { /* modo privado */ }
};

const aFecha = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

// Fecha (YYYY-MM-DD) que le toca a un día del reto
export const fechaDelDia = (r: RetoEstado, dia: number) => {
  const d = aFecha(r.inicio);
  return hoyLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + dia - 1));
};

// Qué día del reto es hoy (1..30); más de 30 cuando ya pasó el plazo
export const diaDeHoy = (r: RetoEstado, hoy = new Date()) => {
  const a = aFecha(r.inicio);
  const b = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.floor((b.getTime() - a.getTime()) / 86400000) + 1;
};

// Días seguidos cumplidos que terminan hoy (o ayer, si hoy aún no se cumple)
export const rachaReto = (r: RetoEstado) => {
  const hoy = Math.min(diaDeHoy(r), RETO_DIAS);
  const hechos = new Set(r.hechos);
  let d = hechos.has(hoy) ? hoy : hoy - 1;
  let n = 0;
  while (d >= 1 && hechos.has(d)) { n++; d--; }
  return n;
};

// Si hoy ya se terminó en /rutinas una rutina de la parte que toca, el día se marca solo
export const sincronizarConHistorial = (r: RetoEstado, hist: Entreno[]): RetoEstado => {
  const hoy = diaDeHoy(r);
  if (hoy < 1 || hoy > RETO_DIAS || r.hechos.includes(hoy)) return r;
  const parte = PLAN[hoy - 1];
  const fecha = fechaDelDia(r, hoy);
  if (hist.some(e => e.fecha === fecha && e.parte === parte)) {
    return { ...r, hechos: [...r.hechos, hoy].sort((a, b) => a - b) };
  }
  return r;
};
