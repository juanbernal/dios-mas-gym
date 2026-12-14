import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const CARDIO_V6: Rutina[] = [
  r('cardio', 'casa', 'Principiante', 1, {
    titulo: 'Caminata de oración', minutos: 30, objetivo: 'Resistencia',
    descripcion: 'Sal a caminar orando. Cada 5 minutos cambias el ritmo y el motivo de oración. Cuerpo y espíritu en movimiento.',
    calentamiento: ['3 min de caminata lenta respirando hondo'],
    ejercicios: [
      e('Caminata tranquila: gratitud', 1, '5 min', 0, 'Da gracias por tu día.', 'Cardio'),
      e('Caminata rápida: familia', 1, '5 min', 0, 'Ora por tu casa.', 'Cardio'),
      e('Caminata tranquila: amigos', 1, '5 min', 0, 'Ora por tus amigos.', 'Cardio'),
      e('Caminata rápida con brazos: tu país', 1, '5 min', 0, 'Brazos activos.', 'Cardio'),
      e('Subida o escaleras: tus metas', 1, '3 min', 0, 'Busca una cuesta.', 'Piernas y cardio'),
      e('Caminata lenta: silencio', 1, '5 min', 0, 'Escucha.', 'Relajación'),
    ],
  }),
  r('cardio', 'casa', 'Intermedio', 1, {
    titulo: 'Dados del ejercicio', minutos: 25, objetivo: 'Quemar grasa',
    descripcion: 'Escribe 6 ejercicios del 1 al 6. Tira un dado (o usa el celular): lo que salga lo haces 45 s. 20 tiradas.',
    calentamiento: ['2 min de trote', '10 jumping jacks', '10 sentadillas'],
    ejercicios: [
      e('1: Burpees', 1, '45 s cada vez que salga', 15, 'Dale con todo.', 'Cuerpo completo'),
      e('2: Escaladores', 1, '45 s cada vez que salga', 15, 'Rápidos.', 'Abdomen y cardio'),
      e('3: Sentadilla con salto', 1, '45 s cada vez que salga', 15, 'Aterriza suave.', 'Piernas'),
      e('4: Jumping jacks', 1, '45 s cada vez que salga', 15, 'Ritmo alto.', 'Cardio'),
      e('5: Lagartijas', 1, '45 s cada vez que salga', 15, 'De rodillas vale.', 'Pecho'),
      e('6: Rodillas altas', 1, '45 s cada vez que salga', 15, 'Al máximo.', 'Cardio'),
    ],
  }),
  r('cardio', 'casa', 'Avanzado', 1, {
    titulo: 'Fartlek del monte', minutos: 40, objetivo: 'Resistencia',
    descripcion: 'Fartlek significa "juego de velocidad": corre al aire libre cambiando el ritmo según postes, árboles o cuadras.',
    calentamiento: ['5 min de trote suave', 'Skipping 2 x 20 m', '2 aceleraciones'],
    ejercicios: [
      e('Trote base', 1, '20 min en total', 0, 'Ritmo cómodo entre los cambios.', 'Cardio'),
      e('Aceleración de poste a poste', 8, '1 cuadra o 100 m', 0, 'Rápido entre dos postes, luego trote.', 'Cardio'),
      e('Subida rápida', 4, '1 cuesta', 0, 'Cada cuesta que encuentres, súbela fuerte.', 'Piernas y cardio'),
      e('Sprint final', 2, '30 s', 60, 'Al máximo.', 'Cardio'),
      e('Caminata y estiramiento', 1, '5 min', 0, 'Enfriar.', 'Cardio'),
    ],
  }),
  r('cardio', 'gym', 'Principiante', 1, {
    titulo: 'Remo para empezar', minutos: 25, objetivo: 'Técnica',
    descripcion: 'Aprende la técnica del remo ergómetro: piernas, cuerpo, brazos y de regreso al revés. Cardio que también fortalece la espalda.',
    calentamiento: ['3 min de caminata', 'Explicación: piernas, cuerpo, brazos'],
    ejercicios: [
      e('Remo solo piernas', 2, '1 min', 30, 'Brazos rectos, solo empuja con las piernas.', 'Piernas'),
      e('Remo piernas y cuerpo', 2, '1 min', 30, 'Agrega inclinarte atrás.', 'Espalda baja'),
      e('Remo completo suave', 3, '3 min', 60, 'Piernas, cuerpo, brazos.', 'Cardio'),
      e('Remo completo a ritmo constante', 1, '5 min', 0, '20-24 paladas por minuto.', 'Cardio'),
      e('Estiramiento de espalda y piernas', 1, '3 min', 0, 'Final.', 'Movilidad'),
    ],
  }),
  r('cardio', 'gym', 'Intermedio', 1, {
    titulo: 'Escalera de calorías', minutos: 35, objetivo: 'Quemar grasa',
    descripcion: 'En la bici de aire o el remo: 5-10-15-20-15-10-5 calorías con descanso igual al tiempo que tardaste.',
    calentamiento: ['5 min de bici suave', '10 sentadillas'],
    ejercicios: [
      e('Bici o remo: 5 calorías', 2, '5 cal', 30, 'Al principio y al final.', 'Cardio'),
      e('Bici o remo: 10 calorías', 2, '10 cal', 45, 'Fuerte.', 'Cardio'),
      e('Bici o remo: 15 calorías', 2, '15 cal', 60, 'Mantén el ritmo.', 'Cardio'),
      e('Bici o remo: 20 calorías', 1, '20 cal', 90, 'La cima de la escalera.', 'Cardio'),
      e('Caminata', 1, '5 min', 0, 'Enfriar.', 'Cardio'),
    ],
  }),
  r('cardio', 'gym', 'Avanzado', 1, {
    titulo: 'Triatlón de gym', minutos: 50, objetivo: 'Resistencia',
    descripcion: 'Tres disciplinas seguidas sin descanso: remo, bici y carrera. Anota tu tiempo total.',
    calentamiento: ['5 min suave en cada máquina'],
    ejercicios: [
      e('Remo ergómetro', 1, '2000 m', 0, 'Ritmo sostenible.', 'Cardio'),
      e('Bicicleta', 1, '8 km', 0, 'Resistencia media.', 'Cardio'),
      e('Carrera en caminadora', 1, '3 km', 0, 'Final fuerte el último km.', 'Cardio'),
      e('Caminata y estiramiento', 1, '5 min', 0, 'Enfriar.', 'Cardio'),
    ],
  }),
];
