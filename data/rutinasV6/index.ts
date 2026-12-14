import type { Rutina } from '../rutinas';
import { PECHO_V6 } from './pecho';
import { ESPALDA_V6 } from './espalda';
import { PIERNAS_V6 } from './piernas';
import { GLUTEO_V6 } from './gluteo';
import { HOMBROS_V6 } from './hombros';
import { BRAZOS_V6 } from './brazos';
import { ABDOMEN_V6 } from './abdomen';
import { COMPLETO_V6 } from './completo';
import { CARDIO_V6 } from './cardio';
import { MOVILIDAD_V6 } from './movilidad';

// Plantilla v6: una rutina mas por parte, lugar y nivel, con ejercicios y formatos nuevos
export const RUTINAS_V6: Rutina[] = [
  ...PECHO_V6, ...ESPALDA_V6, ...PIERNAS_V6, ...GLUTEO_V6, ...HOMBROS_V6,
  ...BRAZOS_V6, ...ABDOMEN_V6, ...COMPLETO_V6, ...CARDIO_V6, ...MOVILIDAD_V6,
];
