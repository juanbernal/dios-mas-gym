import type { Rutina } from '../rutinas';
import { e, r } from './_e';

export const BRAZOS_V4: Rutina[] = [
  // ── Casa ──
  r('brazos', 'casa', 'Principiante', 1, {
    titulo: 'Bíceps y tríceps con botellas', minutos: 20, objetivo: 'Técnica',
    descripcion: 'Dos botellas o garrafas y una silla. Aprende el curl y el press francés sin balancear el cuerpo.',
    calentamiento: ['1 min de círculos de brazos', '10 rotaciones de muñeca', '10 curls sin peso'],
    ejercicios: [
      e('Curl de bíceps con botellas', 3, '12', 45, 'Codos pegados al cuerpo.', 'Bíceps'),
      e('Fondos en silla con rodillas dobladas', 3, '8-10', 60, 'Baja hasta 90° en los codos.', 'Tríceps'),
      e('Curl martillo con botellas', 3, '12', 45, 'Palmas mirándose.', 'Bíceps y antebrazo'),
      e('Extensión de tríceps sobre la cabeza con garrafa', 3, '12', 45, 'Codos apuntando al techo.', 'Tríceps'),
      e('Curl de muñeca con botella', 2, '15', 30, 'Antebrazo en la rodilla.', 'Antebrazos'),
      e('Estiramiento de bíceps y tríceps', 2, '30 s', 15, 'Contra la pared y detrás de la cabeza.', 'Brazos'),
    ],
  }),
  r('brazos', 'casa', 'Principiante', 2, {
    titulo: 'Brazos con toalla', minutos: 18, objetivo: 'Fuerza',
    descripcion: 'Sin pesas: la toalla te da resistencia isométrica y con tu propio peso trabajas tríceps.',
    calentamiento: ['1 min de jumping jacks', '10 círculos de brazos', '10 aperturas de manos'],
    ejercicios: [
      e('Curl isométrico con toalla bajo el pie', 3, '20 s por brazo', 30, 'Pisa la toalla y jala hacia arriba con todo.', 'Bíceps'),
      e('Lagartijas cerradas de rodillas', 3, '8-10', 60, 'Manos juntas bajo el pecho.', 'Tríceps'),
      e('Curl con toalla y resistencia de la otra mano', 3, '10 por brazo', 30, 'Una mano jala, la otra frena.', 'Bíceps'),
      e('Extensión de tríceps en la mesa', 3, '10', 60, 'Manos en la orilla, cuerpo inclinado; dobla y estira codos.', 'Tríceps'),
      e('Exprimir la toalla', 3, '20 s', 30, 'Como si escurrieras ropa mojada.', 'Antebrazos'),
    ],
  }),
  r('brazos', 'casa', 'Intermedio', 1, {
    titulo: 'Superseries de la honda', minutos: 28, objetivo: 'Hipertrofia',
    descripcion: 'Bíceps y tríceps alternados sin descanso: uno descansa mientras el otro trabaja. Usa mochila o garrafas pesadas.',
    calentamiento: ['2 min de saltos suaves', '10 curls ligeros', '10 fondos fáciles'],
    ejercicios: [
      e('A1. Curl con mochila', 4, '10-12', 0, 'Agarra la mochila de las asas.', 'Bíceps'),
      e('A2. Fondos entre sillas', 4, '12', 75, 'Piernas estiradas.', 'Tríceps'),
      e('B1. Curl martillo con garrafas', 3, '12', 0, 'Lento.', 'Bíceps y antebrazo'),
      e('B2. Lagartijas diamante', 3, '10', 75, 'Codos pegados.', 'Tríceps'),
      e('C1. Curl concentrado con garrafa', 3, '10 por brazo', 0, 'Codo en el muslo.', 'Bíceps'),
      e('C2. Patada de tríceps con garrafa', 3, '12 por brazo', 60, 'Codo fijo arriba.', 'Tríceps'),
    ],
  }),
  r('brazos', 'casa', 'Intermedio', 2, {
    titulo: 'Brazos de carpintero', minutos: 25, objetivo: 'Resistencia',
    descripcion: 'Jesús fue carpintero: brazos y manos fuertes para trabajar. Antebrazos, agarre y brazos completos.',
    calentamiento: ['1 min de rotaciones de muñeca', '10 aperturas de mano', '10 curls ligeros'],
    ejercicios: [
      e('Curl inverso con mochila', 3, '12', 45, 'Palmas hacia abajo.', 'Antebrazos y bíceps'),
      e('Colgado de la barra o marco de la puerta', 3, '20-30 s', 45, 'Si no hay barra, sostén garrafas pesadas.', 'Agarre'),
      e('Enrollar cuerda con botella (wrist roller)', 3, '2 subidas', 45, 'Palo con cuerda y botella; enrolla y desenrolla.', 'Antebrazos'),
      e('Curl martillo cruzado', 3, '12 por lado', 45, 'Hacia el hombro contrario.', 'Braquial'),
      e('Lagartijas cerradas', 3, '12', 60, 'Tríceps.', 'Tríceps'),
      e('Paseo del granjero con garrafas', 3, '45 s', 45, 'Camina erguido.', 'Agarre y trapecio'),
    ],
  }),
  r('brazos', 'casa', 'Avanzado', 1, {
    titulo: 'Dominadas supinas y fondos', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Con barra en la puerta y dos sillas: los dos ejercicios de peso corporal que más brazo construyen, pesados y con mochila.',
    calentamiento: ['2 min de saltar cuerda', 'Colgado 20 s', '5 dominadas supinas', '10 fondos'],
    ejercicios: [
      e('Dominadas supinas con mochila', 5, '5-6', 120, 'Palmas hacia ti; barbilla sobre la barra.', 'Bíceps y dorsales'),
      e('Fondos entre sillas con mochila', 5, '8-10', 90, 'Torso recto para tríceps.', 'Tríceps'),
      e('Curl en barra baja (curl australiano)', 3, '10', 75, 'Cuerpo bajo la barra o mesa, dobla solo los codos.', 'Bíceps'),
      e('Extensión de tríceps en el piso (skull crusher corporal)', 3, '8', 75, 'Manos en la silla, baja la frente hacia ella.', 'Tríceps'),
      e('Isométrico de dominada a 90°', 2, 'Al fallo', 60, 'Codos doblados a la mitad.', 'Bíceps'),
      e('Lagartijas diamante al fallo', 1, 'Al fallo', 0, 'Cierre.', 'Tríceps'),
    ],
  }),
  r('brazos', 'casa', 'Avanzado', 2, {
    titulo: 'Bombeo de la sala (drop sets)', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Series descendentes caseras: empiezas con la mochila llena y vas sacando libros. Termina con mecánicas para tríceps.',
    calentamiento: ['2 min de saltos', '15 curls con mochila vacía', '10 fondos'],
    ejercicios: [
      e('Curl con mochila descendente', 3, '10 + 10 + 10', 90, 'Saca peso dos veces sin descansar.', 'Bíceps'),
      e('Press francés con garrafa descendente', 3, '10 + 10 + 10', 90, 'Cambia a garrafa más ligera.', 'Tríceps'),
      e('Curl 21 con garrafas', 2, '7 + 7 + 7', 75, 'Medio abajo, medio arriba, completo.', 'Bíceps'),
      e('Mecánica de tríceps: diamante → cerradas → de rodillas', 2, 'Al fallo cada una', 90, 'Sin descanso entre variantes.', 'Tríceps'),
      e('Curl martillo al fallo', 1, 'Al fallo', 0, 'Final.', 'Braquial'),
    ],
  }),
  // ── Gym ──
  r('brazos', 'gym', 'Principiante', 1, {
    titulo: 'Barra Z y polea', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Los ejercicios básicos de brazo con barra Z (más cómoda para las muñecas) y polea.',
    calentamiento: ['5 min de elíptica', 'Curl en polea ligero x 15', 'Extensión en polea ligera x 15'],
    ejercicios: [
      e('Curl con barra Z', 3, '10-12', 60, 'Sin balanceo.', 'Bíceps'),
      e('Extensión de tríceps en polea con barra', 3, '12', 60, 'Codos pegados.', 'Tríceps'),
      e('Curl en máquina predicador', 3, '12', 60, 'Estira completo abajo.', 'Bíceps'),
      e('Press francés con barra Z', 3, '10', 75, 'Barra a la frente.', 'Tríceps'),
      e('Curl martillo con mancuernas', 2, '12', 45, 'Alternado.', 'Braquial'),
      e('Fondos en máquina', 2, '12', 60, 'Para cerrar.', 'Tríceps'),
    ],
  }),
  r('brazos', 'gym', 'Principiante', 2, {
    titulo: 'Circuito de brazos', minutos: 30, objetivo: 'Resistencia',
    descripcion: 'Cinco estaciones de brazo seguidas, 3 vueltas. Peso moderado para terminar todas las repeticiones.',
    calentamiento: ['5 min de remo suave', '10 curls ligeros', '10 extensiones ligeras'],
    ejercicios: [
      e('Curl con mancuernas', 3, '12', 0, 'Directo al siguiente.', 'Bíceps'),
      e('Extensión en polea con cuerda', 3, '12', 0, 'Abre la cuerda abajo.', 'Tríceps'),
      e('Curl en polea baja', 3, '12', 0, 'Tensión constante.', 'Bíceps'),
      e('Fondos en banco', 3, '12', 0, 'Pies en el piso.', 'Tríceps'),
      e('Curl de muñeca con barra', 3, '15', 90, 'Fin de vuelta.', 'Antebrazos'),
    ],
  }),
  r('brazos', 'gym', 'Intermedio', 1, {
    titulo: 'Tríceps primero', minutos: 50, objetivo: 'Hipertrofia',
    descripcion: 'El tríceps es dos tercios del brazo. Esta rutina lo prioriza con tres ángulos y deja el bíceps para el final.',
    calentamiento: ['5 min de remo', 'Extensión ligera en polea x 20', 'Lagartijas cerradas x 10'],
    ejercicios: [
      e('Press de banca agarre cerrado', 4, '8', 120, 'Manos al ancho de los hombros.', 'Tríceps'),
      e('Extensión sobre la cabeza en polea', 3, '12', 75, 'Estira bien atrás.', 'Tríceps (cabeza larga)'),
      e('Press francés con mancuernas', 3, '10', 75, 'Palmas mirándose.', 'Tríceps'),
      e('Extensión en polea a un brazo', 2, '15 por lado', 45, 'Agarre inverso.', 'Tríceps'),
      e('Curl inclinado con mancuernas', 3, '10', 75, 'Banco a 45°; brazos colgando atrás.', 'Bíceps'),
      e('Curl en predicador con barra Z', 3, '10', 75, 'Lento abajo.', 'Bíceps'),
    ],
  }),
  r('brazos', 'gym', 'Intermedio', 2, {
    titulo: 'Bíceps de pastor', minutos: 45, objetivo: 'Hipertrofia',
    descripcion: 'Enfoque en bíceps y braquial con distintos agarres y ángulos, más tríceps en superserie.',
    calentamiento: ['5 min de elíptica', 'Curl ligero x 15', 'Colgado 20 s'],
    ejercicios: [
      e('Curl con barra recta', 4, '8', 90, 'Pesado y estricto.', 'Bíceps'),
      e('Curl araña en banco inclinado', 3, '12', 60, 'Pecho en el banco, brazos colgando al frente.', 'Bíceps'),
      e('Curl martillo con cuerda en polea', 3, '12', 60, 'Codos fijos.', 'Braquial'),
      e('Curl bayesiano en polea', 3, '12 por brazo', 45, 'De espaldas a la polea, brazo atrás.', 'Bíceps'),
      e('A1. Extensión con cuerda', 3, '12', 0, 'Pasa al A2.', 'Tríceps'),
      e('A2. Fondos en paralelas', 3, 'Al fallo', 75, 'Torso recto.', 'Tríceps'),
    ],
  }),
  r('brazos', 'gym', 'Avanzado', 1, {
    titulo: 'Brazos de Goliat caído (pesado)', minutos: 60, objetivo: 'Fuerza',
    descripcion: 'Fuerza en los básicos pesados de brazo: fondos con lastre, curl con barra pesado y press cerrado.',
    calentamiento: ['5 min de remo', 'Press cerrado: barra x 10, 50% x 5', 'Curl ligero x 12'],
    ejercicios: [
      e('Press de banca agarre cerrado', 5, '5', 150, 'Pesado.', 'Tríceps'),
      e('Curl con barra pesado', 5, '5-6', 120, 'Muy poco impulso.', 'Bíceps'),
      e('Fondos con lastre', 4, '6-8', 120, 'Torso recto.', 'Tríceps'),
      e('Dominadas supinas con lastre', 3, '6', 120, 'Disco en cinturón.', 'Bíceps y dorsales'),
      e('Press JM', 3, '8', 90, 'Mezcla de press cerrado y press francés.', 'Tríceps'),
      e('Curl Zottman', 3, '10', 60, 'Sube con palmas arriba, baja con palmas abajo.', 'Bíceps y antebrazos'),
    ],
  }),
  r('brazos', 'gym', 'Avanzado', 2, {
    titulo: 'Brazos en llamas (gigantes)', minutos: 50, objetivo: 'Hipertrofia',
    descripcion: 'Series gigantes: 4 ejercicios del mismo músculo sin descanso. Una para bíceps y otra para tríceps, 3 vueltas cada una.',
    calentamiento: ['5 min de elíptica', 'Curl ligero x 15', 'Extensión ligera x 15'],
    ejercicios: [
      e('Gigante de bíceps: barra Z + inclinado + martillo + polea', 3, '10 cada uno', 120, 'Sin descanso dentro de la serie gigante.', 'Bíceps'),
      e('Gigante de tríceps: press francés + cuerda + sobre la cabeza + fondos', 3, '10 cada uno', 120, 'Sin descanso dentro.', 'Tríceps'),
      e('Curl en predicador descendente', 2, '10 + 8 + 6', 75, 'Dos bajadas de peso.', 'Bíceps'),
      e('Curl de muñeca y curl inverso', 3, '15 + 15', 45, 'Antebrazos.', 'Antebrazos'),
    ],
  }),
];
