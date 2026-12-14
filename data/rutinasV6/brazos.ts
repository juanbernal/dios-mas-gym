import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const BRAZOS_V6: Rutina[] = [
  r('brazos', 'casa', 'Principiante', 1, {
    titulo: 'Brazos con mochila', minutos: 20, objetivo: 'Hipertrofia',
    descripcion: 'Una mochila con libros sirve para curl, extensiones y martillo. Ajusta el peso sacando o metiendo libros.',
    calentamiento: ['1 min de círculos de brazos', '10 rotaciones de muñeca', '10 curls con mochila vacía'],
    ejercicios: [
      e('Curl con mochila agarrada del asa', 3, '10', 45, 'Una mano, codo pegado; cambia.', 'Bíceps'),
      e('Extensión sobre la cabeza con mochila', 3, '10', 45, 'Dos manos, codos al techo.', 'Tríceps'),
      e('Curl con mochila abrazada', 3, '10', 45, 'Antebrazos bajo la mochila, sube al pecho.', 'Bíceps'),
      e('Patada de tríceps con mochila', 3, '10 por lado', 30, 'Inclinado, codo fijo.', 'Tríceps'),
      e('Lagartijas cerradas en la pared', 3, '12', 30, 'Manos juntas en la pared.', 'Tríceps'),
      e('Sostener la mochila con brazos a 90°', 2, '20 s', 30, 'Codos doblados.', 'Bíceps y antebrazos'),
    ],
  }),
  r('brazos', 'casa', 'Intermedio', 1, {
    titulo: 'Brazos en tiempo bajo tensión', minutos: 25, objetivo: 'Hipertrofia',
    descripcion: 'Curl y extensiones lentas (4 s bajando) y series 1.5: sin pesas pesadas, igual crecen los brazos.',
    calentamiento: ['2 min de saltos', '10 curls ligeros', '10 fondos fáciles'],
    ejercicios: [
      e('Curl con garrafas 4 s bajando', 4, '8', 60, 'Sube en 1 s.', 'Bíceps'),
      e('Fondos en silla 1.5', 4, '8', 60, 'Abajo, medio, abajo, arriba.', 'Tríceps'),
      e('Curl martillo 1.5', 3, '8', 60, 'Mismo método.', 'Braquial'),
      e('Press francés con mochila 4 s bajando', 3, '8', 60, 'Acostado en el piso.', 'Tríceps'),
      e('Curl inverso lento', 3, '10', 45, 'Palmas abajo.', 'Antebrazos'),
      e('Lagartijas diamante lentas', 2, '6', 60, '4 s bajando.', 'Tríceps'),
    ],
  }),
  r('brazos', 'casa', 'Avanzado', 1, {
    titulo: 'Brazos en barra y anillos', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Curl corporal en barra, extensiones en toallas y dominadas supinas con pausa: brazos de calistenia.',
    calentamiento: ['3 min de saltar cuerda', 'Colgado 20 s', '5 dominadas supinas'],
    ejercicios: [
      e('Curl corporal en toallas colgadas', 4, '8', 90, 'Cuerpo inclinado, solo doblas codos.', 'Bíceps'),
      e('Extensión de tríceps en toallas colgadas', 4, '8', 90, 'Inclinado al frente, estira los codos.', 'Tríceps'),
      e('Dominadas supinas cerradas con pausa', 3, '5', 120, 'Pausa arriba 2 s.', 'Bíceps'),
      e('Fondos en barra recta', 3, '8', 90, 'Arriba de la barra.', 'Tríceps'),
      e('Curl isométrico colgado a 90°', 3, '15 s', 60, 'Colgado con codos doblados.', 'Bíceps'),
      e('Lagartijas de tríceps en pared (inclinadas)', 2, 'Al fallo', 60, 'Final.', 'Tríceps'),
    ],
  }),
  r('brazos', 'gym', 'Principiante', 1, {
    titulo: 'Brazos con mancuernas sentado', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Sentado en un banco con respaldo, no hay forma de hacer trampa. Aprende a mover solo el codo.',
    calentamiento: ['5 min de elíptica', '10 curls ligeros', '10 extensiones ligeras'],
    ejercicios: [
      e('Curl alterno sentado', 3, '10 por lado', 60, 'Gira la palma al subir.', 'Bíceps'),
      e('Extensión de tríceps sentado con mancuerna', 3, '12', 60, 'Dos manos, detrás de la cabeza.', 'Tríceps'),
      e('Curl martillo sentado', 3, '10', 45, 'Palmas mirándose.', 'Braquial'),
      e('Press francés acostado con mancuernas', 3, '10', 60, 'Palmas mirándose.', 'Tríceps'),
      e('Curl concentrado sentado', 2, '10 por lado', 45, 'Codo en el muslo.', 'Bíceps'),
      e('Curl de muñeca sentado', 2, '15', 30, 'Antebrazos en las rodillas.', 'Antebrazos'),
    ],
  }),
  r('brazos', 'gym', 'Intermedio', 1, {
    titulo: 'Myo-reps de brazos', minutos: 40, objetivo: 'Hipertrofia',
    descripcion: 'Myo-reps en poleas: bombeo intenso en poco tiempo y fácil para las articulaciones.',
    calentamiento: ['5 min de remo', 'Curl ligero x 15', 'Extensión ligera x 15'],
    ejercicios: [
      e('Curl con barra Z', 3, '8', 90, 'Pesado primero.', 'Bíceps'),
      e('Press cerrado en Smith', 3, '8', 90, 'Pesado primero.', 'Tríceps'),
      e('Curl en polea baja (myo-reps)', 1, '15 + 5 + 5 + 5', 60, '5 respiraciones entre mini series.', 'Bíceps'),
      e('Extensión con cuerda (myo-reps)', 1, '15 + 5 + 5 + 5', 60, 'Mismo método.', 'Tríceps'),
      e('Curl martillo con cuerda (myo-reps)', 1, '15 + 5 + 5', 60, 'Mismo método.', 'Braquial'),
      e('Extensión sobre la cabeza en polea (myo-reps)', 1, '15 + 5 + 5', 60, 'Mismo método.', 'Tríceps'),
    ],
  }),
  r('brazos', 'gym', 'Avanzado', 1, {
    titulo: 'Brazos en pirámide doble', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'Pirámide que sube y baja: 12-10-8-6-8-10-12. Peso máximo en la serie de 6 y luego regresa.',
    calentamiento: ['5 min de remo', 'Curl ligero x 15', 'Extensión ligera x 15'],
    ejercicios: [
      e('Curl con barra en pirámide doble', 7, '12-10-8-6-8-10-12', 60, 'Sube y baja el peso.', 'Bíceps'),
      e('Press francés con barra Z en pirámide doble', 7, '12-10-8-6-8-10-12', 60, 'Mismo método.', 'Tríceps'),
      e('Curl Spider en barra Z', 3, '12', 45, 'Pecho en banco inclinado.', 'Bíceps'),
      e('Fondos con lastre', 3, '8', 90, 'Torso recto.', 'Tríceps'),
      e('Curl inverso en polea', 3, '12', 45, 'Antebrazos.', 'Antebrazos'),
    ],
  }),
];
