import type { Rutina } from '../rutinas';
import { e, r } from './_e';

export const GLUTEO_V4: Rutina[] = [
  // ── Casa ──
  r('gluteo', 'casa', 'Principiante', 1, {
    titulo: 'Despierta el glúteo', minutos: 18, objetivo: 'Técnica',
    descripcion: 'Si casi no sientes el glúteo al entrenar, empieza aquí: activación, conexión mente-músculo y movimientos básicos en el piso.',
    calentamiento: ['1 min de marcha', '10 círculos de cadera', '10 balanceos de pierna por lado'],
    ejercicios: [
      e('Puente de glúteo con pausa', 3, '12', 45, 'Aprieta 2 s arriba; empuja con los talones.', 'Glúteo'),
      e('Concha (clamshell)', 3, '15 por lado', 30, 'Acostado de lado; abre la rodilla sin rotar la cadera.', 'Glúteo medio'),
      e('Patada de glúteo en cuatro puntos', 3, '12 por lado', 30, 'Rodilla a 90°, talón al techo.', 'Glúteo'),
      e('Elevación lateral de pierna acostado', 3, '12 por lado', 30, 'Punta del pie hacia el frente.', 'Glúteo medio'),
      e('Sentadilla sumo', 3, '12', 45, 'Aprieta al subir.', 'Glúteo y aductores'),
      e('Estiramiento de figura 4', 2, '30 s por lado', 15, 'Tobillo sobre la rodilla contraria.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'casa', 'Principiante', 2, {
    titulo: 'Liga y fe', minutos: 20, objetivo: 'Hipertrofia',
    descripcion: 'Una liga de resistencia (mini band) basta. Si no tienes, haz lo mismo sin liga y más lento.',
    calentamiento: ['1 min de pasos laterales sin liga', '10 puentes de glúteo', '10 sentadillas'],
    ejercicios: [
      e('Caminata lateral con liga', 3, '12 pasos por lado', 30, 'Liga arriba de las rodillas; semi-sentadilla.', 'Glúteo medio'),
      e('Puente con liga abriendo rodillas', 3, '15', 45, 'Abre las rodillas arriba.', 'Glúteo'),
      e('Sentadilla con liga', 3, '12', 45, 'Rodillas empujando la liga hacia afuera.', 'Glúteo y cuádriceps'),
      e('Patada atrás de pie con liga', 3, '12 por lado', 30, 'Agárrate de una silla.', 'Glúteo'),
      e('Concha con liga', 3, '15 por lado', 30, 'Lento.', 'Glúteo medio'),
      e('Puente sostenido', 1, '45 s', 0, 'Final: arriba sin bajar.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'casa', 'Intermedio', 1, {
    titulo: 'Hip thrust en el sillón', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Espalda en el sillón y una mochila o garrafa en la cadera: el hip thrust casero con progresiones a una pierna.',
    calentamiento: ['2 min de marcha', '15 puentes de glúteo', '10 caminatas laterales', '10 zancadas'],
    ejercicios: [
      e('Hip thrust con mochila en el sillón', 4, '12', 60, 'Mentón al pecho; las costillas no se abren.', 'Glúteo'),
      e('Hip thrust a una pierna', 3, '10 por lado', 60, 'Pierna libre doblada al pecho.', 'Glúteo'),
      e('Sentadilla búlgara inclinada al frente', 3, '10 por lado', 60, 'Torso inclinado = más glúteo.', 'Glúteo'),
      e('Peso muerto a una pierna con garrafa', 3, '10 por lado', 45, 'Cadera cuadrada.', 'Glúteo y femoral'),
      e('Patada de rana (frog pump)', 3, '20', 30, 'Plantas juntas, rodillas abiertas.', 'Glúteo'),
      e('Caminata lateral en sentadilla', 2, '30 s', 30, 'Con o sin liga.', 'Glúteo medio'),
    ],
  }),
  r('gluteo', 'casa', 'Intermedio', 2, {
    titulo: 'Doce piedras del Jordán', minutos: 25, objetivo: 'Resistencia',
    descripcion: 'Doce ejercicios cortos de glúteo seguidos, como las doce piedras de memorial. Dos vueltas con 2 min de descanso entre ellas.',
    calentamiento: ['1 min de rodillas altas', '10 puentes', '10 círculos de cadera'],
    ejercicios: [
      e('Puente + abducción + patada + sentadilla sumo', 2, '15 cada uno', 0, 'Bloque 1: los cuatro seguidos.', 'Glúteo'),
      e('Zancada atrás + concha + puente a una pierna + frog pump', 2, '12 cada uno', 0, 'Bloque 2: sin parar.', 'Glúteo'),
      e('Sentadilla con pulsos + patada lateral + fire hydrant + puente sostenido', 2, '30 s cada uno', 120, 'Bloque 3 y descansa 2 min.', 'Glúteo medio'),
      e('Estiramiento de paloma', 1, '45 s por lado', 0, 'Para cerrar.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'casa', 'Avanzado', 1, {
    titulo: 'Edificar sobre la roca (pesado)', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Para quien ya domina el hip thrust: carga máxima posible en casa con mochila cargada, pausas largas y trabajo a una pierna.',
    calentamiento: ['2 min de saltos', '15 puentes', '10 hip thrust sin peso', '10 caminatas laterales con liga'],
    ejercicios: [
      e('Hip thrust con mochila pesada y pausa', 5, '10', 75, 'Pausa de 3 s arriba.', 'Glúteo'),
      e('Hip thrust a una pierna con mochila', 4, '8 por lado', 75, 'Mochila sobre la cadera.', 'Glúteo'),
      e('Sentadilla búlgara con déficit', 3, '8 por lado', 90, 'Pie de adelante sobre un libro grueso.', 'Glúteo'),
      e('Peso muerto a una pierna con mochila', 3, '10 por lado', 60, 'Lento.', 'Glúteo y femoral'),
      e('Curl nórdico invertido o puente con deslizamiento', 3, '10', 60, 'Toallas bajo los talones.', 'Femoral'),
      e('Frog pump al fallo', 1, 'Al fallo', 0, 'Final.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'casa', 'Avanzado', 2, {
    titulo: 'Glúteo en llamas (tabata)', minutos: 24, objetivo: 'Quemar grasa',
    descripcion: 'Cuatro tabatas de 4 minutos (20 s fuerte / 10 s descanso x 8). 1 minuto de descanso entre cada una.',
    calentamiento: ['2 min de trote', '10 sentadillas', '10 zancadas', '10 puentes'],
    ejercicios: [
      e('Tabata 1: sentadilla con salto', 8, '20 s', 10, 'Aterriza suave.', 'Glúteo y piernas'),
      e('Tabata 2: zancada con cambio en el aire', 8, '20 s', 10, 'Si duele la rodilla, sin salto.', 'Glúteo'),
      e('Tabata 3: puente a una pierna alternando', 8, '20 s', 10, 'Cambia de pierna cada ronda.', 'Glúteo'),
      e('Tabata 4: sentadilla sumo con pulsos', 8, '20 s', 10, 'Abajo, sin subir del todo.', 'Glúteo y aductores'),
      e('Estiramiento de paloma', 1, '1 min por lado', 0, 'Respira.', 'Glúteo'),
    ],
  }),
  // ── Gym ──
  r('gluteo', 'gym', 'Principiante', 1, {
    titulo: 'Hip thrust paso a paso', minutos: 40, objetivo: 'Técnica',
    descripcion: 'Aprende a montar el hip thrust con barra (o en máquina) y acompáñalo con básicos de glúteo.',
    calentamiento: ['5 min de escaladora', '15 puentes de glúteo', 'Caminata lateral con liga x 10'],
    ejercicios: [
      e('Hip thrust en máquina o con barra ligera', 3, '12', 75, 'Usa almohadilla en la barra. Mentón al pecho.', 'Glúteo'),
      e('Patada de glúteo en polea', 3, '12 por lado', 45, 'Tobillera; pierna atrás sin arquear la espalda.', 'Glúteo'),
      e('Abducción de cadera en máquina', 3, '15', 45, 'Torso un poco al frente.', 'Glúteo medio'),
      e('Prensa con pies altos y abiertos', 3, '12', 75, 'Baja profundo.', 'Glúteo'),
      e('Peso muerto rumano con mancuernas ligeras', 2, '12', 60, 'Cadera atrás.', 'Glúteo y femoral'),
      e('Estiramiento de figura 4', 2, '30 s por lado', 15, 'En el banco.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'gym', 'Principiante', 2, {
    titulo: 'Escaladora y glúteo', minutos: 40, objetivo: 'Quemar grasa',
    descripcion: 'Combina escaladora con ejercicios de glúteo en circuito. Quema y moldea en una sola sesión.',
    calentamiento: ['3 min de escaladora suave', '10 puentes', '10 sentadillas'],
    ejercicios: [
      e('Escaladora', 4, '3 min', 0, 'Sin recargarte en las barras.', 'Cardio y glúteo'),
      e('Hip thrust en máquina', 4, '12', 0, 'Directo después de la escaladora.', 'Glúteo'),
      e('Abducción en máquina', 4, '15', 90, 'Fin de la vuelta.', 'Glúteo medio'),
      e('Puente sostenido', 1, '45 s', 0, 'Final.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'gym', 'Intermedio', 1, {
    titulo: 'Glúteo en tres planos', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'El glúteo se mueve en tres direcciones: extensión, abducción y rotación. Aquí trabajas las tres para un desarrollo completo.',
    calentamiento: ['5 min de escaladora', 'Caminata lateral con liga x 15', 'Hip thrust con barra sola x 12'],
    ejercicios: [
      e('Hip thrust con barra', 4, '8-10', 120, 'Pesado; pausa 1 s arriba.', 'Glúteo'),
      e('Sentadilla búlgara con mancuernas', 3, '10 por lado', 90, 'Torso al frente.', 'Glúteo'),
      e('Abducción en polea de pie', 3, '12 por lado', 45, 'Lento.', 'Glúteo medio'),
      e('Peso muerto rumano con barra', 3, '10', 90, 'Siente el estiramiento.', 'Glúteo y femoral'),
      e('Hiperextensión enfocada en glúteo', 3, '15', 60, 'Espalda redondeada, pies hacia afuera.', 'Glúteo'),
      e('Abducción en máquina (descendente)', 2, '15 + 10', 45, 'Baja el peso y sigue.', 'Glúteo medio'),
    ],
  }),
  r('gluteo', 'gym', 'Intermedio', 2, {
    titulo: 'Smith y polea', minutos: 50, objetivo: 'Hipertrofia',
    descripcion: 'La Smith te da estabilidad para cargar pesado y la polea tensión constante. Rutina muy completa cuando la zona de barras está llena.',
    calentamiento: ['5 min de bicicleta', '15 puentes', 'Patada en polea ligera x 10 por lado'],
    ejercicios: [
      e('Hip thrust en Smith', 4, '10', 90, 'Pies un poco adelante de las rodillas.', 'Glúteo'),
      e('Zancada atrás en Smith', 3, '10 por lado', 75, 'Torso inclinado.', 'Glúteo'),
      e('Pull-through en polea', 3, '15', 60, 'De espaldas a la polea, cuerda entre las piernas.', 'Glúteo y femoral'),
      e('Patada de glúteo en polea', 3, '12 por lado', 45, 'Pausa arriba.', 'Glúteo'),
      e('Sentadilla sumo con mancuerna', 3, '12', 60, 'Pies sobre dos bancos para más rango.', 'Glúteo y aductores'),
      e('Abducción en máquina', 2, '20', 45, 'Final.', 'Glúteo medio'),
    ],
  }),
  r('gluteo', 'gym', 'Avanzado', 1, {
    titulo: 'Piedra angular', minutos: 65, objetivo: 'Fuerza',
    descripcion: 'Fuerza máxima en hip thrust y peso muerto sumo. La piedra que desecharon los edificadores vino a ser cabeza del ángulo (Salmos 118:22).',
    calentamiento: ['5 min de escaladora', '15 puentes con liga', 'Hip thrust: barra x 10, 50% x 6, 70% x 3'],
    ejercicios: [
      e('Hip thrust pesado', 5, '5', 150, '85% de tu máximo; pausa arriba.', 'Glúteo'),
      e('Peso muerto sumo', 4, '5', 180, 'Pies anchos, cadera cerca de la barra.', 'Glúteo y aductores'),
      e('Sentadilla búlgara pesada', 3, '8 por lado', 90, 'Mancuernas pesadas.', 'Glúteo'),
      e('Peso muerto a una pierna con mancuerna', 3, '8 por lado', 75, 'Con apoyo si hace falta.', 'Glúteo y femoral'),
      e('Hiperextensión con disco', 3, '12', 60, 'Enfoque glúteo.', 'Glúteo'),
      e('Abducción en máquina rest-pause', 1, '20 + 8 + 6', 0, 'Pausas de 10 s.', 'Glúteo medio'),
    ],
  }),
  r('gluteo', 'gym', 'Avanzado', 2, {
    titulo: 'Volumen del templo', minutos: 60, objetivo: 'Hipertrofia',
    descripcion: 'Mucho volumen de glúteo con superseries. Ideal como segundo día de glúteo de la semana.',
    calentamiento: ['5 min de escaladora', 'Caminata lateral con liga x 15', '10 hip thrust ligeros'],
    ejercicios: [
      e('A1. Hip thrust con barra', 4, '12', 0, 'Pasa directo al A2.', 'Glúteo'),
      e('A2. Frog pump con mancuerna', 4, '20', 120, 'Mancuerna sobre la cadera.', 'Glúteo'),
      e('B1. Zancada caminando con mancuernas', 3, '12 por lado', 0, 'Pasos largos.', 'Glúteo'),
      e('B2. Sentadilla sumo con pulsos', 3, '15', 90, 'Abajo, medio rango.', 'Glúteo y aductores'),
      e('C1. Pull-through en polea', 3, '15', 0, 'Aprieta arriba.', 'Glúteo'),
      e('C2. Patada en polea', 3, '12 por lado', 75, 'Lento.', 'Glúteo'),
      e('Abducción en máquina 3 posiciones', 2, '10 + 10 + 10', 60, 'Torso atrás, recto y al frente.', 'Glúteo medio'),
    ],
  }),
];
