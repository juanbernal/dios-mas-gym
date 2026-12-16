import React, { useMemo, useState } from 'react';
import { Rutina, RutinasData } from '../../data/rutinas';
import { esMia } from '../../services/misRutinas';

interface Props {
  data: RutinasData;
  elegidas: Rutina[];        // rutinas que ya están en el plan, en orden
  turnoActual: number;       // cuál toca esta semana (posición en elegidas)
  sugeridas: Rutina[];       // tus rutinas, favoritas y la que está abierta
  favoritas: string[];
  onGuardar: (ids: string[], turno: number) => string | void;
  onCerrar: () => void;
}

// Arma el plan: elige las rutinas, ordénalas y marca cuál toca esta semana.
const PlanSemanalEditor: React.FC<Props> = ({ data, elegidas, turnoActual, sugeridas, favoritas, onGuardar, onCerrar }) => {
  const [lista, setLista] = useState<Rutina[]>(elegidas);
  const [turno, setTurno] = useState(Math.min(turnoActual, Math.max(0, elegidas.length - 1)));
  const [error, setError] = useState('');

  const disponibles = useMemo(() => {
    const vistos = new Set(lista.map(r => r.id));
    return sugeridas.filter(r => { if (vistos.has(r.id)) return false; vistos.add(r.id); return true; });
  }, [lista, sugeridas]);

  const agregar = (r: Rutina) => setLista(l => [...l, r]);
  const quitar = (i: number) => {
    setLista(l => l.filter((_, j) => j !== i));
    setTurno(t => (i < t ? t - 1 : Math.min(t, Math.max(0, lista.length - 2))));
  };
  const mover = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= lista.length) return;
    setLista(l => { const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n; });
    setTurno(t => (t === i ? j : t === j ? i : t));
  };
  const guardar = () => {
    const err = onGuardar(lista.map(r => r.id), turno);
    if (err) setError(err);
  };

  const icono = (r: Rutina) => data.partes.find(p => p.id === r.parte)?.icono || 'fa-dumbbell';
  const fila = 'flex items-center gap-3 p-2.5 rounded-xl';

  return (
    <div className="fixed inset-0 z-[6000] flex items-end md:items-center justify-center" role="dialog" aria-modal="true" aria-label="Mi plan semanal">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onCerrar}></div>
      <div className="relative w-full md:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl md:rounded-3xl border border-white/10 bg-[#0a1322] p-5 md:p-7">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 className="font-serif italic text-3xl text-white">Mi plan semanal</h2>
          <button onClick={onCerrar} className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center" aria-label="Cerrar"><i className="fas fa-xmark"></i></button>
        </div>
        <p className="text-xs text-white/50 mb-5">Elige las rutinas que quieres turnar. Cada lunes cambia a la siguiente y aquí te decimos cuál toca. Toca el círculo para marcar la de esta semana.</p>

        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50 mb-2">En tu plan ({lista.length})</p>
        {lista.length === 0 ? (
          <p className="text-sm text-white/40 rounded-2xl border border-dashed border-white/10 p-4 mb-5">Todavía no hay rutinas. Agrega abajo al menos una.</p>
        ) : (
          <ol className="flex flex-col gap-1.5 mb-5">
            {lista.map((r, i) => (
              <li key={r.id} className={`${fila} border ${i === turno ? 'border-[#4a90d9] bg-[#4a90d9]/10' : 'border-white/10 bg-white/[0.02]'}`}>
                <button onClick={() => setTurno(i)} aria-pressed={i === turno} aria-label="Esta semana toca esta"
                  className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${i === turno ? 'border-[#4a90d9] bg-[#4a90d9] text-black' : 'border-white/30'}`}>
                  {i === turno && <i className="fas fa-check text-[10px]"></i>}
                </button>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-black uppercase tracking-[0.15em] text-[#7eb8f7]">Semana {i + 1}{i === turno ? ' · esta semana' : ''}</span>
                  <span className="block text-sm font-bold text-white truncate"><i className={`fas ${icono(r)} text-white/40 mr-1.5`}></i>{r.titulo}</span>
                </span>
                <button onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir" className="w-8 h-8 rounded-lg text-white/60 hover:bg-white/10 disabled:opacity-20"><i className="fas fa-chevron-up text-xs"></i></button>
                <button onClick={() => mover(i, 1)} disabled={i === lista.length - 1} aria-label="Bajar" className="w-8 h-8 rounded-lg text-white/60 hover:bg-white/10 disabled:opacity-20"><i className="fas fa-chevron-down text-xs"></i></button>
                <button onClick={() => quitar(i)} aria-label="Quitar del plan" className="w-8 h-8 rounded-lg text-red-300/80 hover:bg-red-500/10"><i className="fas fa-xmark text-xs"></i></button>
              </li>
            ))}
          </ol>
        )}

        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50 mb-2">Agregar</p>
        {disponibles.length === 0 ? (
          <p className="text-xs text-white/40 mb-2">Aquí salen tus rutinas y tus favoritas. Arma una rutina o dale ❤ a una del sitio para poder agregarla.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {disponibles.map(r => (
              <button key={r.id} onClick={() => agregar(r)} className={`${fila} hover:bg-white/5 text-left`}>
                <span className="w-8 h-8 rounded-lg bg-[#4a90d9]/15 text-[#7eb8f7] flex items-center justify-center flex-shrink-0"><i className={`fas ${icono(r)} text-xs`}></i></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-white truncate">{r.titulo}</span>
                  <span className="block text-[10px] text-white/40">{esMia(r) ? 'Tuya' : favoritas.includes(r.id) ? 'Favorita' : 'La que tienes abierta'} · {r.lugar === 'casa' ? 'Casa' : 'Gym'} · {r.minutos} min</span>
                </span>
                <i className="fas fa-plus text-[#7eb8f7] text-xs"></i>
              </button>
            ))}
          </div>
        )}

        {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
        <div className="sticky bottom-0 -mx-5 md:-mx-7 -mb-5 md:-mb-7 mt-6 p-4 md:px-7 bg-[#0a1322] border-t border-white/10">
          <button onClick={guardar} className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#4a90d9] text-black text-[11px] font-black uppercase tracking-[0.2em] hover:bg-white transition-colors">
            <i className="fas fa-floppy-disk mr-2"></i>Guardar plan
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlanSemanalEditor;
