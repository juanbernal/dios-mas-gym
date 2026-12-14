import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const COMPLETO_V5: Rutina[] = [
  r('completo', 'casa', 'Principiante', 1, {
    titulo: 'Fuerza funcional para el día a día', minutos: 25, objetivo: 'Técnica',
    descripcion: 'Levantarte del piso, cargar al bebé o las bolsas, subir escaleras: ejercicios que hacen fácil la vida diaria.',
    calentamiento: ['1 min de marcha', '10 círculos de brazos', '10 rotaciones de cadera'],
    ejercicios: [
      e('Levantarse del piso sin manos', 3, '5', 45, 'Siéntate en el piso y párate; usa una mano si hace falta.', 'Cuerpo completo'),
      e('Peso muerto con garrafa (levantar del piso)', 3, '10', 45, 'Como si cargaras una caja: cadera atrás.', 'Espalda y piernas'),
      e('Subida al escalón con bolsas', 3, '8 por lado', 45, 'Bolsas del súper en las manos.', 'Piernas'),
      e('Lagartija en mesa a levantarte', 3, '8', 45, 'Lagartija inclinada y párate derecho.', 'Pecho'),
      e('Remo con mochila', 3, '10', 45, 'Espalda recta.', 'Espalda'),
      e('Cargar a la altura del pecho', 3, '30 s', 45, 'Abraza una mochila o garrafa y camina.', 'Abdomen'),
      e('Equilibrio en un pie', 2, '30 s por lado', 15, 'Cerca de una pared.', 'Equilibrio'),
    ],
  }),
  r('completo', 'casa', 'Intermedio', 1, {
    titulo: 'Complejo con mochila', minutos: 30, objetivo: 'Quemar grasa',
    descripcion: 'Un complejo: seis ejercicios seguidos con la misma mochila sin soltarla. 5 vueltas con 90 s de descanso.',
    calentamiento: ['2 min de trote', '10 sentadillas', '10 remos con mochila vacía'],
    ejercicios: [
      e('Peso muerto con mochila', 5, '8', 0, 'Sin soltar la mochila en todo el complejo.', 'Espalda y piernas'),
      e('Remo con mochila', 5, '8', 0, 'Torso inclinado.', 'Espalda'),
      e('Cargada al pecho con mochila', 5, '8', 0, 'Del muslo al pecho con impulso de cadera.', 'Potencia'),
      e('Sentadilla frontal con mochila', 5, '8', 0, 'Mochila abrazada al pecho.', 'Piernas'),
      e('Press arriba con mochila', 5, '8', 0, 'Empuja al techo.', 'Hombros'),
      e('Zancada atrás con mochila', 5, '8 por lado', 90, 'Fin de vuelta: suelta y descansa.', 'Piernas'),
    ],
  }),
  r('completo', 'casa', 'Avanzado', 1, {
    titulo: 'Chipper del Calvario', minutos: 45, objetivo: 'Resistencia',
    descripcion: 'Un "chipper": una lista larga que vas "picando" de arriba a abajo una sola vez. Anota tu tiempo.',
    calentamiento: ['3 min de trote', '10 burpees lentos', '10 sentadillas con salto', '5 dominadas'],
    ejercicios: [
      e('Burpees', 1, '50', 0, 'Pártelos como quieras.', 'Cuerpo completo'),
      e('Dominadas o remo invertido', 1, '40', 0, 'Bajo la mesa si no hay barra.', 'Espalda'),
      e('Sentadillas con salto', 1, '60', 0, 'Aterriza suave.', 'Piernas'),
      e('Lagartijas', 1, '50', 0, 'Pecho al piso.', 'Pecho'),
      e('Zancadas con mochila', 1, '40 (20 por lado)', 0, 'Mochila pesada.', 'Piernas'),
      e('V-ups', 1, '40', 0, 'Toca los pies.', 'Abdomen'),
      e('Saltos de cuerda', 1, '200', 0, 'Final.', 'Cardio'),
    ],
  }),
  r('completo', 'gym', 'Principiante', 1, {
    titulo: 'Empuja, jala, carga', minutos: 45, objetivo: 'Fuerza',
    descripcion: 'Rutina de fuerza de cuerpo completo para tus primeros meses: 3 series de 8 con peso que suba cada semana.',
    calentamiento: ['5 min de remo suave', '10 sentadillas', '10 lagartijas inclinadas'],
    ejercicios: [
      e('Prensa de piernas', 3, '8', 90, 'Peso que cueste un poco.', 'Piernas'),
      e('Press inclinado con mancuernas', 3, '8', 90, 'Controlado.', 'Pecho'),
      e('Jalón al pecho agarre neutro', 3, '8', 90, 'Pecho arriba.', 'Espalda'),
      e('Peso muerto rumano con mancuernas', 3, '8', 90, 'Cadera atrás.', 'Femoral'),
      e('Remo sentado en máquina', 3, '8', 75, 'Aprieta.', 'Espalda'),
      e('Press de hombro en máquina', 3, '8', 75, 'Espalda pegada.', 'Hombros'),
      e('Paseo del granjero', 3, '30 m', 60, 'Mancuernas pesadas.', 'Agarre y abdomen'),
    ],
  }),
  r('completo', 'gym', 'Intermedio', 1, {
    titulo: 'Atleta híbrido', minutos: 60, objetivo: 'Fuerza',
    descripcion: 'Fuerza y acondicionamiento en una sesión: dos básicos pesados y luego un circuito de 12 minutos.',
    calentamiento: ['5 min de remo', 'Sentadilla con barra sola x 10', 'Dominadas x 5'],
    ejercicios: [
      e('Sentadilla frontal', 4, '5', 150, 'Codos altos.', 'Piernas'),
      e('Press de banca inclinado', 4, '6', 120, 'Pausa en el pecho.', 'Pecho'),
      e('Dominadas con lastre ligero', 3, '6', 120, 'Equilibrio de jalón.', 'Espalda'),
      e('Circuito 12 min: kettlebell swing', 1, '15 por vuelta', 0, 'Alterna con los dos siguientes sin parar.', 'Glúteo'),
      e('Circuito: wall balls', 1, '12 por vuelta', 0, 'Balón a la marca.', 'Piernas y hombros'),
      e('Circuito: remo ergómetro', 1, '12 calorías por vuelta', 0, 'Cuenta tus vueltas.', 'Cardio'),
    ],
  }),
  r('completo', 'gym', 'Avanzado', 1, {
    titulo: 'Halterofilia básica', minutos: 60, objetivo: 'Fuerza',
    descripcion: 'Cargada de potencia, envión y arranque colgado: los levantamientos más explosivos. Solo si ya conoces la técnica o tienes quien te corrija.',
    calentamiento: ['5 min de remo', 'Movilidad de muñeca, hombro y cadera', 'Con barra sola: 3 x 5 de cada movimiento'],
    ejercicios: [
      e('Cargada de potencia (power clean)', 5, '3', 150, 'Barra pegada al cuerpo; recibe en media sentadilla.', 'Potencia'),
      e('Envión de potencia (push jerk)', 4, '3', 150, 'Impulso de piernas y mete el cuerpo bajo la barra.', 'Hombros y potencia'),
      e('Arranque colgado (hang snatch)', 4, '2', 150, 'Agarre ancho; desde la rodilla.', 'Potencia'),
      e('Sentadilla frontal', 3, '5', 150, 'Fuerza para recibir.', 'Piernas'),
      e('Jalón de cargada (clean pull)', 3, '4', 120, 'Más peso que la cargada; extiende y encoge.', 'Espalda y piernas'),
      e('Remo con barra', 3, '8', 90, 'Espalda alta fuerte.', 'Espalda'),
    ],
  }),
];
