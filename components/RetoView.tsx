import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lugar, rutinaPrincipal } from '../data/rutinas';
import { getHistorial, hoyLocal, useRutinas } from '../services/rutinaService';
import { PLAN, RETO_DIAS, RetoEstado, VERSICULOS, diaDeHoy, fechaDelDia, getReto, guardarReto, rachaReto, sincronizarConHistorial } from '../services/retoService';
import { MusicItem } from '../types';

interface Props {
  catalog: MusicItem[];
  onPlaySong: (song: MusicItem) => void;
}

// /reto: Reto de 30 días "Fe + Gym". Cada día una rutina, un versículo y una canción, con racha.
const RetoView: React.FC<Props> = ({ catalog, onPlaySong }) => {
  const navigate = useNavigate();
  const data = useRutinas();
  const [reto, setReto] = useState<RetoEstado | null>(() => {
    const r = getReto();
    return r ? sincronizarConHistorial(r, getHistorial()) : null;
  });
  const [lugarNuevo, setLugarNuevo] = useState<Lugar>('casa');
  const hoyN = reto ? diaDeHoy(reto) : 1;
  const [visto, setVisto] = useState<number>(() => Math.min(Math.max(hoyN, 1), RETO_DIAS));
  const [aviso, setAviso] = useState('');

  useEffect(() => { document.title = 'Reto de 30 días Fe + Gym | Diosmasgym'; }, []);
  useEffect(() => { guardarReto(reto); }, [reto]);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(''), 2500); return () => clearTimeout(t); }, [aviso]);

  // Canciones de Diosmasgym para entrenar; cada día del reto tiene la suya
  const canciones = useMemo(() => catalog.filter(s => s && s.url && s.name && /diosmasgym/i.test(s.artist || '')), [catalog]);
  const cancionDelDia = (dia: number) => canciones.length ? canciones[(dia * 7) % canciones.length] : null;

  const parteDe = (dia: number) => data.partes.find(p => p.id === PLAN[dia - 1]);
  const rutinaDe = (dia: number, lugar: Lugar) => {
    const id = PLAN[dia - 1];
    if (id === 'descanso') return undefined;
    return rutinaPrincipal(data, id, lugar) || rutinaPrincipal(data, id, lugar === 'casa' ? 'gym' : 'casa');
  };

  const empezar = () => {
    const r: RetoEstado = { inicio: hoyLocal(), lugar: lugarNuevo, hechos: [] };
    setReto(r);
    setVisto(1);
  };

  const marcar = (dia: number) => {
    if (!reto) return;
    const ya = reto.hechos.includes(dia);
    setReto({ ...reto, hechos: ya ? reto.hechos.filter(d => d !== dia) : [...reto.hechos, dia].sort((a, b) => a - b) });
    if (!ya) setAviso(dia === RETO_DIAS ? '¡Terminaste el reto! 🏆' : `Día ${dia} cumplido 💪`);
  };

  const reiniciar = () => {
    if (!window.confirm('¿Empezar el reto de nuevo desde el día 1? Se borra tu avance.')) return;
    setReto(null);
  };

  const compartir = async () => {
    if (!reto) return;
    const n = reto.hechos.length;
    const url = 'https://www.diosmasgym.com/reto';
    const text = n >= RETO_DIAS
      ? '🏆 Terminé el Reto de 30 días Fe + Gym de Diosmasgym. "He peleado la buena batalla, he acabado la carrera, he guardado la fe." 2 Timoteo 4:7. Súmate:'
      : `💪 Voy en el día ${Math.min(hoyN, RETO_DIAS)} del Reto de 30 días Fe + Gym (${n} ${n === 1 ? 'día cumplido' : 'días cumplidos'}). Entrena el cuerpo y el espíritu conmigo:`;
    try {
      if ((navigator as any).share) { await (navigator as any).share({ title: 'Reto Fe + Gym', text, url }); return; }
    } catch { return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setAviso('Enlace copiado'); } catch { /* nada */ }
  };

  const Encabezado = (
    <header className="relative overflow-hidden pt-10 pb-8 md:pt-16 md:pb-12" style={{ background: 'linear-gradient(160deg, #020d1a 0%, #071325 55%, #0b1929 100%)' }}>
      <div className="absolute -right-32 -top-32 w-[500px] h-[500px] rounded-full bg-[#4a90d9]/15 blur-3xl pointer-events-none"></div>
      <div className="relative max-w-[1000px] mx-auto px-5 md:px-10">
        <p className="text-[10px] font-black uppercase tracking-[0.35em] text-[#7eb8f7] mb-3"><i className="fas fa-trophy mr-2"></i>30 días · Fe · Músculo · Disciplina</p>
        <h1 className="font-serif italic text-5xl md:text-8xl text-white leading-none">
          Reto <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4a90d9] via-[#9cc8f5] to-white">Fe + Gym</span>
        </h1>
        <p className="text-sm md:text-base text-white/55 mt-4 max-w-xl">Treinta días para entrenar el cuerpo y el espíritu. Cada día te toca una rutina, un versículo para llevar contigo y una canción para entrenar. Seis días de entreno y uno de descanso por semana.</p>
      </div>
    </header>
  );

  // ===== Aún no empieza =====
  if (!reto) {
    return (
      <div className="min-h-screen bg-[#05070a]">
        {Encabezado}
        <div className="max-w-[1000px] mx-auto px-5 md:px-10 py-10">
          <div className="grid sm:grid-cols-3 gap-3 mb-8">
            {[
              ['fa-dumbbell', 'Una rutina al día', 'Pecho, espalda, piernas, cardio y más, en casa o en el gym.'],
              ['fa-book-bible', 'Un versículo diario', 'Una palabra para meditar mientras entrenas.'],
              ['fa-fire-flame-curved', 'Tu racha', 'Marca cada día cumplido y no rompas la cadena.'],
            ].map(([icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <i className={`fas ${icon} text-[#4a90d9] text-xl`}></i>
                <p className="text-white font-bold mt-3">{t}</p>
                <p className="text-white/50 text-sm mt-1">{d}</p>
              </div>
            ))}
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50 mb-3">¿Dónde vas a entrenar?</p>
          <div className="inline-flex p-1 rounded-2xl bg-white/5 border border-white/10">
            {([['casa', 'fa-house', 'En casa'], ['gym', 'fa-dumbbell', 'En el gym']] as const).map(([id, icon, label]) => (
              <button key={id} onClick={() => setLugarNuevo(id)} className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-[0.15em] transition-colors ${lugarNuevo === id ? 'bg-[#4a90d9] text-white' : 'text-white/60 hover:text-white'}`}>
                <i className={`fas ${icon} mr-2`}></i>{label}
              </button>
            ))}
          </div>
          <div className="mt-8">
            <button onClick={empezar} className="px-8 py-4 rounded-2xl bg-white text-black text-sm font-black uppercase tracking-[0.2em] hover:bg-[#9cc8f5] transition-colors">
              Empezar hoy <i className="fas fa-arrow-right ml-2"></i>
            </button>
            <p className="text-white/35 text-xs mt-3">Tu avance se guarda en este teléfono. No necesitas cuenta.</p>
          </div>
        </div>
      </div>
    );
  }

  // ===== En curso =====
  const cumplidos = reto.hechos.length;
  const racha = rachaReto(reto);
  const terminado = cumplidos >= RETO_DIAS;
  const vencido = hoyN > RETO_DIAS && !terminado;
  const dia = visto;
  const parte = parteDe(dia);
  const esDescanso = PLAN[dia - 1] === 'descanso';
  const rutina = rutinaDe(dia, reto.lugar);
  const vers = VERSICULOS[dia - 1];
  const cancion = cancionDelDia(dia);
  const hecho = reto.hechos.includes(dia);
  const futuro = dia > hoyN;
  const fecha = fechaDelDia(reto, dia).split('-').reverse().slice(0, 2).join('/');

  return (
    <div className="min-h-screen bg-[#05070a]">
      {Encabezado}
      <div className="max-w-[1000px] mx-auto px-5 md:px-10 py-8 md:py-12">

        {/* Avance */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="rounded-2xl border border-orange-400/30 bg-orange-500/10 px-4 py-3 text-center min-w-[92px]">
            <p className="text-2xl font-black text-white leading-none"><i className="fas fa-fire-flame-curved text-orange-400 mr-1.5 text-lg"></i>{racha}</p>
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-orange-200/70 mt-1">{racha === 1 ? 'día de racha' : 'días de racha'}</p>
          </div>
          <div className="flex-1 min-w-[200px] rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-white/50">
              <span>{cumplidos} de {RETO_DIAS} días</span>
              <span>{Math.round((cumplidos / RETO_DIAS) * 100)}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#4a90d9] to-[#9cc8f5] transition-all duration-500" style={{ width: `${(cumplidos / RETO_DIAS) * 100}%` }}></div>
            </div>
          </div>
          <button onClick={compartir} className="px-4 py-3 rounded-2xl border border-white/10 bg-white/[0.04] text-white text-xs font-black uppercase tracking-[0.15em] hover:bg-white/10">
            <i className="fas fa-share-nodes mr-2"></i>Compartir
          </button>
        </div>

        {terminado && (
          <div className="mb-6 rounded-3xl border border-[#c5a059]/40 bg-[#c5a059]/10 p-6 text-center">
            <i className="fas fa-crown text-[#c5a059] text-3xl"></i>
            <p className="font-serif italic text-3xl md:text-4xl text-white mt-2">¡Reto cumplido!</p>
            <p className="text-white/60 text-sm mt-2">Treinta días de fe y disciplina. Compártelo para que alguien más se anime.</p>
          </div>
        )}
        {vencido && (
          <div className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/60">
            Ya pasaron los 30 días y te faltaron {RETO_DIAS - cumplidos}. Puedes marcar los que sí hiciste o <button onClick={reiniciar} className="text-[#9cc8f5] font-bold underline">empezar de nuevo</button>.
          </div>
        )}

        {/* Calendario de 30 días */}
        <div className="grid grid-cols-6 sm:grid-cols-10 gap-2 mb-8" role="list" aria-label="Días del reto">
          {Array.from({ length: RETO_DIAS }, (_, i) => i + 1).map(d => {
            const ok = reto.hechos.includes(d);
            const esHoy = d === hoyN;
            const fut = d > hoyN;
            const desc = PLAN[d - 1] === 'descanso';
            return (
              <button
                key={d}
                role="listitem"
                onClick={() => setVisto(d)}
                aria-label={`Día ${d}${ok ? ', cumplido' : ''}${esHoy ? ', hoy' : ''}`}
                className={`aspect-square rounded-xl text-sm font-black flex items-center justify-center transition-all
                  ${ok ? 'bg-[#4a90d9] text-white' : fut ? 'bg-white/[0.03] text-white/25' : 'bg-white/[0.07] text-white/70'}
                  ${esHoy ? 'ring-2 ring-white' : ''} ${d === visto ? 'scale-110 shadow-[0_0_20px_rgba(74,144,217,0.5)]' : ''}`}
              >
                {ok ? <i className="fas fa-check"></i> : desc ? <i className="fas fa-spa text-xs opacity-70"></i> : d}
              </button>
            );
          })}
        </div>

        {/* Tarjeta del día */}
        <div className="relative overflow-hidden rounded-[2rem] border border-[#4a90d9]/30 p-6 md:p-8" style={{ background: 'linear-gradient(150deg, rgba(37,99,168,0.25), rgba(5,10,20,0.95) 60%)' }}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-[10px] font-black uppercase tracking-[0.2em]">
              Día {dia} · {fecha}{dia === hoyN ? ' · Hoy' : ''}
            </span>
            {hecho && <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400"><i className="fas fa-check mr-1.5"></i>Cumplido</span>}
          </div>

          <h2 className="font-serif italic text-4xl md:text-6xl text-white leading-none">
            {esDescanso ? <>Descanso y <span className="text-[#7eb8f7]">oración</span></> : <>Entrena <span className="text-[#7eb8f7]">{(parte?.nombre || PLAN[dia - 1]).toLowerCase()}</span></>}
          </h2>
          <p className="text-sm text-white/55 mt-3">
            {esDescanso ? 'Hoy el cuerpo descansa. Estira 10 minutos, toma agua, lee el versículo y dedica un rato a orar.' : parte?.frase}
          </p>

          {rutina && (
            <button onClick={() => navigate(`/rutinas?parte=${rutina.parte}&lugar=${rutina.lugar}&r=${rutina.id}`)} className="mt-5 w-full text-left flex items-center gap-4 p-4 rounded-2xl bg-black/30 border border-white/10 hover:border-[#4a90d9]/60 transition-colors">
              <span className="w-12 h-12 rounded-xl bg-[#4a90d9]/20 text-[#9cc8f5] flex items-center justify-center"><i className="fas fa-dumbbell"></i></span>
              <span className="flex-1 min-w-0">
                <span className="block text-white font-bold truncate">{rutina.titulo}</span>
                <span className="block text-[11px] text-white/50 font-bold mt-0.5">{rutina.minutos} min · {rutina.nivel} · {rutina.ejercicios.length} ejercicios · {rutina.lugar === 'casa' ? 'En casa' : 'En el gym'}</span>
              </span>
              <i className="fas fa-arrow-right text-white/40"></i>
            </button>
          )}
          {esDescanso && (
            <button onClick={() => navigate('/oracion')} className="mt-5 w-full text-left flex items-center gap-4 p-4 rounded-2xl bg-black/30 border border-white/10 hover:border-[#4a90d9]/60 transition-colors">
              <span className="w-12 h-12 rounded-xl bg-[#4a90d9]/20 text-[#9cc8f5] flex items-center justify-center"><i className="fas fa-hands-praying"></i></span>
              <span className="flex-1 text-white font-bold">Ora por alguien en el muro de oración</span>
              <i className="fas fa-arrow-right text-white/40"></i>
            </button>
          )}

          {vers && (
            <blockquote className="mt-4 p-4 rounded-2xl border border-white/5 bg-white/[0.03]">
              <p className="text-white/80 text-sm md:text-base italic leading-relaxed"><i className="fas fa-book-bible text-[#4a90d9] mr-2 not-italic"></i>"{vers.texto}"</p>
              <footer className="text-[11px] font-black uppercase tracking-[0.2em] text-[#7eb8f7] mt-2">{vers.cita}</footer>
            </blockquote>
          )}

          {cancion && (
            <button onClick={() => onPlaySong(cancion)} className="mt-4 w-full text-left flex items-center gap-3 p-3 rounded-2xl bg-black/30 border border-white/10 hover:border-[#4a90d9]/60 transition-colors">
              {cancion.cover ? <img src={cancion.cover} alt="" loading="lazy" className="w-12 h-12 rounded-xl object-cover" /> : <span className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center"><i className="fas fa-music text-white/50"></i></span>}
              <span className="flex-1 min-w-0">
                <span className="block text-[9px] font-black uppercase tracking-[0.2em] text-white/40">Canción del día</span>
                <span className="block text-white font-bold truncate">{cancion.name}</span>
              </span>
              <span className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center"><i className="fas fa-play text-xs ml-0.5"></i></span>
            </button>
          )}

          <div className="mt-6">
            {futuro ? (
              <p className="text-white/40 text-sm"><i className="fas fa-lock mr-2"></i>Este día se abre el {fecha}.</p>
            ) : (
              <button onClick={() => marcar(dia)} className={`w-full sm:w-auto px-8 py-4 rounded-2xl text-sm font-black uppercase tracking-[0.2em] transition-colors ${hecho ? 'bg-white/10 text-white/70 hover:bg-white/15' : 'bg-white text-black hover:bg-[#9cc8f5]'}`}>
                {hecho ? <><i className="fas fa-rotate-left mr-2"></i>Desmarcar</> : <><i className="fas fa-check mr-2"></i>Marcar día cumplido</>}
              </button>
            )}
            {!futuro && !hecho && !esDescanso && <p className="text-white/35 text-xs mt-3">Si terminas la rutina en la página de rutinas, el día de hoy se marca solo.</p>}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs text-white/40">
          <span>Entrenas {reto.lugar === 'casa' ? 'en casa' : 'en el gym'} · <button onClick={() => setReto({ ...reto, lugar: reto.lugar === 'casa' ? 'gym' : 'casa' })} className="text-[#9cc8f5] font-bold underline">cambiar a {reto.lugar === 'casa' ? 'gym' : 'casa'}</button></span>
          <button onClick={reiniciar} className="hover:text-white/70"><i className="fas fa-rotate-left mr-1.5"></i>Empezar de nuevo</button>
        </div>
      </div>

      {aviso && (
        <div role="status" className="fixed bottom-28 md:bottom-10 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-full bg-white text-black text-sm font-black shadow-2xl">{aviso}</div>
      )}
    </div>
  );
};

export default RetoView;
