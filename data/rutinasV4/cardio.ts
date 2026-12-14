import type { Rutina } from '../rutinas';
import { e, r } from './_e';

export const CARDIO_V4: Rutina[] = [
  // ── Casa ──
  r('cardio', 'casa', 'Principiante', 1, {
    titulo: 'Baila con alabanza', minutos: 20, objetivo: 'Quemar grasa',
    descripcion: 'Pon tu playlist de Diosmasgym y muévete. Cada canción es un bloque: cardio que se disfruta y alegra el espíritu.',
    calentamiento: ['1 canción suave caminando por la casa', '10 círculos de brazos', '10 rotaciones de cadera'],
    ejercicios: [
      e('Canción 1: marcha con brazos arriba', 1, '1 canción', 30, 'Rodillas altas al ritmo.', 'Cardio'),
      e('Canción 2: pasos laterales con palmadas', 1, '1 canción', 30, 'De lado a lado.', 'Cardio'),
      e('Canción 3: boxeo de sombra', 1, '1 canción', 30, 'Golpes al ritmo.', 'Cardio y hombros'),
      e('Canción 4: sentadilla y paso', 1, '1 canción', 30, 'Sentadilla, paso a un lado, sentadilla.', 'Piernas'),
      e('Canción 5: baile libre', 1, '1 canción', 0, 'Alaba con todo el cuerpo.', 'Cardio'),
      e('Estiramiento final', 1, '2 min', 0, 'Respira y da gracias.', 'Relajación'),
    ],
  }),
  r('cardio', 'casa', 'Principiante', 2, {
    titulo: 'Escalera de casa', minutos: 18, objetivo: 'Resistencia',
    descripcion: 'Intervalos suaves de 40 s de trabajo y 20 s de descanso. Sin saltos fuertes, para empezar a ganar aire.',
    calentamiento: ['2 min de marcha', '10 balanceos de brazos', '10 elevaciones de talón'],
    ejercicios: [
      e('Marcha rápida', 3, '40 s', 20, 'Brazos activos.', 'Cardio'),
      e('Toques de talón atrás', 3, '40 s', 20, 'Talón al glúteo.', 'Cardio'),
      e('Paso lateral con brazos arriba', 3, '40 s', 20, 'Abre y cierra.', 'Cardio'),
      e('Subida al escalón', 3, '40 s', 20, 'Alterna la pierna que guía.', 'Piernas y cardio'),
      e('Golpes al frente', 3, '40 s', 60, 'Fin de la vuelta.', 'Cardio'),
    ],
  }),
  r('cardio', 'casa', 'Intermedio', 1, {
    titulo: 'Cuerda del pastor', minutos: 25, objetivo: 'Quemar grasa',
    descripcion: 'Saltar la cuerda quema mucho en poco tiempo. Intervalos con variantes de salto y ejercicios de piso entre bloques.',
    calentamiento: ['2 min de saltos suaves con cuerda', '10 círculos de tobillo', '10 sentadillas'],
    ejercicios: [
      e('Saltos básicos con cuerda', 4, '1 min', 30, 'Sobre las puntas.', 'Cardio'),
      e('Saltos alternando pies (trote)', 4, '1 min', 30, 'Como corriendo.', 'Cardio'),
      e('Burpees', 4, '8', 30, 'Ritmo constante.', 'Cuerpo completo'),
      e('Saltos de lado a lado con cuerda', 4, '45 s', 30, 'Como esquiador.', 'Cardio'),
      e('Escaladores', 4, '30 s', 60, 'Fin de la vuelta.', 'Abdomen y cardio'),
    ],
  }),
  r('cardio', 'casa', 'Intermedio', 2, {
    titulo: 'Rompe cadenas (40-20)', minutos: 28, objetivo: 'Quemar grasa',
    descripcion: 'Cinco bloques de 4 minutos: 40 s de trabajo y 20 s de descanso, alternando 2 ejercicios. 1 min de pausa entre bloques.',
    calentamiento: ['2 min de trote en el lugar', '10 jumping jacks', '10 sentadillas', '5 burpees lentos'],
    ejercicios: [
      e('Bloque 1: sentadilla con salto / escaladores', 4, '40 s', 20, 'Alterna los dos ejercicios.', 'Piernas y abdomen'),
      e('Bloque 2: burpees / jumping jacks', 4, '40 s', 20, 'Sin parar.', 'Cuerpo completo'),
      e('Bloque 3: zancadas con salto / plancha', 4, '40 s', 20, 'Aterriza suave.', 'Piernas y abdomen'),
      e('Bloque 4: saltos de patinador / boxeo', 4, '40 s', 20, 'Ritmo alto.', 'Cardio'),
      e('Bloque 5: rodillas altas / lagartijas', 4, '40 s', 20, 'Último esfuerzo.', 'Cardio y pecho'),
    ],
  }),
  r('cardio', 'casa', 'Avanzado', 1, {
    titulo: 'Cien burpees de la gracia', minutos: 25, objetivo: 'Resistencia',
    descripcion: 'Reto: 100 burpees en el menor tiempo, con descansos breves programados. Anota tu tiempo y supéralo.',
    calentamiento: ['3 min de trote', '10 sentadillas', '10 lagartijas', '5 burpees lentos'],
    ejercicios: [
      e('Burpees', 5, '20', 60, 'Pecho al piso y salto completo.', 'Cuerpo completo'),
      e('Sentadilla en pared (entre series)', 4, '30 s', 0, 'Descanso activo.', 'Piernas'),
      e('Escaladores rápidos', 2, '45 s', 30, 'Final.', 'Abdomen'),
      e('Estiramiento y respiración', 1, '3 min', 0, 'Recupera el aire.', 'Relajación'),
    ],
  }),
  r('cardio', 'casa', 'Avanzado', 2, {
    titulo: 'Carrera de Felipe (intervalos al aire libre)', minutos: 35, objetivo: 'Quemar grasa',
    descripcion: 'Felipe corrió junto al carro del eunuco (Hechos 8). Intervalos de carrera en la calle o el parque con aceleraciones y cuestas.',
    calentamiento: ['5 min de trote suave', 'Skipping 2 x 20 m', 'Talones al glúteo 2 x 20 m', '2 aceleraciones suaves'],
    ejercicios: [
      e('Sprint', 8, '30 s', 90, 'Al 90%; regresa caminando.', 'Cardio'),
      e('Cuestas (sube corriendo)', 5, '20 s', 60, 'Una calle o rampa empinada; baja caminando.', 'Piernas y cardio'),
      e('Trote suave', 1, '5 min', 0, 'Enfriar.', 'Cardio'),
      e('Estiramiento de piernas', 1, '3 min', 0, 'Pantorrilla, cuádriceps, femoral.', 'Piernas'),
    ],
  }),
  // ── Gym ──
  r('cardio', 'gym', 'Principiante', 1, {
    titulo: 'Tres máquinas, diez minutos', minutos: 35, objetivo: 'Resistencia',
    descripcion: 'Diez minutos en tres máquinas distintas a ritmo cómodo. Hablar en frases cortas es la intensidad correcta.',
    calentamiento: ['3 min de caminata suave', '10 círculos de brazos'],
    ejercicios: [
      e('Elíptica', 1, '10 min', 60, 'Ritmo constante.', 'Cardio'),
      e('Bicicleta estática', 1, '10 min', 60, 'Resistencia media.', 'Cardio'),
      e('Caminadora inclinada', 1, '10 min', 0, 'Inclinación 6-8%.', 'Cardio'),
      e('Estiramiento', 1, '3 min', 0, 'Piernas.', 'Piernas'),
    ],
  }),
  r('cardio', 'gym', 'Principiante', 2, {
    titulo: 'Bici de intervalos suaves', minutos: 25, objetivo: 'Quemar grasa',
    descripcion: 'Intervalos en bicicleta estática, amables con las rodillas: 1 minuto fuerte y 2 minutos suave.',
    calentamiento: ['5 min de pedaleo suave'],
    ejercicios: [
      e('Pedaleo fuerte', 6, '1 min', 120, 'Sube la resistencia; recupera 2 min suave.', 'Cardio'),
      e('Pedaleo suave (enfriar)', 1, '3 min', 0, 'Baja la resistencia.', 'Cardio'),
      e('Estiramiento de cuádriceps y pantorrilla', 1, '2 min', 0, 'Junto a la bici.', 'Piernas'),
    ],
  }),
  r('cardio', 'gym', 'Intermedio', 1, {
    titulo: 'Remo de la tormenta', minutos: 30, objetivo: 'Resistencia',
    descripcion: 'Como los discípulos remando en la tormenta: intervalos de remo ergómetro de 500 m con distancia decreciente.',
    calentamiento: ['5 min de remo suave', '10 sentadillas', '10 dislocaciones'],
    ejercicios: [
      e('Remo 500 m', 2, '500 m', 120, 'Ritmo fuerte y sostenido.', 'Cardio'),
      e('Remo 250 m', 3, '250 m', 90, 'Más rápido.', 'Cardio'),
      e('Remo 100 m', 4, '100 m', 60, 'Sprint total.', 'Cardio'),
      e('Remo suave (enfriar)', 1, '3 min', 0, 'Respira.', 'Cardio'),
    ],
  }),
  r('cardio', 'gym', 'Intermedio', 2, {
    titulo: 'Escaladora de Jacob', minutos: 30, objetivo: 'Quemar grasa',
    descripcion: 'La escalera de Jacob llegaba al cielo. Escaladora por intervalos de velocidad y luego core.',
    calentamiento: ['3 min de escaladora suave', '10 zancadas'],
    ejercicios: [
      e('Escaladora rápida', 6, '2 min', 60, 'Velocidad alta; recupera 1 min lento.', 'Cardio y glúteo'),
      e('Escaladora saltando un escalón', 2, '1 min', 60, 'Pasos largos.', 'Glúteo'),
      e('Plancha', 3, '30 s', 30, 'Al bajar de la máquina.', 'Abdomen'),
      e('Caminata suave', 1, '3 min', 0, 'Enfriar.', 'Cardio'),
    ],
  }),
  r('cardio', 'gym', 'Avanzado', 1, {
    titulo: 'Fuego de Pentecostés (HIIT mixto)', minutos: 40, objetivo: 'Quemar grasa',
    descripcion: 'Cinco estaciones de alta intensidad, 45 s de trabajo y 15 s de cambio, 5 vueltas. Para quien ya hace HIIT seguido.',
    calentamiento: ['5 min de remo progresivo', '10 swings ligeros', '5 burpees'],
    ejercicios: [
      e('Assault bike', 5, '45 s', 15, 'Brazos y piernas.', 'Cardio'),
      e('Cuerdas de batalla', 5, '45 s', 15, 'Olas dobles.', 'Hombros y cardio'),
      e('Saltos al cajón', 5, '45 s', 15, 'Baja caminando.', 'Piernas'),
      e('Slam ball', 5, '45 s', 15, 'Golpe fuerte.', 'Abdomen y cardio'),
      e('Remo ergómetro', 5, '45 s', 60, 'Fin de vuelta: 1 min.', 'Cardio'),
    ],
  }),
  r('cardio', 'gym', 'Avanzado', 2, {
    titulo: 'Maratón de la fe (fondo)', minutos: 50, objetivo: 'Resistencia',
    descripcion: 'Cardio largo en zona 2 con un cierre fuerte. Construye el motor aeróbico que sostiene todos tus entrenamientos.',
    calentamiento: ['5 min de caminata rápida', 'Movilidad de tobillo y cadera'],
    ejercicios: [
      e('Trote zona 2 en caminadora', 1, '30 min', 0, 'Puedes hablar pero no cantar.', 'Cardio'),
      e('Progresivo', 1, '10 min', 0, 'Sube la velocidad cada 2 minutos.', 'Cardio'),
      e('Sprint final', 3, '30 s', 60, 'Al 90%.', 'Cardio'),
      e('Caminata y estiramiento', 1, '5 min', 0, 'Enfriar.', 'Cardio'),
    ],
  }),
];
