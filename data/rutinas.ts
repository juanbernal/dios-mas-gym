// Rutinas Fe + Gym: por parte del cuerpo, en casa (sin equipo o con lo que hay en casa) y en el gym,
// en tres niveles. Esta es la PLANTILLA: el admin la edita desde /admin/rutinas y lo que guarda
// vive en Vercel Blob; mientras no haya nada guardado se usa esto tal cual.

import { RUTINAS_V4 } from './rutinasV4';
import { RUTINAS_V5 } from './rutinasV5';
import { RUTINAS_V6 } from './rutinasV6';

export type Lugar = 'casa' | 'gym';
export type Nivel = 'Principiante' | 'Intermedio' | 'Avanzado';
export const NIVELES: Nivel[] = ['Principiante', 'Intermedio', 'Avanzado'];

export interface Ejercicio {
  nombre: string;
  series: number;
  reps: string;       // "12", "10-12", "30 s", "Al fallo"
  descanso: number;   // segundos
  tip: string;
  musculo?: string;
  imagen?: string;    // foto o GIF de la tecnica
  video?: string;     // enlace de YouTube
}

export interface Rutina {
  id: string;
  parte: string;      // id de ParteCuerpo
  lugar: Lugar;
  nivel: Nivel;
  titulo: string;
  minutos: number;
  objetivo?: string;
  descripcion?: string;
  imagen?: string;
  calentamiento?: string[];
  ejercicios: Ejercicio[];
  destacada?: boolean; // la que se abre primero para esa parte y lugar
  oculta?: boolean;
}

export interface ParteCuerpo {
  id: string;
  nombre: string;
  icono: string;      // Font Awesome
  frase: string;
  versiculo: { texto: string; cita: string };
  imagen?: string;
  zonas?: Musculo[];  // musculos que se pintan en el mapa del cuerpo
}

export interface RutinasData {
  partes: ParteCuerpo[];
  rutinas: Rutina[];
  updatedAt?: number;
  plantilla?: number; // version de la plantilla con la que se guardo
}

// Musculos del mapa del cuerpo
export const MUSCULOS = {
  pecho: 'Pecho',
  hombros: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebrazos: 'Antebrazos',
  abdomen: 'Abdomen',
  oblicuos: 'Oblicuos',
  trapecio: 'Trapecio',
  dorsales: 'Dorsales',
  'espalda-baja': 'Espalda baja',
  gluteos: 'Glúteos',
  cuadriceps: 'Cuádriceps',
  femorales: 'Femorales',
  pantorrillas: 'Pantorrillas',
} as const;
export type Musculo = keyof typeof MUSCULOS;
const TODOS = Object.keys(MUSCULOS) as Musculo[];

const ZONAS_POR_PARTE: Record<string, Musculo[]> = {
  pecho: ['pecho'],
  espalda: ['dorsales', 'trapecio', 'espalda-baja'],
  piernas: ['cuadriceps', 'femorales', 'pantorrillas'],
  gluteo: ['gluteos'],
  hombros: ['hombros'],
  brazos: ['biceps', 'triceps', 'antebrazos'],
  abdomen: ['abdomen', 'oblicuos'],
  completo: TODOS,
  cardio: ['cuadriceps', 'femorales', 'pantorrillas', 'gluteos'],
  movilidad: TODOS,
};

export const zonasDeParte = (p: ParteCuerpo): Musculo[] => p.zonas ?? ZONAS_POR_PARTE[p.id] ?? [];

// Al tocar un musculo se abre la parte mas especifica que lo trabaja
export const parteDeMusculo = (partes: ParteCuerpo[], m: Musculo): ParteCuerpo | undefined =>
  partes
    .filter(p => zonasDeParte(p).includes(m))
    .sort((a, b) => zonasDeParte(a).length - zonasDeParte(b).length)[0];

export const OBJETIVOS = ['Fuerza', 'Hipertrofia', 'Resistencia', 'Quemar grasa', 'Movilidad', 'Técnica'];

export const ICONOS_PARTE = [
  'fa-shield-halved', 'fa-person-hiking', 'fa-person-running', 'fa-person-walking', 'fa-hands-holding',
  'fa-hand-fist', 'fa-dumbbell', 'fa-fire', 'fa-fire-flame-curved', 'fa-heart-pulse', 'fa-spa',
  'fa-person-praying', 'fa-bolt', 'fa-weight-hanging', 'fa-crown', 'fa-stopwatch', 'fa-trophy', 'fa-cross',
];

export const CALENTAMIENTO_GENERAL = [
  '2 min de trote suave o saltos en el lugar',
  '10 círculos de brazos hacia adelante y hacia atrás',
  '10 sentadillas al aire lentas',
  '10 rotaciones de cadera por lado',
  '1 serie ligera del primer ejercicio',
];

const e = (nombre: string, series: number, reps: string, descanso: number, tip: string, musculo?: string): Ejercicio =>
  musculo ? { nombre, series, reps, descanso, tip, musculo } : { nombre, series, reps, descanso, tip };

