import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const ABDOMEN_V5: Rutina[] = [
  r('abdomen', 'casa', 'Principiante', 1, {
    titulo: 'Oblicuos y cintura', minutos: 18, objetivo: 'Técnica',
    descripcion: 'Los costados del abdomen sostienen tu columna al girar y al cargar. Movimientos suaves para empezar.',
    calentamiento: ['1 min de marcha', '10 rotaciones de torso', '10 inclinaciones laterales'],
    ejercicios: [
      e('Crunch oblicuo acostado de lado', 3, '10 por lado', 30, 'Acerca la costilla a la cadera.', 'Oblicuos'),
      e('Limpiaparabrisas con rodillas dobladas', 3, '8 por lado', 30, 'Rodillas de lado a lado, hombros pegados.', 'Oblicuos'),
      e('Plancha lateral de rodillas con alcance', 3, '8 por lado', 30, 'Mete el brazo bajo el cuerpo y regresa.', 'Oblicuos'),
      e('Toques de talón', 3, '15 por lado', 30, 'Rápidos.', 'Oblicuos'),
      e('Elevación de cadera lateral', 3, '10 por lado', 30, 'Desde el antebrazo.', 'Oblicuos'),
      e('Bicho muerto con brazos', 3, '8 por lado', 30, 'Solo brazos, espalda pegada.', 'Abdomen'),
      e('Estiramiento lateral de pie', 2, '20 s por lado', 15, 'Brazo arriba, inclina.', 'Oblicuos'),
    ],
  }),
  r('abdomen', 'casa', 'Intermedio', 1, {
    titulo: 'Abdomen con toalla deslizante', minutos: 25, objetivo: 'Fuerza',
    descripcion: 'Dos toallas en piso liso convierten la plancha en un ejercicio de gimnasio: pike, cuchillas y escaladores deslizando.',
    calentamiento: ['2 min de trote', 'Plancha 20 s', '10 escaladores lentos'],
    ejercicios: [
      e('Pike deslizando los pies', 3, '8', 60, 'Desde plancha, sube la cadera arrastrando los pies.', 'Abdomen'),
      e('Rodillas al pecho deslizando', 3, '12', 45, 'Pies en las toallas.', 'Abdomen bajo'),
      e('Escaladores deslizando', 3, '30 s', 45, 'Sin rebote.', 'Abdomen'),
      e('Rollout con toallas en las manos', 3, '8', 60, 'Desde rodillas, desliza las manos al frente.', 'Abdomen'),
      e('Rodillas a un lado deslizando', 3, '8 por lado', 45, 'Rodillas al codo del mismo lado.', 'Oblicuos'),
      e('Plancha con brazos deslizando en círculo', 2, '6 por lado', 45, 'Mano dibuja un círculo.', 'Abdomen'),
      e('Hollow hold', 2, '30 s', 30, 'Final.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'casa', 'Avanzado', 1, {
    titulo: 'Abdomen colgado', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Barra en la puerta y abdomen de alto nivel: limpiaparabrisas colgado, L-sit colgado y elevaciones con pausa.',
    calentamiento: ['2 min de saltar cuerda', 'Colgado 20 s', '10 elevaciones de rodillas'],
    ejercicios: [
      e('Toes to bar estrictos', 4, '6-8', 90, 'Sin balanceo.', 'Abdomen'),
      e('Limpiaparabrisas colgado', 3, '5 por lado', 90, 'Piernas arriba y de lado a lado.', 'Oblicuos'),
      e('L-sit colgado', 3, '15-20 s', 60, 'Piernas rectas al frente.', 'Abdomen'),
      e('Elevación de piernas con pausa a 90°', 3, '6', 75, 'Pausa 3 s.', 'Abdomen bajo'),
      e('Círculos de piernas colgado', 3, '4 por lado', 75, 'Círculos grandes.', 'Abdomen y oblicuos'),
      e('Dragon flag negativo', 3, '4', 90, 'Baja en 5 s.', 'Abdomen'),
      e('Plancha lateral con pies elevados', 2, '20 s por lado', 45, 'Pies en silla.', 'Oblicuos'),
    ],
  }),
  r('abdomen', 'gym', 'Principiante', 1, {
    titulo: 'Abdomen de pie en polea', minutos: 25, objetivo: 'Técnica',
    descripcion: 'Todo de pie: anti-rotación, leñadores y crunch de pie. Fortalece el centro como se usa en la vida diaria.',
    calentamiento: ['5 min de elíptica', 'Rotaciones de torso x 10'],
    ejercicios: [
      e('Leñador en polea bajo a alto', 3, '10 por lado', 30, 'Gira desde la cadera.', 'Oblicuos'),
      e('Press Pallof caminando', 3, '6 pasos por lado', 30, 'Aléjate de la polea con brazos estirados.', 'Oblicuos'),
      e('Crunch de pie en polea alta', 3, '12', 30, 'Dobla el torso, no la cadera.', 'Abdomen'),
      e('Inclinación lateral en polea baja', 3, '12 por lado', 30, 'Sin girar.', 'Oblicuos'),
      e('Paseo con mancuerna al pecho', 3, '30 m', 45, 'Erguido.', 'Abdomen'),
      e('Plancha en banco', 2, '30 s', 30, 'Antebrazos en el banco.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'gym', 'Intermedio', 1, {
    titulo: 'Abdomen con balón y rueda', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Stir the pot, rueda, pike en balón y crunch con balón medicinal: mucha tensión en poco tiempo.',
    calentamiento: ['5 min de remo', '10 dead bugs', 'Plancha 30 s'],
    ejercicios: [
      e('Stir the pot en fitball', 3, '6 por lado', 45, 'Antebrazos en el balón, dibuja círculos.', 'Abdomen'),
      e('Pike en fitball', 3, '8', 60, 'Pies en el balón, sube la cadera.', 'Abdomen'),
      e('Rueda abdominal con pausa', 3, '8', 60, 'Pausa 1 s estirado.', 'Abdomen'),
      e('Crunch con balón medicinal arriba', 3, '12', 45, 'Balón sobre el pecho, súbelo al techo.', 'Abdomen'),
      e('Giro ruso con disco y pies arriba', 3, '12 por lado', 45, 'Despacio.', 'Oblicuos'),
      e('Elevación de piernas en banco plano', 3, '12', 45, 'Agárrate detrás de la cabeza.', 'Abdomen bajo'),
      e('Plancha con toques de hombro', 2, '12 por lado', 30, 'Cadera quieta.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'gym', 'Avanzado', 1, {
    titulo: 'Abdomen de carga pesada', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Paseos pesados, crunch con mucho peso y suitcase deadlift: un centro de hierro para los levantamientos grandes.',
    calentamiento: ['5 min de remo', '10 hollow rocks', 'Pallof ligero x 10 por lado'],
    ejercicios: [
      e('Peso muerto maleta (suitcase)', 4, '6 por lado', 90, 'Barra o mancuerna pesada a un lado; no te inclines.', 'Oblicuos'),
      e('Crunch en polea pesado', 4, '8-10', 75, 'Peso que cueste.', 'Abdomen'),
      e('Paseo del camarero (mancuerna arriba)', 3, '30 m por lado', 60, 'Brazo bloqueado.', 'Abdomen y hombros'),
      e('Rueda abdominal de pie o con disco', 3, '6', 90, 'Lento.', 'Abdomen'),
      e('Elevación de piernas colgado con mancuerna', 3, '8', 75, 'Mancuerna entre los pies.', 'Abdomen bajo'),
      e('Plancha con chaleco o disco', 3, '45 s', 60, 'Disco en la espalda.', 'Abdomen'),
      e('Landmine 180', 2, '8 por lado', 60, 'Barra de cadera a cadera.', 'Oblicuos'),
    ],
  }),
];
