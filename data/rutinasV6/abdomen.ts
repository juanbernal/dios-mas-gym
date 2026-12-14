import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const ABDOMEN_V6: Rutina[] = [
  r('abdomen', 'casa', 'Principiante', 1, {
    titulo: 'Abdomen en la silla', minutos: 15, objetivo: 'Técnica',
    descripcion: 'Sentado en la orilla de una silla firme: abdomen sin tirarte al piso. Ideal en la oficina.',
    calentamiento: ['1 min de marcha sentado', '10 rotaciones de torso sentado'],
    ejercicios: [
      e('Rodillas al pecho sentado', 3, '12', 30, 'Manos en la orilla, inclínate atrás.', 'Abdomen bajo'),
      e('Giros de torso sentado con botella', 3, '10 por lado', 30, 'Cadera quieta.', 'Oblicuos'),
      e('Inclinación atrás sostenida sentado', 3, '20 s', 30, 'Brazos cruzados, espalda recta.', 'Abdomen'),
      e('Elevación de una pierna estirada sentado', 3, '10 por lado', 30, 'Sin recargarte.', 'Abdomen bajo'),
      e('Crunch oblicuo sentado', 3, '10 por lado', 30, 'Codo a la rodilla contraria.', 'Oblicuos'),
      e('Respiración abdominal sentado', 2, '1 min', 15, 'Exhala largo apretando el ombligo.', 'Transverso'),
    ],
  }),
  r('abdomen', 'casa', 'Intermedio', 1, {
    titulo: 'Abdomen en escalera', minutos: 20, objetivo: 'Resistencia',
    descripcion: 'Escalera de 2 a 20 repeticiones de dos ejercicios alternados, subiendo de 2 en 2. Termina cuando completes 20.',
    calentamiento: ['2 min de trote', '10 dead bugs', 'Plancha 20 s'],
    ejercicios: [
      e('Escalera: navajas (sit-up en V)', 1, '2-4-6... hasta 20', 0, 'Alterna con el siguiente en cada escalón.', 'Abdomen'),
      e('Escalera: elevación de cadera en plancha (pike)', 1, '2-4-6... hasta 20', 0, 'Desde plancha alta sube la cadera.', 'Abdomen'),
      e('Plancha con alcance al frente', 3, '8 por lado', 30, 'Brazo al frente, cadera quieta.', 'Abdomen'),
      e('Abdominal mariposa', 3, '15', 30, 'Plantas juntas, rodillas abiertas, sube a tocar los pies.', 'Abdomen'),
      e('Plancha lateral con giro', 2, '8 por lado', 30, 'Mano bajo el cuerpo y regresa.', 'Oblicuos'),
    ],
  }),
  r('abdomen', 'casa', 'Avanzado', 1, {
    titulo: 'Abdomen de gimnasta en el piso', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Compresión, tuck planche y hollow: el abdomen que sostiene a los gimnastas, en el piso de tu casa.',
    calentamiento: ['2 min de saltar cuerda', '10 hollow rocks', 'Estiramiento de femoral 30 s'],
    ejercicios: [
      e('Elevación de piernas en compresión (sentado)', 4, '10', 60, 'Sentado con piernas rectas, levántalas sin manos.', 'Abdomen y flexores'),
      e('Tuck planche en el piso (o con libros)', 4, '10 s', 75, 'Rodillas al pecho, pies arriba solo con las manos.', 'Abdomen y hombros'),
      e('Hollow con brazos y piernas en tijera', 3, '20 s', 45, 'Mueve las piernas en tijera en hollow.', 'Abdomen'),
      e('Plancha RKC con pausa', 3, '20 s', 45, 'Máxima tensión.', 'Abdomen'),
      e('Arch hold (superman sostenido)', 3, '20 s', 45, 'Equilibra con el abdomen.', 'Espalda baja'),
      e('V-sit sostenido', 3, '15 s', 60, 'Brazos al frente o en el piso.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'gym', 'Principiante', 1, {
    titulo: 'Abdomen en colchoneta del gym', minutos: 20, objetivo: 'Técnica',
    descripcion: 'Rutina básica en colchoneta con un disco ligero y una mancuerna.',
    calentamiento: ['5 min de bicicleta', '10 dead bugs'],
    ejercicios: [
      e('Crunch con disco en el pecho', 3, '12', 30, 'Disco ligero.', 'Abdomen'),
      e('Elevación de piernas con mancuerna entre los pies', 3, '10', 45, 'Mancuerna ligera.', 'Abdomen bajo'),
      e('Giros rusos con mancuerna', 3, '10 por lado', 30, 'Pies en el piso.', 'Oblicuos'),
      e('Plancha con alcance alterno', 3, '8 por lado', 30, 'Cadera quieta.', 'Abdomen'),
      e('Dead bug con disco', 3, '8 por lado', 30, 'Disco arriba con brazos rectos.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'gym', 'Intermedio', 1, {
    titulo: 'Abdomen en suspensión (TRX)', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Con correas de suspensión (TRX) o anillos: pies colgados y abdomen trabajando al 100%.',
    calentamiento: ['5 min de remo', 'Plancha 30 s', '10 escaladores'],
    ejercicios: [
      e('Rodillas al pecho en TRX', 3, '12', 45, 'Pies en las correas, plancha alta.', 'Abdomen bajo'),
      e('Pike en TRX', 3, '10', 60, 'Sube la cadera.', 'Abdomen'),
      e('Plancha en TRX con antebrazos', 3, '30 s', 45, 'Pies colgados.', 'Abdomen'),
      e('Rodillas a los lados en TRX', 3, '8 por lado', 45, 'Rodillas a cada codo.', 'Oblicuos'),
      e('Rollout de pie en TRX', 3, '10', 60, 'Manos en las correas, inclínate al frente.', 'Abdomen'),
      e('Plancha lateral en TRX', 2, '20 s por lado', 45, 'Pies en las correas.', 'Oblicuos'),
    ],
  }),
  r('abdomen', 'gym', 'Avanzado', 1, {
    titulo: 'Abdomen con barra', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Rollout con barra de pie, landmine a los lados y elevaciones pesadas: abdomen para levantar mucho.',
    calentamiento: ['5 min de remo', '10 hollow rocks', 'Rollout de rodillas x 8'],
    ejercicios: [
      e('Rollout con barra de pie', 4, '5', 120, 'Si no sale, desde rodillas con pausa.', 'Abdomen'),
      e('Landmine con rotación de pie (arcos)', 3, '8 por lado', 60, 'Brazos rectos, la barra dibuja un arco.', 'Oblicuos'),
      e('Elevación de piernas colgado a la barra con pausa', 3, '8', 75, 'Pies a la barra.', 'Abdomen'),
      e('Press Pallof con barra landmine', 3, '10 por lado', 45, 'Barra al pecho, empuja al frente.', 'Oblicuos'),
      e('Sit-up con barra (press arriba)', 3, '8', 75, 'Barra ligera arriba al subir.', 'Abdomen'),
      e('Plancha con barra en la espalda', 2, '30 s', 60, 'Barra con poco peso.', 'Abdomen'),
    ],
  }),
];
