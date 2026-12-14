import type { Rutina } from '../rutinas';
import { e, rv } from '../rutinasV4/_e';

const r = rv(6);

export const PIERNAS_V6: Rutina[] = [
  r('piernas', 'casa', 'Principiante', 1, {
    titulo: 'Piernas con silla', minutos: 22, objetivo: 'Técnica',
    descripcion: 'Una silla firme es tu mejor herramienta: apoyo, guía y escalón. Perfecto para adultos mayores o si vas empezando.',
    calentamiento: ['1 min de marcha sentado', '10 extensiones de rodilla sentado', '10 levantarse de la silla lentos'],
    ejercicios: [
      e('Levantarse y sentarse de la silla', 3, '10', 45, 'Sin usar las manos si puedes.', 'Cuádriceps y glúteo'),
      e('Extensión de rodilla sentado', 3, '12 por lado', 30, 'Estira y aprieta 2 s.', 'Cuádriceps'),
      e('Elevación de talones apoyado en el respaldo', 3, '15', 30, 'Sube lento.', 'Pantorrillas'),
      e('Abducción de pie apoyado en la silla', 3, '12 por lado', 30, 'Pierna al lado sin inclinarte.', 'Glúteo medio'),
      e('Curl de pierna de pie apoyado', 3, '12 por lado', 30, 'Talón al glúteo.', 'Femoral'),
      e('Mini sentadilla apoyado en la silla', 3, '12', 45, 'Medio rango.', 'Cuádriceps'),
      e('Marcha sentado rápida', 2, '30 s', 30, 'Rodillas arriba.', 'Flexores de cadera'),
    ],
  }),
  r('piernas', 'casa', 'Intermedio', 1, {
    titulo: 'Repeticiones y media de pierna', minutos: 30, objetivo: 'Hipertrofia',
    descripcion: 'Sentadilla, búlgara y zancada "una y media": la parte de abajo es donde más trabaja la pierna.',
    calentamiento: ['2 min de saltos', '10 sentadillas', '10 zancadas'],
    ejercicios: [
      e('Sentadilla goblet 1.5', 4, '10', 75, 'Abajo, medio, abajo, arriba.', 'Cuádriceps'),
      e('Búlgara 1.5', 3, '8 por lado', 75, 'Con mochila.', 'Cuádriceps y glúteo'),
      e('Zancada atrás 1.5', 3, '8 por lado', 60, 'Rodilla casi al piso dos veces.', 'Cuádriceps'),
      e('Peso muerto a una pierna 1.5', 3, '8 por lado', 60, 'Garrafa en la mano.', 'Femoral'),
      e('Sentadilla sumo 1.5', 3, '10', 60, 'Mochila colgando.', 'Aductores'),
      e('Elevación de talones 1.5', 3, '12', 30, 'En escalón.', 'Pantorrillas'),
      e('Sentadilla en pared final', 1, 'Al fallo', 0, 'Final.', 'Cuádriceps'),
    ],
  }),
  r('piernas', 'casa', 'Avanzado', 1, {
    titulo: 'Shrimp squat y nórdicos', minutos: 40, objetivo: 'Fuerza',
    descripcion: 'Sentadilla camarón (shrimp) y curl nórdico completo: los dos retos de pierna más difíciles sin pesas.',
    calentamiento: ['3 min de trote', '10 sentadillas profundas', '5 zancadas lentas por lado', '5 curl nórdicos parciales'],
    ejercicios: [
      e('Sentadilla camarón (shrimp squat)', 5, '5 por lado', 90, 'Agarra el pie de atrás; rodilla al piso.', 'Cuádriceps'),
      e('Curl nórdico completo', 4, '3-5', 120, 'Pies sujetos bajo el sillón; sube sin empujar con las manos.', 'Femoral'),
      e('Sentadilla pistol con pausa abajo', 3, '4 por lado', 90, 'Pausa 2 s.', 'Cuádriceps'),
      e('Sentadilla sissy libre', 3, '8', 75, 'Torso atrás, rodillas al frente.', 'Cuádriceps'),
      e('Elevación de talones a una pierna con mochila pesada', 3, '12 por lado', 45, 'Pausa abajo.', 'Pantorrillas'),
      e('Saltos a una pierna hacia adelante', 3, '5 por lado', 60, 'Aterriza estable.', 'Potencia'),
    ],
  }),
  r('piernas', 'gym', 'Principiante', 1, {
    titulo: 'Piernas en circuito de máquinas', minutos: 40, objetivo: 'Resistencia',
    descripcion: 'Seis máquinas de pierna en circuito, 3 vueltas. Rápido y seguro para tus primeras semanas.',
    calentamiento: ['5 min de bicicleta', '10 sentadillas al aire'],
    ejercicios: [
      e('Prensa horizontal sentado', 3, '12', 20, 'Pasa a la siguiente máquina.', 'Cuádriceps'),
      e('Extensión de piernas', 3, '12', 20, 'Pausa arriba.', 'Cuádriceps'),
      e('Curl femoral sentado', 3, '12', 20, 'Controlado.', 'Femoral'),
      e('Aductores en máquina', 3, '15', 20, 'Cierra lento.', 'Aductores'),
      e('Abductores en máquina', 3, '15', 20, 'Abre lento.', 'Glúteo medio'),
      e('Elevación de talones sentado', 3, '15', 90, 'Fin de vuelta.', 'Pantorrillas'),
    ],
  }),
  r('piernas', 'gym', 'Intermedio', 1, {
    titulo: 'Pierna con kettlebell y landmine', minutos: 50, objetivo: 'Fuerza',
    descripcion: 'Sentadilla landmine, zancada en landmine, swing y sentadilla con dos kettlebells: variantes que protegen la espalda.',
    calentamiento: ['5 min de remo', '10 swings ligeros', 'Sentadilla landmine ligera x 10'],
    ejercicios: [
      e('Sentadilla landmine', 4, '8', 90, 'Barra en la esquina, la agarras al pecho.', 'Cuádriceps'),
      e('Zancada atrás en landmine', 3, '8 por lado', 75, 'Barra en un hombro.', 'Cuádriceps y glúteo'),
      e('Sentadilla frontal con dos kettlebells', 3, '8', 90, 'Pesas en posición de rack.', 'Cuádriceps'),
      e('Kettlebell swing a una mano', 3, '10 por lado', 60, 'Cambia de mano arriba si dominas.', 'Glúteo y femoral'),
      e('Peso muerto rumano a una pierna con landmine', 3, '8 por lado', 60, 'Barra en la mano contraria.', 'Femoral'),
      e('Sentadilla cosaca con kettlebell', 3, '6 por lado', 60, 'Baja profundo.', 'Aductores'),
      e('Elevación de talones con kettlebells', 3, '15', 30, 'En escalón.', 'Pantorrillas'),
    ],
  }),
  r('piernas', 'gym', 'Avanzado', 1, {
    titulo: 'Sentadilla 20 repeticiones (respiración)', minutos: 45, objetivo: 'Hipertrofia',
    descripcion: 'La clásica serie de 20: tu peso de 10 repeticiones, pero haces 20 respirando entre ellas. Una sola serie que te pone a prueba.',
    calentamiento: ['5 min de bicicleta', 'Sentadilla: 40% x 8, 60% x 5, 75% x 3'],
    ejercicios: [
      e('Sentadilla trasera 20 repeticiones', 1, '20', 180, 'Peso de 10 repeticiones; respira 3 veces entre cada una al final.', 'Piernas'),
      e('Pullover con mancuerna (respiración)', 1, '20', 120, 'Ligero, estira el pecho al respirar.', 'Dorsales y pecho'),
      e('Peso muerto rumano', 3, '10', 120, 'Moderado.', 'Femoral'),
      e('Prensa con pies juntos', 3, '12', 90, 'Pies juntos al centro.', 'Cuádriceps'),
      e('Curl femoral con descendente', 2, '10 + 8 + 6', 75, 'Dos bajadas.', 'Femoral'),
      e('Elevación de talones en prensa con pausa', 3, '12', 45, 'Pausa 2 s abajo.', 'Pantorrillas'),
    ],
  }),
];
