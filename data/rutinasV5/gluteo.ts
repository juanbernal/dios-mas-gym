import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const GLUTEO_V5: Rutina[] = [
  r('gluteo', 'casa', 'Principiante', 1, {
    titulo: 'Glúteo en cuatro puntos', minutos: 22, objetivo: 'Técnica',
    descripcion: 'Todo en el piso, apoyado en manos y rodillas o acostado: cero impacto y mucha activación.',
    calentamiento: ['10 gato-camello', '10 círculos de cadera en cuatro puntos', '10 puentes'],
    ejercicios: [
      e('Fire hydrant (patada lateral en cuatro puntos)', 3, '12 por lado', 30, 'Rodilla doblada, súbela de lado.', 'Glúteo medio'),
      e('Patada en diagonal en cuatro puntos', 3, '10 por lado', 30, 'Pierna estirada atrás y afuera.', 'Glúteo'),
      e('Círculos de pierna en cuatro puntos', 3, '8 por lado', 30, 'Dibuja círculos grandes con la rodilla.', 'Glúteo medio'),
      e('Puente con marcha', 3, '8 por lado', 45, 'Arriba en puente, levanta un pie y luego el otro.', 'Glúteo'),
      e('Elevación de pierna boca abajo', 3, '12 por lado', 30, 'Pierna recta, sin arquear.', 'Glúteo'),
      e('Concha con cadera arriba', 3, '10 por lado', 30, 'Plancha lateral de rodillas y abre la rodilla de arriba.', 'Glúteo medio'),
      e('Estiramiento de paloma', 2, '40 s por lado', 15, 'Respira.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'casa', 'Intermedio', 1, {
    titulo: 'Glúteo a una pierna', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Trabajar una pierna a la vez duplica la carga sin pesas y corrige diferencias entre lados.',
    calentamiento: ['2 min de marcha', '10 puentes a una pierna fáciles', '10 caminatas laterales'],
    ejercicios: [
      e('Sentadilla a una pierna a la caja', 3, '8 por lado', 60, 'Siéntate en el sillón con una sola pierna.', 'Glúteo y cuádriceps'),
      e('Hip thrust a una pierna con pausa', 3, '10 por lado', 60, 'Pausa de 2 s arriba.', 'Glúteo'),
      e('Peso muerto a una pierna con alcance', 3, '10 por lado', 45, 'Toca el piso delante del pie.', 'Glúteo y femoral'),
      e('Step-up lateral en silla', 3, '8 por lado', 60, 'Sube de lado.', 'Glúteo medio'),
      e('Zancada atrás con pausa abajo', 3, '8 por lado', 45, 'Rodilla a 2 cm del piso, 2 s.', 'Glúteo'),
      e('Abducción de pie con liga', 3, '15 por lado', 30, 'Sin inclinarte.', 'Glúteo medio'),
      e('Puente sostenido a una pierna', 2, '30 s por lado', 30, 'Final.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'casa', 'Avanzado', 1, {
    titulo: 'Puentes de alto nivel', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Variantes difíciles de puente: con pies elevados, a una pierna en sillón, con pausa y con mochila pesada. Glúteo de piedra.',
    calentamiento: ['2 min de saltos', '15 puentes', '10 hip thrust', '10 caminatas laterales con liga'],
    ejercicios: [
      e('Hip thrust con pies elevados en silla', 4, '10', 75, 'Hombros en el sillón y pies en una silla.', 'Glúteo'),
      e('Hip thrust a una pierna con mochila y pausa', 4, '8 por lado', 75, 'Pausa 3 s.', 'Glúteo'),
      e('Puente con liga y abducción', 3, '15', 45, 'Abre las rodillas arriba.', 'Glúteo medio'),
      e('Sentadilla búlgara con pausa abajo', 3, '8 por lado', 75, 'Mochila pesada.', 'Glúteo'),
      e('Pull-through con liga', 3, '15', 45, 'Liga en la pata de la cama; bisagra de cadera.', 'Glúteo y femoral'),
      e('Patada de glúteo con mochila en el pie', 3, '12 por lado', 45, 'Mochila colgada del pie.', 'Glúteo'),
      e('Puente isométrico con mochila', 1, 'Al fallo', 0, 'Final.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'gym', 'Principiante', 1, {
    titulo: 'Glúteo con mancuerna', minutos: 40, objetivo: 'Hipertrofia',
    descripcion: 'Solo una mancuerna y un banco: hip thrust, sumo, step-up y patada. Perfecto si las máquinas están ocupadas.',
    calentamiento: ['5 min de escaladora', '15 puentes', 'Caminata lateral con liga x 10'],
    ejercicios: [
      e('Hip thrust con mancuerna en banco', 3, '12', 60, 'Mancuerna en la cadera con toalla.', 'Glúteo'),
      e('Sentadilla sumo con mancuerna', 3, '12', 60, 'Pies anchos.', 'Glúteo y aductores'),
      e('Step-up en banco con mancuerna', 3, '10 por lado', 60, 'Sube sin impulso.', 'Glúteo'),
      e('Peso muerto rumano con una mancuerna', 3, '12', 60, 'Mancuerna al frente.', 'Glúteo y femoral'),
      e('Patada de glúteo con mancuerna en la rodilla', 3, '12 por lado', 45, 'Mancuerna detrás de la rodilla.', 'Glúteo'),
      e('Frog pump con mancuerna', 2, '20', 45, 'Plantas juntas.', 'Glúteo'),
      e('Estiramiento de figura 4', 2, '30 s por lado', 15, 'En el banco.', 'Glúteo'),
    ],
  }),
  r('gluteo', 'gym', 'Intermedio', 1, {
    titulo: 'Glúteo en máquinas especiales', minutos: 50, objetivo: 'Hipertrofia',
    descripcion: 'Patada en máquina, glute bridge machine, hiperextensión a 45° y abducción en polea: si tu gym las tiene, aprovéchalas.',
    calentamiento: ['5 min de escaladora', 'Abducción ligera x 20', 'Puentes x 15'],
    ejercicios: [
      e('Patada de glúteo en máquina', 4, '12 por lado', 60, 'Torso quieto.', 'Glúteo'),
      e('Hip thrust en máquina con pausa', 4, '10', 90, 'Pausa 2 s arriba.', 'Glúteo'),
      e('Hiperextensión a 45° con mancuerna', 3, '12', 60, 'Pies hacia afuera, espalda redonda.', 'Glúteo'),
      e('Prensa a una pierna con pie alto', 3, '10 por lado', 75, 'Baja profundo.', 'Glúteo'),
      e('Abducción en polea acostado de lado', 3, '12 por lado', 45, 'Tobillera.', 'Glúteo medio'),
      e('Caminata lateral con liga y mancuerna', 3, '12 pasos por lado', 45, 'Mancuerna al pecho.', 'Glúteo medio'),
      e('Abducción en máquina con pausa', 2, '15', 45, 'Pausa abierta.', 'Glúteo medio'),
    ],
  }),
  r('gluteo', 'gym', 'Avanzado', 1, {
    titulo: 'Glúteo de atleta (potencia)', minutos: 55, objetivo: 'Fuerza',
    descripcion: 'El glúteo es el motor del salto y el sprint. Swings pesados, saltos, hip thrust explosivo y trabajo unilateral.',
    calentamiento: ['5 min de remo', '10 swings ligeros', '15 puentes con liga'],
    ejercicios: [
      e('Kettlebell swing pesado', 5, '10', 90, 'Explosivo; aprieta el glúteo arriba.', 'Glúteo (potencia)'),
      e('Hip thrust explosivo con liga', 4, '6', 90, 'Sube lo más rápido posible.', 'Glúteo (potencia)'),
      e('Saltos al cajón desde rodillas', 3, '5', 90, 'De rodillas, salta a quedar de pie.', 'Glúteo (potencia)'),
      e('Peso muerto sumo con pausa abajo', 3, '5', 150, 'Pausa a 2 cm del piso.', 'Glúteo'),
      e('Zancada caminando con barra', 3, '10 por lado', 90, 'Pasos largos.', 'Glúteo'),
      e('Hiperextensión inversa', 3, '12', 60, 'Glúteo arriba.', 'Glúteo'),
      e('Abducción en máquina descendente', 2, '15 + 10 + 8', 60, 'Final.', 'Glúteo medio'),
    ],
  }),
];
