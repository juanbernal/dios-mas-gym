import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const CARDIO_V5: Rutina[] = [
  r('cardio', 'casa', 'Principiante', 1, {
    titulo: 'Boxeo de fe', minutos: 20, objetivo: 'Quemar grasa',
    descripcion: 'Combinaciones de boxeo de sombra en rounds de 2 minutos. Pelea la buena batalla de la fe (1 Timoteo 6:12).',
    calentamiento: ['1 min de pasos de boxeador en el lugar', '10 círculos de brazos', '10 rotaciones de torso'],
    ejercicios: [
      e('Round 1: jab y directo', 1, '2 min', 45, 'Golpe con la mano de adelante y luego la de atrás.', 'Cardio y hombros'),
      e('Round 2: ganchos', 1, '2 min', 45, 'Codo a 90°, gira la cadera.', 'Oblicuos y hombros'),
      e('Round 3: uppercuts', 1, '2 min', 45, 'De abajo hacia arriba.', 'Hombros'),
      e('Round 4: esquivas y golpes', 1, '2 min', 45, 'Agáchate a los lados y responde.', 'Piernas y cardio'),
      e('Round 5: combinación libre', 1, '2 min', 45, 'Todo lo aprendido.', 'Cardio'),
      e('Round final: golpes rápidos', 1, '1 min', 0, 'Sin parar.', 'Cardio'),
    ],
  }),
  r('cardio', 'casa', 'Intermedio', 1, {
    titulo: 'Cardio de futbolista', minutos: 30, objetivo: 'Resistencia',
    descripcion: 'Agilidad y cambio de dirección: escalera imaginaria, sprints cortos y saltos laterales. En el patio o el parque.',
    calentamiento: ['3 min de trote', 'Skipping 30 s', 'Talones al glúteo 30 s', 'Pasos laterales 30 s'],
    ejercicios: [
      e('Pies rápidos en el lugar', 4, '20 s', 40, 'Pasitos muy rápidos sobre las puntas.', 'Cardio'),
      e('Escalera imaginaria (dentro-fuera)', 4, '30 s', 30, 'Dibuja una escalera con gis o cinta.', 'Agilidad'),
      e('Sprint de ida y vuelta (5-10-5)', 4, '1', 60, 'Conos a 5 m: corre, toca, regresa.', 'Agilidad'),
      e('Saltos laterales sobre una línea', 4, '30 s', 30, 'Pies juntos.', 'Cardio'),
      e('Desplazamiento lateral de defensa', 4, '20 s', 30, 'Bajo y sin cruzar los pies.', 'Piernas'),
      e('Sprints de 20 m', 6, '1', 45, 'Regresa caminando.', 'Cardio'),
    ],
  }),
  r('cardio', 'casa', 'Avanzado', 1, {
    titulo: 'Escalera de burpees y sprints', minutos: 30, objetivo: 'Quemar grasa',
    descripcion: 'Escalera descendente 10-9-8... hasta 1 de burpees, con 30 s de rodillas altas entre cada escalón.',
    calentamiento: ['3 min de trote', '10 sentadillas', '5 burpees lentos', '20 jumping jacks'],
    ejercicios: [
      e('Burpees en escalera 10 a 1', 1, '55 en total', 0, '10, luego 9, luego 8... hasta 1.', 'Cuerpo completo'),
      e('Rodillas altas entre escalones', 10, '30 s', 0, 'Después de cada escalón de burpees.', 'Cardio'),
      e('Saltos de estrella', 3, '15', 45, 'Abre brazos y piernas en el aire.', 'Cardio'),
      e('Sprint en el lugar', 3, '20 s', 40, 'Al máximo.', 'Cardio'),
      e('Respiración de recuperación', 1, '2 min', 0, 'Inhala 4 s, exhala 6 s.', 'Relajación'),
    ],
  }),
  r('cardio', 'gym', 'Principiante', 1, {
    titulo: 'Cardio en circuito suave', minutos: 35, objetivo: 'Quemar grasa',
    descripcion: 'Cinco minutos en cada máquina, cambiando sin parar. Así no te aburres y trabajas distintos músculos.',
    calentamiento: ['3 min de caminata suave'],
    ejercicios: [
      e('Caminadora', 1, '5 min', 0, 'Paso rápido.', 'Cardio'),
      e('Remo ergómetro', 1, '5 min', 0, 'Piernas, cuerpo, brazos.', 'Cardio y espalda'),
      e('Bicicleta reclinada', 1, '5 min', 0, 'Resistencia media.', 'Cardio'),
      e('Elíptica', 1, '5 min', 0, 'Usa los brazos.', 'Cardio'),
      e('Escaladora', 1, '5 min', 0, 'Sin recargarte.', 'Cardio y glúteo'),
      e('Caminata y estiramiento', 1, '5 min', 0, 'Enfriar.', 'Cardio'),
    ],
  }),
  r('cardio', 'gym', 'Intermedio', 1, {
    titulo: 'Bici de spinning', minutos: 40, objetivo: 'Resistencia',
    descripcion: 'Clase de spinning por tu cuenta: subidas con resistencia, sprints sentado y de pie. Pon tu playlist.',
    calentamiento: ['5 min de pedaleo suave'],
    ejercicios: [
      e('Subida sentado', 3, '3 min', 60, 'Resistencia alta, 60-70 rpm.', 'Piernas y cardio'),
      e('Subida de pie', 3, '2 min', 60, 'De pie en los pedales.', 'Glúteo y cardio'),
      e('Sprint sentado', 6, '30 s', 30, 'Resistencia media, máxima velocidad.', 'Cardio'),
      e('Sprint de pie', 4, '20 s', 40, 'Al máximo.', 'Cardio'),
      e('Pedaleo suave (enfriar)', 1, '5 min', 0, 'Baja todo.', 'Cardio'),
    ],
  }),
  r('cardio', 'gym', 'Avanzado', 1, {
    titulo: 'Intervalos noruegos 4 x 4', minutos: 45, objetivo: 'Resistencia',
    descripcion: 'Cuatro bloques de 4 minutos al 85-95% del pulso máximo con 3 minutos suave entre ellos. Uno de los métodos con más evidencia para el corazón.',
    calentamiento: ['10 min de trote progresivo'],
    ejercicios: [
      e('Intervalo fuerte en caminadora inclinada', 4, '4 min', 180, 'Respiras fuerte pero aguantas los 4 min. Recupera 3 min caminando.', 'Cardio'),
      e('Caminata suave', 1, '5 min', 0, 'Enfriar.', 'Cardio'),
      e('Estiramiento de piernas', 1, '3 min', 0, 'Pantorrilla, cuádriceps, femoral.', 'Piernas'),
    ],
  }),
];
