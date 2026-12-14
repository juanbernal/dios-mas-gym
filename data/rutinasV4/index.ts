import type { Rutina } from '../rutinas';
import { PECHO_V4 } from './pecho';
import { ESPALDA_V4 } from './espalda';
import { PIERNAS_V4 } from './piernas';
import { GLUTEO_V4 } from './gluteo';
import { HOMBROS_V4 } from './hombros';
import { BRAZOS_V4 } from './brazos';
import { ABDOMEN_V4 } from './abdomen';
import { COMPLETO_V4 } from './completo';
import { CARDIO_V4 } from './cardio';
import { MOVILIDAD_V4 } from './movilidad';

// Plantilla v4: dos rutinas nuevas por cada parte, lugar y nivel, todas con calentamiento propio
export const RUTINAS_V4: Rutina[] = [
  ...PECHO_V4, ...ESPALDA_V4, ...PIERNAS_V4, ...GLUTEO_V4, ...HOMBROS_V4,
  ...BRAZOS_V4, ...ABDOMEN_V4, ...COMPLETO_V4, ...CARDIO_V4, ...MOVILIDAD_V4,
];
