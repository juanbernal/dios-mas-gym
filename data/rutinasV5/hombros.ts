import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const HOMBROS_V5: Rutina[] = [
  r('hombros', 'casa', 'Principiante', 1, {
    titulo: 'Hombros con liga', minutos: 22, objetivo: 'Hipertrofia',
    descripcion: 'Una liga bajo los pies da resistencia que aumenta al subir: ideal para hombros sin mancuernas.',
    calentamiento: ['1 min de círculos de brazos', '15 separaciones de liga', '10 rotaciones externas con liga'],
    ejercicios: [
      e('Press de hombro con liga bajo los pies', 3, '12', 45, 'De pie, empuja arriba.', 'Hombros'),
      e('Elevación lateral con liga', 3, '12', 45, 'Hasta la altura del hombro.', 'Hombro lateral'),
      e('Elevación frontal con liga', 3, '12', 45, 'Brazos casi rectos.', 'Hombro frontal'),
      e('Separación de liga sobre la cabeza', 3, '12', 30, 'Brazos arriba, abre la liga hasta detrás de la cabeza.', 'Hombro posterior'),
      e('Rotación externa con liga', 3, '12 por lado', 30, 'Codo pegado a la cintura.', 'Manguito rotador'),
      e('Remo al mentón con liga', 3, '12', 30, 'Codos arriba hasta el hombro.', 'Hombro lateral y trapecio'),
      e('Estiramiento de hombro posterior', 2, '30 s por lado', 15, 'Brazo cruzado.', 'Hombros'),
    ],
  }),
  r('hombros', 'casa', 'Intermedio', 1, {
    titulo: 'Hombros de oso y cangrejo', minutos: 28, objetivo: 'Resistencia',
    descripcion: 'Caminatas de animal que cargan peso en los hombros: fuerza, estabilidad y cardio a la vez.',
    calentamiento: ['2 min de saltos', 'Muñecas: círculos', '10 toques de hombro'],
    ejercicios: [
      e('Caminata de oso adelante y atrás', 3, '30 s', 45, 'Rodillas cerca del piso.', 'Hombros'),
      e('Caminata de cangrejo', 3, '30 s', 45, 'Cadera arriba.', 'Hombro posterior'),
      e('Lagartija pica con toque de pie', 3, '6 por lado', 60, 'Arriba, toca el pie contrario.', 'Hombros'),
      e('Plancha con levantamiento de brazo en Y', 3, '8 por lado', 45, 'Brazo en diagonal al frente.', 'Hombros y abdomen'),
      e('Inchworm con lagartija', 3, '6', 60, 'Camina con las manos, lagartija y regresa.', 'Hombros y pecho'),
      e('Press arriba con garrafas alternado', 3, '10 por lado', 45, 'Abdomen firme.', 'Hombros'),
      e('Círculos de brazos con botellas', 2, '30 s', 30, 'Pequeños, rápidos.', 'Hombro lateral'),
    ],
  }),
  r('hombros', 'casa', 'Avanzado', 1, {
    titulo: 'Pino libre', minutos: 40, objetivo: 'Fuerza',
    descripcion: 'Del pino en la pared al pino libre: equilibrio, fuerza y control total de los hombros.',
    calentamiento: ['3 min de saltar cuerda', 'Muñecas: círculos y estiramientos', 'Pino en la pared 30 s'],
    ejercicios: [
      e('Pino de pecho a la pared', 4, '30-45 s', 75, 'Cuerpo recto, mirada entre las manos.', 'Hombros'),
      e('Despegue de la pared (toques)', 4, '5 intentos', 60, 'Separa los pies de la pared y busca el equilibrio.', 'Equilibrio'),
      e('Patada al pino libre', 4, '5 intentos', 60, 'Aprende a salir rodando o girando.', 'Equilibrio'),
      e('Lagartijas en pino con déficit', 3, '4', 120, 'Manos en libros.', 'Hombros'),
      e('Elevación de pino desde pica (press to handstand asistido)', 3, '3', 120, 'Pies en silla, intenta subir las piernas.', 'Hombros y abdomen'),
      e('Pájaros con mochila', 3, '15', 45, 'Equilibrio de hombro posterior.', 'Hombro posterior'),
      e('Elevación escapular en pino', 2, '8', 60, 'En pino, sube y baja los hombros.', 'Trapecio'),
    ],
  }),
  r('hombros', 'gym', 'Principiante', 1, {
    titulo: 'Hombros sentado y con apoyo', minutos: 40, objetivo: 'Técnica',
    descripcion: 'Todo con respaldo o apoyo de pecho para aislar el hombro sin trampas.',
    calentamiento: ['5 min de elíptica', 'Rotación externa en polea x 12', 'Press ligero x 15'],
    ejercicios: [
      e('Press con mancuernas sentado con respaldo', 3, '10', 75, 'Respaldo a 80°.', 'Hombros'),
      e('Elevación lateral sentado', 3, '12', 45, 'Sin balanceo.', 'Hombro lateral'),
      e('Elevación lateral con pecho en banco inclinado', 3, '12', 45, 'Boca abajo, brazos abren a los lados.', 'Hombro lateral'),
      e('Elevación frontal alterna sentado', 3, '10 por lado', 45, 'Hasta los ojos.', 'Hombro frontal'),
      e('Pájaros sentado inclinado', 3, '12', 45, 'Pecho en los muslos.', 'Hombro posterior'),
      e('Encogimientos sentado con mancuernas', 2, '15', 30, 'Pausa arriba.', 'Trapecio'),
      e('Face pull', 2, '15', 30, 'Salud del hombro.', 'Hombro posterior'),
    ],
  }),
  r('hombros', 'gym', 'Intermedio', 1, {
    titulo: 'Hombros con landmine y kettlebell', minutos: 50, objetivo: 'Hipertrofia',
    descripcion: 'Press en landmine (cómodo para hombros sensibles), press de pesa rusa boca abajo y Z-press sentado en el piso.',
    calentamiento: ['5 min de remo', 'Halos con kettlebell x 10', 'Separaciones con liga x 15'],
    ejercicios: [
      e('Press landmine a una mano', 4, '10 por lado', 75, 'Arrodillado o de pie.', 'Hombros'),
      e('Z-press con mancuernas', 3, '8', 90, 'Sentado en el piso con piernas estiradas.', 'Hombros y abdomen'),
      e('Press de kettlebell boca abajo (bottoms-up)', 3, '6 por lado', 60, 'La pesa al revés: exige control.', 'Hombros y agarre'),
      e('Elevación lateral en Y en polea', 3, '12', 45, 'Dos poleas bajas cruzadas, sube en Y.', 'Hombro lateral'),
      e('Remo alto en polea con cuerda', 3, '12', 45, 'Codos arriba y afuera.', 'Hombro posterior'),
      e('Halo con kettlebell', 3, '8 por lado', 45, 'Rodea la cabeza.', 'Hombros'),
      e('Elevación lateral parcial (arriba)', 2, '20', 45, 'Solo la mitad de arriba.', 'Hombro lateral'),
    ],
  }),
  r('hombros', 'gym', 'Avanzado', 1, {
    titulo: 'Bradford y press tras nuca', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'Variantes clásicas de culturismo para hombro: press Bradford, press tras nuca con carga moderada y Scott press. Solo si tus hombros tienen buena movilidad.',
    calentamiento: ['5 min de remo', 'Dislocaciones con palo x 15', 'Face pull x 20'],
    ejercicios: [
      e('Press Bradford con barra', 4, '8', 90, 'Pasa la barra de enfrente a atrás sin bloquear arriba.', 'Hombros'),
      e('Press tras nuca en Smith', 3, '8-10', 90, 'Peso moderado; baja hasta las orejas.', 'Hombros'),
      e('Scott press con mancuernas', 3, '10', 75, 'Codos abiertos, mancuernas giradas.', 'Hombro lateral'),
      e('Elevación lateral pesada con pausa', 3, '8', 60, 'Pausa 1 s arriba.', 'Hombro lateral'),
      e('Pájaros acostado en banco plano', 3, '12', 45, 'De lado, una mano a la vez.', 'Hombro posterior'),
      e('Encogimientos detrás del cuerpo', 3, '12', 60, 'Barra detrás.', 'Trapecio'),
      e('Elevación lateral a una mano en polea descendente', 2, '12 + 8 + 6', 60, 'Final.', 'Hombro lateral'),
    ],
  }),
];
