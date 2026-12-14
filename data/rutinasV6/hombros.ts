import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const HOMBROS_V6: Rutina[] = [
  r('hombros', 'casa', 'Principiante', 1, {
    titulo: 'Hombros con agua', minutos: 20, objetivo: 'Técnica',
    descripcion: 'Dos botellas de 1-2 litros. Movimientos en distintas direcciones para hombros fuertes y movibles.',
    calentamiento: ['1 min de círculos de brazos', '10 encogimientos', '10 brazos arriba y abajo'],
    ejercicios: [
      e('Press arriba alterno con botellas', 3, '10 por lado', 45, 'Abdomen firme.', 'Hombros'),
      e('Elevación lateral con giro de pulgar', 3, '10', 45, 'Pulgar ligeramente arriba.', 'Hombro lateral'),
      e('Elevación en W de pie', 3, '12', 30, 'Codos abajo, aprieta la espalda.', 'Hombro posterior'),
      e('Elevación en plano escapular (scaption)', 3, '12', 30, 'Brazos a 30° adelante, pulgares arriba.', 'Hombros'),
      e('Rotación interna y externa con botella', 2, '10 por lado', 30, 'Codo pegado.', 'Manguito rotador'),
      e('Remo al mentón con botellas', 2, '12', 30, 'Hasta el pecho.', 'Hombro lateral'),
      e('Estiramiento de hombro en la pared', 2, '30 s por lado', 15, 'Brazo atrás en la pared.', 'Hombros'),
    ],
  }),
  r('hombros', 'casa', 'Intermedio', 1, {
    titulo: 'Hombros en tiempo bajo tensión', minutos: 28, objetivo: 'Hipertrofia',
    descripcion: 'Elevaciones lentas de 5 segundos y press con pausas. Pocas repeticiones, mucho ardor.',
    calentamiento: ['2 min de saltos', '10 círculos de brazos', '10 elevaciones sin peso'],
    ejercicios: [
      e('Elevación lateral 5 s bajando', 4, '8', 60, 'Sube en 1 s, baja en 5 s.', 'Hombro lateral'),
      e('Press arriba con mochila con pausa', 3, '8', 75, 'Pausa a la altura de las orejas.', 'Hombros'),
      e('Pájaros lentos con garrafas', 3, '10', 45, '3 s subiendo, 3 s bajando.', 'Hombro posterior'),
      e('Lagartijas pica lentas', 3, '6', 75, '4 s bajando.', 'Hombros'),
      e('Elevación frontal isométrica', 3, '20 s', 45, 'Garrafa al frente a la altura del hombro.', 'Hombro frontal'),
      e('Elevación lateral sostenida a 90°', 1, 'Al fallo', 0, 'Final.', 'Hombro lateral'),
    ],
  }),
  r('hombros', 'casa', 'Avanzado', 1, {
    titulo: 'Hombros de gimnasta en anillos o toallas', minutos: 35, objetivo: 'Fuerza',
    descripcion: 'Con toallas colgadas de una barra o anillos: inestabilidad total para hombros a prueba de todo.',
    calentamiento: ['3 min de saltar cuerda', 'Muñecas', '10 dislocaciones con toalla'],
    ejercicios: [
      e('Fondos en toallas o anillos', 4, '6', 90, 'Inestable: aprieta todo.', 'Hombros y tríceps'),
      e('Sostener soporte en anillos', 4, '20 s', 60, 'Brazos estirados a los lados del cuerpo.', 'Hombros'),
      e('Remo con rotación externa en toallas', 3, '10', 60, 'Jala y gira las manos hacia afuera.', 'Hombro posterior'),
      e('Lagartijas pica en anillos', 3, '6', 90, 'Pies en el piso, manos en anillos bajos.', 'Hombros'),
      e('Elevación en Y colgado de toallas (inclinado)', 3, '8', 60, 'Cuerpo inclinado atrás, abre los brazos en Y.', 'Hombro posterior y trapecio bajo'),
      e('Caminata de manos en pino contra la pared (laterales)', 3, '6 pasos por lado', 90, 'Desplázate de lado.', 'Hombros'),
    ],
  }),
  r('hombros', 'gym', 'Principiante', 1, {
    titulo: 'Hombros con kettlebell', minutos: 35, objetivo: 'Técnica',
    descripcion: 'Halos, press y paseos con pesa rusa: hombros fuertes y estables desde el inicio.',
    calentamiento: ['5 min de elíptica', '10 halos ligeros', '10 rotaciones con liga'],
    ejercicios: [
      e('Press de kettlebell arrodillado', 3, '8 por lado', 60, 'Arrodillado, glúteo apretado.', 'Hombros'),
      e('Halo con kettlebell', 3, '6 por lado', 45, 'Cerca de la cabeza.', 'Hombros'),
      e('Elevación lateral con kettlebells', 3, '10', 45, 'Agárralas del asa.', 'Hombro lateral'),
      e('Remo alto con kettlebell', 3, '12', 45, 'Codos arriba.', 'Hombro lateral y trapecio'),
      e('Paseo con kettlebell en rack', 3, '30 m por lado', 45, 'Pesa al hombro.', 'Hombros y abdomen'),
      e('Face pull', 2, '15', 30, 'Final.', 'Hombro posterior'),
    ],
  }),
  r('hombros', 'gym', 'Intermedio', 1, {
    titulo: 'Hombros en pirámide inversa', minutos: 50, objetivo: 'Fuerza',
    descripcion: 'Empiezas con la serie más pesada (fresco) y bajas peso subiendo repeticiones. Fuerza y volumen en uno.',
    calentamiento: ['5 min de remo', 'Dislocaciones con palo', 'Press: barra x 10, 50% x 5'],
    ejercicios: [
      e('Press militar sentado en pirámide inversa', 4, '4-6-8-10', 120, 'Baja 10% cada serie.', 'Hombros'),
      e('Press con mancuernas de pie', 3, '8', 90, 'Abdomen firme.', 'Hombros'),
      e('Elevación lateral en pirámide inversa', 3, '8-12-15', 45, 'Baja peso cada serie.', 'Hombro lateral'),
      e('Pájaros en polea cruzada', 3, '15', 45, 'Lento.', 'Hombro posterior'),
      e('Elevación frontal con barra', 3, '10', 45, 'Hasta los ojos.', 'Hombro frontal'),
      e('Encogimientos con mancuernas con pausa', 3, '12', 45, 'Pausa 2 s.', 'Trapecio'),
    ],
  }),
  r('hombros', 'gym', 'Avanzado', 1, {
    titulo: 'Cluster de press militar', minutos: 55, objetivo: 'Fuerza',
    descripcion: 'Press militar en racimo y trabajo pesado de apoyo. Para romper un estancamiento en el press arriba.',
    calentamiento: ['5 min de remo', 'Face pull x 20', 'Press: 40% x 8, 60% x 4, 75% x 2'],
    ejercicios: [
      e('Press militar en cluster', 5, '4 x 1', 150, '88%; 15 s entre repeticiones.', 'Hombros'),
      e('Press tras empuje pesado', 3, '3', 150, 'Más pesado que tu estricto.', 'Hombros (potencia)'),
      e('Press inclinado alto con mancuernas (60°)', 3, '8', 90, 'Banco muy inclinado.', 'Hombro frontal'),
      e('Elevación lateral con cable detrás del cuerpo', 3, '12 por lado', 45, 'Cable pasa por la espalda.', 'Hombro lateral'),
      e('Remo a la cara pesado con barra', 3, '10', 60, 'Barra a la frente, codos altos.', 'Hombro posterior'),
      e('Paseo con barra sobre la cabeza', 3, '20 m', 90, 'Brazos bloqueados.', 'Hombros y abdomen'),
    ],
  }),
];
