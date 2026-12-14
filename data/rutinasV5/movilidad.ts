import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const MOVILIDAD_V5: Rutina[] = [
  r('movilidad', 'casa', 'Principiante', 1, {
    titulo: 'Cuello y hombros sin tensión', minutos: 12, objetivo: 'Movilidad',
    descripcion: 'Para el estrés que se acumula en cuello y hombros. Echa toda tu ansiedad sobre Él (1 Pedro 5:7).',
    calentamiento: ['5 respiraciones lentas soltando los hombros'],
    ejercicios: [
      e('Encoger y soltar hombros', 2, '10', 10, 'Sube a las orejas y suelta de golpe.', 'Trapecio'),
      e('Rotación de cuello en semicírculo', 2, '5 por lado', 10, 'Solo por el frente, despacio.', 'Cuello'),
      e('Estiramiento de trapecio con mano', 2, '30 s por lado', 10, 'Mano en la cabeza, inclina suave.', 'Trapecio'),
      e('Estiramiento del elevador de la escápula', 2, '30 s por lado', 10, 'Mira hacia la axila.', 'Cuello'),
      e('Círculos de hombros hacia atrás', 2, '10', 10, 'Grandes y lentos.', 'Hombros'),
      e('Abrazo de espalda', 2, '30 s', 10, 'Abrázate y redondea la espalda alta.', 'Espalda alta'),
    ],
  }),
  r('movilidad', 'casa', 'Intermedio', 1, {
    titulo: 'Tobillos, rodillas y pies', minutos: 18, objetivo: 'Movilidad',
    descripcion: 'La base del cuerpo: pies fuertes y tobillos móviles previenen dolor de rodilla y espalda.',
    calentamiento: ['1 min de caminar descalzo', '10 círculos de tobillo por lado'],
    ejercicios: [
      e('Rodilla a la pared (movilidad de tobillo)', 3, '10 por lado', 15, 'El talón no se levanta.', 'Tobillos'),
      e('Caminar en puntas y en talones', 2, '30 s cada uno', 15, 'Descalzo.', 'Pies y pantorrillas'),
      e('Agarrar una toalla con los dedos del pie', 2, '10 por pie', 15, 'Arruga la toalla con los dedos.', 'Pies'),
      e('Sentadilla profunda con balanceo', 3, '30 s', 20, 'Pasa el peso de un pie al otro.', 'Tobillos y cadera'),
      e('Estiramiento de pantorrilla en pared', 2, '30 s por lado', 15, 'Pierna de atrás recta.', 'Pantorrillas'),
      e('Sentado sobre los talones', 2, '30 s', 15, 'Empeines en el piso; cojín si molesta.', 'Tobillos y cuádriceps'),
      e('Equilibrio en un pie con ojos cerrados', 2, '20 s por lado', 15, 'Junto a la pared.', 'Equilibrio'),
    ],
  }),
  r('movilidad', 'casa', 'Avanzado', 1, {
    titulo: 'Flujo animal', minutos: 25, objetivo: 'Movilidad',
    descripcion: 'Movimiento continuo en el piso: oso, cangrejo, escorpión y bestia. Fuerza, movilidad y coordinación en uno.',
    calentamiento: ['2 min de trote', 'Muñecas: círculos', '10 gato-camello'],
    ejercicios: [
      e('Bestia sostenida', 3, '20 s', 20, 'En cuatro puntos, rodillas a 2 cm del piso.', 'Abdomen'),
      e('Patada de bestia (underswitch)', 3, '6 por lado', 30, 'Pasa una pierna bajo el cuerpo y gira.', 'Cadera y hombros'),
      e('Escorpión desde bestia', 3, '5 por lado', 30, 'Lleva una pierna atrás y arriba, mirando el pie.', 'Columna y cadera'),
      e('Cangrejo con alcance', 3, '5 por lado', 30, 'Cadera arriba, brazo sobre la cabeza.', 'Hombros y pecho'),
      e('Estirón de cola (sentado a bestia)', 3, '5', 30, 'Transiciones fluidas.', 'Cuerpo completo'),
      e('Flujo libre', 1, '3 min', 0, 'Une todos los movimientos sin parar.', 'Cuerpo completo'),
    ],
  }),
  r('movilidad', 'gym', 'Principiante', 1, {
    titulo: 'Estiramientos en máquinas', minutos: 15, objetivo: 'Movilidad',
    descripcion: 'Usa el equipo del gym para estirar mejor después de entrenar: barra, banco, poste y escalón.',
    calentamiento: ['3 min de caminata suave'],
    ejercicios: [
      e('Estiramiento de femoral con pie en el banco', 2, '30 s por lado', 10, 'Espalda recta.', 'Femoral'),
      e('Estiramiento de cuádriceps con pie en el banco', 2, '30 s por lado', 10, 'Empeine en el banco, rodilla abajo.', 'Cuádriceps'),
      e('Estiramiento de pecho con polea', 2, '30 s', 10, 'Agarra la polea y gira afuera.', 'Pecho'),
      e('Estiramiento de dorsal en rack', 2, '30 s por lado', 10, 'Agarra el poste y sienta la cadera.', 'Dorsales'),
      e('Pantorrilla en escalón', 2, '30 s por lado', 10, 'Talón abajo.', 'Pantorrillas'),
      e('Colgado pasivo', 2, '20 s', 20, 'Suelta todo.', 'Columna'),
    ],
  }),
  r('movilidad', 'gym', 'Intermedio', 1, {
    titulo: 'Cadera para el peso muerto', minutos: 20, objetivo: 'Movilidad',
    descripcion: 'Mejora la bisagra de cadera y el estiramiento de femoral para un peso muerto más seguro.',
    calentamiento: ['3 min de bicicleta', '10 bisagras con palo'],
    ejercicios: [
      e('Bisagra con palo en la espalda', 3, '10', 15, 'Cabeza, espalda y cadera tocan el palo.', 'Técnica de cadera'),
      e('Peso muerto rumano con pausa abajo (ligero)', 3, '8', 30, 'Pausa 3 s estirando.', 'Femoral'),
      e('Estiramiento 90/90 con alcance', 2, '6 por lado', 15, 'Inclínate sobre la pierna de adelante.', 'Cadera'),
      e('Puente de glúteo con liga', 3, '12', 20, 'Activación.', 'Glúteo'),
      e('Estiramiento de femoral con liga acostado', 2, '40 s por lado', 15, 'Pierna recta arriba.', 'Femoral'),
      e('Hiperextensión ligera', 2, '12', 20, 'Rango completo y lento.', 'Espalda baja'),
    ],
  }),
  r('movilidad', 'gym', 'Avanzado', 1, {
    titulo: 'Overhead perfecto', minutos: 25, objetivo: 'Movilidad',
    descripcion: 'Para subir la barra arriba de la cabeza sin arquear la espalda: hombros, espalda alta y dorsales.',
    calentamiento: ['3 min de remo', '10 dislocaciones con palo'],
    ejercicios: [
      e('Extensión torácica sobre banco con palo', 3, '8', 20, 'Codos en el banco, palo en las manos, sienta la cadera.', 'Espalda alta'),
      e('Sentadilla overhead con palo', 3, '8', 30, 'Brazos arriba todo el tiempo.', 'Hombros y cadera'),
      e('Colgado activo con pausa', 3, '20 s', 30, 'Hombros abajo.', 'Hombros'),
      e('Deslizamientos en la pared', 3, '10', 20, 'Antebrazos en la pared, sube.', 'Hombros'),
      e('Press de kettlebell boca abajo ligero', 3, '6 por lado', 30, 'Control total.', 'Manguito rotador'),
      e('Estiramiento de dorsal con banda', 2, '40 s por lado', 15, 'Banda arriba, cadera atrás.', 'Dorsales'),
    ],
  }),
];
