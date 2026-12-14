import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const GLUTEO_V6: Rutina[] = [
  r('gluteo', 'casa', 'Principiante', 1, {
    titulo: 'Glúteo de pie', minutos: 18, objetivo: 'Técnica',
    descripcion: 'Sin bajar al piso: todo de pie apoyado en una pared o silla. Ideal para hacer mientras cocinas o ves la tele.',
    calentamiento: ['1 min de marcha', '10 balanceos de pierna por lado', '10 sentadillas a medias'],
    ejercicios: [
      e('Patada atrás de pie', 3, '12 por lado', 30, 'Pierna recta, aprieta arriba.', 'Glúteo'),
      e('Patada lateral de pie', 3, '12 por lado', 30, 'Sin inclinar el torso.', 'Glúteo medio'),
      e('Sentadilla con pausa arriba apretando', 3, '12', 30, 'Aprieta el glúteo 2 s arriba.', 'Glúteo'),
      e('Círculos de pierna de pie', 3, '8 por lado', 30, 'Círculos grandes.', 'Glúteo medio'),
      e('Zancada estática corta', 3, '8 por lado', 45, 'Torso inclinado al frente.', 'Glúteo'),
      e('Puente de pie contra la pared', 3, '15', 30, 'Espalda a la pared, empuja la cadera al frente.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'casa', 'Intermedio', 1, {
    titulo: 'Glúteo en isometría', minutos: 25, objetivo: 'Fuerza',
    descripcion: 'Sostener las posiciones donde el glúteo está más corto: quema, pero desarrolla conexión y fuerza.',
    calentamiento: ['2 min de marcha', '15 puentes', '10 caminatas laterales'],
    ejercicios: [
      e('Puente sostenido con liga', 3, '45 s', 45, 'Rodillas empujando afuera.', 'Glúteo'),
      e('Sentadilla sumo isométrica abajo', 3, '30 s', 45, 'Rodillas afuera.', 'Glúteo y aductores'),
      e('Patada atrás sostenida', 3, '20 s por lado', 30, 'En cuatro puntos, pierna arriba quieta.', 'Glúteo'),
      e('Plancha lateral con pierna arriba', 3, '15 s por lado', 30, 'Abducción sostenida.', 'Glúteo medio'),
      e('Búlgara isométrica abajo', 3, '20 s por lado', 45, 'Rodilla de atrás a 3 cm del piso.', 'Glúteo'),
      e('Puente a una pierna con pulsos', 3, '15 por lado', 30, 'Pequeños rebotes arriba.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'casa', 'Avanzado', 1, {
    titulo: 'Glúteo de velocista', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Saltos, sprints en el lugar y trabajo a una pierna. El glúteo de atleta se hace con potencia.',
    calentamiento: ['3 min de trote', 'Skipping 30 s', '10 puentes', '5 saltos suaves'],
    ejercicios: [
      e('Saltos de zancada alternos', 4, '10', 75, 'Explosivo.', 'Glúteo (potencia)'),
      e('Saltos laterales a una pierna', 4, '6 por lado', 60, 'Como patinador pero más lejos.', 'Glúteo medio'),
      e('Hip thrust a una pierna explosivo', 4, '8 por lado', 60, 'Sube rápido, baja lento.', 'Glúteo'),
      e('Step-up explosivo en silla', 3, '6 por lado', 75, 'Despega el pie de arriba.', 'Glúteo'),
      e('Sprint en el lugar con rodillas altas', 4, '15 s', 45, 'Al máximo.', 'Glúteo y cardio'),
      e('Peso muerto a una pierna con mochila pesada', 3, '8 por lado', 60, 'Lento.', 'Glúteo y femoral'),
    ],
  }),
  r('gluteo', 'gym', 'Principiante', 1, {
    titulo: 'Glúteo con liga y banco', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Rutina para principiantes en una esquina del gym: banco, liga y una mancuerna.',
    calentamiento: ['5 min de escaladora', 'Caminata lateral con liga x 15'],
    ejercicios: [
      e('Puente con espalda en banco y liga', 3, '15', 45, 'Abre las rodillas arriba.', 'Glúteo'),
      e('Sentadilla al banco con liga', 3, '12', 45, 'Toca el banco y sube.', 'Glúteo'),
      e('Patada de rana en banco', 3, '15', 30, 'Boca abajo en el banco, rodillas abiertas, sube talones.', 'Glúteo'),
      e('Abducción sentado con liga', 3, '20', 30, 'Inclinado al frente.', 'Glúteo medio'),
      e('Step-up bajo con mancuerna', 3, '10 por lado', 45, 'Banco bajo.', 'Glúteo'),
      e('Puente a una pierna en banco', 2, '10 por lado', 45, 'Final.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'gym', 'Intermedio', 1, {
    titulo: 'Myo-reps de glúteo', minutos: 45, objetivo: 'Hipertrofia',
    descripcion: 'Myo-reps en máquinas de glúteo: una serie larga y mini series con respiraciones. Bombeo máximo.',
    calentamiento: ['5 min de escaladora', '15 puentes', 'Hip thrust ligero x 12'],
    ejercicios: [
      e('Hip thrust con barra pesado', 4, '8', 120, 'Primero lo pesado.', 'Glúteo'),
      e('Patada en polea (myo-reps)', 1, '15 + 5 + 5 + 5 por lado', 60, '5 respiraciones entre mini series.', 'Glúteo'),
      e('Abducción en máquina (myo-reps)', 1, '20 + 6 + 6 + 6', 60, 'Mismo método.', 'Glúteo medio'),
      e('Sentadilla búlgara en Smith', 3, '10 por lado', 90, 'Torso al frente.', 'Glúteo'),
      e('Hiperextensión a 45° (myo-reps)', 1, '15 + 5 + 5 + 5', 60, 'Enfoque glúteo.', 'Glúteo'),
      e('Puente en máquina con pausa', 2, '12', 60, 'Final.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'gym', 'Avanzado', 1, {
    titulo: 'Contraste de glúteo', minutos: 55, objetivo: 'Fuerza',
    descripcion: 'Pesado seguido de explosivo: hip thrust pesado + saltos, sumo pesado + swings. Fuerza y potencia juntas.',
    calentamiento: ['5 min de remo', '10 swings ligeros', 'Hip thrust: 50% x 8, 70% x 4'],
    ejercicios: [
      e('A1. Hip thrust con barra pesado', 4, '5', 0, '85%.', 'Glúteo'),
      e('A2. Salto al cajón', 4, '4', 150, 'Inmediato después del thrust.', 'Potencia'),
      e('B1. Peso muerto sumo', 3, '5', 0, 'Pesado.', 'Glúteo y aductores'),
      e('B2. Kettlebell swing explosivo', 3, '10', 150, 'Máxima velocidad.', 'Glúteo (potencia)'),
      e('Zancada búlgara con déficit y barra', 3, '8 por lado', 90, 'Pie de adelante sobre disco.', 'Glúteo'),
      e('Pull-through pesado en polea', 3, '12', 60, 'Final.', 'Glúteo'),
    ],
  }),
];
