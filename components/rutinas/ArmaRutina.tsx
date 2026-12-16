import React, { useEffect, useMemo, useState } from 'react';
import { Ejercicio, Lugar, NIVELES, Nivel, Rutina, RutinasData } from '../../data/rutinas';
import { catalogoEjercicios, estimarMinutos, nuevoIdMia } from '../../services/misRutinas';

interface Props {
  data: RutinasData;            // rutinas del sitio (para el catálogo de ejercicios)
  inicial?: Rutina | null;      // si viene, se edita
  parteInicial: string;
  lugarInicial: Lugar;
  onGuardar: (r: Rutina) => string | void;   // devuelve un mensaje si no se pudo guardar
  onBorrar?: (id: string) => void;
  onCerrar: () => void;
}

const DESCANSOS = [0, 30, 45, 60, 75, 90, 120, 150, 180];

// "Arma tu rutina": elige ejercicios del catálogo del sitio (o escribe uno propio),
// ajusta series, repeticiones y descanso, y se guarda en el teléfono.
const ArmaRutina: React.FC<Props> = ({ data, inicial, parteInicial, lugarInicial, onGuardar, onBorrar, onCerrar: cerrar }) => {
  const [titulo, setTitulo] = useState(inicial?.titulo || '');
  const [lugar, setLugar] = useState<Lugar>(inicial?.lugar || lugarInicial);
  const [parte, setParte] = useState(inicial?.parte || parteInicial);
  const [nivel, setNivel] = useState<Nivel>(inicial?.nivel || 'Intermedio');
  const [ejs, setEjs] = useState<Ejercicio[]>(inicial?.ejercicios || []);
  const [busca, setBusca] = useState('');
  const [error, setError] = useState('');

  // Tocar fuera o la X sin guardar borraba todo lo armado: ahora pregunta antes
  const cambiado = titulo !== (inicial?.titulo || '') || JSON.stringify(ejs) !== JSON.stringify(inicial?.ejercicios || []);
  const onCerrar = () => { if (!cambiado || window.confirm('No has guardado esta rutina. ¿Salir y perder los cambios?')) cerrar(); };

  const catalogo = useMemo(() => catalogoEjercicios(data), [data]);
  const sinAcentos = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const resultados = useMemo(() => {
    const q = sinAcentos(busca.trim());
    const ya = new Set(ejs.map(e => e.nombre.toLowerCase()));
    return catalogo
      .filter(e => !ya.has(e.nombre.toLowerCase()))
      .filter(e => !q || sinAcentos(`${e.nombre} ${e.musculo || ''}`).includes(q))
      // Primero los que se hacen en el lugar elegido
      .sort((a, b) => Number(b.lugares.has(lugar)) - Number(a.lugares.has(lugar)))
      .slice(0, q ? 40 : 12);
  }, [catalogo, busca, ejs, lugar]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    window.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', esc); };
  }, [onCerrar]);

  const agregar = (e: Ejercicio) => {
    const { nombre, series, reps, descanso, tip, musculo, imagen, video } = e as Ejercicio;
    setEjs(l => [...l, { nombre, series: series || 3, reps: reps || '10', descanso: descanso ?? 60, tip: tip || '', ...(musculo ? { musculo } : {}), ...(imagen ? { imagen } : {}), ...(video ? { video } : {}) }]);
    setBusca('');
    setError('');
  };
  const agregarPropio = () => {
    const nombre = busca.trim();
    if (!nombre) return;
    agregar({ nombre, series: 3, reps: '10', descanso: 60, tip: '' });
  };
  const cambiar = (i: number, p: Partial<Ejercicio>) => setEjs(l => l.map((e, j) => (j === i ? { ...e, ...p } : e)));
  const mover = (i: number, d: -1 | 1) => setEjs(l => {
    const j = i + d;
    if (j < 0 || j >= l.length) return l;
    const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n;
  });

  const guardar = () => {
    if (!ejs.length) { setError('Agrega al menos un ejercicio.'); return; }
    const r: Rutina = {
      id: inicial?.id || nuevoIdMia(),
      parte, lugar, nivel,
      titulo: titulo.trim() || `Mi rutina de ${(data.partes.find(p => p.id === parte)?.nombre || 'entreno').toLowerCase()}`,
      minutos: estimarMinutos(ejs),
      descripcion: 'Rutina armada por ti. Se guarda en este teléfono.',
      ejercicios: ejs,
    };
    const err = onGuardar(r);
    if (err) setError(err);
  };

  const campo = 'bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:border-[#4a90d9] outline-none';

  return (
    <div className="fixed inset-0 z-[6000] flex items-end md:items-center justify-center" role="dialog" aria-modal="true" aria-label="Arma tu rutina">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onCerrar}></div>
      <div className="relative w-full md:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl md:rounded-3xl border border-white/10 bg-[#0a1322] p-5 md:p-7">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="font-serif italic text-3xl text-white">{inicial ? 'Editar mi rutina' : 'Arma tu rutina'}</h2>
          <button onClick={onCerrar} className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center" aria-label="Cerrar"><i className="fas fa-xmark"></i></button>
        </div>

        <div className="grid gap-3">
          <input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={60} placeholder="Nombre (ej. Mi pierna del lunes)" className={campo} aria-label="Nombre de la rutina" />
          <div className="grid grid-cols-3 gap-2">
            <select value={lugar} onChange={e => setLugar(e.target.value as Lugar)} className={campo} aria-label="Lugar">
              <option value="casa" className="bg-[#0a1322]">En casa</option>
              <option value="gym" className="bg-[#0a1322]">En el gym</option>
            </select>
            <select value={parte} onChange={e => setParte(e.target.value)} className={campo} aria-label="Parte del cuerpo">
              {data.partes.map(p => <option key={p.id} value={p.id} className="bg-[#0a1322]">{p.nombre}</option>)}
            </select>
            <select value={nivel} onChange={e => setNivel(e.target.value as Nivel)} className={campo} aria-label="Nivel">
              {NIVELES.map(n => <option key={n} value={n} className="bg-[#0a1322]">{n}</option>)}
            </select>
          </div>
        </div>

        {/* Ejercicios elegidos */}
        <p className="mt-6 mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-white/50">Tus ejercicios ({ejs.length}){ejs.length > 0 && ` · ~${estimarMinutos(ejs)} min`}</p>
        {ejs.length === 0 && <p className="text-sm text-white/40 rounded-2xl border border-dashed border-white/10 p-4">Busca abajo y toca un ejercicio para agregarlo.</p>}
        <ol className="flex flex-col gap-2">
          {ejs.map((e, i) => (
            <li key={`${e.nombre}-${i}`} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#4a90d9]/20 text-[#9cc8f5] text-xs font-black flex items-center justify-center flex-shrink-0">{i + 1}</span>
                <span className="flex-1 text-sm font-bold text-white truncate">{e.nombre}</span>
                <button onClick={() => mover(i, -1)} disabled={i === 0} className="w-8 h-8 rounded-lg bg-white/5 text-white/60 disabled:opacity-30" aria-label="Subir"><i className="fas fa-chevron-up text-xs"></i></button>
                <button onClick={() => mover(i, 1)} disabled={i === ejs.length - 1} className="w-8 h-8 rounded-lg bg-white/5 text-white/60 disabled:opacity-30" aria-label="Bajar"><i className="fas fa-chevron-down text-xs"></i></button>
                <button onClick={() => setEjs(l => l.filter((_, j) => j !== i))} className="w-8 h-8 rounded-lg bg-red-500/10 text-red-300" aria-label="Quitar"><i className="fas fa-trash text-xs"></i></button>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2.5">
                <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40">Series
                  <div className="flex items-center gap-1 mt-1">
                    <button onClick={() => cambiar(i, { series: Math.max(1, e.series - 1) })} className="w-8 h-9 rounded-lg bg-white/10 text-white" aria-label="Menos series"><i className="fas fa-minus text-[10px]"></i></button>
                    <span className="flex-1 text-center text-white text-base font-black">{e.series}</span>
                    <button onClick={() => cambiar(i, { series: Math.min(10, e.series + 1) })} className="w-8 h-9 rounded-lg bg-white/10 text-white" aria-label="Más series"><i className="fas fa-plus text-[10px]"></i></button>
                  </div>
                </label>
                <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40">Reps o tiempo
                  <input value={e.reps} onChange={ev => cambiar(i, { reps: ev.target.value.slice(0, 20) })} className={`${campo} mt-1 w-full py-2 text-center`} />
                </label>
                <label className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40">Descanso
                  <select value={e.descanso} onChange={ev => cambiar(i, { descanso: Number(ev.target.value) })} className={`${campo} mt-1 w-full py-2`}>
                    {(DESCANSOS.includes(e.descanso) ? DESCANSOS : [...DESCANSOS, e.descanso].sort((a, b) => a - b)).map(s => <option key={s} value={s} className="bg-[#0a1322]">{s === 0 ? 'Sin' : s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s} s`}</option>)}
                  </select>
                </label>
              </div>
            </li>
          ))}
        </ol>

        {/* Buscar y agregar */}
        <p className="mt-6 mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-white/50">Agregar ejercicio</p>
        <div className="relative">
          <i className="fas fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 text-sm"></i>
          <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Busca: sentadilla, curl, plancha, pecho…" className={`${campo} w-full pl-10`} aria-label="Buscar ejercicio" />
        </div>
        <div className="mt-2 flex flex-col gap-1 max-h-[260px] overflow-y-auto">
          {resultados.map(e => (
            <button key={e.nombre} onClick={() => agregar(e)} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 text-left">
              <span className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center flex-shrink-0"><i className="fas fa-plus text-xs"></i></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-white truncate">{e.nombre}</span>
                <span className="block text-[10px] text-white/40">{e.musculo ? `${e.musculo} · ` : ''}{e.lugares.has('casa') && e.lugares.has('gym') ? 'Casa o gym' : e.lugares.has('casa') ? 'En casa' : 'En el gym'}</span>
              </span>
            </button>
          ))}
          {busca.trim() && (
            <button onClick={agregarPropio} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 text-left border border-dashed border-white/10">
              <span className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center flex-shrink-0"><i className="fas fa-pen text-xs"></i></span>
              <span className="text-sm text-white/80">Agregar "{busca.trim()}" como ejercicio propio</span>
            </button>
          )}
        </div>

        {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
        <div className="sticky bottom-0 -mx-5 md:-mx-7 -mb-5 md:-mb-7 mt-6 p-4 md:px-7 bg-[#0a1322] border-t border-white/10 flex flex-wrap items-center gap-2">
          <button onClick={guardar} className="flex-1 sm:flex-none px-7 py-3.5 rounded-xl bg-[#4a90d9] text-black text-[11px] font-black uppercase tracking-[0.2em] hover:bg-white transition-colors">
            <i className="fas fa-floppy-disk mr-2"></i>Guardar rutina
          </button>
          {inicial && onBorrar && (
            <button onClick={() => { if (window.confirm('¿Borrar esta rutina?')) onBorrar(inicial.id); }} className="px-5 py-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-[11px] font-black uppercase tracking-[0.15em]">
              <i className="fas fa-trash mr-2"></i>Borrar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArmaRutina;
