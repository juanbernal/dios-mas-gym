import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const MOVILIDAD_V6: Rutina[] = [
  r('movilidad', 'casa', 'Principiante', 1, {
    titulo: 'Despierta con el salmo', minutos: 8, objetivo: 'Movilidad',
    descripcion: 'Ocho minutos al levantarte, aún en pijama. Este es el día que hizo el Señor (Salmos 118:24).',
    calentamiento: ['3 respiraciones profundas sentado en la cama'],
    ejercicios: [
      e('Estiramiento de brazos arriba en la cama', 1, '30 s', 0, 'Estírate como gato.', 'Cuerpo completo'),
      e('Rodillas al pecho en la cama', 1, '30 s', 0, 'Abraza las piernas.', 'Espalda baja'),
      e('Giro de columna acostado', 1, '30 s por lado', 0, 'Rodillas a un lado.', 'Columna'),
      e('Sentado: círculos de cuello y hombros', 1, '1 min', 0, 'Suave.', 'Cuello y hombros'),
      e('De pie: alcanzar el techo y tocar los pies', 1, '5', 0, 'Despacio.', 'Cuerpo completo'),
      e('De pie: inclinaciones laterales', 1, '5 por lado', 0, 'Brazo arriba.', 'Costados'),
    ],
  }),
  r('movilidad', 'casa', 'Intermedio', 1, {
    titulo: 'Muñecas y antebrazos', minutos: 12, objetivo: 'Movilidad',
    descripcion: 'Para quien usa mucho el celular, la computadora o hace lagartijas y pino: muñecas fuertes y sin dolor.',
    calentamiento: ['10 aperturas de manos'],
    ejercicios: [
      e('Círculos de muñeca con dedos entrelazados', 2, '10 por lado', 10, 'Lento.', 'Muñecas'),
      e('Balanceo en cuatro puntos con dedos al frente', 2, '10', 10, 'Lleva el peso adelante y atrás.', 'Muñecas'),
      e('Balanceo con dedos hacia las rodillas', 2, '10', 10, 'Suave.', 'Antebrazos'),
      e('Elevación de palmas en el piso', 2, '10', 10, 'Dedos en el piso, levanta las palmas.', 'Antebrazos'),
      e('Lagartijas de nudillos de rodillas', 2, '8', 20, 'Sobre una toalla.', 'Muñecas'),
      e('Estiramiento de flexores y extensores', 2, '30 s cada uno', 10, 'Brazo al frente, jala los dedos.', 'Antebrazos'),
    ],
  }),
  r('movilidad', 'casa', 'Avanzado', 1, {
    titulo: 'Puente y backbend', minutos: 25, objetivo: 'Movilidad',
    descripcion: 'Progresión al puente completo de espalda y extensión torácica profunda. Calienta bien y no fuerces el cuello.',
    calentamiento: ['3 min de trote', '10 gato-camello', '10 cobras', '10 rotaciones de hombro'],
    ejercicios: [
      e('Cobra con codos estirados', 3, '20 s', 15, 'Hombros lejos de las orejas.', 'Espalda'),
      e('Camello de rodillas', 3, '20 s', 15, 'Manos en los talones.', 'Espalda y cadera'),
      e('Puente con hombros elevados en sillón', 3, '20 s', 30, 'Más fácil que desde el piso.', 'Espalda alta'),
      e('Puente completo', 3, '15 s', 45, 'Brazos y piernas estirados.', 'Espalda y hombros'),
      e('Caminata de manos en la pared (bajar a puente)', 3, '3', 60, 'Espalda a la pared, baja con las manos.', 'Espalda'),
      e('Postura del niño', 2, '45 s', 15, 'Compensa.', 'Espalda'),
    ],
  }),
  r('movilidad', 'gym', 'Principiante', 1, {
    titulo: 'Rodillo de espuma paso a paso', minutos: 15, objetivo: 'Movilidad',
    descripcion: 'Aprende a usar el rodillo en cada zona: 1 minuto despacio por músculo, buscando los puntos tensos.',
    calentamiento: ['3 min de bicicleta'],
    ejercicios: [
      e('Rodillo en pantorrillas', 1, '1 min', 10, 'Cruza una pierna encima para más presión.', 'Pantorrillas'),
      e('Rodillo en femoral', 1, '1 min', 10, 'Gira un poco a los lados.', 'Femoral'),
      e('Rodillo en cuádriceps', 1, '1 min', 10, 'Boca abajo.', 'Cuádriceps'),
      e('Rodillo en banda lateral del muslo', 1, '1 min por lado', 10, 'Si duele mucho, apoya más el pie.', 'Muslo lateral'),
      e('Rodillo en glúteo', 1, '1 min por lado', 10, 'Tobillo sobre la rodilla.', 'Glúteo'),
      e('Rodillo en dorsales', 1, '1 min por lado', 10, 'De lado, brazo arriba.', 'Dorsales'),
      e('Rodillo en espalda alta', 1, '1 min', 0, 'Manos en la nuca.', 'Espalda alta'),
    ],
  }),
  r('movilidad', 'gym', 'Intermedio', 1, {
    titulo: 'Estiramiento con liga (PNF)', minutos: 20, objetivo: 'Movilidad',
    descripcion: 'Estiramiento PNF: estira, aprieta el músculo 5 s contra la liga, suelta y estira más. Ganas rango rápido.',
    calentamiento: ['5 min de bicicleta'],
    ejercicios: [
      e('PNF de femoral con liga', 3, '3 ciclos por lado', 15, 'Empuja 5 s contra la liga, suelta y jala más.', 'Femoral'),
      e('PNF de cuádriceps de lado', 3, '3 ciclos por lado', 15, 'Liga en el pie.', 'Cuádriceps'),
      e('PNF de pecho en el marco', 2, '3 ciclos por lado', 15, 'Empuja el marco 5 s y avanza.', 'Pecho'),
      e('PNF de aductores sentado (mariposa)', 2, '3 ciclos', 15, 'Rodillas empujan contra las manos 5 s.', 'Aductores'),
      e('PNF de pantorrilla con liga', 2, '3 ciclos por lado', 15, 'Empuja la punta y jala.', 'Pantorrillas'),
      e('PNF de hombro con liga detrás', 2, '3 ciclos por lado', 15, 'Brazo atrás.', 'Hombros'),
    ],
  }),
  r('movilidad', 'gym', 'Avanzado', 1, {
    titulo: 'Movilidad para halterofilia', minutos: 25, objetivo: 'Movilidad',
    descripcion: 'Rack frontal, sentadilla de arranque y muñecas: la movilidad que exigen los levantamientos olímpicos.',
    calentamiento: ['5 min de remo', '10 dislocaciones con palo'],
    ejercicios: [
      e('Estiramiento de rack frontal en barra', 3, '30 s', 20, 'Barra en el soporte, codos arriba.', 'Muñecas y dorsales'),
      e('Sentadilla de arranque con palo', 3, '8', 30, 'Agarre ancho, brazos arriba.', 'Hombros y cadera'),
      e('Sots press con barra sola', 3, '5', 45, 'Press desde abajo de la sentadilla.', 'Hombros y cadera'),
      e('Estiramiento de tríceps y dorsal con banda', 2, '40 s por lado', 15, 'Codo arriba.', 'Tríceps y dorsales'),
      e('Sentadilla profunda con pausa y barra sola', 3, '5 x 5 s', 30, 'Pecho arriba.', 'Cadera y tobillos'),
      e('Rotación torácica en cuatro puntos', 2, '8 por lado', 15, 'Mano en la nuca.', 'Espalda alta'),
    ],
  }),
];
