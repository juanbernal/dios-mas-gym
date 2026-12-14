import type { Ejercicio, Lugar, Nivel, Rutina } from '../rutinas';

// Ayudantes para escribir las rutinas de la plantilla (v4 en adelante) sin repetir llaves
export const e = (nombre: string, series: number, reps: string, descanso: number, tip: string, musculo: string): Ejercicio =>
  ({ nombre, series, reps, descanso, tip, musculo });

type Datos = Omit<Rutina, 'id' | 'parte' | 'lugar' | 'nivel'>;

// rv(5)('pecho', 'casa', 'Principiante', 1, {...}) -> id 'pecho-casa-v5-p1'
export const rv = (version: number) => (parte: string, lugar: Lugar, nivel: Nivel, n: number, datos: Datos): Rutina =>
  ({ id: `${parte}-${lugar}-v${version}-${nivel[0].toLowerCase()}${n}`, parte, lugar, nivel, ...datos });

export const r = rv(4);
