import React, { useEffect, useRef, useState } from 'react';
import { MusicItem } from '../types';
import { DetalleTiempo, EVENTO_TIEMPO, TiemposKaraoke, claveKaraoke, fetchTiempos, lineaActual } from '../services/karaoke';

interface Props {
  song: MusicItem;
  onPlay: () => void;
}

// Letra que avanza con la canción. Solo aparece en las canciones que tienen tiempos guardados
// (Admin > Letras > Karaoke). Sigue al reproductor de abajo: el verso que suena se ve grande.
const KaraokePanel: React.FC<Props> = ({ song, onPlay }) => {
  const [tiempos, setTiempos] = useState<TiemposKaraoke | null>(null);
  const [sonando, setSonando] = useState(false);
  const [segundo, setSegundo] = useState(0);
  const ultimo = useRef<{ s: number; en: number; sonando: boolean }>({ s: 0, en: 0, sonando: false });
  const clave = claveKaraoke(song.name);

  useEffect(() => {
    let vivo = true;
    setTiempos(null);
    fetchTiempos(song.name).then(t => { if (vivo) setTiempos(t); });
    return () => { vivo = false; };
  }, [song.name]);

  // El reproductor avisa cada medio segundo; entre avisos se avanza con el reloj para que fluya
  useEffect(() => {
    if (!tiempos) return;
    const onTiempo = (e: Event) => {
      const d = (e as CustomEvent<DetalleTiempo>).detail;
      if (!d || claveKaraoke(d.nombre) !== clave) { if (d?.sonando) { ultimo.current.sonando = false; setSonando(false); } return; }
      ultimo.current = { s: d.segundo, en: performance.now(), sonando: d.sonando };
      setSonando(d.sonando);
      setSegundo(d.segundo);
    };
    window.addEventListener(EVENTO_TIEMPO, onTiempo);
    const reloj = window.setInterval(() => {
      const u = ultimo.current;
      if (u.sonando) setSegundo(u.s + Math.min(1, (performance.now() - u.en) / 1000));
    }, 120);
    return () => { window.removeEventListener(EVENTO_TIEMPO, onTiempo); clearInterval(reloj); };
  }, [tiempos, clave]);

  if (!tiempos) return null;
  const lineas = tiempos.lineas;
  const idx = lineaActual(lineas, segundo + (tiempos.desfase || 0));
  const ver = (i: number) => (i >= 0 && i < lineas.length ? lineas[i].texto : '');

  return (
    <div className="mb-6 rounded-[1.5rem] border border-[#4a90d9]/30 overflow-hidden" style={{ background: 'linear-gradient(160deg, rgba(37,99,168,0.18), rgba(5,10,20,0.9) 70%)' }}>
      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <span className="text-[10px] font-black uppercase tracking-[0.25em] text-[#7eb8f7]"><i className="fas fa-microphone-lines mr-2"></i>Letra en vivo</span>
        {sonando && <span className="flex items-end gap-[3px] h-3" aria-hidden="true">{[0, 1, 2].map(i => <span key={i} className="w-[3px] bg-[#4a90d9] rounded-full animate-pulse" style={{ height: `${6 + i * 3}px`, animationDelay: `${i * 0.15}s` }}></span>)}</span>}
      </div>
      {sonando ? (
        <div className="px-5 pb-6 pt-4 text-center min-h-[180px] flex flex-col justify-center" aria-live="polite">
          <p className="text-white/30 text-sm md:text-base min-h-[1.5em] truncate">{ver(idx - 1)}</p>
          <p key={idx} className="font-serif italic text-2xl md:text-4xl text-white leading-snug my-3 min-h-[1.4em] animate-[karaokeIn_.35s_ease-out]">{idx >= 0 ? ver(idx) || '♪' : '♪'}</p>
          <p className="text-white/45 text-sm md:text-base min-h-[1.5em] truncate">{ver(idx + 1)}</p>
          <p className="text-white/25 text-xs md:text-sm min-h-[1.5em] truncate">{ver(idx + 2)}</p>
        </div>
      ) : (
        <div className="px-5 pb-5 pt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-white/60">Dale play y la letra avanza con la canción, verso por verso.</p>
          <button onClick={onPlay} className="px-5 py-3 rounded-xl bg-[#4a90d9] text-black text-[11px] font-black uppercase tracking-[0.2em] hover:bg-white transition-colors">
            <i className="fas fa-play mr-2"></i>Cantar con la letra
          </button>
        </div>
      )}
      <style>{`@keyframes karaokeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }`}</style>
    </div>
  );
};

export default KaraokePanel;
