import type { Rutina } from '../rutinas';
import { e, r } from './_e';

export const ABDOMEN_V4: Rutina[] = [
  // ── Casa ──
  r('abdomen', 'casa', 'Principiante', 1, {
    titulo: 'Respira y aprieta', minutos: 15, objetivo: 'Técnica',
    descripcion: 'La base del abdomen: aprender a respirar y apretar sin lastimar la espalda baja. Perfecto también después de un embarazo o una pausa larga (consulta a tu médico).',
    calentamiento: ['1 min de marcha', '10 inclinaciones de pelvis acostado', '5 respiraciones profundas con manos en el abdomen'],
    ejercicios: [
      e('Dead bug con piernas dobladas', 3, '8 por lado', 30, 'Espalda baja pegada al piso todo el tiempo.', 'Abdomen'),
      e('Plancha de rodillas', 3, '20-30 s', 30, 'Aprieta glúteo.', 'Abdomen'),
      e('Toques de talón acostado', 3, '12 por lado', 30, 'Lado a lado.', 'Oblicuos'),
      e('Plancha lateral de rodillas', 3, '15 s por lado', 30, 'Cadera arriba.', 'Oblicuos'),
      e('Crunch corto', 3, '12', 30, 'Solo despega los omóplatos.', 'Abdomen'),
      e('Postura de la cobra suave', 2, '20 s', 15, 'Estira el abdomen.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'casa', 'Principiante', 2, {
    titulo: 'Abdomen de pie', minutos: 15, objetivo: 'Resistencia',
    descripcion: 'Sin acostarte en el piso: ideal si te cuesta bajar o subir del suelo. Todo de pie.',
    calentamiento: ['1 min de marcha con brazos', '10 rotaciones de torso', '10 inclinaciones laterales'],
    ejercicios: [
      e('Rodilla al codo de pie', 3, '12 por lado', 30, 'Codo a la rodilla contraria.', 'Oblicuos'),
      e('Elevación de rodillas al pecho de pie', 3, '12', 30, 'Abdomen apretado.', 'Abdomen bajo'),
      e('Rotaciones de torso con botella', 3, '12 por lado', 30, 'Cadera fija.', 'Oblicuos'),
      e('Inclinación lateral con garrafa', 3, '12 por lado', 30, 'Sin girar.', 'Oblicuos'),
      e('Marcha lenta con abdomen apretado', 3, '30 s', 30, 'Rodillas altas y lentas.', 'Abdomen'),
      e('Leñador sin peso', 3, '10 por lado', 30, 'De arriba a abajo en diagonal.', 'Oblicuos'),
    ],
  }),
  r('abdomen', 'casa', 'Intermedio', 1, {
    titulo: 'Plancha de Daniel', minutos: 22, objetivo: 'Fuerza',
    descripcion: 'Firme como Daniel ante los leones. Variaciones de plancha para un centro que no se dobla.',
    calentamiento: ['1 min de jumping jacks', '10 dead bugs', 'Plancha 20 s'],
    ejercicios: [
      e('Plancha con brazos lejos (RKC)', 3, '30 s', 45, 'Aprieta todo con máxima tensión.', 'Abdomen'),
      e('Plancha con toques de hombro', 3, '10 por lado', 45, 'Pies abiertos.', 'Abdomen'),
      e('Plancha lateral con elevación de cadera', 3, '10 por lado', 45, 'Sube y baja la cadera.', 'Oblicuos'),
      e('Plancha caminando (sube y baja)', 3, '8', 45, 'De antebrazos a manos.', 'Abdomen y hombros'),
      e('Hollow hold', 3, '20-30 s', 45, 'Espalda baja pegada al piso.', 'Abdomen'),
      e('Plancha con pierna arriba', 2, '15 s por lado', 30, 'Cadera quieta.', 'Abdomen y glúteo'),
    ],
  }),
  r('abdomen', 'casa', 'Intermedio', 2, {
    titulo: 'Diez para el Señor (EMOM)', minutos: 20, objetivo: 'Quemar grasa',
    descripcion: 'EMOM de 20 minutos: al inicio de cada minuto haz las repeticiones y descansa lo que sobre. Alterna los 4 ejercicios en orden (5 vueltas).',
    calentamiento: ['2 min de trote', '10 crunches', '10 escaladores'],
    ejercicios: [
      e('Minuto 1: escaladores', 5, '30', 0, 'Rápidos.', 'Abdomen y cardio'),
      e('Minuto 2: crunch bicicleta', 5, '20', 0, 'Lento y completo.', 'Oblicuos'),
      e('Minuto 3: elevaciones de piernas', 5, '12', 0, 'Manos bajo la cadera.', 'Abdomen bajo'),
      e('Minuto 4: V-ups o navajas', 5, '10', 0, 'Toca los pies.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'casa', 'Avanzado', 1, {
    titulo: 'Dragón vencido', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Abdomen de gimnasta: dragon flag, L-sit y rueda. Para quien ya sostiene 60 s de hollow hold.',
    calentamiento: ['2 min de saltar cuerda', '10 hollow rocks', 'Plancha 30 s', '10 elevaciones de piernas'],
    ejercicios: [
      e('Dragon flag (o negativas)', 4, '5', 90, 'Agárrate de un mueble pesado; cuerpo recto.', 'Abdomen'),
      e('L-sit entre dos sillas', 4, '15-20 s', 60, 'Rodillas dobladas si aún no sale.', 'Abdomen y flexores'),
      e('Rueda abdominal (o toalla deslizando)', 3, '8-10', 75, 'Desde rodillas o de pie.', 'Abdomen'),
      e('Elevaciones de piernas colgado (barra)', 3, '10', 75, 'Sin balanceo.', 'Abdomen bajo'),
      e('Plancha lateral con estrella', 3, '20 s por lado', 45, 'Pierna de arriba levantada.', 'Oblicuos'),
      e('Hollow rocks', 1, 'Al fallo', 0, 'Final.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'casa', 'Avanzado', 2, {
    titulo: '300 abdominales del guerrero', minutos: 25, objetivo: 'Resistencia',
    descripcion: 'Reto: 300 repeticiones de abdomen en el menor tiempo posible, sin perder la técnica. Anota tu marca.',
    calentamiento: ['2 min de trote', '10 dead bugs', 'Plancha 30 s'],
    ejercicios: [
      e('Crunches', 1, '50', 0, 'Parte como quieras.', 'Abdomen'),
      e('Crunch bicicleta', 1, '50 (25 por lado)', 0, 'Codo a rodilla.', 'Oblicuos'),
      e('Elevaciones de piernas', 1, '50', 0, 'Manos bajo la cadera.', 'Abdomen bajo'),
      e('Escaladores', 1, '50 (25 por lado)', 0, 'Rápidos.', 'Abdomen'),
      e('Giros rusos con garrafa', 1, '50 (25 por lado)', 0, 'Pies arriba si puedes.', 'Oblicuos'),
      e('V-ups', 1, '50', 0, 'Final del reto.', 'Abdomen'),
    ],
  }),
  // ── Gym ──
  r('abdomen', 'gym', 'Principiante', 1, {
    titulo: 'Polea y banco', minutos: 25, objetivo: 'Técnica',
    descripcion: 'Abdomen con carga ligera en polea y banco declinado. Aprende a flexionar el tronco sin jalar del cuello.',
    calentamiento: ['5 min de bicicleta', '10 dead bugs', 'Plancha 20 s'],
    ejercicios: [
      e('Crunch en polea alta de rodillas', 3, '12', 45, 'Lleva los codos a las rodillas.', 'Abdomen'),
      e('Elevaciones de rodillas en silla romana', 3, '10', 45, 'Antebrazos apoyados.', 'Abdomen bajo'),
      e('Crunch en banco declinado', 3, '10', 45, 'Poco ángulo.', 'Abdomen'),
      e('Press Pallof en polea', 3, '10 por lado', 30, 'Resiste el giro.', 'Oblicuos'),
      e('Plancha', 2, '30 s', 30, 'Final.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'gym', 'Principiante', 2, {
    titulo: 'Abdomen con balón', minutos: 25, objetivo: 'Resistencia',
    descripcion: 'Con balón de estabilidad (fitball) y balón medicinal: divertido y amable con la espalda.',
    calentamiento: ['5 min de elíptica', '10 inclinaciones de pelvis sentado en el balón'],
    ejercicios: [
      e('Crunch en fitball', 3, '15', 30, 'Espalda baja sobre el balón.', 'Abdomen'),
      e('Plancha con antebrazos en fitball', 3, '20 s', 30, 'Más difícil que en el piso.', 'Abdomen'),
      e('Pase de balón de manos a pies', 3, '10', 45, 'Acostado; pasa el fitball entre manos y pies.', 'Abdomen'),
      e('Giros rusos con balón medicinal', 3, '12 por lado', 30, 'Pies en el piso.', 'Oblicuos'),
      e('Lanzamiento de balón medicinal al piso', 3, '10', 45, 'Desde arriba con fuerza.', 'Abdomen y cardio'),
    ],
  }),
  r('abdomen', 'gym', 'Intermedio', 1, {
    titulo: 'Anti-rotación', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Un abdomen fuerte resiste movimientos: no girar, no doblarse, no arquearse. Protege tu espalda en todos los levantamientos.',
    calentamiento: ['5 min de remo', '10 dead bugs', '10 bird-dogs'],
    ejercicios: [
      e('Press Pallof con pausa', 3, '10 por lado', 45, 'Pausa 3 s con brazos estirados.', 'Oblicuos'),
      e('Paseo del maletín (una mancuerna)', 3, '30 m por lado', 60, 'No te inclines.', 'Oblicuos'),
      e('Rueda abdominal', 3, '10', 60, 'Desde rodillas.', 'Abdomen'),
      e('Leñador en polea alto a bajo', 3, '12 por lado', 45, 'Gira desde el torso.', 'Oblicuos'),
      e('Plancha con peso en la espalda', 3, '30 s', 60, 'Disco sobre la espalda alta.', 'Abdomen'),
      e('Elevaciones de piernas colgado', 3, '10', 60, 'Sin balanceo.', 'Abdomen bajo'),
    ],
  }),
  r('abdomen', 'gym', 'Intermedio', 2, {
    titulo: 'Six pack de Sansón', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'El abdomen es un músculo: crece con carga. Crunch con peso en rangos de 10-15 y descansos cortos.',
    calentamiento: ['5 min de bicicleta', '10 crunches', 'Plancha 20 s'],
    ejercicios: [
      e('Crunch en polea pesado', 4, '12', 60, 'Peso que cueste.', 'Abdomen'),
      e('Elevaciones de piernas colgado con pausa', 3, '10', 60, 'Pausa arriba.', 'Abdomen bajo'),
      e('Crunch en máquina', 3, '12-15', 45, 'Lento.', 'Abdomen'),
      e('Inclinación lateral con mancuerna', 3, '12 por lado', 45, 'Pesado.', 'Oblicuos'),
      e('Crunch inverso en banco declinado', 3, '12', 45, 'Cadera arriba.', 'Abdomen bajo'),
    ],
  }),
  r('abdomen', 'gym', 'Avanzado', 1, {
    titulo: 'Núcleo del atleta', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Abdomen para rendir: potencia rotacional, carga pesada y control. Para atletas y levantadores.',
    calentamiento: ['5 min de remo', '10 hollow rocks', 'Pallof ligero x 10 por lado'],
    ejercicios: [
      e('Toes to bar', 4, '8-10', 75, 'Pies a la barra con control.', 'Abdomen'),
      e('Rueda abdominal de pie (o con barra)', 3, '6-8', 90, 'Despacio.', 'Abdomen'),
      e('Lanzamiento rotacional de balón medicinal a la pared', 4, '8 por lado', 60, 'Explosivo desde la cadera.', 'Oblicuos (potencia)'),
      e('Paseo con mancuerna sobre la cabeza', 3, '20 m por lado', 60, 'Brazo bloqueado.', 'Abdomen y hombros'),
      e('Landmine rotacional', 3, '10 por lado', 60, 'Barra en la esquina.', 'Oblicuos'),
      e('L-sit en paralelas', 3, 'Al fallo', 60, 'Final.', 'Abdomen'),
    ],
  }),
  r('abdomen', 'gym', 'Avanzado', 2, {
    titulo: 'Circuito de los valientes', minutos: 30, objetivo: 'Quemar grasa',
    descripcion: 'Circuito metabólico de abdomen y cardio: 4 vueltas sin descanso entre estaciones, 2 min entre vueltas.',
    calentamiento: ['3 min de remo', '10 escaladores', '10 crunches'],
    ejercicios: [
      e('Remo ergómetro', 4, '250 m', 0, 'Sprint.', 'Cardio'),
      e('Toes to bar', 4, '10', 0, 'O rodillas al pecho.', 'Abdomen'),
      e('Slam ball', 4, '12', 0, 'Golpea fuerte el balón contra el piso.', 'Abdomen y cardio'),
      e('Plancha con arrastre de disco', 4, '10 por lado', 0, 'Pasa el disco bajo el cuerpo.', 'Abdomen'),
      e('Giros rusos con disco', 4, '20', 120, 'Fin de la vuelta.', 'Oblicuos'),
    ],
  }),
];
