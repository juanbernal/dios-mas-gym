import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const PECHO_V6: Rutina[] = [
  r('pecho', 'casa', 'Principiante', 1, {
    titulo: 'Pecho en el parque', minutos: 25, objetivo: 'Técnica',
    descripcion: 'Una banca y unas barras del parque bastan. Sal a tomar el sol y entrena el pecho al aire libre.',
    calentamiento: ['3 min de caminata rápida', '10 círculos de brazos', '10 lagartijas en la banca muy suaves'],
    ejercicios: [
      e('Lagartijas con manos en el respaldo de la banca', 3, '12', 45, 'Mientras más alto, más fácil.', 'Pecho'),
      e('Lagartijas con manos en el asiento de la banca', 3, '8-10', 60, 'Cuerpo recto.', 'Pecho'),
      e('Fondos en barras paralelas con pies en el piso', 3, '8', 60, 'Barras bajas; las piernas ayudan.', 'Pecho bajo y tríceps'),
      e('Lagartija con aplauso en la banca (suave)', 2, '6', 60, 'Empuja y aplaude, aterriza en la banca.', 'Pecho (potencia)'),
      e('Empuje isométrico contra un poste', 3, '15 s', 30, 'Manos en el poste, empuja como si quisieras moverlo.', 'Pecho'),
      e('Plancha en la banca', 2, '30 s', 30, 'Manos en la banca.', 'Abdomen'),
      e('Estiramiento de pecho en un árbol', 2, '30 s por lado', 15, 'Brazo en el tronco, gira.', 'Pecho'),
    ],
  }),
  r('pecho', 'casa', 'Intermedio', 1, {
    titulo: 'Repeticiones y media', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Cada repetición es "una y media": bajas, subes a la mitad, vuelves a bajar y subes completo. Más tiempo en la parte difícil.',
    calentamiento: ['2 min de jumping jacks', '10 lagartijas normales', '10 aperturas con toalla'],
    ejercicios: [
      e('Lagartijas 1.5', 4, '8', 75, 'Abajo, medio, abajo, arriba = 1.', 'Pecho'),
      e('Lagartijas declinadas 1.5', 3, '6', 75, 'Pies en silla.', 'Pecho alto'),
      e('Fondos en silla 1.5', 3, '8', 75, 'Torso inclinado.', 'Pecho bajo'),
      e('Press de piso con garrafas 1.5', 3, '10', 60, 'Codos tocan el piso.', 'Pecho'),
      e('Aperturas en el piso con garrafas 1.5', 3, '10', 60, 'Arco controlado.', 'Pecho'),
      e('Lagartijas con agarre cerrado y pausa', 2, '10', 60, 'Pausa abajo.', 'Pecho interno y tríceps'),
      e('Lagartijas al fallo (normales)', 1, 'Al fallo', 0, 'Final.', 'Pecho'),
    ],
  }),
  r('pecho', 'casa', 'Avanzado', 1, {
    titulo: 'Contraste: pesado y explosivo', minutos: 40, objetivo: 'Fuerza',
    descripcion: 'Método de contraste: una serie pesada seguida de una explosiva. Tu sistema nervioso aprende a reclutar más fibras.',
    calentamiento: ['3 min de saltar cuerda', '10 lagartijas', '5 lagartijas explosivas suaves'],
    ejercicios: [
      e('A1. Lagartijas con mochila muy pesada', 4, '5', 0, 'Mochila de 15-20 kg.', 'Pecho'),
      e('A2. Lagartijas con salto a cojines', 4, '5', 120, 'Manos aterrizan sobre cojines a los lados.', 'Pecho (potencia)'),
      e('B1. Fondos con mochila', 3, '6', 0, 'Lentos.', 'Pecho bajo'),
      e('B2. Lagartijas de caída (drop push-ups)', 3, '5', 120, 'Desde cojines caes al piso y rebotas arriba.', 'Pecho (potencia)'),
      e('Lagartijas a una mano asistidas con toalla', 3, '5 por lado', 90, 'La otra mano jala una toalla para ayudarte poco.', 'Pecho'),
      e('Aperturas deslizando a una mano', 2, '6 por lado', 90, 'Una mano fija y la otra desliza.', 'Pecho'),
      e('Lagartijas con pausa de 5 s abajo', 1, 'Al fallo', 0, 'Final.', 'Pecho'),
    ],
  }),
  r('pecho', 'gym', 'Principiante', 1, {
    titulo: 'Pecho con balón y mancuernas', minutos: 40, objetivo: 'Hipertrofia',
    descripcion: 'Press en fitball, press con balón medicinal y mancuernas: estabilidad y pecho al mismo tiempo.',
    calentamiento: ['5 min de elíptica', 'Rotaciones con liga', '10 lagartijas con manos en balón medicinal'],
    ejercicios: [
      e('Press con mancuernas en fitball', 3, '10', 75, 'Hombros sobre el balón, cadera arriba.', 'Pecho'),
      e('Aperturas en fitball', 3, '12', 60, 'Ligero.', 'Pecho'),
      e('Lagartijas con manos en balón medicinal', 3, '8', 60, 'Manos juntas sobre el balón.', 'Pecho interno'),
      e('Lanzamiento de pecho con balón a la pared', 3, '10', 45, 'Empuja el balón fuerte desde el pecho.', 'Pecho (potencia)'),
      e('Press inclinado en máquina a una mano', 3, '10 por lado', 60, 'Concéntrate en cada lado.', 'Pecho alto'),
      e('Pec deck con pausa', 2, '12', 45, 'Pausa 2 s cerrado.', 'Pecho'),
      e('Estiramiento de pecho en fitball', 2, '30 s', 15, 'Espalda sobre el balón, brazos abiertos.', 'Pecho'),
    ],
  }),
  r('pecho', 'gym', 'Intermedio', 1, {
    titulo: 'Myo-reps de pecho', minutos: 45, objetivo: 'Hipertrofia',
    descripcion: 'Myo-reps: una serie de activación de 12-15 y luego mini series de 3-5 con 5 respiraciones de descanso. Mucho estímulo en poco tiempo.',
    calentamiento: ['5 min de remo', 'Face pull x 15', 'Press ligero x 12'],
    ejercicios: [
      e('Press inclinado en Smith (myo-reps)', 1, '12 + 4 + 4 + 4 + 4', 120, '5 respiraciones entre mini series.', 'Pecho alto'),
      e('Press plano con mancuernas (myo-reps)', 1, '12 + 4 + 4 + 4', 120, 'Mismo método.', 'Pecho'),
      e('Cruce de poleas bajo a alto (myo-reps)', 1, '15 + 5 + 5 + 5', 90, 'Mismo método.', 'Pecho alto'),
      e('Press declinado con mancuernas', 3, '10', 90, 'Banco declinado suave.', 'Pecho bajo'),
      e('Aperturas en polea baja de rodillas', 3, '12', 60, 'De rodillas entre las poleas.', 'Pecho alto'),
      e('Fondos en paralelas (myo-reps)', 1, 'Al fallo + 3 + 3 + 3', 0, 'Final.', 'Pecho bajo'),
    ],
  }),
  r('pecho', 'gym', 'Avanzado', 1, {
    titulo: 'Cluster de banca', minutos: 60, objetivo: 'Fuerza',
    descripcion: 'Series en racimo (cluster): 5 repeticiones partidas en 5 sencillas con 15 s de pausa. Te deja usar 90% de tu máximo para más repeticiones.',
    calentamiento: ['5 min de remo', 'Rotaciones con liga', 'Banca: 40% x 8, 60% x 4, 75% x 2, 85% x 1'],
    ejercicios: [
      e('Press de banca en cluster', 5, '5 x 1', 180, '90% de tu máximo; 15 s entre cada repetición.', 'Pecho'),
      e('Press de banca con agarre cerrado', 3, '6', 150, 'Más tríceps.', 'Tríceps y pecho'),
      e('Press inclinado con mancuernas (fat grip)', 3, '8', 120, 'Si tienes agarres gruesos, úsalos.', 'Pecho alto'),
      e('Press en máquina convergente a una mano', 3, '10 por lado', 75, 'Lento.', 'Pecho'),
      e('Lagartijas con chaleco o disco', 3, 'Al fallo', 90, 'Disco en la espalda.', 'Pecho'),
      e('Face pull pesado', 3, '12', 45, 'Equilibrio.', 'Hombro posterior'),
    ],
  }),
];
