import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const PECHO_V5: Rutina[] = [
  r('pecho', 'casa', 'Principiante', 1, {
    titulo: 'Pecho con liga y mochila', minutos: 25, objetivo: 'Hipertrofia',
    descripcion: 'Una liga detrás de la espalda hace que las lagartijas y los press cuesten más arriba, donde el peso corporal se vuelve fácil.',
    calentamiento: ['1 min de marcha', '10 aperturas de brazos', '10 lagartijas en la pared', '15 separaciones de liga'],
    ejercicios: [
      e('Press de pecho de pie con liga', 3, '12', 45, 'Liga atorada en la puerta detrás de ti; empuja al frente.', 'Pecho'),
      e('Aperturas de pie con liga', 3, '12', 45, 'Abraza un árbol imaginario.', 'Pecho'),
      e('Press inclinado de pie con liga', 3, '12', 45, 'Empuja hacia arriba en diagonal.', 'Pecho alto'),
      e('Lagartijas de rodillas con pausa', 3, '8', 60, 'Pausa de 1 s abajo.', 'Pecho'),
      e('Press de piso a una mano con garrafa', 3, '10 por lado', 45, 'La otra mano en el abdomen.', 'Pecho'),
      e('Squeeze press con mochila', 3, '12', 45, 'Acostado, aprieta la mochila entre las manos mientras empujas.', 'Pecho interno'),
      e('Estiramiento de pecho en el piso', 2, '30 s por lado', 15, 'Boca abajo, brazo en cruz y gira el cuerpo.', 'Pecho'),
    ],
  }),
  r('pecho', 'casa', 'Intermedio', 1, {
    titulo: 'Lagartijas de todos los colores', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Siete variantes de lagartija que casi nadie hace. Cada ángulo trabaja una zona distinta del pecho.',
    calentamiento: ['2 min de saltos suaves', '10 lagartijas normales', '10 dislocaciones con toalla'],
    ejercicios: [
      e('Lagartijas con manos escalonadas', 3, '8 por lado', 60, 'Una mano adelante y otra atrás; cambia de lado.', 'Pecho'),
      e('Lagartijas con deslizamiento lateral', 3, '6 por lado', 60, 'Una mano sobre una toalla se desliza afuera al bajar.', 'Pecho'),
      e('Lagartijas en T (con giro)', 3, '8 por lado', 60, 'Al subir gira y lleva un brazo al techo.', 'Pecho y oblicuos'),
      e('Lagartijas tipo Spiderman', 3, '8 por lado', 60, 'Rodilla al codo al bajar.', 'Pecho y abdomen'),
      e('Lagartijas con manos en libros (déficit)', 3, '10', 75, 'Bajas más que el nivel de las manos.', 'Pecho'),
      e('Lagartijas hindúes', 3, '8', 60, 'Del perro boca abajo a la cobra en un arco.', 'Pecho y hombros'),
      e('Lagartijas con pies en pared', 2, '8', 75, 'Pies apoyados alto en la pared.', 'Pecho alto'),
    ],
  }),
  r('pecho', 'casa', 'Avanzado', 1, {
    titulo: 'Pecho de gimnasta', minutos: 40, objetivo: 'Fuerza',
    descripcion: 'Planche lean, lagartijas tipo Maltese y explosivas. El nivel más alto de pecho sin pesas.',
    calentamiento: ['3 min de saltar cuerda', 'Muñecas: círculos y estiramientos', '10 lagartijas', '10 s de planche lean'],
    ejercicios: [
      e('Planche lean', 4, '15-20 s', 75, 'En lagartija, inclínate al frente con brazos rectos.', 'Pecho y hombros'),
      e('Lagartijas planche (manos en la cintura)', 4, '5', 120, 'Manos giradas afuera a la altura del abdomen.', 'Pecho'),
      e('Lagartijas con doble palmada', 3, '4', 120, 'Dos palmadas al frente antes de aterrizar.', 'Pecho (potencia)'),
      e('Lagartijas tipo Superman', 3, '5', 120, 'Despega manos y pies a la vez.', 'Pecho (potencia)'),
      e('Fondos coreanos entre sillas', 3, '6', 90, 'Sillas detrás de ti, cuerpo frente a ellas.', 'Pecho y hombros'),
      e('Lagartijas de tigre a cocodrilo', 3, '6', 90, 'De antebrazos a manos sin tocar el piso con el pecho.', 'Tríceps y pecho'),
      e('Aperturas en anillos o toallas colgadas', 2, '8', 90, 'Barra baja con toallas; abre controlado.', 'Pecho'),
    ],
  }),
  r('pecho', 'gym', 'Principiante', 1, {
    titulo: 'Pecho en Smith y polea', minutos: 40, objetivo: 'Técnica',
    descripcion: 'La Smith te da una guía para aprender el press; las poleas te enseñan a apretar el pecho.',
    calentamiento: ['5 min de elíptica', 'Rotaciones de hombro con liga', 'Press en Smith con la barra sola x 15'],
    ejercicios: [
      e('Press plano en Smith', 3, '10', 90, 'La barra baja al pezón.', 'Pecho'),
      e('Press declinado en Smith', 3, '10', 90, 'Banco declinado; barra a la parte baja del pecho.', 'Pecho bajo'),
      e('Press en polea de pie', 3, '12', 60, 'Paso al frente; empuja al centro.', 'Pecho'),
      e('Aperturas en polea media', 3, '12', 45, 'Poleas a la altura del pecho.', 'Pecho'),
      e('Press con mancuernas en agarre neutro', 3, '12', 60, 'Palmas mirándose: cuida el hombro.', 'Pecho'),
      e('Lagartijas con manos en barra de Smith', 2, 'Al fallo', 60, 'Barra a la altura de la cadera.', 'Pecho'),
      e('Estiramiento de pecho en poste', 2, '30 s por lado', 15, 'Gira despacio.', 'Pecho'),
    ],
  }),
  r('pecho', 'gym', 'Intermedio', 1, {
    titulo: 'Pecho con los ángulos olvidados', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'Press guillotina, press en suelo, landmine y aperturas en banco inclinado bajo: variantes para romper el estancamiento.',
    calentamiento: ['5 min de remo', 'Face pull x 15', 'Press con mancuernas ligeras x 12'],
    ejercicios: [
      e('Press en suelo con barra (floor press)', 4, '6-8', 120, 'Acostado en el piso dentro de la jaula; codos tocan y empujas.', 'Pecho y tríceps'),
      e('Press inclinado bajo con mancuernas (15°)', 3, '10', 90, 'Poca inclinación: pecho medio-alto.', 'Pecho alto'),
      e('Press landmine de pie', 3, '10 por lado', 75, 'Barra en la esquina; empuja en diagonal.', 'Pecho alto'),
      e('Press guillotina con barra ligera', 3, '10', 90, 'Barra baja hacia el cuello, codos abiertos. Peso ligero y con seguridad.', 'Pecho'),
      e('Aperturas con mancuernas en banco inclinado', 3, '12', 60, 'Arco amplio.', 'Pecho alto'),
      e('Svend press con disco', 3, '12', 45, 'Aprieta el disco entre las palmas y empújalo al frente.', 'Pecho interno'),
      e('Fondos en máquina asistida', 2, '12', 60, 'Inclinado al frente.', 'Pecho bajo'),
    ],
  }),
  r('pecho', 'gym', 'Avanzado', 1, {
    titulo: 'Banca con pausas y cadenas', minutos: 65, objetivo: 'Fuerza',
    descripcion: 'Trabajo especializado de fuerza: banca con pausa larga, banca con pines y variantes de agarre. Para romper un estancamiento.',
    calentamiento: ['5 min de remo', 'Rotaciones con liga', 'Banca: barra x 10, 50% x 5, 70% x 3'],
    ejercicios: [
      e('Press de banca con pausa de 3 s', 5, '3', 180, '75-80%; quieto en el pecho.', 'Pecho'),
      e('Press de banca desde pines', 4, '4', 150, 'Pines a 5 cm del pecho; arranca desde parado.', 'Pecho'),
      e('Press de banca con agarre ancho', 3, '6', 150, 'Un puño más ancho de lo normal.', 'Pecho'),
      e('Press inclinado con mancuernas pesado', 3, '8', 120, 'Pausa abajo.', 'Pecho alto'),
      e('Fondos con lastre y pausa', 3, '6', 120, 'Pausa abajo de 1 s.', 'Pecho bajo'),
      e('Cruce de poleas bajo a alto a una mano', 3, '12 por lado', 45, 'Cruza la línea media.', 'Pecho alto'),
      e('Remo con barra (equilibrio)', 3, '10', 75, 'Por cada press, un jalón.', 'Espalda'),
    ],
  }),
];
