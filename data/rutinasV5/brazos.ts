import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const BRAZOS_V5: Rutina[] = [
  r('brazos', 'casa', 'Principiante', 1, {
    titulo: 'Brazos con liga', minutos: 22, objetivo: 'Hipertrofia',
    descripcion: 'Curl, extensiones y martillo con liga: tensión todo el recorrido y cero dolor de muñecas.',
    calentamiento: ['1 min de círculos de brazos', '10 rotaciones de muñeca', '15 curls con liga ligera'],
    ejercicios: [
      e('Curl con liga bajo los pies', 3, '12', 45, 'Codos pegados.', 'Bíceps'),
      e('Extensión de tríceps con liga sobre la cabeza', 3, '12', 45, 'Liga bajo un pie.', 'Tríceps'),
      e('Curl martillo con liga', 3, '12', 45, 'Palmas mirándose.', 'Braquial'),
      e('Jalón de tríceps con liga en la puerta', 3, '15', 45, 'Liga arriba; estira los brazos abajo.', 'Tríceps'),
      e('Curl concentrado con liga', 2, '12 por lado', 30, 'Sentado, codo en el muslo.', 'Bíceps'),
      e('Patada de tríceps con liga', 2, '12 por lado', 30, 'Inclinado.', 'Tríceps'),
      e('Extensión de muñeca con liga', 2, '15', 30, 'Antebrazo en la rodilla.', 'Antebrazos'),
    ],
  }),
  r('brazos', 'casa', 'Intermedio', 1, {
    titulo: 'Brazos con garrafas y mochila', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Curl Zottman, curl de arrastre y press Tate con lo que hay en casa. Ejercicios menos comunes para estimular distinto.',
    calentamiento: ['2 min de saltos', '10 curls ligeros', '10 fondos'],
    ejercicios: [
      e('Curl de arrastre con mochila', 3, '10', 60, 'Arrastra la mochila pegada al cuerpo, codos atrás.', 'Bíceps'),
      e('Curl Zottman con garrafas', 3, '10', 60, 'Sube con palmas arriba, baja con palmas abajo.', 'Bíceps y antebrazos'),
      e('Press Tate con garrafas', 3, '10', 60, 'Acostado, codos afuera, las garrafas bajan al pecho.', 'Tríceps'),
      e('Curl inclinado en el sillón', 3, '10', 60, 'Recargado atrás, brazos colgando.', 'Bíceps'),
      e('Fondos en silla con pies elevados', 3, '12', 60, 'Pies en otra silla.', 'Tríceps'),
      e('Curl de pie isométrico + parciales', 2, '20 s + 10', 45, 'Sostén a 90° y luego 10 medias.', 'Bíceps'),
      e('Lagartijas de esfinge', 2, '10', 45, 'De antebrazos a manos.', 'Tríceps'),
    ],
  }),
  r('brazos', 'casa', 'Avanzado', 1, {
    titulo: 'Antebrazos y agarre de hierro', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Agarre de escalador: colgados con toalla, dedos, pinzas con libros y martillo. Un agarre fuerte mejora todos tus levantamientos.',
    calentamiento: ['1 min de abrir y cerrar manos', '10 rotaciones de muñeca', 'Colgado 15 s'],
    ejercicios: [
      e('Colgado con toallas', 4, 'Al fallo', 90, 'Dos toallas colgadas de la barra.', 'Agarre'),
      e('Pinza con libros', 3, '30 s', 60, 'Agarra libros gruesos con la punta de los dedos.', 'Agarre de pinza'),
      e('Lagartijas en puntas de dedos', 3, '6-8', 60, 'Dedos en forma de garra.', 'Dedos y antebrazos'),
      e('Palanca con martillo o palo con peso', 3, '10 por lado', 45, 'Inclina la muñeca de lado sin mover el brazo.', 'Antebrazos'),
      e('Curl inverso con mochila pesada', 3, '10', 60, 'Palmas abajo.', 'Braquiorradial'),
      e('Dominadas supinas con pausa arriba', 3, '5', 90, 'Barbilla arriba 3 s.', 'Bíceps'),
      e('Paseo del granjero con garrafas pesadas', 2, '60 s', 60, 'Final.', 'Agarre'),
    ],
  }),
  r('brazos', 'gym', 'Principiante', 1, {
    titulo: 'Brazos en máquinas', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Máquina de curl, máquina de tríceps y poleas: perfecto para aprender a sentir los brazos.',
    calentamiento: ['5 min de elíptica', 'Curl en polea ligero x 15', 'Extensión ligera x 15'],
    ejercicios: [
      e('Curl en máquina', 3, '12', 60, 'Estira completo abajo.', 'Bíceps'),
      e('Extensión de tríceps en máquina', 3, '12', 60, 'Codos fijos.', 'Tríceps'),
      e('Curl en polea con barra recta', 3, '12', 45, 'Sin balanceo.', 'Bíceps'),
      e('Extensión en polea con agarre V', 3, '12', 45, 'Aprieta abajo.', 'Tríceps'),
      e('Curl martillo en polea con cuerda', 2, '12', 45, 'Palmas mirándose.', 'Braquial'),
      e('Fondos en banco con pies en el piso', 2, '12', 45, 'Rodillas dobladas.', 'Tríceps'),
      e('Curl de muñeca en polea', 2, '15', 30, 'Antebrazos en el banco.', 'Antebrazos'),
    ],
  }),
  r('brazos', 'gym', 'Intermedio', 1, {
    titulo: 'Brazos de ángulos raros', minutos: 50, objetivo: 'Hipertrofia',
    descripcion: 'Curl en predicador a una mano, extensión cruzada en polea, curl de arrastre y press francés inclinado: ejercicios que pocos hacen.',
    calentamiento: ['5 min de remo', 'Curl ligero x 15', 'Extensión ligera x 15'],
    ejercicios: [
      e('Curl de arrastre con barra', 3, '10', 75, 'Codos atrás, la barra roza el cuerpo.', 'Bíceps'),
      e('Curl en predicador a una mano con mancuerna', 3, '10 por lado', 60, 'Estira abajo.', 'Bíceps'),
      e('Curl en polea alta (doble bíceps)', 3, '12', 45, 'Brazos en cruz, curl a las orejas.', 'Bíceps'),
      e('Press francés en banco inclinado', 3, '10', 75, 'Más estiramiento del tríceps largo.', 'Tríceps'),
      e('Extensión cruzada en polea', 3, '12 por lado', 45, 'Cable cruza enfrente del cuerpo.', 'Tríceps'),
      e('Extensión de tríceps tipo Katana', 3, '12 por lado', 45, 'Polea baja, por encima del hombro contrario.', 'Tríceps'),
      e('Curl con barra Z agarre cerrado', 2, '12', 60, 'Cabeza larga del bíceps.', 'Bíceps'),
    ],
  }),
  r('brazos', 'gym', 'Avanzado', 1, {
    titulo: 'Brazos de Eleazar', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'Eleazar peleó hasta que la mano se le quedó pegada a la espada (2 Samuel 23:10). Pre-agotamiento, superseries y series de 100.',
    calentamiento: ['5 min de remo', 'Curl ligero x 15', 'Extensión ligera x 15'],
    ejercicios: [
      e('Curl en polea (pre-agotamiento)', 2, '15', 45, 'Ligero, para llenar de sangre.', 'Bíceps'),
      e('Curl con barra pesado', 4, '8', 90, 'Estricto.', 'Bíceps'),
      e('Extensión en polea (pre-agotamiento)', 2, '15', 45, 'Ligero.', 'Tríceps'),
      e('Press cerrado en Smith', 4, '8', 90, 'Codos pegados.', 'Tríceps'),
      e('Superserie: curl araña + press francés con mancuernas', 3, '10 + 10', 75, 'Sin descanso entre los dos.', 'Brazos'),
      e('Curl martillo 100', 1, '100 en total', 0, 'Peso ligero; descansa lo justo.', 'Braquial'),
      e('Extensión con cuerda 100', 1, '100 en total', 0, 'Mismo reto.', 'Tríceps'),
    ],
  }),
];
