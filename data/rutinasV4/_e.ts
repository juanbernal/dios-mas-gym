import type { Ejercicio, Lugar, Nivel, Rutina } from '../rutinas';

// Ayudantes para escribir las rutinas de la plantilla v4 sin repetir llaves
export const e = (nombre: string, series: number, reps: string, descanso: number, tip: string, musculo: string): Ejercicio =>
  ({ nombre, series, reps, descanso, tip, musculo });

type Datos = Omit<Rutina, 'id' | 'parte' | 'lugar' | 'nivel'>;

// r('pecho', 'casa', 'Principiante', 1, {...}) -> id 'pecho-casa-v4-p1'
export const r = (parte: string, lugar: Lugar, nivel: Nivel, n: number, datos: Datos): Rutina =>
  ({ id: `${parte}-${lugar}-v4-${nivel[0].toLowerCase()}${n}`, parte, lugar, nivel, ...datos });
