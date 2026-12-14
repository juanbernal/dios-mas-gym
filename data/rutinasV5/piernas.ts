import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(5);

export const PIERNAS_V5: Rutina[] = [
  r('piernas', 'casa', 'Principiante', 1, {
    titulo: 'Piernas en todas direcciones', minutos: 25, objetivo: 'Técnica',
    descripcion: 'Adelante, atrás, a los lados y en diagonal: las piernas trabajan en todos los planos como en la vida real.',
    calentamiento: ['1 min de marcha', '10 balanceos de pierna adelante y atrás', '10 balanceos laterales', '10 sentadillas lentas'],
    ejercicios: [
      e('Zancada lateral', 3, '8 por lado', 45, 'Sienta la cadera hacia el lado de la pierna doblada.', 'Cuádriceps y aductores'),
      e('Zancada en diagonal atrás (curtsy)', 3, '8 por lado', 45, 'Cruza la pierna atrás como reverencia.', 'Glúteo y cuádriceps'),
      e('Zancada al frente con regreso', 3, '8 por lado', 45, 'Empuja con el talón para regresar.', 'Cuádriceps'),
      e('Sentadilla sumo con elevación de talones', 3, '12', 45, 'Arriba, sube a puntas.', 'Aductores y pantorrillas'),
      e('Puente de glúteo con pies en silla', 3, '12', 45, 'Más trabajo de femoral.', 'Femoral'),
      e('Elevación de talones con rodillas dobladas', 3, '15', 30, 'Trabaja el sóleo.', 'Pantorrillas'),
      e('Elevación de pierna recta sentado', 2, '10 por lado', 30, 'Rodilla bloqueada; fortalece la rodilla.', 'Cuádriceps'),
    ],
  }),
  r('piernas', 'casa', 'Intermedio', 1, {
    titulo: 'Rodillas a prueba de balas', minutos: 30, objetivo: 'Fuerza',
    descripcion: 'Ejercicios que fortalecen alrededor de la rodilla: sentadilla española, Poliquin step-up y caminata hacia atrás. Útil si te duelen las rodillas (sin lesión aguda).',
    calentamiento: ['2 min de caminar hacia atrás', '10 sentadillas a la silla', '10 círculos de rodilla suaves'],
    ejercicios: [
      e('Sentadilla española con liga o sábana', 3, '12', 60, 'Sábana detrás de las rodillas atorada a la pata de la cama; siéntate atrás.', 'Cuádriceps'),
      e('Step-up Poliquin (talón elevado)', 3, '10 por lado', 60, 'Talón sobre un libro, baja lento.', 'Cuádriceps (vasto interno)'),
      e('Caminata de oso hacia atrás', 3, '20 pasos', 45, 'Rodillas a 5 cm del piso.', 'Cuádriceps'),
      e('Sentadilla en pared a una pierna', 3, '15 s por lado', 45, 'Desliza abajo y estira una pierna.', 'Cuádriceps'),
      e('Elevación de tibial en la pared', 3, '15', 30, 'Espalda a la pared, levanta las puntas.', 'Tibial anterior'),
      e('Curl femoral deslizando a una pierna', 3, '8 por lado', 60, 'Toalla bajo el talón.', 'Femoral'),
      e('Sentadilla cíclica en puntas (sissy asistida)', 2, '8', 60, 'Agárrate del marco, rodillas al frente y torso atrás.', 'Cuádriceps'),
    ],
  }),
  r('piernas', 'casa', 'Avanzado', 1, {
    titulo: 'Piernas explosivas', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Pliometría para saltar más alto y correr más rápido: saltos al cajón, saltos de longitud y rebotes. Aterriza siempre suave.',
    calentamiento: ['3 min de trote', '10 saltos de tijera', '10 sentadillas con salto suaves', 'Skipping 30 s'],
    ejercicios: [
      e('Salto vertical máximo', 5, '3', 90, 'Desde parado, brazos atrás y salta con todo.', 'Potencia'),
      e('Salto de longitud con pies juntos', 4, '4', 90, 'Aterriza y mantén 2 s.', 'Potencia'),
      e('Salto a la silla o escalón alto', 4, '5', 90, 'Baja caminando, no saltando.', 'Potencia'),
      e('Saltos con una pierna en el lugar', 3, '6 por lado', 60, 'Rebote corto y rápido.', 'Pantorrillas y potencia'),
      e('Zancada búlgara con salto', 3, '6 por lado', 90, 'Despega la pierna de adelante.', 'Cuádriceps y glúteo'),
      e('Saltos de rana (broad jumps seguidos)', 3, '5', 90, 'Encadenados.', 'Potencia'),
      e('Sentadilla isométrica abajo', 2, '45 s', 60, 'Sentadilla profunda sostenida.', 'Cuádriceps'),
    ],
  }),
  r('piernas', 'gym', 'Principiante', 1, {
    titulo: 'Pierna en Smith', minutos: 40, objetivo: 'Técnica',
    descripcion: 'La máquina Smith guía la barra para que te concentres en la postura. Sentadilla, zancada y rumano con seguridad.',
    calentamiento: ['5 min de bicicleta', '10 sentadillas al aire', 'Sentadilla en Smith con la barra sola x 12'],
    ejercicios: [
      e('Sentadilla en Smith', 3, '10', 90, 'Pies un poco adelante de la barra.', 'Cuádriceps'),
      e('Zancada estática en Smith', 3, '8 por lado', 60, 'Torso recto.', 'Cuádriceps y glúteo'),
      e('Peso muerto rumano en Smith', 3, '10', 75, 'Barra pegada a las piernas.', 'Femoral'),
      e('Extensión de piernas a una pierna', 2, '12 por lado', 45, 'Corrige diferencias entre piernas.', 'Cuádriceps'),
      e('Curl femoral sentado', 3, '12', 45, 'Pausa al cerrar.', 'Femoral'),
      e('Aductores en máquina', 2, '15', 45, 'Cierra lento.', 'Aductores'),
      e('Elevación de talones en Smith', 3, '15', 30, 'Sobre un disco.', 'Pantorrillas'),
    ],
  }),
  r('piernas', 'gym', 'Intermedio', 1, {
    titulo: 'Cuádriceps de acero', minutos: 55, objetivo: 'Hipertrofia',
    descripcion: 'Enfoque en el frente de la pierna con variantes poco usadas: sentadilla con talones elevados, péndulo, sissy y prensa a una pierna.',
    calentamiento: ['5 min de bicicleta', 'Extensión ligera x 20', 'Sentadilla goblet x 10'],
    ejercicios: [
      e('Sentadilla con talones elevados (cyclist squat)', 4, '10', 90, 'Discos bajo los talones; torso recto, baja profundo.', 'Cuádriceps'),
      e('Sentadilla péndulo o hack', 3, '10', 120, 'Si no hay péndulo, hack.', 'Cuádriceps'),
      e('Prensa a una pierna', 3, '10 por lado', 75, 'Pie al centro.', 'Cuádriceps'),
      e('Sentadilla sissy en banco', 3, '10', 75, 'Rodillas al frente, torso atrás.', 'Cuádriceps'),
      e('Zancada inversa desde déficit', 3, '8 por lado', 75, 'Pie de adelante sobre un disco.', 'Cuádriceps y glúteo'),
      e('Extensión de piernas con pausa', 3, '12', 60, 'Pausa 2 s arriba.', 'Cuádriceps'),
      e('Elevación de talones en prensa', 3, '15', 45, 'Rango completo.', 'Pantorrillas'),
    ],
  }),
  r('piernas', 'gym', 'Avanzado', 1, {
    titulo: 'Puntos débiles de la sentadilla', minutos: 70, objetivo: 'Fuerza',
    descripcion: 'Variantes avanzadas para fortalecer los puntos débiles de la sentadilla: con pausa, en caja y Zercher.',
    calentamiento: ['5 min de remo', 'Movilidad de cadera', 'Sentadilla: barra x 10, 50% x 5, 70% x 3'],
    ejercicios: [
      e('Sentadilla con pausa de 2 s', 4, '4', 180, '70-75%; quieto abajo, sin relajarte.', 'Cuádriceps y glúteo'),
      e('Sentadilla a la caja', 3, '5', 150, 'Siéntate en la caja sin rebotar y sube explosivo.', 'Glúteo y femoral'),
      e('Sentadilla Zercher', 3, '6', 150, 'Barra en el pliegue de los codos.', 'Cuádriceps y abdomen'),
      e('Peso muerto rígido con déficit', 3, '6', 120, 'Sobre un disco.', 'Femoral'),
      e('Zancada búlgara con barra', 3, '8 por lado', 90, 'Equilibrio y fuerza.', 'Cuádriceps y glúteo'),
      e('Curl femoral nórdico con peso', 3, '5', 120, 'Disco al pecho.', 'Femoral'),
      e('Saltos al cajón', 3, '3', 90, 'Al final para potencia.', 'Potencia'),
    ],
  }),
];