export const PARTES_BASE: ParteCuerpo[] = [
  {
    id: 'pecho', nombre: 'Pecho', icono: 'fa-shield-halved',
    frase: 'Un pecho fuerte para cargar la coraza de justicia.',
    versiculo: { texto: 'Estad, pues, firmes, ceñidos vuestros lomos con la verdad, y vestidos con la coraza de justicia.', cita: 'Efesios 6:14' },
  },
  {
    id: 'espalda', nombre: 'Espalda', icono: 'fa-person-hiking',
    frase: 'Espalda firme para cargar tu cruz cada día.',
    versiculo: { texto: 'Si alguno quiere venir en pos de mí, niéguese a sí mismo, tome su cruz cada día, y sígame.', cita: 'Lucas 9:23' },
  },
  {
    id: 'piernas', nombre: 'Piernas', icono: 'fa-person-running',
    frase: 'Pies firmes como de ciervo para correr la carrera.',
    versiculo: { texto: 'Jehová el Señor es mi fortaleza, el cual hace mis pies como de ciervas, y en mis alturas me hace andar.', cita: 'Habacuc 3:19' },
  },
  {
    id: 'gluteo', nombre: 'Glúteo', icono: 'fa-person-walking',
    frase: 'Fuerza desde la base: edifica sobre la roca.',
    versiculo: { texto: 'Cualquiera, pues, que me oye estas palabras, y las hace, le compararé a un hombre prudente, que edificó su casa sobre la roca.', cita: 'Mateo 7:24' },
  },
  {
    id: 'hombros', nombre: 'Hombros', icono: 'fa-hands-holding',
    frase: 'Hombros que levantan al hermano caído.',
    versiculo: { texto: 'Sobrellevad los unos las cargas de los otros, y cumplid así la ley de Cristo.', cita: 'Gálatas 6:2' },
  },
  {
    id: 'brazos', nombre: 'Brazos', icono: 'fa-hand-fist',
    frase: 'Brazos que se adiestran para la batalla.',
    versiculo: { texto: 'Quien adiestra mis manos para la batalla, para entesar con mis brazos el arco de bronce.', cita: 'Salmos 18:34' },
  },
  {
    id: 'abdomen', nombre: 'Abdomen', icono: 'fa-dumbbell',
    frase: 'Un centro firme: dominio propio por dentro y por fuera.',
    versiculo: { texto: 'Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.', cita: '2 Timoteo 1:7' },
  },
  {
    id: 'completo', nombre: 'Cuerpo completo', icono: 'fa-fire',
    frase: 'Corre la carrera con todo: de pies a cabeza.',
    versiculo: { texto: 'Corramos con paciencia la carrera que tenemos por delante, puestos los ojos en Jesús.', cita: 'Hebreos 12:1-2' },
  },
  {
    id: 'cardio', nombre: 'Cardio y HIIT', icono: 'fa-heart-pulse',
    frase: 'Pulmones y corazón listos para no rendirse.',
    versiculo: { texto: '¿No sabéis que los que corren en el estadio, todos a la verdad corren, pero uno solo se lleva el premio? Corred de tal manera que lo obtengáis.', cita: '1 Corintios 9:24' },
  },
  {
    id: 'movilidad', nombre: 'Movilidad', icono: 'fa-spa',
    frase: 'El cuerpo también necesita reposo: descansa en Él.',
    versiculo: { texto: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.', cita: 'Mateo 11:28' },
  },
];

export const RUTINAS_BASE: Rutina[] = [
  // ───────────────────────── PECHO ─────────────────────────
  {
    id: 'pecho-casa-1', parte: 'pecho', lugar: 'casa', nivel: 'Principiante', titulo: 'Primeros pasos: coraza', minutos: 20, objetivo: 'Técnica',
    descripcion: 'Aprende a hacer lagartijas bien hechas desde cero. Si no te sale una completa, aquí empiezas.',
    ejercicios: [
      e('Lagartijas inclinadas (manos en mesa)', 3, '10-12', 60, 'Mientras más alta la superficie, más fácil. Cuerpo recto de cabeza a talones.', 'Pecho'),
      e('Lagartijas de rodillas', 3, '8-12', 60, 'Rodillas en una toalla; baja hasta casi tocar el piso con el pecho.', 'Pecho'),
      e('Lagartijas negativas', 3, '5', 60, 'Baja en 4 segundos desde arriba; sube como puedas (de rodillas vale).', 'Pecho y tríceps'),
      e('Apretón de palmas isométrico', 3, '20 s', 30, 'Palmas juntas frente al pecho; empuja una contra otra con todo.', 'Pecho'),
      e('Aperturas en el piso con botellas', 3, '12', 45, 'Acostado, brazos abiertos con codos suaves; junta las botellas arriba.', 'Pecho'),
    ],
  },
  {
    id: 'pecho-casa-2', parte: 'pecho', lugar: 'casa', nivel: 'Intermedio', titulo: 'Coraza en casa', minutos: 25, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Variantes de lagartija para trabajar todo el pecho sin equipo.',
    ejercicios: [
      e('Lagartijas (flexiones)', 4, '10-15', 60, 'Cuerpo recto como tabla; baja hasta que el pecho casi toque el piso.', 'Pecho'),
      e('Lagartijas inclinadas (manos en silla o sillón)', 3, '12-15', 45, 'Trabaja la parte baja del pecho. Aprieta al subir.', 'Pecho bajo'),
      e('Lagartijas declinadas (pies en silla)', 3, '8-12', 60, 'Más difícil: enfoca la parte alta del pecho.', 'Pecho alto'),
      e('Lagartijas con manos abiertas', 3, '10-12', 45, 'Manos más anchas que los hombros; baja lento en 3 segundos.', 'Pecho'),
      e('Fondos en silla', 3, '10-12', 60, 'Silla firme contra la pared. Inclina el torso para usar más pecho.', 'Pecho y tríceps'),
    ],
  },
  {
    id: 'pecho-casa-3', parte: 'pecho', lugar: 'casa', nivel: 'Avanzado', titulo: 'Coraza de fuego', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Lagartijas de alto nivel, potencia y una mochila con peso. Para quien ya hace 25 lagartijas seguidas.',
    ejercicios: [
      e('Lagartijas arqueras', 4, '6-8 por lado', 90, 'Un brazo hace el trabajo y el otro va estirado de apoyo.', 'Pecho'),
      e('Lagartijas pliométricas (con palmada)', 4, '6-8', 90, 'Empuja explosivo; aterriza suave con codos flexionados.', 'Pecho (potencia)'),
      e('Lagartijas declinadas con pausa', 4, '10-12', 75, 'Pies en silla, pausa de 2 s abajo sin descansar en el piso.', 'Pecho alto'),
      e('Fondos entre dos sillas', 4, 'Al fallo', 90, 'Sillas firmes; baja hasta que el hombro quede a la altura del codo.', 'Pecho y tríceps'),
      e('Lagartijas con mochila cargada', 3, '10-12', 75, 'Mete libros o garrafas; abrocha la mochila al pecho para que no se mueva.', 'Pecho'),
      e('Lagartijas lentas 3-1-3', 1, 'Al fallo', 0, 'Final: 3 s bajando, 1 s de pausa, 3 s subiendo hasta no poder.', 'Pecho'),
    ],
  },
  {
    id: 'pecho-gym-1', parte: 'pecho', lugar: 'gym', nivel: 'Principiante', titulo: 'Base de pecho', minutos: 40, objetivo: 'Técnica',
    descripcion: 'Máquinas guiadas para aprender a sentir el pecho con seguridad.',
    ejercicios: [
      e('Press de pecho en máquina', 3, '10-12', 90, 'Asiento a la altura del pecho medio; no despegues la espalda.', 'Pecho'),
      e('Press inclinado en máquina Smith', 3, '10-12', 90, 'Banco a 30°; la barra baja a la parte alta del pecho.', 'Pecho alto'),
      e('Aperturas en máquina (pec deck)', 3, '12-15', 60, 'Codos ligeramente flexionados; aprieta 1 segundo al cerrar.', 'Pecho'),
      e('Cruce de poleas de abajo hacia arriba', 2, '15', 60, 'Sube las manos hasta la barbilla como si dieras un abrazo.', 'Pecho alto'),
      e('Lagartijas', 2, 'Al fallo', 60, 'Cierra con tu propio peso y técnica perfecta.', 'Pecho'),
    ],
  },
  {
    id: 'pecho-gym-2', parte: 'pecho', lugar: 'gym', nivel: 'Intermedio', titulo: 'Coraza de acero', minutos: 50, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Barra, mancuernas y poleas: el clásico día de pecho bien armado.',
    ejercicios: [
      e('Press de banca con barra', 4, '8-10', 120, 'Escápulas juntas y pies firmes. Baja la barra a la mitad del pecho.', 'Pecho'),
      e('Press inclinado con mancuernas', 4, '10-12', 90, 'Banco a 30°. Junta las mancuernas arriba sin chocarlas.', 'Pecho alto'),
      e('Aperturas en máquina (pec deck)', 3, '12-15', 60, 'Codos ligeramente flexionados; aprieta 1 segundo al cerrar.', 'Pecho'),
      e('Fondos en paralelas', 3, 'Al fallo', 90, 'Inclínate hacia adelante para cargar el pecho y no solo el tríceps.', 'Pecho bajo'),
      e('Cruce de poleas', 3, '12-15', 60, 'Cruza las manos al final para una contracción completa.', 'Pecho'),
    ],
  },
  {
    id: 'pecho-gym-3', parte: 'pecho', lugar: 'gym', nivel: 'Avanzado', titulo: 'Templo de bronce', minutos: 65, objetivo: 'Fuerza',
    descripcion: 'Fuerza pesada en banca y volumen de calidad. Deja 1-2 repeticiones en reserva excepto en la última serie.',
    calentamiento: ['5 min de remo o bicicleta', 'Rotaciones de hombro con liga o palo', '2 series de banca con la barra sola x 10', 'Series de aproximación: 50% x 8, 70% x 4, 85% x 2'],
    ejercicios: [
      e('Press de banca con barra', 5, '5', 180, 'Pesado: busca 80-85% de tu máximo. Pies clavados, glúteo en el banco.', 'Pecho'),
      e('Press inclinado con barra', 4, '6-8', 150, 'Baja controlado a la clavícula; no rebotes.', 'Pecho alto'),
      e('Press plano con mancuernas', 3, '8-10', 120, 'Más rango que la barra: baja hasta sentir el estiramiento.', 'Pecho'),
      e('Fondos con lastre', 3, '6-10', 120, 'Cinturón con disco; torso inclinado al frente.', 'Pecho bajo'),
      e('Aperturas con mancuernas', 3, '12', 75, 'Arco amplio y controlado; piensa en abrazar un árbol.', 'Pecho'),
      e('Cruce de poleas (serie descendente)', 2, '12 + 12', 60, 'Al terminar baja el peso a la mitad y sigue sin descansar.', 'Pecho'),
    ],
  },

  // ───────────────────────── ESPALDA ─────────────────────────
  {
    id: 'espalda-casa-1', parte: 'espalda', lugar: 'casa', nivel: 'Principiante', titulo: 'Primeros pasos: espalda', minutos: 20, objetivo: 'Técnica',
    descripcion: 'Despierta la espalda y corrige la postura de estar sentado todo el día.',
    ejercicios: [
      e('Superman en el piso', 3, '12', 45, 'Boca abajo, levanta brazos y piernas y sostén 2 segundos.', 'Espalda baja'),
      e('Remo con toalla en el marco de la puerta', 3, '12', 60, 'Toalla alrededor del marco, inclínate atrás y jálate hacia la puerta.', 'Dorsales'),
      e('Ángeles en el piso (Y-T-W)', 3, '8 de cada una', 45, 'Boca abajo, dibuja las letras con los brazos apretando la espalda alta.', 'Espalda alta'),
      e('Remo con mochila', 3, '12', 60, 'Torso inclinado y espalda recta; jala la mochila hacia la cadera.', 'Dorsales'),
      e('Bird-dog (perro de caza)', 3, '10 por lado', 30, 'En cuatro puntos, estira brazo y pierna contrarios sin mover la cadera.', 'Zona media'),
    ],
  },
  {
    id: 'espalda-casa-2', parte: 'espalda', lugar: 'casa', nivel: 'Intermedio', titulo: 'Carga tu cruz', minutos: 25, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Remos y trabajo de espalda alta con lo que tienes en casa.',
    ejercicios: [
      e('Remo con mochila cargada', 4, '12-15', 60, 'Mete libros o garrafas. Torso inclinado, jala hacia la cadera.', 'Dorsales'),
      e('Superman en el piso', 3, '15', 45, 'Boca abajo, levanta brazos y piernas y sostén 2 segundos.', 'Espalda baja'),
      e('Remo invertido bajo una mesa', 3, '8-12', 60, 'Mesa resistente. Cuerpo recto, jala el pecho hacia la orilla.', 'Dorsales'),
      e('Ángeles en el piso (Y-T-W)', 3, '10 de cada una', 45, 'Boca abajo, dibuja las letras con los brazos apretando la espalda alta.', 'Espalda alta'),
      e('Buenos días sin peso', 3, '15', 45, 'Manos en la nuca, espalda recta, inclínate desde la cadera.', 'Espalda baja y femoral'),
    ],
  },
  {
    id: 'espalda-casa-3', parte: 'espalda', lugar: 'casa', nivel: 'Avanzado', titulo: 'Cruz pesada', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Con barra de puerta: dominadas, remo invertido difícil y espalda alta.',
    ejercicios: [
      e('Dominadas en barra de puerta', 5, 'Al fallo (5-10)', 120, 'De brazos estirados a barbilla arriba; sin patear.', 'Dorsales'),
      e('Remo invertido con pies elevados', 4, '10-12', 90, 'Pies en una silla para cargar más peso del cuerpo.', 'Espalda media'),
      e('Remo a una mano con garrafa o mochila', 4, '12 por lado', 60, 'Apoya mano y rodilla en el sillón; jala con el codo.', 'Dorsales'),
      e('Pull-over con mochila en el piso', 3, '12-15', 60, 'Acostado, lleva la mochila de atrás de la cabeza hasta el pecho con brazos casi rectos.', 'Dorsales'),
      e('Superman con pausa', 3, '12 (3 s arriba)', 45, 'Aprieta glúteo y espalda baja arriba.', 'Espalda baja'),
      e('Colgado activo en la barra', 3, '30-45 s', 60, 'Cuelga y baja los hombros lejos de las orejas.', 'Agarre y escápulas'),
    ],
  },
  {
    id: 'espalda-gym-1', parte: 'espalda', lugar: 'gym', nivel: 'Principiante', titulo: 'Base de espalda', minutos: 40, objetivo: 'Técnica',
    descripcion: 'Poleas y máquinas para aprender a jalar con la espalda y no con los brazos.',
    ejercicios: [
      e('Jalón al pecho', 3, '10-12', 90, 'Saca el pecho, jala la barra a la clavícula y baja los codos a las costillas.', 'Dorsales'),
      e('Remo sentado en polea', 3, '10-12', 90, 'Espalda recta; lleva el agarre al ombligo y junta los omóplatos.', 'Espalda media'),
      e('Remo en máquina con apoyo de pecho', 3, '12', 60, 'El pecho no se despega del apoyo: así no haces trampa.', 'Espalda media'),
      e('Hiperextensiones', 3, '12-15', 60, 'Sube hasta quedar en línea recta, no te pases hacia atrás.', 'Espalda baja'),
      e('Face pull en polea', 2, '15', 45, 'Cuerda a la altura de la cara, abre las manos al jalar.', 'Hombro posterior'),
    ],
  },
  {
    id: 'espalda-gym-2', parte: 'espalda', lugar: 'gym', nivel: 'Intermedio', titulo: 'Espalda de guerrero', minutos: 55, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Dominadas, remos pesados y trabajo de detalle para una espalda ancha y gruesa.',
    ejercicios: [
      e('Dominadas (o jalón asistido)', 4, '6-10', 120, 'Pecho hacia la barra; baja controlado hasta estirar los brazos.', 'Dorsales'),
      e('Remo con barra', 4, '8-10', 120, 'Espalda neutra a 45°. Jala la barra hacia el ombligo.', 'Espalda media'),
      e('Jalón al pecho agarre cerrado', 3, '10-12', 90, 'Saca el pecho y lleva los codos hacia atrás y abajo.', 'Dorsales'),
      e('Remo con mancuerna a una mano', 3, '10-12 por lado', 60, 'Codo pegado al cuerpo; piensa en jalar con el codo.', 'Dorsales'),
      e('Face pull en polea', 3, '15', 60, 'Cuerda a la altura de la cara, abre las manos al jalar.', 'Hombro posterior'),
    ],
  },
  {
    id: 'espalda-gym-3', parte: 'espalda', lugar: 'gym', nivel: 'Avanzado', titulo: 'Muralla de Nehemías', minutos: 65, objetivo: 'Fuerza',
    descripcion: 'Peso muerto pesado, dominadas con lastre y remos estrictos. Reconstruye la muralla ladrillo por ladrillo.',
    calentamiento: ['5 min de remo ergómetro', '10 buenos días con barra vacía', 'Colgado en barra 30 s', 'Aproximación al peso muerto: 40% x 5, 60% x 3, 75% x 2'],
    ejercicios: [
      e('Peso muerto convencional', 5, '3-5', 180, 'Barra pegada a las espinillas; empuja el piso y bloquea con glúteo.', 'Cadena posterior'),
      e('Dominadas con lastre', 4, '5-8', 150, 'Cinturón con disco; rango completo siempre.', 'Dorsales'),
      e('Remo Pendlay', 4, '6-8', 120, 'Cada repetición parte del piso; torso paralelo al suelo.', 'Espalda media'),
      e('Remo en T', 3, '8-10', 90, 'Pecho alto; jala hacia el abdomen.', 'Espalda media'),
      e('Pull-over en polea (brazos rectos)', 3, '12-15', 60, 'Brazos casi rectos; lleva la barra a los muslos con los dorsales.', 'Dorsales'),
      e('Encogimientos con barra', 3, '10-12', 60, 'Sube hacia las orejas y pausa 1 s arriba.', 'Trapecio'),
    ],
  },

  // ───────────────────────── PIERNAS ─────────────────────────
  {
    id: 'piernas-casa-1', parte: 'piernas', lugar: 'casa', nivel: 'Principiante', titulo: 'Primeros pasos: piernas', minutos: 20, objetivo: 'Técnica',
    descripcion: 'Sentadilla bien hecha y piernas firmes, sin equipo.',
    ejercicios: [
      e('Sentadilla a la silla', 3, '12-15', 60, 'Siéntate apenas tocando la silla y levántate empujando con los talones.', 'Cuádriceps y glúteo'),
      e('Puente de glúteo', 3, '15', 45, 'Aprieta el glúteo arriba, no arquees la espalda baja.', 'Glúteo'),
      e('Zancada estática (split squat)', 3, '10 por pierna', 60, 'Pies separados como en un paso largo; sube y baja en el mismo lugar.', 'Cuádriceps'),
      e('Sentadilla isométrica en la pared', 3, '30 s', 45, 'Espalda en la pared y muslos paralelos al piso.', 'Cuádriceps'),
      e('Elevación de talones', 3, '20', 30, 'Sube lo más alto posible y baja lento.', 'Pantorrilla'),
    ],
  },
  {
    id: 'piernas-casa-2', parte: 'piernas', lugar: 'casa', nivel: 'Intermedio', titulo: 'Pies de ciervo', minutos: 30, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Trabajo unilateral y volumen para piernas fuertes sin pisar un gym.',
    ejercicios: [
      e('Sentadillas', 4, '15-20', 60, 'Pecho arriba, rodillas en línea con la punta de los pies.', 'Cuádriceps'),
      e('Zancadas alternas', 3, '12 por pierna', 60, 'Paso largo; la rodilla de atrás casi toca el piso.', 'Cuádriceps y glúteo'),
      e('Sentadilla búlgara (pie en silla)', 3, '10 por pierna', 60, 'El peso en la pierna de adelante. Baja lento.', 'Cuádriceps y glúteo'),
      e('Puente de glúteo', 4, '15-20', 45, 'Aprieta el glúteo 2 segundos arriba.', 'Glúteo'),
      e('Elevación de talones en escalón', 4, '20', 30, 'En la orilla de un escalón para más recorrido.', 'Pantorrilla'),
    ],
  },
  {
    id: 'piernas-casa-3', parte: 'piernas', lugar: 'casa', nivel: 'Avanzado', titulo: 'Monte Sion', minutos: 40, objetivo: 'Fuerza',
    descripcion: 'Pistols, nórdicos y búlgaras con peso: piernas de montaña sin máquinas.',
    ejercicios: [
      e('Sentadilla búlgara con mochila', 4, '10-12 por pierna', 90, 'Mochila al pecho o en la espalda; baja 3 s.', 'Cuádriceps y glúteo'),
      e('Sentadilla pistol asistida', 4, '5-8 por pierna', 90, 'Agárrate de una puerta y baja en una pierna lo más profundo que controles.', 'Cuádriceps'),
      e('Peso muerto rumano a una pierna', 3, '10 por pierna', 60, 'Cadera cuadrada; siente el estiramiento en la parte de atrás.', 'Femoral y glúteo'),
      e('Curl nórdico (negativas con el sofá)', 3, '5-6', 90, 'Pies atorados bajo el sofá; baja lo más lento posible y apóyate con las manos.', 'Femoral'),
      e('Sentadilla con salto', 4, '12', 60, 'Explota hacia arriba y cae suave.', 'Potencia'),
      e('Pantorrilla a una pierna en escalón', 3, '15 por pierna', 45, 'Pausa abajo, sin rebotar.', 'Pantorrilla'),
      e('Sentadilla en la pared (final)', 1, 'Al fallo', 0, 'Aguanta hasta que ya no puedas. Ora mientras aguantas.', 'Cuádriceps'),
    ],
  },
  {
    id: 'piernas-gym-1', parte: 'piernas', lugar: 'gym', nivel: 'Principiante', titulo: 'Base de piernas', minutos: 45, objetivo: 'Técnica',
    descripcion: 'Máquinas para construir fuerza y aprender el patrón de sentadilla.',
    ejercicios: [
      e('Prensa de piernas', 3, '12', 90, 'No despegues la espalda baja ni bloquees las rodillas.', 'Cuádriceps y glúteo'),
      e('Sentadilla goblet con mancuerna', 3, '10-12', 90, 'Mancuerna pegada al pecho; codos por dentro de las rodillas al bajar.', 'Cuádriceps'),
      e('Extensión de cuádriceps', 3, '12-15', 60, 'Pausa 1 s arriba apretando.', 'Cuádriceps'),
      e('Curl femoral acostado', 3, '12', 60, 'Cadera pegada al banco; baja en 3 s.', 'Femoral'),
      e('Pantorrilla en máquina', 3, '15', 45, 'Rango completo, sin rebotar.', 'Pantorrilla'),
    ],
  },
  {
    id: 'piernas-gym-2', parte: 'piernas', lugar: 'gym', nivel: 'Intermedio', titulo: 'Piernas de Gedeón', minutos: 55, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Sentadilla hack, rumano y zancadas: volumen completo para cuádriceps, femoral y glúteo.',
    ejercicios: [
      e('Sentadilla hack o en Smith', 4, '8-10', 120, 'Pies un poco al frente; baja profundo con la espalda pegada.', 'Cuádriceps'),
      e('Peso muerto rumano con mancuernas', 4, '10', 90, 'Mancuernas pegadas a las piernas; cadera atrás.', 'Femoral y glúteo'),
      e('Zancadas caminando con mancuernas', 3, '12 por pierna', 90, 'Pasos largos y torso erguido.', 'Cuádriceps y glúteo'),
      e('Extensión de cuádriceps', 3, '12-15', 60, 'Última serie: al fallo.', 'Cuádriceps'),
      e('Curl femoral sentado', 3, '12', 60, 'Controla la vuelta.', 'Femoral'),
      e('Pantorrilla de pie', 4, '12-15', 45, 'Pausa 2 s abajo estirando.', 'Pantorrilla'),
    ],
  },
  {
    id: 'piernas-gym-3', parte: 'piernas', lugar: 'gym', nivel: 'Avanzado', titulo: 'Columnas del templo', minutos: 60, objetivo: 'Fuerza',
    descripcion: 'Sentadilla pesada y básicos. Piernas como las columnas de Jaquín y Boaz.',
    calentamiento: ['5 min de bicicleta', '10 sentadillas profundas sostenidas 2 s', '10 puentes de glúteo', 'Aproximación: barra x 10, 50% x 5, 70% x 3, 85% x 1'],
    ejercicios: [
      e('Sentadilla con barra', 4, '6-8', 150, 'Respira y bloquea el abdomen antes de bajar. Baja al menos a paralelo.', 'Cuádriceps y glúteo'),
      e('Peso muerto rumano', 4, '8-10', 120, 'Barra pegada a las piernas; siente el estiramiento en femorales.', 'Femoral'),
      e('Prensa de piernas', 3, '10-12', 90, 'No despegues la espalda baja ni bloquees las rodillas.', 'Cuádriceps'),
      e('Hip thrust con barra', 3, '10-12', 90, 'Barbilla al pecho y empuja con los talones.', 'Glúteo'),
      e('Curl femoral en máquina', 3, '12', 60, 'Baja en 3 segundos.', 'Femoral'),
      e('Pantorrilla en máquina', 4, '15', 45, 'Pausa abajo y arriba, sin rebotar.', 'Pantorrilla'),
    ],
  },

  // ───────────────────────── GLÚTEO ─────────────────────────
  {
    id: 'gluteo-casa-1', parte: 'gluteo', lugar: 'casa', nivel: 'Principiante', titulo: 'Sobre la roca', minutos: 25, objetivo: 'Técnica',
    descripcion: 'Activa y fortalece el glúteo en casa, ideal para empezar.',
    ejercicios: [
      e('Puente de glúteo', 4, '15-20', 45, 'Talones cerca de la cadera; aprieta 2 s arriba.', 'Glúteo mayor'),
      e('Patada de glúteo en cuatro puntos', 3, '15 por pierna', 30, 'Rodilla a 90° y empuja el talón hacia el techo.', 'Glúteo mayor'),
      e('Almeja (clamshell) acostado de lado', 3, '20 por lado', 30, 'Pies juntos; abre la rodilla sin girar la cadera.', 'Glúteo medio'),
      e('Sentadilla sumo', 3, '15', 45, 'Pies más abiertos que los hombros y puntas hacia fuera.', 'Glúteo y aductores'),
      e('Fire hydrant (patada lateral)', 3, '15 por lado', 30, 'En cuatro puntos, abre la rodilla al lado.', 'Glúteo medio'),
    ],
  },
  {
    id: 'gluteo-casa-2', parte: 'gluteo', lugar: 'casa', nivel: 'Avanzado', titulo: 'Cimientos firmes', minutos: 35, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Hip thrust a una pierna, búlgaras con peso y tensión constante.',
    ejercicios: [
      e('Hip thrust a una pierna en el sofá', 4, '12 por pierna', 60, 'Espalda alta en el sofá; pausa arriba 2 s.', 'Glúteo mayor'),
      e('Sentadilla búlgara con mochila (torso inclinado)', 4, '10 por pierna', 75, 'Inclínate un poco al frente para cargar el glúteo.', 'Glúteo'),
      e('Peso muerto rumano a una pierna con mochila', 3, '10 por pierna', 60, 'Cadera atrás y espalda recta.', 'Glúteo y femoral'),
      e('Puente de glúteo con mochila y pausa', 3, '15 (3 s arriba)', 45, 'Mochila sobre la cadera.', 'Glúteo mayor'),
      e('Caminata lateral en media sentadilla', 3, '20 pasos', 45, 'Con liga en las rodillas si tienes; no te levantes.', 'Glúteo medio'),
      e('Frog pumps', 2, '30', 30, 'Plantas de los pies juntas, rodillas abiertas; sube rápido apretando.', 'Glúteo'),
    ],
  },
  {
    id: 'gluteo-gym-1', parte: 'gluteo', lugar: 'gym', nivel: 'Intermedio', titulo: 'Casa sobre la roca', minutos: 50, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Hip thrust, búlgaras y poleas: la rutina de glúteo que funciona.',
    ejercicios: [
      e('Hip thrust con barra', 4, '8-12', 120, 'Espinillas verticales arriba; barbilla al pecho.', 'Glúteo mayor'),
      e('Sentadilla búlgara con mancuernas', 3, '10 por pierna', 90, 'Paso largo y torso un poco inclinado.', 'Glúteo'),
      e('Peso muerto rumano con barra', 3, '8-10', 120, 'Empuja la cadera atrás hasta sentir el estiramiento.', 'Glúteo y femoral'),
      e('Patada de glúteo en polea', 3, '12-15 por pierna', 60, 'Tobillera en la polea baja; extiende la cadera sin arquear.', 'Glúteo mayor'),
      e('Abducción en máquina', 3, '15-20', 45, 'Inclínate al frente para enfocar el glúteo medio.', 'Glúteo medio'),
      e('Hiperextensión enfocada a glúteo', 3, '15', 45, 'Espalda redondeada y pies girados hacia fuera.', 'Glúteo'),
    ],
  },
  {
    id: 'gluteo-gym-2', parte: 'gluteo', lugar: 'gym', nivel: 'Avanzado', titulo: 'Roca inconmovible', minutos: 60, objetivo: 'Fuerza',
    descripcion: 'Fuerza pesada de cadera: sentadilla profunda, hip thrust y sumo.',
    ejercicios: [
      e('Sentadilla profunda con barra', 4, '6-8', 150, 'Baja por debajo de paralelo con control.', 'Glúteo y cuádriceps'),
      e('Hip thrust pesado con pausa', 4, '6-8', 120, 'Pausa 2 s arriba en cada repetición.', 'Glúteo mayor'),
      e('Peso muerto sumo', 3, '5-6', 150, 'Pies muy abiertos; empuja las rodillas hacia fuera.', 'Glúteo y aductores'),
      e('Zancada inversa en déficit', 3, '10 por pierna', 90, 'Pie de adelante sobre un disco para más rango.', 'Glúteo'),
      e('Pull-through en polea', 3, '12-15', 60, 'De espaldas a la polea; bisagra de cadera.', 'Glúteo'),
      e('Abducción en máquina', 3, '20', 45, 'Última serie con pausas de 2 s abierto.', 'Glúteo medio'),
    ],
  },

  // ───────────────────────── HOMBROS ─────────────────────────
  {
    id: 'hombros-casa-1', parte: 'hombros', lugar: 'casa', nivel: 'Principiante', titulo: 'Primeros pasos: hombros', minutos: 18, objetivo: 'Técnica',
    descripcion: 'Hombros sanos y fuertes con botellas de agua.',
    ejercicios: [
      e('Lagartija pica inclinada (manos en silla)', 3, '8-10', 60, 'Cadera arriba; baja la cabeza hacia la silla.', 'Hombro frontal'),
      e('Elevaciones laterales con botellas', 3, '12-15', 45, 'Sube hasta la altura de los hombros; meñique un poco arriba.', 'Hombro lateral'),
      e('Elevaciones frontales con botellas', 3, '12', 45, 'Sin balancearte; sube controlado.', 'Hombro frontal'),
      e('Pájaros con botellas', 3, '12-15', 45, 'Torso inclinado; abre los brazos apretando la espalda alta.', 'Hombro posterior'),
      e('Círculos de brazos', 2, '30 s', 30, 'Brazos estirados; círculos pequeños y rápidos.', 'Hombro'),
    ],
  },
  {
    id: 'hombros-casa-2', parte: 'hombros', lugar: 'casa', nivel: 'Intermedio', titulo: 'Lleva la carga', minutos: 20, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Lagartijas pica, laterales y estabilidad para hombros redondos.',
    ejercicios: [
      e('Lagartijas pica (pike push-up)', 4, '8-12', 60, 'Cadera arriba en V; baja la cabeza entre las manos.', 'Hombro frontal'),
      e('Elevaciones laterales con botellas', 3, '15', 45, 'Botellas o garrafas con agua; sube hasta la altura de los hombros.', 'Hombro lateral'),
      e('Elevaciones frontales con mochila', 3, '12', 45, 'Sin balancearte; sube controlado.', 'Hombro frontal'),
      e('Círculos de brazos', 3, '30 s cada sentido', 30, 'Brazos estirados; círculos pequeños y rápidos.', 'Hombro'),
      e('Plancha con toque de hombro', 3, '20 toques', 45, 'Cadera quieta; no te balancees.', 'Hombro y zona media'),
    ],
  },
  {
    id: 'hombros-casa-3', parte: 'hombros', lugar: 'casa', nivel: 'Avanzado', titulo: 'Hombros de Sansón', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Parada de manos, pica con pies elevados y series descendentes.',
    ejercicios: [
      e('Parada de manos contra la pared', 4, '20-40 s', 90, 'Abdomen apretado y brazos bloqueados; mira entre las manos.', 'Hombro'),
      e('Lagartijas pica con pies elevados', 4, '6-10', 90, 'Pies en silla; torso lo más vertical posible.', 'Hombro frontal'),
      e('Press de hombro con mochila de pie', 3, '10-12', 75, 'Agarra la mochila de las correas; empuja sobre la cabeza.', 'Hombro'),
      e('Laterales con garrafa (serie descendente)', 4, '15 + al fallo', 45, 'Al terminar suelta peso y sigue sin descansar.', 'Hombro lateral'),
      e('Elevación en Y boca abajo', 3, '12', 45, 'Pulgares arriba; sube los brazos en Y.', 'Hombro posterior'),
      e('Plancha con toque de hombro', 3, '30 toques', 45, 'Pies juntos para más difícil.', 'Hombro y zona media'),
    ],
  },
  {
    id: 'hombros-gym-1', parte: 'hombros', lugar: 'gym', nivel: 'Principiante', titulo: 'Base de hombros', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Máquinas y poleas para hombros sin lastimarte.',
    ejercicios: [
      e('Press de hombro en máquina', 3, '10-12', 90, 'Agarre a la altura de los hombros; no arquees la espalda.', 'Hombro frontal'),
      e('Elevaciones laterales con mancuernas', 3, '12-15', 60, 'Peso ligero, técnica perfecta.', 'Hombro lateral'),
      e('Pec deck inverso', 3, '15', 60, 'Abre los brazos apretando la espalda alta.', 'Hombro posterior'),
      e('Elevación frontal en polea', 2, '12', 45, 'Sube hasta la altura de los ojos.', 'Hombro frontal'),
      e('Face pull en polea', 2, '15', 45, 'Lleva la cuerda a la frente con codos altos.', 'Hombro posterior'),
    ],
  },
  {
    id: 'hombros-gym-2', parte: 'hombros', lugar: 'gym', nivel: 'Intermedio', titulo: 'Hombros de bronce', minutos: 45, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Press, laterales y deltoide posterior: hombros completos.',
    ejercicios: [
      e('Press militar con barra', 4, '8-10', 120, 'Abdomen y glúteo apretados para proteger la espalda baja.', 'Hombro frontal'),
      e('Elevaciones laterales con mancuernas', 4, '12-15', 60, 'Codos ligeramente doblados; sube con los codos, no con las manos.', 'Hombro lateral'),
      e('Press Arnold', 3, '10', 90, 'Gira las palmas mientras subes.', 'Hombro'),
      e('Pájaros (deltoide posterior)', 3, '15', 60, 'Torso inclinado; abre los brazos apretando la espalda alta.', 'Hombro posterior'),
      e('Encogimientos con mancuernas', 3, '12-15', 60, 'Sube los hombros hacia las orejas y pausa.', 'Trapecio'),
    ],
  },
  {
    id: 'hombros-gym-3', parte: 'hombros', lugar: 'gym', nivel: 'Avanzado', titulo: 'Hombros de acero', minutos: 55, objetivo: 'Fuerza',
    descripcion: 'Press pesado de pie y volumen alto de laterales.',
    ejercicios: [
      e('Press militar de pie con barra', 5, '5', 150, 'Glúteo apretado; mete la cabeza al pasar la barra.', 'Hombro'),
      e('Press con mancuernas sentado', 3, '8-10', 120, 'Baja hasta la altura de las orejas.', 'Hombro frontal'),
      e('Elevación lateral en polea a un brazo', 4, '12-15', 60, 'La polea cruza por detrás del cuerpo.', 'Hombro lateral'),
      e('Laterales con mancuernas (triple descendente)', 3, '10 + 10 + 10', 75, 'Tres pesos seguidos sin descansar.', 'Hombro lateral'),
      e('Remo al mentón agarre ancho', 3, '10-12', 75, 'Agarre ancho y solo hasta el pecho para cuidar el hombro.', 'Hombro y trapecio'),
      e('Face pull con rotación externa', 3, '15', 60, 'Al final, gira los puños hacia atrás como mostrando bíceps.', 'Hombro posterior'),
    ],
  },

  // ───────────────────────── BRAZOS ─────────────────────────
  {
    id: 'brazos-casa-1', parte: 'brazos', lugar: 'casa', nivel: 'Principiante', titulo: 'Primeros pasos: brazos', minutos: 15, objetivo: 'Técnica',
    descripcion: 'Bíceps y tríceps con mochila, botellas y una toalla.',
    ejercicios: [
      e('Lagartijas cerradas de rodillas', 3, '10', 60, 'Manos debajo de los hombros y codos pegados.', 'Tríceps'),
      e('Curl con mochila', 3, '12', 45, 'Codos fijos a los lados; baja lento.', 'Bíceps'),
      e('Fondos en silla con rodillas dobladas', 3, '10', 60, 'Torso vertical; baja hasta 90° de codo.', 'Tríceps'),
      e('Curl martillo con botellas', 3, '12', 45, 'Palmas mirándose entre sí.', 'Bíceps y antebrazo'),
      e('Curl isométrico con toalla', 3, '20 s', 30, 'Pisa la toalla y jala con todo a 90° de codo.', 'Bíceps'),
    ],
  },
  {
    id: 'brazos-casa-2', parte: 'brazos', lugar: 'casa', nivel: 'Intermedio', titulo: 'Manos para la batalla', minutos: 20, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Diamante, fondos y curls con lo que tienes a la mano.',
    ejercicios: [
      e('Lagartijas diamante', 4, '8-12', 60, 'Manos juntas formando un diamante; codos pegados al cuerpo.', 'Tríceps'),
      e('Curl con mochila o garrafas', 4, '12-15', 45, 'Codos fijos a los lados; baja lento.', 'Bíceps'),
      e('Fondos en silla', 3, '12-15', 60, 'Torso vertical para cargar el tríceps.', 'Tríceps'),
      e('Curl martillo con botellas', 3, '12', 45, 'Palmas mirándose entre sí.', 'Bíceps y antebrazo'),
      e('Extensión de tríceps en el piso', 3, '10', 45, 'Desde plancha sobre antebrazos, empuja hasta estirar los brazos.', 'Tríceps'),
    ],
  },
  {
    id: 'brazos-casa-3', parte: 'brazos', lugar: 'casa', nivel: 'Avanzado', titulo: 'Arco de bronce', minutos: 35, objetivo: 'Hipertrofia',
    descripcion: 'Dominadas supinas, 21s y fondos con pies elevados. Brazos para entesar el arco de bronce.',
    ejercicios: [
      e('Dominadas supinas (chin-ups)', 4, '6-10', 90, 'Palmas hacia ti; baja completamente estirado.', 'Bíceps y dorsales'),
      e('Lagartijas diamante con pausa', 4, '10-15', 60, 'Pausa 1 s abajo sin tocar el piso.', 'Tríceps'),
      e('Fondos entre sillas con pies elevados', 4, '12-15', 60, 'Pies en otra silla para más carga.', 'Tríceps'),
      e('Curl 21s con garrafa', 3, '21', 60, '7 abajo-mitad, 7 mitad-arriba y 7 completas.', 'Bíceps'),
      e('Extensión sobre la cabeza con mochila', 3, '12-15', 45, 'Codos apuntando al techo; estira bien atrás.', 'Tríceps cabeza larga'),
      e('Curl concentrado con mochila', 3, '12 por brazo', 45, 'Codo apoyado en el muslo; aprieta arriba.', 'Bíceps'),
    ],
  },
  {
    id: 'brazos-gym-1', parte: 'brazos', lugar: 'gym', nivel: 'Principiante', titulo: 'Base de brazos', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Curls y extensiones con técnica limpia.',
    ejercicios: [
      e('Curl alterno con mancuernas', 3, '10-12', 60, 'Gira la palma hacia arriba al subir.', 'Bíceps'),
      e('Jalón de tríceps en polea con barra', 3, '12', 60, 'Codos pegados; solo se mueve el antebrazo.', 'Tríceps'),
      e('Curl en máquina predicador', 3, '12', 60, 'Baja hasta casi estirar el brazo.', 'Bíceps'),
      e('Extensión de tríceps con mancuerna a dos manos', 3, '12', 60, 'Sentado, mancuerna detrás de la cabeza.', 'Tríceps'),
      e('Curl martillo', 2, '12', 45, 'Palmas mirándose entre sí.', 'Braquial'),
    ],
  },
  {
    id: 'brazos-gym-2', parte: 'brazos', lugar: 'gym', nivel: 'Intermedio', titulo: 'Brazos de guerra', minutos: 45, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Barra, mancuernas y poleas para bíceps y tríceps completos.',
    ejercicios: [
      e('Curl con barra', 4, '8-10', 90, 'Sin columpiarte; codos quietos.', 'Bíceps'),
      e('Press francés con barra Z', 4, '10', 90, 'Baja la barra a la frente con codos apuntando arriba.', 'Tríceps'),
      e('Curl inclinado con mancuernas', 3, '10-12', 60, 'Brazos colgando detrás del cuerpo para más estiramiento.', 'Bíceps'),
      e('Jalón de tríceps en polea con cuerda', 3, '12-15', 60, 'Abre la cuerda al final.', 'Tríceps'),
      e('Curl martillo', 3, '12', 60, 'Trabaja antebrazo y braquial.', 'Braquial'),
      e('Fondos en banco con peso', 3, 'Al fallo', 60, 'Disco en las piernas si ya es fácil.', 'Tríceps'),
    ],
  },
  {
    id: 'brazos-gym-3', parte: 'brazos', lugar: 'gym', nivel: 'Avanzado', titulo: 'Quebrar el arco', minutos: 50, objetivo: 'Fuerza',
    descripcion: 'Básicos pesados para brazos y superseries para terminar.',
    ejercicios: [
      e('Press de banca agarre cerrado', 4, '6-8', 120, 'Manos al ancho de hombros; codos cerca del cuerpo.', 'Tríceps'),
      e('Curl con barra recta', 4, '6-8', 90, 'Pesado y estricto, espalda en la pared si hace falta.', 'Bíceps'),
      e('Fondos con lastre en paralelas', 3, '8-10', 90, 'Torso vertical para el tríceps.', 'Tríceps'),
      e('Curl predicador con barra Z', 3, '10', 75, 'Baja controlado sin soltar la tensión.', 'Bíceps'),
      e('Extensión en polea sobre la cabeza', 3, '12', 60, 'De espaldas a la polea; estira bien.', 'Tríceps cabeza larga'),
      e('Curl bayesiano en polea', 3, '12', 60, 'De espaldas a la polea baja, brazo atrás del cuerpo.', 'Bíceps'),
      e('Superserie: martillo + jalón con cuerda', 2, '12 + 12', 60, 'Uno tras otro sin descansar.', 'Brazos'),
    ],
  },

  // ───────────────────────── ABDOMEN ─────────────────────────
  {
    id: 'abdomen-casa-1', parte: 'abdomen', lugar: 'casa', nivel: 'Principiante', titulo: 'Primeros pasos: abdomen', minutos: 12, objetivo: 'Técnica',
    descripcion: 'Zona media firme y espalda baja protegida.',
    ejercicios: [
      e('Dead bug (bicho muerto)', 3, '10 por lado', 30, 'Espalda baja pegada al piso todo el tiempo.', 'Abdomen profundo'),
      e('Plancha', 3, '20-30 s', 30, 'Glúteo apretado; no dejes caer la cadera.', 'Zona media'),
      e('Crunch', 3, '15', 30, 'Sube con el abdomen, no jales del cuello.', 'Recto abdominal'),
      e('Elevación de rodillas acostado', 3, '12', 30, 'Rodillas dobladas; lleva las rodillas al pecho.', 'Abdomen bajo'),
      e('Plancha lateral de rodillas', 2, '20 s por lado', 30, 'Cadera arriba en línea recta.', 'Oblicuos'),
    ],
  },
  {
    id: 'abdomen-casa-2', parte: 'abdomen', lugar: 'casa', nivel: 'Intermedio', titulo: 'Dominio propio', minutos: 15, objetivo: 'Resistencia', destacada: true,
    descripcion: 'Circuito de abdomen completo en 15 minutos.',
    ejercicios: [
      e('Plancha', 3, '30-45 s', 30, 'Glúteo apretado; no dejes caer la cadera.', 'Zona media'),
      e('Crunch', 3, '20', 30, 'Sube con el abdomen, no jales del cuello.', 'Recto abdominal'),
      e('Elevación de piernas acostado', 3, '12-15', 45, 'Espalda baja pegada al piso.', 'Abdomen bajo'),
      e('Bicicleta', 3, '30 s', 30, 'Codo hacia la rodilla contraria, lento y controlado.', 'Oblicuos'),
      e('Escaladores (mountain climbers)', 3, '30 s', 30, 'Rápido, con la cadera baja.', 'Zona media'),
      e('Plancha lateral', 2, '30 s por lado', 30, 'Cuerpo en línea recta.', 'Oblicuos'),
    ],
  },
  {
    id: 'abdomen-casa-3', parte: 'abdomen', lugar: 'casa', nivel: 'Avanzado', titulo: 'Templo firme', minutos: 25, objetivo: 'Fuerza',
    descripcion: 'Hollow, V-ups y dragon flag: abdomen de gimnasta.',
    ejercicios: [
      e('Hollow hold (barquito)', 4, '30-45 s', 30, 'Espalda baja pegada, brazos y piernas estirados cerca del piso.', 'Abdomen'),
      e('V-ups', 4, '12-15', 45, 'Toca los pies arriba y baja sin descansar.', 'Recto abdominal'),
      e('Plancha RKC (máxima tensión)', 3, '20 s', 45, 'Aprieta todo como si te fueran a golpear el abdomen.', 'Zona media'),
      e('Dragon flag negativas (agarrado del sofá)', 3, '5', 60, 'Cuerpo recto; baja lo más lento posible.', 'Abdomen'),
      e('Plancha lateral con elevación de cadera', 3, '12 por lado', 30, 'Baja la cadera y sube con los oblicuos.', 'Oblicuos'),
      e('Escaladores cruzados', 3, '40 s', 30, 'Rodilla al codo contrario.', 'Oblicuos'),
    ],
  },
  {
    id: 'abdomen-gym-1', parte: 'abdomen', lugar: 'gym', nivel: 'Principiante', titulo: 'Base de abdomen', minutos: 15, objetivo: 'Técnica',
    descripcion: 'Para terminar cualquier día de gym.',
    ejercicios: [
      e('Crunch en máquina', 3, '12-15', 45, 'Enróllate; no jales con los brazos.', 'Recto abdominal'),
      e('Elevación de rodillas en silla romana', 3, '10-12', 45, 'Espalda pegada al respaldo.', 'Abdomen bajo'),
      e('Plancha', 3, '30-45 s', 30, 'Línea recta de cabeza a talones.', 'Zona media'),
      e('Giros rusos con disco', 3, '20', 30, 'Gira desde el torso, no solo los brazos.', 'Oblicuos'),
    ],
  },
  {
    id: 'abdomen-gym-2', parte: 'abdomen', lugar: 'gym', nivel: 'Intermedio', titulo: 'Centro de acero', minutos: 25, objetivo: 'Hipertrofia', destacada: true,
    descripcion: 'Abdomen con carga: colgado, polea y rueda.',
    ejercicios: [
      e('Elevación de piernas colgado', 4, '10-12', 60, 'Sin balanceo; sube las rodillas al pecho o las piernas rectas.', 'Abdomen bajo'),
      e('Crunch en polea alta (de rodillas)', 4, '12-15', 60, 'Enróllate llevando los codos a las rodillas.', 'Recto abdominal'),
      e('Rueda abdominal', 3, '8-12', 60, 'Desde rodillas; avanza solo hasta donde controles la espalda.', 'Zona media'),
      e('Pallof press en polea', 3, '12 por lado', 45, 'Resiste el giro: el abdomen trabaja para no moverte.', 'Oblicuos'),
      e('Plancha con peso', 3, '45 s', 45, 'Disco en la espalda, con ayuda de alguien.', 'Zona media'),
    ],
  },
  {
    id: 'abdomen-gym-3', parte: 'abdomen', lugar: 'gym', nivel: 'Avanzado', titulo: 'Núcleo de hierro', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Zona media de atleta: carga, anti-rotación y agarre.',
    ejercicios: [
      e('Pies a la barra colgado (toes to bar)', 4, '8-12', 75, 'Sube los pies hasta tocar la barra sin columpiarte.', 'Abdomen'),
      e('Rueda abdominal larga', 4, '8-10', 75, 'Desde rodillas al máximo rango o de pie si puedes.', 'Zona media'),
      e('Crunch en polea pesado', 4, '10-12', 60, 'Pesado pero sin jalar con los brazos.', 'Recto abdominal'),
      e('Leñador en polea (alto a bajo)', 3, '12 por lado', 45, 'Gira desde el torso con brazos estirados.', 'Oblicuos'),
      e('Caminata del granjero', 3, '40 m', 75, 'Mancuernas pesadas; camina erguido y lento.', 'Zona media y agarre'),
      e('Plancha Copenhague', 3, '20 s por lado', 45, 'Pierna de arriba en el banco; sostén la cadera alta.', 'Oblicuos y aductores'),
    ],
  },

  // ───────────────────────── CUERPO COMPLETO ─────────────────────────
  {
    id: 'completo-casa-1', parte: 'completo', lugar: 'casa', nivel: 'Principiante', titulo: 'Primeros pasos: todo el cuerpo', minutos: 20, objetivo: 'Resistencia',
    descripcion: 'Si solo vas a entrenar 3 días a la semana, empieza aquí.',
    ejercicios: [
      e('Sentadillas', 3, '12', 45, 'Pecho arriba, cadera atrás.', 'Piernas'),
      e('Lagartijas inclinadas', 3, '10', 45, 'Manos en mesa o sillón.', 'Pecho'),
      e('Remo con mochila', 3, '12', 45, 'Espalda recta; jala hacia la cadera.', 'Espalda'),
      e('Zancada hacia atrás', 3, '8 por pierna', 45, 'Da el paso atrás y baja controlado.', 'Piernas'),
      e('Plancha', 3, '20-30 s', 30, 'Cadera alineada.', 'Zona media'),
      e('Marcha con rodillas altas', 3, '30 s', 30, 'Brazos activos; respira.', 'Cardio'),
    ],
  },
  {
    id: 'completo-casa-2', parte: 'completo', lugar: 'casa', nivel: 'Intermedio', titulo: 'La carrera (circuito)', minutos: 25, objetivo: 'Quemar grasa', destacada: true,
    descripcion: 'Circuito intenso de cuerpo completo para sudar en casa.',
    ejercicios: [
      e('Burpees', 4, '10', 45, 'Pecho al piso y salto arriba con las manos al cielo.', 'Todo el cuerpo'),
      e('Sentadilla con salto', 4, '15', 45, 'Cae suave, con las rodillas flexionadas.', 'Piernas'),
      e('Lagartijas', 4, '12', 45, 'Rango completo.', 'Pecho'),
      e('Escaladores', 4, '30 s', 30, 'Mantén el ritmo.', 'Zona media'),
      e('Jumping jacks', 4, '40', 30, 'Cardio para cerrar fuerte.', 'Cardio'),
    ],
  },
  {
    id: 'completo-casa-3', parte: 'completo', lugar: 'casa', nivel: 'Avanzado', titulo: 'Guerra espiritual (EMOM)', minutos: 30, objetivo: 'Resistencia',
    descripcion: 'Cada serie empieza al inicio de cada minuto: lo que te sobre del minuto es tu descanso.',
    ejercicios: [
      e('Thrusters con mochila', 5, '12', 60, 'Sentadilla y al subir empuja la mochila sobre la cabeza.', 'Todo el cuerpo'),
      e('Burpees con salto alto', 5, '10', 60, 'Rodillas al pecho en el salto.', 'Todo el cuerpo'),
      e('Zancadas con salto', 5, '10 por pierna', 60, 'Cambia de pierna en el aire.', 'Piernas'),
      e('Dominadas o remo invertido', 5, '8', 60, 'Barra de puerta o bajo una mesa.', 'Espalda'),
      e('Lagartijas pliométricas', 5, '8', 60, 'Explosivas.', 'Pecho'),
      e('Plancha (final)', 1, 'Al fallo', 0, 'Cierra con todo lo que te quede.', 'Zona media'),
    ],
  },
  {
    id: 'completo-gym-1', parte: 'completo', lugar: 'gym', nivel: 'Principiante', titulo: 'Base de cuerpo completo', minutos: 45, objetivo: 'Técnica',
    descripcion: 'Rutina para tus primeras semanas en el gym, 3 veces por semana.',
    ejercicios: [
      e('Sentadilla goblet', 3, '10-12', 90, 'Mancuerna pegada al pecho.', 'Piernas'),
      e('Press de pecho en máquina', 3, '10-12', 75, 'Espalda pegada al respaldo.', 'Pecho'),
      e('Jalón al pecho', 3, '10-12', 75, 'Jala con los codos, no con las manos.', 'Espalda'),
      e('Peso muerto rumano con mancuernas', 3, '10', 90, 'Espalda recta, cadera atrás.', 'Femoral y glúteo'),
      e('Press de hombro con mancuernas', 2, '10-12', 75, 'Sentado con respaldo.', 'Hombros'),
      e('Plancha', 2, '30 s', 30, 'Línea recta.', 'Zona media'),
    ],
  },
  {
    id: 'completo-gym-2', parte: 'completo', lugar: 'gym', nivel: 'Intermedio', titulo: 'Armadura completa', minutos: 55, objetivo: 'Fuerza', destacada: true,
    descripcion: 'Los básicos con barra en una sola sesión. Ideal 3 días por semana (lunes, miércoles, viernes).',
    ejercicios: [
      e('Sentadilla con barra', 4, '6-8', 150, 'Abdomen bloqueado; baja a paralelo.', 'Piernas'),
      e('Press de banca', 4, '6-8', 120, 'Escápulas juntas.', 'Pecho'),
      e('Remo con barra', 4, '8', 120, 'Torso a 45°.', 'Espalda'),
      e('Press militar', 3, '8-10', 90, 'Glúteo apretado.', 'Hombros'),
      e('Peso muerto rumano', 3, '8-10', 120, 'Siente el femoral.', 'Femoral'),
      e('Caminata del granjero', 3, '40 m', 60, 'Pesado y erguido.', 'Agarre y zona media'),
    ],
  },
  {
    id: 'completo-gym-3', parte: 'completo', lugar: 'gym', nivel: 'Avanzado', titulo: 'Guerra total', minutos: 50, objetivo: 'Fuerza',
    descripcion: 'Peso muerto, banca y dominadas con un final de cardio que pone a prueba la fe.',
    ejercicios: [
      e('Peso muerto', 4, '5', 150, 'Espalda neutra; empuja el piso con los pies.', 'Cadena posterior'),
      e('Press de banca', 3, '8', 120, 'Control en la bajada.', 'Pecho'),
      e('Dominadas', 3, 'Al fallo', 90, 'Completas, de brazos estirados a barbilla arriba.', 'Espalda'),
      e('Zancadas con mancuernas', 3, '10 por pierna', 90, 'Torso erguido.', 'Piernas'),
      e('Kettlebell swing', 3, '15', 60, 'La fuerza sale de la cadera, no de los brazos.', 'Cadera'),
      e('Remo en máquina (cardio)', 1, '5 min', 0, 'Final a ritmo fuerte.', 'Cardio'),
    ],
  },

  // ───────────────────────── CARDIO Y HIIT ─────────────────────────
  {
    id: 'cardio-casa-1', parte: 'cardio', lugar: 'casa', nivel: 'Principiante', titulo: 'Primera vuelta', minutos: 15, objetivo: 'Quemar grasa',
    descripcion: 'Cardio de bajo impacto: sin saltos, cuida rodillas y vecinos.',
    calentamiento: ['1 min de caminar en el lugar', '10 círculos de brazos', '10 rotaciones de cadera'],
    ejercicios: [
      e('Marcha con rodillas altas', 3, '40 s', 20, 'Sube las rodillas a la cadera; brazos activos.', 'Cardio'),
      e('Jumping jacks sin salto', 3, '30 s', 20, 'Paso al lado mientras subes los brazos.', 'Cardio'),
      e('Sentadilla al aire', 3, '30 s', 20, 'Ritmo constante.', 'Piernas'),
      e('Boxeo de sombra', 3, '40 s', 20, 'Golpes rápidos al frente; mueve los pies.', 'Cardio y hombros'),
      e('Escaladores lentos', 3, '20 s', 20, 'Lleva una rodilla al pecho a la vez.', 'Zona media'),
    ],
  },
  {
    id: 'cardio-casa-2', parte: 'cardio', lugar: 'casa', nivel: 'Intermedio', titulo: 'Tabata del estadio', minutos: 20, objetivo: 'Quemar grasa', destacada: true,
    descripcion: '4 bloques Tabata: 20 s a tope y 10 s de descanso, 8 veces. Descansa 1 min entre bloques.',
    ejercicios: [
      e('Burpees', 8, '20 s', 10, 'A tope los 20 s; respira en los 10 s.', 'Todo el cuerpo'),
      e('Sentadilla con salto', 8, '20 s', 10, 'Cae suave.', 'Piernas'),
      e('Escaladores', 8, '20 s', 10, 'Cadera baja y rápido.', 'Zona media'),
      e('Saltos de patinador', 8, '20 s', 10, 'Salta de lado a lado cayendo en una pierna.', 'Piernas y equilibrio'),
    ],
  },
  {
    id: 'cardio-casa-3', parte: 'cardio', lugar: 'casa', nivel: 'Avanzado', titulo: 'Corre por el premio', minutos: 30, objetivo: 'Quemar grasa',
    descripcion: 'HIIT largo y exigente. Mide tu respiración: al final de cada bloque casi no deberías poder hablar.',
    ejercicios: [
      e('Burpees con salto lateral', 5, '45 s', 15, 'Burpee y salto al lado de una línea imaginaria.', 'Todo el cuerpo'),
      e('Sprint en el lugar', 5, '30 s', 15, 'Rodillas altas a máxima velocidad.', 'Cardio'),
      e('Lagartija + 2 escaladores', 5, '40 s', 20, 'Una lagartija y dos escaladores, sin parar.', 'Todo el cuerpo'),
      e('Zancadas con salto', 5, '40 s', 20, 'Cambia de pierna en el aire.', 'Piernas'),
      e('Plancha con jack', 5, '40 s', 20, 'En plancha, abre y cierra los pies saltando.', 'Zona media'),
      e('Jumping jacks (final)', 1, '2 min', 0, 'Termina sin parar.', 'Cardio'),
    ],
  },
  {
    id: 'cardio-gym-1', parte: 'cardio', lugar: 'gym', nivel: 'Intermedio', titulo: 'Intervalos en caminadora', minutos: 30, objetivo: 'Quemar grasa', destacada: true,
    descripcion: 'Intervalos en máquinas: corto, intenso y muy efectivo.',
    ejercicios: [
      e('Caminata inclinada (calentar)', 1, '5 min', 0, 'Inclinación 8-10%, ritmo cómodo.', 'Cardio'),
      e('Sprint en caminadora', 8, '30 s', 60, 'Rápido de verdad; descansa caminando o sobre los rieles.', 'Cardio'),
      e('Bicicleta estática a tope', 6, '40 s', 40, 'Resistencia alta y pedaleo rápido.', 'Piernas y cardio'),
      e('Remo ergómetro', 1, '500 m', 60, 'Piernas, cadera y brazos en ese orden.', 'Todo el cuerpo'),
      e('Caminata suave (enfriar)', 1, '5 min', 0, 'Baja las pulsaciones y da gracias.', 'Recuperación'),
    ],
  },
  {
    id: 'cardio-gym-2', parte: 'cardio', lugar: 'gym', nivel: 'Avanzado', titulo: 'Metcon del guerrero', minutos: 35, objetivo: 'Resistencia',
    descripcion: 'Acondicionamiento metabólico con kettlebell, cajón, cuerdas y remo.',
    ejercicios: [
      e('Kettlebell swing', 5, '20', 45, 'Cadera explosiva; brazos solo guían.', 'Cadera'),
      e('Wall balls', 5, '15', 45, 'Sentadilla y lanza el balón al objetivo.', 'Todo el cuerpo'),
      e('Saltos al cajón', 5, '10', 45, 'Cae suave arriba y baja caminando.', 'Potencia'),
      e('Remo ergómetro', 5, '250 m', 60, 'A ritmo fuerte.', 'Cardio'),
      e('Cuerdas de batalla', 5, '30 s', 30, 'Ondas rápidas con las dos manos.', 'Hombros y cardio'),
      e('Caminata del granjero', 3, '40 m', 60, 'Pesado al final para la mente.', 'Agarre'),
    ],
  },

  // ───────────────────────── MOVILIDAD ─────────────────────────
  {
    id: 'movilidad-casa-1', parte: 'movilidad', lugar: 'casa', nivel: 'Principiante', titulo: 'Venid a mí (estiramiento)', minutos: 15, objetivo: 'Movilidad', destacada: true,
    descripcion: 'Estiramiento suave para tus días de descanso o antes de dormir. Respira lento y ora.',
    calentamiento: ['1 min de respiración profunda: 4 s inhalar, 6 s exhalar'],
    ejercicios: [
      e('Gato-camello', 2, '10', 15, 'En cuatro puntos, redondea y arquea la espalda lento.', 'Columna'),
      e('Postura del niño', 2, '45 s', 15, 'Rodillas abiertas y brazos estirados al frente.', 'Espalda'),
      e('Estiramiento de flexor de cadera', 2, '40 s por lado', 15, 'En zancada con rodilla en el piso, empuja la cadera al frente.', 'Cadera'),
      e('Estiramiento de femoral sentado', 2, '40 s', 15, 'Piernas estiradas; lleva el pecho a las rodillas.', 'Femoral'),
      e('Libro abierto (rotación torácica)', 2, '10 por lado', 15, 'Acostado de lado, abre el brazo de arriba siguiendo la mano con la mirada.', 'Espalda alta'),
      e('Estiramiento de pecho en el marco de la puerta', 2, '30 s por lado', 15, 'Antebrazo en el marco y gira el torso al lado contrario.', 'Pecho'),
    ],
  },
  {
    id: 'movilidad-casa-2', parte: 'movilidad', lugar: 'casa', nivel: 'Intermedio', titulo: 'Movilidad del guerrero', minutos: 20, objetivo: 'Movilidad',
    descripcion: 'Movilidad activa de cadera, hombros y columna. Perfecta como calentamiento largo.',
    ejercicios: [
      e('Sentadilla profunda sostenida', 3, '45 s', 15, 'Talones en el piso; empuja las rodillas con los codos.', 'Cadera y tobillos'),
      e('90/90 de cadera', 3, '8 por lado', 15, 'Sentado con las dos piernas a 90°; cambia de lado sin manos si puedes.', 'Cadera'),
      e('Dislocaciones con palo de escoba', 3, '10', 15, 'Agarre ancho; pasa el palo de enfrente hacia atrás con brazos rectos.', 'Hombros'),
      e('Gusano (inchworm)', 3, '6', 20, 'Camina con las manos hasta plancha y regresa.', 'Cadena posterior'),
      e('El mejor estiramiento del mundo', 3, '5 por lado', 15, 'Zancada, codo al piso y rota abriendo el brazo al cielo.', 'Todo el cuerpo'),
      e('Puente de glúteo con pausa', 2, '10', 15, 'Pausa 3 s arriba.', 'Glúteo'),
    ],
  },
  {
    id: 'movilidad-gym-1', parte: 'movilidad', lugar: 'gym', nivel: 'Principiante', titulo: 'Recuperación activa', minutos: 25, objetivo: 'Movilidad', destacada: true,
    descripcion: 'Para el día después de piernas o espalda: suelta, recupera y vuelve más fuerte.',
    ejercicios: [
      e('Bicicleta suave', 1, '8 min', 0, 'Ritmo de conversación.', 'Recuperación'),
      e('Rodillo de espuma en piernas', 1, '3 min', 0, 'Cuádriceps, femoral y pantorrilla; detente en los puntos tensos.', 'Piernas'),
      e('Rodillo de espuma en espalda alta', 1, '2 min', 0, 'Brazos cruzados; rueda de omóplatos a media espalda.', 'Espalda alta'),
      e('Dislocaciones con liga', 2, '12', 15, 'Brazos rectos de adelante hacia atrás.', 'Hombros'),
      e('Colgado pasivo en barra', 3, '30 s', 30, 'Suelta los hombros y respira: descomprime la columna.', 'Columna y hombros'),
      e('Estiramiento de pantorrilla en escalón', 2, '40 s', 15, 'Talón abajo de la orilla.', 'Pantorrilla'),
    ],
  },
];

// ───────── Plantilla v2: mas rutinas de nivel avanzado ─────────
const RUTINAS_V2: Rutina[] = [
  {
    id: 'pecho-casa-4', parte: 'pecho', lugar: 'casa', nivel: 'Avanzado', titulo: 'Serie gigante de Josué', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Serie gigante: los 4 ejercicios seguidos sin descanso y descansas 2 min al final. Repite 4 vueltas.',
    ejercicios: [
      e('Lagartijas declinadas', 4, '12', 0, 'Pies en silla. Pasa directo al siguiente.', 'Pecho alto'),
      e('Lagartijas con manos abiertas', 4, '12', 0, 'Baja en 3 s; sin descanso.', 'Pecho'),
      e('Lagartijas diamante', 4, '10', 0, 'Codos pegados; sigue de inmediato.', 'Tríceps y pecho'),
      e('Lagartija isométrica abajo', 4, '20 s', 120, 'Quédate a 2 cm del piso. Ahora sí, descansa 2 min.', 'Pecho'),
    ],
  },
  {
    id: 'pecho-gym-4', parte: 'pecho', lugar: 'gym', nivel: 'Avanzado', titulo: 'Hierro afila al hierro', minutos: 60, objetivo: 'Hipertrofia',
    descripcion: 'Enfoque en pecho superior con pausas y lastre. Proverbios 27:17.',
    calentamiento: ['5 min de remo', 'Rotaciones externas con liga 2 x 15', 'Press inclinado con barra sola x 10', 'Aproximación: 50% x 6, 70% x 3'],
    ejercicios: [
      e('Press inclinado con barra', 4, '6-8', 150, 'Banco a 30°; barra a la clavícula.', 'Pecho alto'),
      e('Press inclinado con mancuernas', 4, '8-10', 120, 'Estira abajo, junta arriba.', 'Pecho alto'),
      e('Press de banca con pausa', 3, '5', 150, 'Pausa de 2 s con la barra en el pecho, sin rebotar.', 'Pecho'),
      e('Aperturas en polea baja (inclinadas)', 3, '12-15', 75, 'De abajo hacia la barbilla.', 'Pecho alto'),
      e('Fondos con lastre', 3, '8-10', 120, 'Torso al frente.', 'Pecho bajo'),
      e('Lagartijas (final)', 2, 'Al fallo', 60, 'Vacía el tanque.', 'Pecho'),
    ],
  },
  {
    id: 'espalda-casa-4', parte: 'espalda', lugar: 'casa', nivel: 'Avanzado', titulo: 'Toma tu cruz: dominadas', minutos: 40, objetivo: 'Fuerza',
    descripcion: 'Para quien ya hace 8 dominadas. Mochila con peso y negativas lentas.',
    ejercicios: [
      e('Dominadas con mochila cargada', 5, '5-8', 150, 'Mochila bien ajustada; sin balanceo.', 'Dorsales'),
      e('Dominadas negativas lentas', 3, '5 (5 s bajando)', 90, 'Salta arriba y baja lo más lento posible.', 'Dorsales'),
      e('Remo invertido con pausa', 4, '10', 90, 'Pausa 2 s con el pecho en la mesa.', 'Espalda media'),
      e('Remo invertido agarre supino', 3, '12', 60, 'Palmas hacia ti; codos pegados.', 'Dorsales y bíceps'),
      e('Superman con mochila', 3, '15', 45, 'Mochila en las manos estiradas.', 'Espalda baja'),
      e('Colgado a una mano (alternando)', 3, '15-20 s por mano', 60, 'Hombro activo, no colgado de las articulaciones.', 'Agarre'),
    ],
  },
  {
    id: 'espalda-gym-4', parte: 'espalda', lugar: 'gym', nivel: 'Avanzado', titulo: 'Columnas de Salomón', minutos: 60, objetivo: 'Hipertrofia',
    descripcion: 'Espalda gruesa y ancha: rack pulls, dominadas neutras y remos unilaterales.',
    ejercicios: [
      e('Rack pull (peso muerto desde rodillas)', 4, '5-6', 150, 'Barra a la altura de las rodillas; bloquea con glúteo.', 'Espalda alta y trapecio'),
      e('Dominadas agarre neutro', 4, '8-10', 120, 'Con lastre si pasas de 10.', 'Dorsales'),
      e('Remo Meadows', 3, '10 por lado', 90, 'Barra en mina, de lado; jala con el codo alto.', 'Espalda media'),
      e('Remo sentado agarre ancho', 3, '10-12', 90, 'Codos abiertos a 45°.', 'Espalda alta'),
      e('Jalón a una mano en polea', 3, '12 por lado', 60, 'Estira arriba y lleva el codo a la cadera.', 'Dorsales'),
      e('Hiperextensiones con disco', 3, '12', 60, 'Disco al pecho.', 'Espalda baja'),
    ],
  },
  {
    id: 'piernas-casa-4', parte: 'piernas', lugar: 'casa', nivel: 'Avanzado', titulo: 'Escalera de Jacob', minutos: 40, objetivo: 'Fuerza',
    descripcion: 'Pistols completas, cosacas y saltos: fuerza y control en una pierna.',
    ejercicios: [
      e('Sentadilla pistol', 5, '5 por pierna', 120, 'Brazos al frente para equilibrio; baja completo.', 'Cuádriceps'),
      e('Sentadilla cosaca', 4, '8 por lado', 75, 'Lado a lado, pierna contraria estirada.', 'Cuádriceps y aductores'),
      e('Búlgara con salto', 4, '8 por pierna', 90, 'Explota hacia arriba y cae suave.', 'Cuádriceps y glúteo'),
      e('Puente femoral a una pierna', 4, '12 por pierna', 60, 'Talón en una silla.', 'Femoral'),
      e('Sentadilla en la pared con mochila', 3, '60 s', 60, 'Mochila sobre los muslos.', 'Cuádriceps'),
      e('Saltos de rana', 3, '10', 60, 'Salta lo más lejos posible.', 'Potencia'),
    ],
  },
  {
    id: 'piernas-gym-4', parte: 'piernas', lugar: 'gym', nivel: 'Avanzado', titulo: 'Fortaleza de David', minutos: 70, objetivo: 'Fuerza',
    descripcion: 'Sentadilla 5x5 y frontal en el mismo día. Sube peso cada semana si completas todas las series.',
    calentamiento: ['5 min de bicicleta', 'Sentadilla profunda sostenida 1 min', 'Aproximación: barra x 10, 40% x 5, 60% x 3, 80% x 1'],
    ejercicios: [
      e('Sentadilla trasera', 5, '5', 180, 'Mismo peso las 5 series.', 'Cuádriceps y glúteo'),
      e('Sentadilla frontal', 3, '6-8', 150, 'Codos altos; torso vertical.', 'Cuádriceps'),
      e('Peso muerto rumano', 4, '6-8', 150, 'Pesado y con la espalda neutra.', 'Femoral'),
      e('Prensa a una pierna', 3, '10 por pierna', 90, 'Controla la bajada.', 'Cuádriceps'),
      e('Curl nórdico', 3, '5-8', 120, 'Con compañero o en la máquina de femoral.', 'Femoral'),
      e('Pantorrilla sentado', 4, '15', 45, 'Pausa abajo.', 'Pantorrilla'),
    ],
  },
  {
    id: 'gluteo-casa-3', parte: 'gluteo', lugar: 'casa', nivel: 'Avanzado', titulo: 'Siete vueltas (finisher)', minutos: 25, objetivo: 'Resistencia',
    descripcion: 'Tensión continua para terminar el glúteo. Poco descanso, mucho ardor.',
    ejercicios: [
      e('Puente de glúteo a una pierna', 4, '15 por pierna', 30, 'Cadera nivelada arriba.', 'Glúteo mayor'),
      e('Sentadilla sumo con pulsos', 4, '20', 30, 'Abajo, sube y baja medio rango sin subir completo.', 'Glúteo'),
      e('Patada de glúteo con mochila', 4, '15 por pierna', 30, 'Mochila detrás de la rodilla.', 'Glúteo mayor'),
      e('Caminata lateral en media sentadilla', 4, '20 pasos', 30, 'No te levantes.', 'Glúteo medio'),
      e('Hip thrust isométrico', 4, '45 s', 60, 'Arriba y apretando todo el tiempo.', 'Glúteo mayor'),
    ],
  },
  {
    id: 'gluteo-gym-3', parte: 'gluteo', lugar: 'gym', nivel: 'Avanzado', titulo: 'Fundamento de piedra', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'Trabajo unilateral y con déficit para un glúteo fuerte y parejo.',
    ejercicios: [
      e('Hip thrust B-stance', 4, '10 por pierna', 90, 'Una pierna trabaja, la otra solo apoya la punta.', 'Glúteo mayor'),
      e('Peso muerto rumano con déficit', 4, '8', 120, 'Parado sobre un disco para más estiramiento.', 'Glúteo y femoral'),
      e('Búlgara en Smith', 3, '10 por pierna', 90, 'Torso inclinado al frente.', 'Glúteo'),
      e('Step-up alto con mancuernas', 3, '10 por pierna', 90, 'Cajón a la altura de la rodilla; sin impulso.', 'Glúteo'),
      e('Abducción con banda sentado', 3, '25', 45, 'Inclinado al frente.', 'Glúteo medio'),
      e('Patada de glúteo en máquina', 3, '15 por pierna', 45, 'Pausa arriba.', 'Glúteo mayor'),
    ],
  },
  {
    id: 'hombros-casa-4', parte: 'hombros', lugar: 'casa', nivel: 'Avanzado', titulo: 'Pino del guerrero', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Camino a la lagartija en parada de manos.',
    ejercicios: [
      e('Lagartija en parada de manos (negativas)', 5, '3-5', 120, 'Contra la pared, baja la cabeza al piso en 4 s.', 'Hombros'),
      e('Pike push-up con déficit', 4, '8', 90, 'Manos sobre libros para bajar más.', 'Hombro frontal'),
      e('Press Z con mochila (sentado en el piso)', 3, '10', 75, 'Piernas estiradas, sin apoyar la espalda.', 'Hombros'),
      e('Laterales isométricas con mochila', 3, '30 s', 45, 'Brazos a la altura de los hombros.', 'Hombro lateral'),
      e('Superserie: pica + elevación en Y', 3, '8 + 12', 60, 'Sin descanso entre los dos.', 'Hombros'),
      e('Caminata de oso', 3, '30 s', 45, 'Rodillas a 2 cm del piso.', 'Hombros y zona media'),
    ],
  },
  {
    id: 'hombros-gym-4', parte: 'hombros', lugar: 'gym', nivel: 'Avanzado', titulo: 'Escudo de la fe', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'Potencia con push press y volumen alto de deltoide lateral y posterior.',
    ejercicios: [
      e('Push press', 4, '5', 150, 'Impulso de piernas y bloquea arriba.', 'Hombros'),
      e('Press Arnold', 3, '10', 90, 'Gira las palmas al subir.', 'Hombros'),
      e('Elevación lateral en máquina + parciales', 4, '15 + 10 parciales', 60, 'Al terminar, 10 repeticiones de medio rango.', 'Hombro lateral'),
      e('Elevación lateral inclinado en banco', 3, '12 por brazo', 60, 'De lado sobre el banco inclinado.', 'Hombro lateral'),
      e('Pájaros en polea cruzada', 4, '15', 60, 'Cruza los cables y abre hacia atrás.', 'Hombro posterior'),
      e('Encogimientos con barra por detrás', 3, '12', 60, 'Barra detrás del cuerpo.', 'Trapecio'),
    ],
  },
  {
    id: 'brazos-casa-4', parte: 'brazos', lugar: 'casa', nivel: 'Avanzado', titulo: 'La honda de David', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Bíceps y tríceps sin pesas, con tempo lento y ejercicios de gimnasta.',
    ejercicios: [
      e('Chin-ups lentos', 4, '6-8', 90, '3 s subiendo, 3 s bajando.', 'Bíceps'),
      e('Lagartijas diamante con déficit', 4, '12', 60, 'Manos sobre libros.', 'Tríceps'),
      e('Extensión de tríceps tipo esfinge', 3, '10-12', 60, 'Desde antebrazos en el piso, empuja hasta estirar.', 'Tríceps'),
      e('Curl con toalla en la barra', 3, '10', 60, 'Toalla en la barra; jala como curl.', 'Bíceps y agarre'),
      e('Curl martillo con garrafas', 3, '15', 45, 'Lento y sin balanceo.', 'Braquial'),
      e('Fondos entre sillas (final)', 2, 'Al fallo', 60, 'Torso vertical.', 'Tríceps'),
    ],
  },
  {
    id: 'brazos-gym-4', parte: 'brazos', lugar: 'gym', nivel: 'Avanzado', titulo: 'Brazos de Benaía', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'Volumen alto con trabajo a un brazo. Benaía venció a un león (2 Samuel 23:20).',
    ejercicios: [
      e('Curl con barra', 4, '6-8', 90, 'Pesado; la última con un poco de impulso controlado.', 'Bíceps'),
      e('Press francés con mancuernas', 4, '10', 90, 'Mancuernas a los lados de la cabeza.', 'Tríceps'),
      e('Curl araña con barra Z', 3, '10-12', 75, 'Pecho sobre el banco inclinado.', 'Bíceps'),
      e('Fondos en máquina', 3, '10-12', 75, 'Pesado y completo.', 'Tríceps'),
      e('Curl en polea a una mano', 3, '12 por brazo', 60, 'Aprieta arriba 1 s.', 'Bíceps'),
      e('Extensión de tríceps a una mano en polea', 3, '12 por brazo', 60, 'Agarre inverso.', 'Tríceps'),
      e('Curl inverso con barra Z', 2, '15', 45, 'Palmas hacia abajo.', 'Antebrazo'),
    ],
  },
  {
    id: 'abdomen-casa-4', parte: 'abdomen', lugar: 'casa', nivel: 'Avanzado', titulo: 'Fuego interior', minutos: 20, objetivo: 'Fuerza',
    descripcion: 'L-sit, hollow rocks y deslizamientos: abdomen de gimnasta en casa.',
    ejercicios: [
      e('L-sit entre dos sillas', 5, '15-20 s', 60, 'Brazos bloqueados y piernas estiradas al frente.', 'Abdomen'),
      e('Hollow rocks', 4, '20', 45, 'Mécete en posición de barquito sin perder la forma.', 'Abdomen'),
      e('Deslizamientos con toalla (rollout)', 4, '10', 60, 'Manos sobre una toalla en piso liso; estírate y regresa.', 'Zona media'),
      e('Plancha lateral con rotación', 3, '10 por lado', 30, 'Pasa el brazo por debajo del cuerpo.', 'Oblicuos'),
      e('Bicicleta lenta con pausa', 3, '20', 30, 'Pausa 1 s en cada lado.', 'Oblicuos'),
    ],
  },
  {
    id: 'abdomen-gym-4', parte: 'abdomen', lugar: 'gym', nivel: 'Avanzado', titulo: 'Coraza abdominal', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Dragon flags, rueda de pie y cargas: la zona media más fuerte.',
    ejercicios: [
      e('Dragon flag', 4, '5-6', 90, 'Agarrado del banco, cuerpo recto como tabla.', 'Abdomen'),
      e('Rueda abdominal de pie', 3, '5-8', 90, 'Si no sale, desde rodillas con rango máximo.', 'Zona media'),
      e('Elevación de piernas colgado con peso', 3, '10', 75, 'Mancuerna entre los pies.', 'Abdomen bajo'),
      e('Pallof press con paso', 3, '10 por lado', 45, 'Da un paso lateral sin girar.', 'Oblicuos'),
      e('Caminata con maleta (una mano)', 3, '30 m por lado', 60, 'No te inclines hacia la pesa.', 'Oblicuos'),
      e('Plancha lateral con peso', 3, '30 s por lado', 45, 'Disco sobre la cadera.', 'Oblicuos'),
    ],
  },
  {
    id: 'completo-casa-4', parte: 'completo', lugar: 'casa', nivel: 'Avanzado', titulo: 'Murph de la fe', minutos: 50, objetivo: 'Resistencia',
    descripcion: 'Versión del famoso Murph: 1.6 km, 100 dominadas, 200 lagartijas, 300 sentadillas y otros 1.6 km. Divide en 10 rondas.',
    ejercicios: [
      e('Trote (o 100 jumping jacks)', 1, '1.6 km', 0, 'Ritmo que puedas sostener.', 'Cardio'),
      e('Dominadas o remo invertido', 10, '10', 0, 'Ronda: dominadas, lagartijas y sentadillas sin parar.', 'Espalda'),
      e('Lagartijas', 10, '20', 0, 'Divide en bloques si hace falta.', 'Pecho'),
      e('Sentadillas', 10, '30', 30, 'Descansa 30 s y siguiente ronda.', 'Piernas'),
      e('Trote final (o 100 jumping jacks)', 1, '1.6 km', 0, 'Termina la carrera. Hebreos 12:1.', 'Cardio'),
    ],
  },
  {
    id: 'completo-gym-4', parte: 'completo', lugar: 'gym', nivel: 'Avanzado', titulo: 'Complejo del guerrero', minutos: 50, objetivo: 'Fuerza',
    descripcion: 'Complejos con barra y fuerza: todo el cuerpo en una sola sesión de alto nivel.',
    ejercicios: [
      e('Complejo con barra (peso muerto, remo, cargada, press, sentadilla)', 5, '5 de cada uno', 120, 'Sin soltar la barra entre ejercicios.', 'Todo el cuerpo'),
      e('Thrusters con barra', 4, '8', 120, 'Sentadilla frontal y press en un solo movimiento.', 'Todo el cuerpo'),
      e('Dominadas con lastre', 4, '5', 120, 'Rango completo.', 'Espalda'),
      e('Peso muerto rumano', 3, '8', 90, 'Controlado.', 'Femoral'),
      e('Remo ergómetro (sprint)', 4, '250 m', 60, 'A tope.', 'Cardio'),
      e('Caminata del granjero', 3, '40 m', 60, 'Lo más pesado que puedas sostener.', 'Agarre'),
    ],
  },
  {
    id: 'cardio-casa-4', parte: 'cardio', lugar: 'casa', nivel: 'Avanzado', titulo: 'Siete vueltas a Jericó', minutos: 30, objetivo: 'Quemar grasa',
    descripcion: '7 rondas como las 7 vueltas a Jericó: los 4 ejercicios sin parar y descanso al final de cada ronda.',
    ejercicios: [
      e('Burpees', 7, '10', 0, 'Pasa directo al siguiente.', 'Todo el cuerpo'),
      e('Sentadilla con salto', 7, '15', 0, 'Cae suave.', 'Piernas'),
      e('Escaladores', 7, '30', 0, 'Cuenta cada rodilla.', 'Zona media'),
      e('Lagartijas', 7, '10', 90, 'Descansa 90 s y otra vuelta.', 'Pecho'),
    ],
  },
  {
    id: 'cardio-gym-3', parte: 'cardio', lugar: 'gym', nivel: 'Avanzado', titulo: 'Sprint de Elías', minutos: 35, objetivo: 'Quemar grasa',
    descripcion: 'Elías corrió más rápido que el carro de Acab (1 Reyes 18:46). Intervalos de máxima intensidad.',
    ejercicios: [
      e('Bicicleta de aire (assault bike)', 10, '20 s', 40, 'Todo lo que tengas.', 'Cardio'),
      e('Sprint en caminadora inclinada', 6, '30 s', 60, 'Inclinación 6-8%.', 'Cardio'),
      e('Remo ergómetro', 4, '500 m', 90, 'Ritmo fuerte y constante.', 'Todo el cuerpo'),
      e('Cuerdas de batalla', 4, '40 s', 40, 'Ondas alternas.', 'Hombros y cardio'),
      e('Burpees saltando la barra', 3, '12', 60, 'Burpee y salta de lado sobre la barra.', 'Todo el cuerpo'),
    ],
  },
  {
    id: 'movilidad-casa-3', parte: 'movilidad', lugar: 'casa', nivel: 'Avanzado', titulo: 'Flexibilidad del atleta', minutos: 30, objetivo: 'Movilidad',
    descripcion: 'Puente, pancake y aperturas. Calienta bien antes y nunca fuerces el dolor.',
    calentamiento: ['5 min de movilidad articular', '2 rondas de gusano (inchworm) x 6'],
    ejercicios: [
      e('Puente completo (rueda)', 4, '5-10 s', 45, 'Empuja el pecho hacia la pared detrás de ti.', 'Columna y hombros'),
      e('Sentadilla cosaca lenta', 3, '8 por lado', 30, 'Baja lo más que puedas con control.', 'Cadera'),
      e('Pancake (apertura sentado)', 3, '45 s', 30, 'Piernas abiertas, pecho al piso con espalda recta.', 'Aductores'),
      e('Pike stretch con piernas juntas', 3, '45 s', 30, 'Rodillas estiradas; bisagra de cadera.', 'Femoral'),
      e('Dislocaciones con palo de escoba', 3, '10', 30, 'Cierra el agarre poco a poco.', 'Hombros'),
      e('Split asistido', 3, '45 s por lado', 30, 'Manos en sillas a los lados para controlar.', 'Cadera'),
    ],
  },
  {
    id: 'movilidad-gym-2', parte: 'movilidad', lugar: 'gym', nivel: 'Avanzado', titulo: 'Movilidad con carga', minutos: 30, objetivo: 'Movilidad',
    descripcion: 'Fuerza en los rangos extremos: movilidad que sí se queda.',
    ejercicios: [
      e('Sentadilla goblet con pausa larga', 3, '5 (5 s abajo)', 45, 'Abre las rodillas con los codos abajo.', 'Cadera y tobillos'),
      e('Jefferson curl ligero', 3, '8', 60, 'Peso muy ligero; enrolla vértebra por vértebra.', 'Espalda y femoral'),
      e('Peso muerto rumano lento', 3, '8', 45, '4 s bajando con mancuernas ligeras.', 'Femoral'),
      e('Rotación externa en polea', 3, '12', 30, 'Codo pegado al cuerpo.', 'Manguito rotador'),
      e('Colgado activo', 3, '30 s', 30, 'Baja y sube los hombros sin doblar los brazos.', 'Hombros'),
      e('Estiramiento de dorsal en polea', 2, '40 s por lado', 15, 'Agárrate y deja que la cadera se vaya atrás.', 'Dorsales'),
    ],
  },
];

// Plantilla v3 (dic 2026): dos rutinas nuevas por parte y lugar. Exprés de 15 min para los días
// sin tiempo y opciones para quemar grasa, resistencia y fuerza.
const RUTINAS_V3: Rutina[] = [
  // ── Pecho ──
  {
    id: 'pecho-casa-x1', parte: 'pecho', lugar: 'casa', nivel: 'Principiante', titulo: 'Exprés: coraza en 15', minutos: 15, objetivo: 'Resistencia',
    descripcion: 'Para los días sin tiempo: tres ejercicios, tres vueltas, sin equipo.',
    ejercicios: [
      e('Lagartijas inclinadas (manos en silla o sillón)', 3, '12', 45, 'Cuerpo recto de cabeza a talones.', 'Pecho'),
      e('Lagartijas de rodillas', 3, '10', 45, 'Baja el pecho, no la cadera.', 'Pecho'),
      e('Apretón de palmas isométrico', 3, '30 s', 30, 'Empuja una palma contra la otra a la altura del pecho.', 'Pecho'),
    ],
  },
  {
    id: 'pecho-casa-x2', parte: 'pecho', lugar: 'casa', nivel: 'Intermedio', titulo: 'Mochila de Elías', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Mete libros o garrafas en una mochila y úsala como peso.',
    ejercicios: [
      e('Lagartijas con mochila cargada', 4, '8-10', 90, 'Mochila bien ajustada a la espalda.', 'Pecho'),
      e('Lagartijas declinadas (pies en silla)', 3, '10', 75, 'Pecho alto; baja controlado.', 'Pecho alto'),
      e('Aperturas en el piso con botellas', 3, '12', 60, 'Codos un poco doblados; abre hasta tocar el piso.', 'Pecho'),
      e('Fondos entre dos sillas', 3, '8-10', 75, 'Inclínate un poco al frente para cargar el pecho.', 'Pecho y tríceps'),
      e('Lagartija isométrica abajo', 2, '20 s', 60, 'A 2 cm del piso, sin tocar.', 'Pecho'),
    ],
  },
  {
    id: 'pecho-gym-x1', parte: 'pecho', lugar: 'gym', nivel: 'Principiante', titulo: 'Primeros pasos en máquinas', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Solo máquinas guiadas para aprender el movimiento sin miedo.',
    ejercicios: [
      e('Press de pecho en máquina', 3, '12', 75, 'Ajusta el asiento: agarres a la altura del pecho.', 'Pecho'),
      e('Aperturas en máquina (pec deck)', 3, '12', 60, 'Junta las manos sin chocar las placas.', 'Pecho'),
      e('Press inclinado en máquina Smith', 3, '10', 75, 'Banco a 30°; barra a la parte alta del pecho.', 'Pecho alto'),
      e('Fondos en máquina', 3, '12', 60, 'Codos atrás, hombros abajo.', 'Pecho y tríceps'),
    ],
  },
  {
    id: 'pecho-gym-x2', parte: 'pecho', lugar: 'gym', nivel: 'Intermedio', titulo: 'Bombeo de Gedeón', minutos: 45, objetivo: 'Hipertrofia',
    descripcion: 'Volumen alto y descansos cortos para llenar el pecho.',
    ejercicios: [
      e('Press plano con mancuernas', 4, '10-12', 90, 'Mancuernas a la altura del pezón.', 'Pecho'),
      e('Press inclinado con mancuernas', 3, '10-12', 90, 'Estira abajo, junta arriba.', 'Pecho alto'),
      e('Cruce de poleas', 3, '15', 60, 'Cruza las manos al final y aprieta 1 s.', 'Pecho'),
      e('Fondos en paralelas', 3, 'Al fallo', 90, 'Torso inclinado al frente.', 'Pecho y tríceps'),
      e('Lagartijas (final)', 1, 'Al fallo', 0, 'Lo que quede en el tanque.', 'Pecho'),
    ],
  },
  // ── Espalda ──
  {
    id: 'espalda-casa-x1', parte: 'espalda', lugar: 'casa', nivel: 'Principiante', titulo: 'Exprés: espalda en 15', minutos: 15, objetivo: 'Resistencia',
    descripcion: 'Sin barra: una mesa firme, una toalla y una mochila.',
    ejercicios: [
      e('Remo invertido bajo una mesa', 3, '8-10', 60, 'Mesa firme; jala el pecho hacia el borde.', 'Espalda media'),
      e('Remo con toalla en el marco de la puerta', 3, '12', 45, 'Toalla alrededor del marco; inclínate atrás y jala.', 'Espalda'),
      e('Superman', 3, '12', 45, 'Sube brazos y piernas; aprieta 1 s.', 'Espalda baja'),
    ],
  },
  {
    id: 'espalda-casa-x2', parte: 'espalda', lugar: 'casa', nivel: 'Avanzado', titulo: 'Puerta estrecha', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Con barra de puerta. Mateo 7:13: el camino angosto también se entrena.',
    ejercicios: [
      e('Dominadas en barra de puerta', 5, '5-8', 120, 'Sube el pecho a la barra, baja completo.', 'Dorsales'),
      e('Dominadas negativas lentas', 3, '4 (5 s bajando)', 90, 'Salta arriba y baja lo más lento que puedas.', 'Dorsales'),
      e('Remo con mochila cargada', 4, '10', 75, 'Espalda plana; codos hacia la cadera.', 'Espalda media'),
      e('Pull-over con mochila en el piso', 3, '12', 60, 'Brazos casi rectos; siente el estiramiento.', 'Dorsales'),
      e('Colgado activo', 3, '30 s', 45, 'Hombros abajo, lejos de las orejas.', 'Espalda y agarre'),
    ],
  },
  {
    id: 'espalda-gym-x1', parte: 'espalda', lugar: 'gym', nivel: 'Principiante', titulo: 'Poleas para empezar', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Aprende a jalar con la espalda, no con los brazos.',
    ejercicios: [
      e('Jalón al pecho', 3, '12', 75, 'Lleva la barra a la clavícula; pecho arriba.', 'Dorsales'),
      e('Remo sentado en polea', 3, '12', 75, 'Junta los omóplatos al final.', 'Espalda media'),
      e('Remo en máquina con apoyo de pecho', 3, '12', 60, 'Pecho pegado al apoyo todo el tiempo.', 'Espalda media'),
      e('Hiperextensiones', 3, '12', 60, 'Sube hasta quedar en línea, no más.', 'Espalda baja'),
    ],
  },
  {
    id: 'espalda-gym-x2', parte: 'espalda', lugar: 'gym', nivel: 'Intermedio', titulo: 'Las alas de águila', minutos: 50, objetivo: 'Hipertrofia',
    descripcion: 'Espalda ancha y gruesa. Isaías 40:31.',
    ejercicios: [
      e('Dominadas (o jalón asistido)', 4, '6-10', 120, 'Rango completo; sin balanceo.', 'Dorsales'),
      e('Remo con barra', 4, '8-10', 120, 'Torso a 45°; barra al ombligo.', 'Espalda media'),
      e('Jalón a una mano en polea', 3, '12 por lado', 60, 'Codo hacia el bolsillo.', 'Dorsales'),
      e('Pull-over en polea (brazos rectos)', 3, '15', 60, 'Brazos rectos, baja hasta los muslos.', 'Dorsales'),
      e('Face pull en polea', 3, '15', 45, 'Cuerda a la frente; codos altos.', 'Espalda alta'),
    ],
  },
  // ── Piernas ──
  {
    id: 'piernas-casa-x1', parte: 'piernas', lugar: 'casa', nivel: 'Principiante', titulo: 'Exprés: piernas en 15', minutos: 15, objetivo: 'Resistencia',
    descripcion: 'Circuito corto sin equipo. Tres vueltas.',
    ejercicios: [
      e('Sentadilla al aire', 3, '15', 30, 'Talones pegados; baja como a una silla.', 'Cuádriceps'),
      e('Zancadas alternas', 3, '10 por pierna', 30, 'Rodilla de atrás casi toca el piso.', 'Cuádriceps y glúteo'),
      e('Sentadilla isométrica en la pared', 3, '30 s', 45, 'Muslos paralelos al piso.', 'Cuádriceps'),
      e('Elevación de talones', 3, '20', 30, 'Sube alto y baja lento.', 'Pantorrillas'),
    ],
  },
  {
    id: 'piernas-casa-x2', parte: 'piernas', lugar: 'casa', nivel: 'Avanzado', titulo: 'Una pierna, un propósito', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Trabajo a una pierna: sin pesas pesadas, igual de duro.',
    ejercicios: [
      e('Sentadilla pistol asistida', 4, '6 por pierna', 90, 'Agárrate de un marco; baja lo más que puedas.', 'Cuádriceps'),
      e('Sentadilla búlgara con mochila', 4, '8 por pierna', 90, 'Pie de atrás en la silla; baja recto.', 'Cuádriceps y glúteo'),
      e('Peso muerto rumano a una pierna con mochila', 3, '10 por pierna', 75, 'Cadera atrás; espalda plana.', 'Femoral'),
      e('Curl nórdico (negativas con el sofá)', 3, '5', 90, 'Pies bajo el sofá; baja lo más lento posible.', 'Femoral'),
      e('Pantorrilla a una pierna en escalón', 3, '15 por pierna', 45, 'Estira abajo, pausa arriba.', 'Pantorrillas'),
    ],
  },
  {
    id: 'piernas-gym-x1', parte: 'piernas', lugar: 'gym', nivel: 'Principiante', titulo: 'Máquinas de pierna', minutos: 40, objetivo: 'Técnica',
    descripcion: 'Todo guiado para ganar fuerza con seguridad.',
    ejercicios: [
      e('Prensa de piernas', 3, '12', 90, 'Pies al ancho de hombros; no bloquees las rodillas.', 'Cuádriceps'),
      e('Extensión de cuádriceps', 3, '12', 60, 'Pausa de 1 s arriba.', 'Cuádriceps'),
      e('Curl femoral sentado', 3, '12', 60, 'Baja controlado.', 'Femoral'),
      e('Pantorrilla en máquina', 3, '15', 45, 'Rango completo.', 'Pantorrillas'),
    ],
  },
  {
    id: 'piernas-gym-x2', parte: 'piernas', lugar: 'gym', nivel: 'Intermedio', titulo: 'Pierna y pulmón', minutos: 45, objetivo: 'Quemar grasa',
    descripcion: 'Pesas y cardio intercalados: sales empapado.',
    ejercicios: [
      e('Sentadilla goblet', 4, '12', 60, 'Mancuerna pegada al pecho; codos entre las rodillas.', 'Cuádriceps'),
      e('Saltos al cajón', 4, '8', 60, 'Cae suave, baja caminando.', 'Piernas'),
      e('Zancadas caminando con mancuernas', 3, '12 por pierna', 75, 'Pasos largos, torso derecho.', 'Cuádriceps y glúteo'),
      e('Kettlebell swing', 4, '15', 60, 'El impulso sale de la cadera, no de los brazos.', 'Femoral y glúteo'),
      e('Bicicleta estática a tope', 4, '30 s', 60, 'Todo lo que tengas; luego pedalea suave.', 'Cardio'),
    ],
  },
  // ── Glúteo ──
  {
    id: 'gluteo-casa-x1', parte: 'gluteo', lugar: 'casa', nivel: 'Principiante', titulo: 'Exprés: glúteo en 15', minutos: 15, objetivo: 'Técnica',
    descripcion: 'En el piso de tu cuarto, sin equipo.',
    ejercicios: [
      e('Puente de glúteo con pausa', 3, '15', 30, 'Aprieta 2 s arriba.', 'Glúteo'),
      e('Patada de glúteo en cuatro puntos', 3, '15 por lado', 30, 'No arquees la espalda.', 'Glúteo'),
      e('Almeja (clamshell) acostado de lado', 3, '15 por lado', 30, 'Pies juntos; abre la rodilla.', 'Glúteo medio'),
      e('Frog pumps', 2, '20', 30, 'Plantas de los pies juntas; empuja la cadera.', 'Glúteo'),
    ],
  },
  {
    id: 'gluteo-casa-x2', parte: 'gluteo', lugar: 'casa', nivel: 'Intermedio', titulo: 'Firmes como la roca', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Con mochila y sofá. Tiempo bajo tensión alto.',
    ejercicios: [
      e('Hip thrust a una pierna en el sofá', 4, '12 por lado', 60, 'Espalda alta en el sofá; sube hasta quedar en línea.', 'Glúteo'),
      e('Sentadilla búlgara con mochila (torso inclinado)', 3, '10 por pierna', 75, 'Inclinarte carga más el glúteo.', 'Glúteo'),
      e('Puente de glúteo con mochila y pausa', 3, '12', 60, 'Mochila sobre la cadera; pausa 2 s.', 'Glúteo'),
      e('Caminata lateral en media sentadilla', 3, '12 pasos por lado', 45, 'No subas entre pasos.', 'Glúteo medio'),
      e('Hip thrust isométrico', 2, '40 s', 45, 'Arriba y apretando todo el tiempo.', 'Glúteo'),
    ],
  },
  {
    id: 'gluteo-gym-x1', parte: 'gluteo', lugar: 'gym', nivel: 'Principiante', titulo: 'Glúteo en máquinas', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Máquinas y polea para aprender a sentir el glúteo.',
    ejercicios: [
      e('Hip thrust con barra', 3, '12', 90, 'Barbilla abajo; costillas cerradas.', 'Glúteo'),
      e('Abducción en máquina', 3, '15', 45, 'Inclínate un poco al frente.', 'Glúteo medio'),
      e('Patada de glúteo en polea', 3, '12 por lado', 45, 'Pierna atrás sin arquear la espalda.', 'Glúteo'),
      e('Hiperextensión enfocada a glúteo', 3, '15', 60, 'Espalda redonda, empuja con la cadera.', 'Glúteo'),
    ],
  },
  {
    id: 'gluteo-gym-x2', parte: 'gluteo', lugar: 'gym', nivel: 'Avanzado', titulo: 'Cimiento de Salomón', minutos: 55, objetivo: 'Fuerza',
    descripcion: 'Cargas pesadas para la cadera. Construye sobre buen cimiento.',
    ejercicios: [
      e('Hip thrust pesado con pausa', 5, '6', 150, 'Pausa de 2 s arriba con el peso.', 'Glúteo'),
      e('Peso muerto sumo', 4, '5', 150, 'Pies anchos; empuja el piso hacia afuera.', 'Glúteo y femoral'),
      e('Sentadilla búlgara con mancuernas', 3, '8 por pierna', 90, 'Torso un poco inclinado.', 'Glúteo'),
      e('Pull-through en polea', 3, '12', 60, 'Bisagra de cadera; aprieta arriba.', 'Glúteo'),
      e('Abducción con banda sentado', 3, '20', 45, 'Abre rápido, cierra lento.', 'Glúteo medio'),
    ],
  },
  // ── Hombros ──
  {
    id: 'hombros-casa-x1', parte: 'hombros', lugar: 'casa', nivel: 'Principiante', titulo: 'Exprés: hombros en 15', minutos: 15, objetivo: 'Resistencia',
    descripcion: 'Con dos botellas de agua basta.',
    ejercicios: [
      e('Círculos de brazos', 2, '30 s', 15, 'Adelante y atrás para calentar.', 'Hombros'),
      e('Elevaciones laterales con botellas', 3, '15', 45, 'Sube hasta la altura del hombro.', 'Deltoide lateral'),
      e('Elevaciones frontales con botellas', 3, '12', 45, 'Sin balancearte.', 'Deltoide frontal'),
      e('Pájaros con botellas', 3, '15', 45, 'Inclinado al frente; abre los brazos.', 'Deltoide posterior'),
    ],
  },
  {
    id: 'hombros-casa-x2', parte: 'hombros', lugar: 'casa', nivel: 'Avanzado', titulo: 'Moisés con los brazos en alto', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Éxodo 17:12: sostener los brazos arriba también es batalla.',
    ejercicios: [
      e('Lagartijas pica con pies elevados', 4, '8', 90, 'Cadera alta; la cabeza va entre las manos.', 'Hombros'),
      e('Lagartija en parada de manos (negativas)', 3, '4', 120, 'Contra la pared; baja en 5 s.', 'Hombros'),
      e('Press de hombro con mochila de pie', 3, '10', 75, 'Aprieta el abdomen; no arquees.', 'Hombros'),
      e('Laterales isométricas con mochila', 3, '30 s', 45, 'Brazos a la altura del hombro.', 'Deltoide lateral'),
      e('Elevación en Y boca abajo', 3, '12', 45, 'Pulgares arriba; sube despacio.', 'Hombro posterior'),
    ],
  },
  {
    id: 'hombros-gym-x1', parte: 'hombros', lugar: 'gym', nivel: 'Principiante', titulo: 'Hombros sin lesiones', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Máquina y polea con foco en hombros sanos.',
    ejercicios: [
      e('Press de hombro en máquina', 3, '12', 75, 'Agarres a la altura de la barbilla.', 'Hombros'),
      e('Elevación lateral en polea a un brazo', 3, '12 por lado', 45, 'Polea baja, cruza por delante.', 'Deltoide lateral'),
      e('Pec deck inverso', 3, '15', 45, 'Abre los brazos con codos un poco doblados.', 'Deltoide posterior'),
      e('Rotación externa en polea', 3, '15', 30, 'Codo pegado al cuerpo.', 'Manguito rotador'),
    ],
  },
  {
    id: 'hombros-gym-x2', parte: 'hombros', lugar: 'gym', nivel: 'Intermedio', titulo: 'Hombros redondos', minutos: 45, objetivo: 'Hipertrofia',
    descripcion: 'Las tres cabezas del hombro con series descendentes.',
    ejercicios: [
      e('Press con mancuernas sentado', 4, '8-10', 90, 'Baja hasta la oreja.', 'Hombros'),
      e('Press Arnold', 3, '10', 75, 'Gira las palmas mientras subes.', 'Hombros'),
      e('Laterales con mancuernas (triple descendente)', 3, '10 + 10 + 10', 90, 'Baja el peso dos veces sin descansar.', 'Deltoide lateral'),
      e('Face pull con rotación externa', 3, '15', 45, 'Termina con los puños arriba.', 'Hombro posterior'),
      e('Encogimientos con mancuernas', 3, '12', 60, 'Sube recto; pausa 1 s.', 'Trapecio'),
    ],
  },
  // ── Brazos ──
  {
    id: 'brazos-casa-x1', parte: 'brazos', lugar: 'casa', nivel: 'Principiante', titulo: 'Exprés: brazos en 15', minutos: 15, objetivo: 'Hipertrofia',
    descripcion: 'Superseries de bíceps y tríceps con lo que hay en casa.',
    ejercicios: [
      e('Curl con mochila', 3, '12', 0, 'Codos quietos; pasa directo al siguiente.', 'Bíceps'),
      e('Fondos en silla con rodillas dobladas', 3, '12', 60, 'Codos hacia atrás, no a los lados.', 'Tríceps'),
      e('Curl martillo con botellas', 3, '15', 0, 'Palmas mirándose.', 'Bíceps y antebrazo'),
      e('Lagartijas cerradas de rodillas', 3, '10', 60, 'Manos debajo del pecho.', 'Tríceps'),
    ],
  },
  {
    id: 'brazos-casa-x2', parte: 'brazos', lugar: 'casa', nivel: 'Avanzado', titulo: 'Brazos de Sansón', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Pocas repeticiones, mucho control.',
    ejercicios: [
      e('Curl 21s con garrafa', 3, '21', 90, '7 abajo, 7 arriba, 7 completas.', 'Bíceps'),
      e('Lagartijas diamante con déficit', 4, '8', 90, 'Manos sobre libros para bajar más.', 'Tríceps'),
      e('Curl isométrico con toalla', 3, '30 s', 60, 'Pisa la toalla y jala con todo a 90°.', 'Bíceps'),
      e('Extensión de tríceps tipo esfinge', 3, '8', 75, 'De codos a manos sin mover la cadera.', 'Tríceps'),
      e('Curl concentrado con mochila', 3, '10 por lado', 60, 'Codo apoyado en el muslo.', 'Bíceps'),
    ],
  },
  {
    id: 'brazos-gym-x1', parte: 'brazos', lugar: 'gym', nivel: 'Principiante', titulo: 'Brazos en polea', minutos: 30, objetivo: 'Técnica',
    descripcion: 'La polea mantiene la tensión todo el recorrido.',
    ejercicios: [
      e('Curl en polea a una mano', 3, '12 por lado', 45, 'Codo fijo al costado.', 'Bíceps'),
      e('Jalón de tríceps en polea con cuerda', 3, '12', 45, 'Abre la cuerda abajo.', 'Tríceps'),
      e('Curl en máquina predicador', 3, '12', 60, 'Baja hasta casi estirar.', 'Bíceps'),
      e('Extensión en polea sobre la cabeza', 3, '12', 60, 'Codos apuntando al frente.', 'Tríceps'),
    ],
  },
  {
    id: 'brazos-gym-x2', parte: 'brazos', lugar: 'gym', nivel: 'Intermedio', titulo: 'Bombeo de David', minutos: 40, objetivo: 'Hipertrofia',
    descripcion: 'Superseries para un bombeo completo.',
    ejercicios: [
      e('Curl con barra', 4, '10', 0, 'Sin balanceo; pasa al siguiente.', 'Bíceps'),
      e('Press francés con barra Z', 4, '10', 90, 'Barra a la frente; codos quietos.', 'Tríceps'),
      e('Curl inclinado con mancuernas', 3, '12', 0, 'Brazos atrás para estirar el bíceps.', 'Bíceps'),
      e('Jalón de tríceps en polea con barra', 3, '12', 75, 'Codos pegados.', 'Tríceps'),
      e('Curl inverso con barra Z', 3, '12', 60, 'Palmas abajo.', 'Antebrazo'),
    ],
  },
  // ── Abdomen ──
  {
    id: 'abdomen-casa-x1', parte: 'abdomen', lugar: 'casa', nivel: 'Intermedio', titulo: 'Exprés: abdomen en 10', minutos: 10, objetivo: 'Resistencia',
    descripcion: '40 s de trabajo, 20 s de descanso. Dos vueltas.',
    ejercicios: [
      e('Crunch', 2, '40 s', 20, 'Sube los hombros, no jales el cuello.', 'Abdomen'),
      e('Escaladores', 2, '40 s', 20, 'Cadera abajo; rodillas al pecho.', 'Abdomen'),
      e('Elevación de piernas acostado', 2, '40 s', 20, 'Espalda baja pegada al piso.', 'Abdomen bajo'),
      e('Plancha lateral', 2, '20 s por lado', 20, 'Cadera alta.', 'Oblicuos'),
      e('Hollow hold (barquito)', 2, '30 s', 20, 'Espalda pegada al piso.', 'Abdomen'),
    ],
  },
  {
    id: 'abdomen-casa-x2', parte: 'abdomen', lugar: 'casa', nivel: 'Principiante', titulo: 'Centro firme para la espalda', minutos: 15, objetivo: 'Técnica',
    descripcion: 'Abdomen que protege la espalda baja.',
    ejercicios: [
      e('Dead bug (bicho muerto)', 3, '10 por lado', 30, 'Lento; espalda pegada al piso.', 'Abdomen'),
      e('Bird-dog (perro de caza)', 3, '10 por lado', 30, 'Brazo y pierna contrarios; sin girar.', 'Zona media'),
      e('Plancha', 3, '30 s', 30, 'Glúteos y abdomen apretados.', 'Abdomen'),
      e('Plancha lateral de rodillas', 2, '20 s por lado', 30, 'Cadera en línea.', 'Oblicuos'),
    ],
  },
  {
    id: 'abdomen-gym-x1', parte: 'abdomen', lugar: 'gym', nivel: 'Principiante', titulo: 'Abdomen en máquinas', minutos: 15, objetivo: 'Técnica',
    descripcion: 'Rápido, al final de cualquier entreno.',
    ejercicios: [
      e('Crunch en máquina', 3, '15', 45, 'Enrolla la espalda, no jales con los brazos.', 'Abdomen'),
      e('Elevación de rodillas en silla romana', 3, '12', 45, 'Sin balanceo.', 'Abdomen bajo'),
      e('Pallof press en polea', 3, '10 por lado', 30, 'Que la polea no te gire.', 'Oblicuos'),
    ],
  },
  {
    id: 'abdomen-gym-x2', parte: 'abdomen', lugar: 'gym', nivel: 'Avanzado', titulo: 'Abdomen de hierro', minutos: 25, objetivo: 'Fuerza',
    descripcion: 'Carga real para un abdomen fuerte.',
    ejercicios: [
      e('Elevación de piernas colgado', 4, '10', 75, 'Sube las piernas sin columpiarte.', 'Abdomen bajo'),
      e('Crunch en polea pesado', 4, '10', 60, 'De rodillas; enrolla hacia el piso.', 'Abdomen'),
      e('Rueda abdominal', 3, '8', 75, 'Llega lejos sin hundir la cadera.', 'Abdomen'),
      e('Leñador en polea (alto a bajo)', 3, '10 por lado', 45, 'Gira el torso, no los brazos.', 'Oblicuos'),
      e('Plancha con peso', 3, '30 s', 45, 'Disco sobre la espalda alta.', 'Abdomen'),
    ],
  },
  // ── Cuerpo completo ──
  {
    id: 'completo-casa-x1', parte: 'completo', lugar: 'casa', nivel: 'Principiante', titulo: 'Exprés: cuerpo completo en 15', minutos: 15, objetivo: 'Quemar grasa',
    descripcion: 'Cinco ejercicios, 3 vueltas. Ideal para la mañana.',
    ejercicios: [
      e('Sentadilla al aire', 3, '15', 15, 'Rápido pero con técnica.', 'Piernas'),
      e('Lagartijas inclinadas', 3, '10', 15, 'Manos en la mesa o sillón.', 'Pecho'),
      e('Remo invertido bajo una mesa', 3, '8', 15, 'O remo con mochila.', 'Espalda'),
      e('Jumping jacks', 3, '30 s', 15, 'Sin salto si vives en departamento.', 'Cardio'),
      e('Plancha', 3, '20 s', 60, 'Descansa 1 min y repite la vuelta.', 'Abdomen'),
    ],
  },
  {
    id: 'completo-casa-x2', parte: 'completo', lugar: 'casa', nivel: 'Avanzado', titulo: 'Cuarenta días en el desierto', minutos: 40, objetivo: 'Resistencia',
    descripcion: 'Escalera: 40 repeticiones de cada ejercicio, divídelas como puedas.',
    ejercicios: [
      e('Burpees', 1, '40', 60, 'Divide en bloques de 10.', 'Todo el cuerpo'),
      e('Sentadilla con salto', 1, '40', 60, 'Cae suave.', 'Piernas'),
      e('Lagartijas', 1, '40', 60, 'Las que salgan seguidas, luego por bloques.', 'Pecho'),
      e('Zancadas alternas', 1, '40', 60, '20 por pierna.', 'Piernas'),
      e('Escaladores', 1, '40 por pierna', 60, 'Rápido.', 'Abdomen'),
      e('Superman', 1, '40', 0, 'Termina fuerte.', 'Espalda baja'),
    ],
  },
  {
    id: 'completo-gym-x1', parte: 'completo', lugar: 'gym', nivel: 'Principiante', titulo: 'Mi primera semana en el gym', minutos: 45, objetivo: 'Técnica',
    descripcion: 'Un ejercicio por músculo grande, en máquinas. Para el primer mes.',
    ejercicios: [
      e('Prensa de piernas', 3, '12', 90, 'Pies al ancho de hombros.', 'Piernas'),
      e('Press de pecho en máquina', 3, '12', 75, 'Agarres a la altura del pecho.', 'Pecho'),
      e('Jalón al pecho', 3, '12', 75, 'Barra a la clavícula.', 'Espalda'),
      e('Press de hombro en máquina', 3, '12', 75, 'Sin arquear la espalda.', 'Hombros'),
      e('Curl femoral sentado', 3, '12', 60, 'Controla la bajada.', 'Femoral'),
      e('Crunch en máquina', 2, '15', 45, 'Enrolla la espalda.', 'Abdomen'),
    ],
  },
  {
    id: 'completo-gym-x2', parte: 'completo', lugar: 'gym', nivel: 'Intermedio', titulo: 'Fuerza en 5 x 5', minutos: 60, objetivo: 'Fuerza',
    descripcion: 'Tres básicos pesados. Sube un poco el peso cada semana.',
    ejercicios: [
      e('Sentadilla con barra', 5, '5', 180, 'Mismo peso las 5 series; profundidad completa.', 'Piernas'),
      e('Press de banca con barra', 5, '5', 180, 'Pies firmes; omóplatos juntos.', 'Pecho'),
      e('Remo con barra', 5, '5', 120, 'Barra al ombligo.', 'Espalda'),
      e('Plancha', 3, '45 s', 60, 'Cierra con el abdomen.', 'Abdomen'),
    ],
  },
  // ── Cardio ──
  {
    id: 'cardio-casa-x1', parte: 'cardio', lugar: 'casa', nivel: 'Intermedio', titulo: 'Exprés: cardio en 12', minutos: 12, objetivo: 'Quemar grasa',
    descripcion: '30 s fuerte y 30 s suave. Tres vueltas.',
    ejercicios: [
      e('Jumping jacks', 3, '30 s', 30, 'Ritmo alto.', 'Cardio'),
      e('Sprint en el lugar', 3, '30 s', 30, 'Rodillas arriba, brazos rápidos.', 'Cardio'),
      e('Saltos de patinador', 3, '30 s', 30, 'De lado a lado; cae suave.', 'Piernas y cardio'),
      e('Escaladores cruzados', 3, '30 s', 30, 'Rodilla al codo contrario.', 'Abdomen y cardio'),
    ],
  },
  {
    id: 'cardio-casa-x2', parte: 'cardio', lugar: 'casa', nivel: 'Principiante', titulo: 'Cardio sin saltos', minutos: 20, objetivo: 'Quemar grasa',
    descripcion: 'Sin brincar: perfecto para departamento o rodillas sensibles.',
    ejercicios: [
      e('Marcha con rodillas altas', 4, '45 s', 15, 'Brazos activos.', 'Cardio'),
      e('Jumping jacks sin salto', 4, '45 s', 15, 'Un pie a la vez.', 'Cardio'),
      e('Boxeo de sombra', 4, '45 s', 15, 'Golpes rápidos, abdomen firme.', 'Cardio y hombros'),
      e('Escaladores lentos', 4, '45 s', 15, 'Controlado.', 'Abdomen'),
      e('Sentadilla al aire', 4, '45 s', 60, 'Descansa 1 min y repite.', 'Piernas'),
    ],
  },
  {
    id: 'cardio-gym-x1', parte: 'cardio', lugar: 'gym', nivel: 'Principiante', titulo: 'Caminata inclinada', minutos: 30, objetivo: 'Quemar grasa',
    descripcion: 'Bajo impacto y efectivo: inclinación alta, paso firme.',
    ejercicios: [
      e('Caminata inclinada (calentar)', 1, '5 min', 0, 'Inclinación 5%, velocidad cómoda.', 'Cardio'),
      e('Sprint en caminadora inclinada', 5, '3 min', 60, 'Camina rápido con inclinación 10-12%; sin agarrarte.', 'Cardio'),
      e('Caminata suave (enfriar)', 1, '5 min', 0, 'Baja la inclinación y respira.', 'Cardio'),
    ],
  },
  {
    id: 'cardio-gym-x2', parte: 'cardio', lugar: 'gym', nivel: 'Avanzado', titulo: 'Los tres motores', minutos: 35, objetivo: 'Resistencia',
    descripcion: 'Remo, bici y cuerdas: 4 vueltas sin parar.',
    ejercicios: [
      e('Remo ergómetro (sprint)', 4, '250 m', 0, 'Empuja con las piernas.', 'Cardio'),
      e('Bicicleta de aire (assault bike)', 4, '12 calorías', 0, 'Brazos y piernas a la vez.', 'Cardio'),
      e('Cuerdas de batalla', 4, '30 s', 0, 'Olas rápidas, rodillas dobladas.', 'Hombros y cardio'),
      e('Kettlebell swing', 4, '15', 120, 'Ahora sí descansa 2 min.', 'Cadera'),
    ],
  },
  // ── Movilidad ──
  {
    id: 'movilidad-casa-x1', parte: 'movilidad', lugar: 'casa', nivel: 'Principiante', titulo: 'Estírate en la mañana', minutos: 10, objetivo: 'Movilidad',
    descripcion: 'Diez minutos para empezar el día sin dolor. Lamentaciones 3:23.',
    ejercicios: [
      e('Gato-camello', 2, '10', 15, 'Respira lento.', 'Columna'),
      e('El mejor estiramiento del mundo', 2, '5 por lado', 15, 'Zancada, codo al piso y gira.', 'Cadera y torso'),
      e('Libro abierto (rotación torácica)', 2, '8 por lado', 15, 'Acostado de lado; abre el brazo.', 'Espalda alta'),
      e('Postura del niño', 2, '40 s', 15, 'Brazos al frente; suelta los hombros.', 'Espalda'),
    ],
  },
  {
    id: 'movilidad-casa-x2', parte: 'movilidad', lugar: 'casa', nivel: 'Intermedio', titulo: 'Cadera libre', minutos: 20, objetivo: 'Movilidad',
    descripcion: 'Para quien pasa mucho tiempo sentado.',
    ejercicios: [
      e('90/90 de cadera', 3, '6 por lado', 20, 'Cambia de lado sin usar las manos si puedes.', 'Cadera'),
      e('Estiramiento de flexor de cadera', 2, '40 s por lado', 15, 'Aprieta el glúteo de la pierna de atrás.', 'Flexor de cadera'),
      e('Sentadilla cosaca lenta', 3, '6 por lado', 30, 'Baja de lado lo que puedas.', 'Aductores'),
      e('Sentadilla profunda sostenida', 2, '45 s', 30, 'Codos empujando las rodillas.', 'Cadera y tobillos'),
      e('Estiramiento de femoral sentado', 2, '40 s', 15, 'Espalda larga.', 'Femoral'),
    ],
  },
  {
    id: 'movilidad-gym-x1', parte: 'movilidad', lugar: 'gym', nivel: 'Principiante', titulo: 'Enfriamiento del guerrero', minutos: 15, objetivo: 'Movilidad',
    descripcion: 'Al terminar cualquier rutina, para recuperar mejor.',
    ejercicios: [
      e('Rodillo de espuma en piernas', 1, '2 min', 15, 'Despacio por cuádriceps y femoral.', 'Piernas'),
      e('Rodillo de espuma en espalda alta', 1, '90 s', 15, 'Manos detrás de la cabeza.', 'Espalda alta'),
      e('Estiramiento de dorsal en polea', 2, '30 s por lado', 15, 'Cadera atrás.', 'Dorsales'),
      e('Estiramiento de pantorrilla en escalón', 2, '30 s por lado', 15, 'Talón abajo.', 'Pantorrillas'),
      e('Colgado pasivo en barra', 2, '30 s', 30, 'Suelta todo el cuerpo.', 'Columna y hombros'),
    ],
  },
  {
    id: 'movilidad-gym-x2', parte: 'movilidad', lugar: 'gym', nivel: 'Intermedio', titulo: 'Hombros libres', minutos: 20, objetivo: 'Movilidad',
    descripcion: 'Para hombros cargados de tanto press.',
    ejercicios: [
      e('Dislocaciones con liga', 3, '10', 20, 'Brazos rectos; abre más si duele.', 'Hombros'),
      e('Face pull con rotación externa', 3, '15', 30, 'Ligero y lento.', 'Hombro posterior'),
      e('Rotación externa en polea', 3, '12 por lado', 20, 'Codo pegado.', 'Manguito rotador'),
      e('Estiramiento de pecho en el marco de la puerta', 2, '40 s por lado', 15, 'Da un paso al frente.', 'Pecho'),
      e('Colgado activo en la barra', 3, '20 s', 30, 'Sube y baja los hombros.', 'Hombros'),
    ],
  },
];

// v4: 120 rutinas mas (2 por parte, lugar y nivel), en data/rutinasV4/
// v5: 66 rutinas con ejercicios nuevos (12 de espalda), en data/rutinasV5/
// v6: 60 rutinas mas (1 por parte, lugar y nivel), en data/rutinasV6/

// Cada vez que se agregan rutinas a la plantilla sube la version; quien ya guardo antes
// recibe solas las nuevas (sin tocar ni revivir las que borro o edito).
export const PLANTILLA_VERSION = 6;
const IDS_V2 = new Set(RUTINAS_V2.map(r => r.id));
const IDS_V3 = new Set(RUTINAS_V3.map(r => r.id));
const IDS_V4 = new Set(RUTINAS_V4.map(r => r.id));
const IDS_V5 = new Set(RUTINAS_V5.map(r => r.id));
const IDS_V6 = new Set(RUTINAS_V6.map(r => r.id));
const versionDe = (id: string) => (IDS_V6.has(id) ? 6 : IDS_V5.has(id) ? 5 : IDS_V4.has(id) ? 4 : IDS_V3.has(id) ? 3 : IDS_V2.has(id) ? 2 : 1);
const TODAS = [...RUTINAS_BASE, ...RUTINAS_V2, ...RUTINAS_V3, ...RUTINAS_V4, ...RUTINAS_V5, ...RUTINAS_V6];

export const aplicarPlantilla = (data: RutinasData): RutinasData => {
  const desde = data.plantilla ?? 1;
  if (desde >= PLANTILLA_VERSION) return data;
  const ids = new Set(data.rutinas.map(r => r.id));
  const partes = new Set(data.partes.map(p => p.id));
  const nuevas = TODAS.filter(r => versionDe(r.id) > desde && !ids.has(r.id) && partes.has(r.parte));
  return { ...data, rutinas: [...data.rutinas, ...nuevas], plantilla: PLANTILLA_VERSION };
};

export const DEFAULT_RUTINAS: RutinasData = { partes: PARTES_BASE, rutinas: TODAS, plantilla: PLANTILLA_VERSION };

// Dia del año local: una parte del cuerpo por dia, igual para todos
const diaLocal = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

export const rutinasVisibles = (data: RutinasData, parte: string, lugar: Lugar): Rutina[] =>
  data.rutinas
    .filter(r => r.parte === parte && r.lugar === lugar && !r.oculta)
    .sort((a, b) => NIVELES.indexOf(a.nivel) - NIVELES.indexOf(b.nivel));

// Solo cuentan para "hoy" las partes que tienen alguna rutina publicada
export const parteDelDia = (data: RutinasData): ParteCuerpo => {
  const conRutinas = data.partes.filter(p => data.rutinas.some(r => r.parte === p.id && !r.oculta));
  const lista = conRutinas.length ? conRutinas : data.partes;
  return lista[diaLocal() % lista.length];
};

// La que conviene hacer ahora: una que todavía no has hecho (de tu nivel si se sabe);
// si ya hiciste todas, la que hiciste hace más tiempo. Así no se repite siempre la misma.
export const rutinaSugerida = (
  data: RutinasData, parte: string, lugar: Lugar,
  hechas: { id: string; fecha: string }[], nivel?: Nivel,
): Rutina | undefined => {
  let list = rutinasVisibles(data, parte, lugar);
  const delSitio = list.filter(r => !r.id.startsWith('mia-'));
  if (delSitio.length) list = delSitio;
  if (nivel) { const n = list.filter(r => r.nivel === nivel); if (n.length) list = n; }
  if (!list.length) return undefined;
  const ultima = new Map<string, string>();
  for (const h of hechas) if (!ultima.has(h.id) || h.fecha > (ultima.get(h.id) || '')) ultima.set(h.id, h.fecha);
  const nuevas = list.filter(r => !ultima.has(r.id));
  if (nuevas.length) return nuevas.find(r => r.destacada) || (nivel ? undefined : nuevas.find(r => r.nivel === 'Intermedio')) || nuevas[0];
  return [...list].sort((a, b) => (ultima.get(a.id) || '').localeCompare(ultima.get(b.id) || ''))[0];
};

// La rutina que se abre primero: la destacada, si no la intermedia, si no la primera
export const rutinaPrincipal = (data: RutinasData, parte: string, lugar: Lugar): Rutina | undefined => {
  const list = rutinasVisibles(data, parte, lugar);
  return list.find(r => r.destacada) || list.find(r => r.nivel === 'Intermedio') || list[0];
};
