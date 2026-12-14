import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const ESPALDA_V6: Rutina[] = [
  r('espalda', 'casa', 'Principiante', 1, {
    titulo: 'Espalda en el parque', minutos: 25, objetivo: 'Técnica',
    descripcion: 'Barras bajas del parque y juegos infantiles: remos australianos y colgados con aire libre.',
    calentamiento: ['3 min de caminata rápida', '10 círculos de brazos', 'Colgado de barra 10 s'],
    ejercicios: [
      e('Remo australiano en barra baja del parque', 3, '10', 60, 'Pies en el piso, cuerpo recto.', 'Dorsales'),
      e('Remo australiano con rodillas dobladas', 3, '12', 45, 'Más fácil.', 'Dorsales'),
      e('Colgado con pies apoyados', 3, '20 s', 30, 'Agarre y hombros abajo.', 'Agarre'),
      e('Dominada saltada con bajada lenta', 3, '5', 60, 'Salta arriba y baja en 3 s.', 'Dorsales'),
      e('Remo a una mano en poste con toalla', 3, '10 por lado', 45, 'Toalla alrededor del poste.', 'Dorsales'),
      e('Superman en el pasto', 3, '12', 30, 'Pausa arriba.', 'Espalda baja'),
      e('Estiramiento de dorsal en barra', 2, '30 s', 15, 'Agarrado, cadera atrás.', 'Dorsales'),
    ],
  }),
  r('espalda', 'casa', 'Intermedio', 1, {
    titulo: 'Espalda con isometrías', minutos: 28, objetivo: 'Fuerza',
    descripcion: 'Sostener posiciones difíciles construye fuerza real. Isometrías de remo, dominada y superman con mochila.',
    calentamiento: ['2 min de saltos', '10 Y-T-W', '10 remos con mochila ligera'],
    ejercicios: [
      e('Remo invertido sostenido arriba', 4, '15-20 s', 60, 'Pecho pegado a la mesa.', 'Dorsales'),
      e('Remo con mochila con pausa de 3 s', 3, '8', 60, 'Pausa arriba.', 'Dorsales'),
      e('Isométrico de dominada en 3 alturas', 3, '10 s cada una', 90, 'Arriba, a la mitad y casi abajo.', 'Dorsales'),
      e('Superman sostenido con mochila en las manos', 3, '20 s', 45, 'Mochila ligera al frente.', 'Espalda baja'),
      e('Remo con toalla isométrico a una mano', 3, '20 s por lado', 30, 'Jala con todo.', 'Dorsales'),
      e('Puente de espalda alta (puente de hombros)', 3, '20 s', 30, 'Codos en el piso, empuja el pecho arriba.', 'Espalda alta'),
      e('Colgado activo al fallo', 1, 'Al fallo', 0, 'Final.', 'Agarre'),
    ],
  }),
  r('espalda', 'casa', 'Avanzado', 1, {
    titulo: 'Dominadas de mil formas', minutos: 40, objetivo: 'Hipertrofia',
    descripcion: 'Volumen de dominadas en agarres variados: amplio, cerrado, neutro, mixto y con pausa. 70+ dominadas en total.',
    calentamiento: ['3 min de saltar cuerda', '10 dominadas escapulares', '5 dominadas fáciles'],
    ejercicios: [
      e('Dominadas agarre muy ancho', 3, '6', 90, 'Manos al doble de los hombros.', 'Dorsales'),
      e('Dominadas agarre cerrado supino', 3, '8', 90, 'Manos juntas.', 'Dorsales y bíceps'),
      e('Dominadas con pausa a la mitad', 3, '5', 90, 'Pausa 2 s a 90°.', 'Dorsales'),
      e('Dominadas agarre mixto', 3, '6', 90, 'Una palma adelante, otra atrás; cambia.', 'Dorsales'),
      e('Dominadas con rodillas al pecho', 3, '6', 90, 'Arriba sube las rodillas.', 'Dorsales y abdomen'),
      e('Dominadas de un brazo asistidas con toalla', 2, '3 por lado', 120, 'La otra mano en una toalla más abajo.', 'Dorsales'),
      e('Dominadas al fallo', 1, 'Al fallo', 0, 'Cuenta y anótalas.', 'Dorsales'),
    ],
  }),
  r('espalda', 'gym', 'Principiante', 1, {
    titulo: 'Espalda con kettlebell', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Solo una pesa rusa: remos, swings y peso muerto. Aprende la bisagra de cadera y a jalar con la espalda.',
    calentamiento: ['5 min de remo suave', '10 bisagras de cadera', '10 halos con kettlebell ligera'],
    ejercicios: [
      e('Peso muerto con kettlebell', 3, '10', 60, 'Pesa entre los pies.', 'Espalda baja y piernas'),
      e('Remo a una mano con kettlebell', 3, '10 por lado', 45, 'Mano libre en la rodilla.', 'Dorsales'),
      e('Swing de kettlebell a dos manos', 3, '12', 60, 'Cadera explosiva.', 'Glúteo y espalda baja'),
      e('Remo gorila con dos kettlebells', 3, '8 por lado', 60, 'Alternando.', 'Dorsales'),
      e('Encogimientos con kettlebells', 2, '15', 30, 'Pausa arriba.', 'Trapecio'),
      e('Paseo del maletín con kettlebell', 2, '30 m por lado', 45, 'Erguido.', 'Oblicuos y agarre'),
      e('Colgado pasivo', 2, '20 s', 30, 'Final.', 'Columna'),
    ],
  }),
  r('espalda', 'gym', 'Intermedio', 1, {
    titulo: 'Espalda 1.5 y pausas', minutos: 50, objetivo: 'Hipertrofia',
    descripcion: 'Repeticiones y media en jalones y remos: más tensión en el estiramiento, donde más crece el músculo.',
    calentamiento: ['5 min de remo', 'Jalón ligero x 15', 'Face pull x 15'],
    ejercicios: [
      e('Jalón al pecho 1.5', 4, '8', 90, 'Abajo, sube a la mitad, abajo, arriba.', 'Dorsales'),
      e('Remo sentado 1.5', 3, '10', 75, 'Mismo método.', 'Dorsales'),
      e('Remo con barra con pausa abajo', 3, '8', 90, 'Pausa 2 s con la barra colgando.', 'Dorsales'),
      e('Remo en máquina a una mano 1.5', 3, '8 por lado', 60, 'Lento.', 'Dorsales'),
      e('Pullover en polea con pausa', 3, '12', 45, 'Pausa abajo.', 'Dorsales'),
      e('Hiperextensión con pausa arriba', 3, '12', 45, 'Pausa 3 s.', 'Espalda baja'),
    ],
  }),
  r('espalda', 'gym', 'Avanzado', 1, {
    titulo: 'Cluster de peso muerto', minutos: 60, objetivo: 'Fuerza',
    descripcion: 'Peso muerto en racimo y remos pesados: fuerza máxima con técnica fresca en cada repetición.',
    calentamiento: ['5 min de bicicleta', 'Bisagras con palo', 'Peso muerto: 40% x 5, 60% x 3, 75% x 2, 85% x 1'],
    ejercicios: [
      e('Peso muerto en cluster', 5, '4 x 1', 180, '88-90%; suelta la barra 15 s entre repeticiones.', 'Espalda y piernas'),
      e('Remo con barra desde bloques', 4, '6', 120, 'Barra sobre bloques a media espinilla.', 'Dorsales'),
      e('Dominadas con lastre en cluster', 4, '3 x 2', 150, '15 s entre mini series.', 'Dorsales'),
      e('Remo Kroc pesado', 2, '15-20 por lado', 90, 'Mancuerna muy pesada.', 'Dorsales'),
      e('Encogimientos con trap bar', 3, '10', 75, 'Pesado.', 'Trapecio'),
      e('Paseo del granjero pesado', 3, '30 m', 90, 'Final.', 'Agarre'),
    ],
  }),
];
