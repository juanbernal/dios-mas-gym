import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const COMPLETO_V6: Rutina[] = [
  r('completo', 'casa', 'Principiante', 1, {
    titulo: 'Diez minutos con Dios', minutos: 12, objetivo: 'Resistencia',
    descripcion: 'Para los días sin tiempo: 10 minutos, 5 ejercicios, 2 vueltas. Algo siempre es mejor que nada.',
    calentamiento: ['1 min de marcha con brazos'],
    ejercicios: [
      e('Sentadillas', 2, '45 s', 15, 'A tu ritmo.', 'Piernas'),
      e('Lagartijas inclinadas', 2, '45 s', 15, 'En la mesa o el sillón.', 'Pecho'),
      e('Remo con toalla en la puerta', 2, '45 s', 15, 'Jala con la espalda.', 'Espalda'),
      e('Puente de glúteo', 2, '45 s', 15, 'Aprieta arriba.', 'Glúteo'),
      e('Plancha de rodillas', 2, '45 s', 15, 'Respira.', 'Abdomen'),
      e('Oración de cierre', 1, '1 min', 0, 'Agradece por el cuerpo que te dio.', 'Relajación'),
    ],
  }),
  r('completo', 'casa', 'Intermedio', 1, {
    titulo: 'Death by: reto de minutos', minutos: 25, objetivo: 'Resistencia',
    descripcion: 'Minuto 1 haces 1 repetición, minuto 2 haces 2, minuto 3 haces 3... hasta que no puedas terminar en el minuto. Dos ejercicios, dos retos.',
    calentamiento: ['2 min de trote', '5 burpees lentos', '10 sentadillas'],
    ejercicios: [
      e('Death by burpees', 1, '+1 cada minuto', 180, 'Anota en qué minuto fallaste. Descansa 3 min.', 'Cuerpo completo'),
      e('Death by sentadillas con salto', 1, '+2 cada minuto', 120, 'Empieza con 2 y suma 2.', 'Piernas'),
      e('Remo invertido bajo mesa', 3, '10', 60, 'Para equilibrar.', 'Espalda'),
      e('Plancha', 2, '45 s', 30, 'Final.', 'Abdomen'),
    ],
  }),
  r('completo', 'casa', 'Avanzado', 1, {
    titulo: 'Fuerza con mochila pesada (5 x 5)', minutos: 45, objetivo: 'Fuerza',
    descripcion: 'El 5x5 llevado a casa: una mochila de 15-25 kg, cinco series de cinco en los básicos. Simple y brutal.',
    calentamiento: ['3 min de saltar cuerda', '10 sentadillas', '10 lagartijas', '5 remos con mochila ligera'],
    ejercicios: [
      e('Sentadilla frontal con mochila pesada', 5, '5', 120, 'Abrazada al pecho.', 'Piernas'),
      e('Lagartijas con mochila pesada', 5, '5', 120, 'Mochila en la espalda.', 'Pecho'),
      e('Dominadas con mochila', 5, '5', 120, 'O remo invertido con mochila.', 'Espalda'),
      e('Peso muerto a una pierna con mochila', 3, '5 por lado', 90, 'Lento.', 'Femoral'),
      e('Press arriba con mochila', 3, '5', 90, 'De pie.', 'Hombros'),
      e('Paseo con mochila abrazada', 2, '60 s', 60, 'Final.', 'Abdomen'),
    ],
  }),
  r('completo', 'gym', 'Principiante', 1, {
    titulo: 'Cuerpo completo en 30 minutos', minutos: 30, objetivo: 'Quemar grasa',
    descripcion: 'Poco tiempo en el gym: superseries de máquinas para todo el cuerpo con poco descanso.',
    calentamiento: ['3 min de caminadora', '10 sentadillas al aire'],
    ejercicios: [
      e('A1. Prensa de piernas', 3, '12', 0, 'Pasa al A2.', 'Piernas'),
      e('A2. Jalón al pecho', 3, '12', 60, 'Descansa 1 min.', 'Espalda'),
      e('B1. Press de pecho en máquina', 3, '12', 0, 'Pasa al B2.', 'Pecho'),
      e('B2. Curl femoral', 3, '12', 60, 'Descansa 1 min.', 'Femoral'),
      e('C1. Press de hombro en máquina', 3, '12', 0, 'Pasa al C2.', 'Hombros'),
      e('C2. Crunch en máquina', 3, '15', 60, 'Descansa 1 min.', 'Abdomen'),
    ],
  }),
  r('completo', 'gym', 'Intermedio', 1, {
    titulo: 'Strongman de la fe', minutos: 50, objetivo: 'Fuerza',
    descripcion: 'Cargar, empujar y arrastrar: entrenamiento de hombre fuerte con lo que hay en el gym (discos, mancuernas, trineo o saco).',
    calentamiento: ['5 min de remo', '10 swings ligeros', '10 sentadillas goblet'],
    ejercicios: [
      e('Paseo del granjero pesado', 4, '30 m', 90, 'Lo más pesado que puedas con buena postura.', 'Agarre y trapecio'),
      e('Carga de saco o balón pesado al hombro', 4, '5', 90, 'Del piso al hombro; alterna lados.', 'Cuerpo completo'),
      e('Empuje de trineo', 4, '20 m', 90, 'Si no hay trineo, empuja discos sobre una toalla.', 'Piernas'),
      e('Caminata Zercher con barra', 3, '20 m', 90, 'Barra en los codos.', 'Abdomen y espalda'),
      e('Press de log o barra gruesa', 3, '5', 120, 'O press con mancuernas pesadas.', 'Hombros'),
      e('Arrastre de disco hacia atrás', 3, '20 m', 60, 'Jala una cuerda atada al disco caminando atrás.', 'Cuádriceps'),
    ],
  }),
  r('completo', 'gym', 'Avanzado', 1, {
    titulo: 'Complejo con barra', minutos: 40, objetivo: 'Quemar grasa',
    descripcion: 'Complejo de barra sin soltarla: peso muerto, remo, cargada, frontal, press y sentadilla trasera. 6 vueltas con peso moderado.',
    calentamiento: ['5 min de remo', 'Complejo con barra sola x 2 vueltas'],
    ejercicios: [
      e('Peso muerto con barra', 6, '6', 0, 'Sin soltar la barra en todo el complejo.', 'Espalda y piernas'),
      e('Remo con barra', 6, '6', 0, 'Torso a 45°.', 'Espalda'),
      e('Cargada colgada', 6, '6', 0, 'Desde los muslos.', 'Potencia'),
      e('Sentadilla frontal', 6, '6', 0, 'Codos altos.', 'Piernas'),
      e('Press militar', 6, '6', 0, 'Estricto.', 'Hombros'),
      e('Sentadilla trasera', 6, '6', 120, 'Pasa la barra detrás de la cabeza; descansa 2 min.', 'Piernas'),
    ],
  }),
];
