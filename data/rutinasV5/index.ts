import type { Rutina } from '../rutinas';
import { PECHO_V5 } from './pecho';
import { ESPALDA_V5 } from './espalda';
import { PIERNAS_V5 } from './piernas';
import { GLUTEO_V5 } from './gluteo';
import { HOMBROS_V5 } from './hombros';
import { BRAZOS_V5 } from './brazos';
import { ABDOMEN_V5 } from './abdomen';
import { COMPLETO_V5 } from './completo';
import { CARDIO_V5 } from './cardio';
import { MOVILIDAD_V5 } from './movilidad';

// Plantilla v5: mas variedad de ejercicios. Espalda trae 2 rutinas por lugar y nivel; el resto, 1.
export const RUTINAS_V5: Rutina[] = [
  ...PECHO_V5, ...ESPALDA_V5, ...PIERNAS_V5, ...GLUTEO_V5, ...HOMBROS_V5,
  ...BRAZOS_V5, ...ABDOMEN_V5, ...COMPLETO_V5, ...CARDIO_V5, ...MOVILIDAD_V5,
];
