import React, { useEffect, useState } from 'react';
import { syncFetch } from '../../services/adminSync';
import { aLrc, claveKaraoke, leerTiempos } from '../../services/karaoke';

interface Props {
  titulo: string;
  contenido: string;          // la letra del editor; si trae marcas LRC se pueden usar
  notificar: (msg: string) => void;
}

// Tiempos de la "letra en vivo" de una canción (página pública /letra/...).
// Acepta un .lrc, LRC pegado o lo que da el sincronizador de Lyric Studio ("12.34 | verso").
const KaraokeEditor: React.FC<Props> = ({ titulo, contenido, notificar }) => {
  const clave = claveKaraoke(titulo);
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [desfase, setDesfase] = useState(0);
  const [guardado, setGuardado] = useState<number | null>(null);  // líneas guardadas
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    setTexto(''); setDesfase(0); setGuardado(null);
    if (!clave) return;
    let vivo = true;
    fetch(`/api/common?action=karaoke&clave=${clave}&_=${Date.now()}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!vivo || !d?.lineas?.length) return;
        setTexto(aLrc(d.lineas)); setDesfase(Number(d.desfase) || 0); setGuardado(d.lineas.length);
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [clave]);

  const lineas = leerTiempos(texto);
  const contenidoTieneLrc = /\[\d{1,2}:\d{2}/.test(contenido);

  const guardar = async () => {
    if (!lineas.length) { notificar('⚠️ No encontré tiempos. Usa el formato [00:12.50] verso'); return; }
    setOcupado(true);
    try {
      const r = await syncFetch('/api/common?action=karaoke', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clave, lineas, desfase }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      setGuardado(lineas.length);
      notificar(`🎤 Letra en vivo guardada (${lineas.length} versos)`);
    } catch (e: any) {
      notificar(`⚠️ ${e?.message || 'No se pudo guardar'}`);
    } finally { setOcupado(false); }
  };

  const quitar = async () => {
    if (!window.confirm('¿Quitar la letra en vivo de esta canción?')) return;
    setOcupado(true);
    try {
      const r = await syncFetch(`/api/common?action=karaoke&clave=${clave}`, { method: 'DELETE' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setGuardado(null); setTexto('');
      notificar('Letra en vivo quitada');
    } catch (e: any) {
      notificar(`⚠️ ${e?.message || 'No se pudo quitar'}`);
    } finally { setOcupado(false); }
  };

  const cargarArchivo = async (f?: File) => { if (f) setTexto(await f.text()); };

  if (!clave) return null;

  return (
    <div className="rounded-2xl border border-[#4a90d9]/30 bg-[#4a90d9]/5">
      <button onClick={() => setAbierto(a => !a)} className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left">
        <span className="text-sm font-bold"><i className="fa-solid fa-microphone-lines mr-2 text-[#7eb8f7]" />Letra en vivo (karaoke)</span>
        <span className={`text-[11px] font-bold ${guardado ? 'text-emerald-400' : 'text-white/40'}`}>{guardado ? `Activa · ${guardado} versos` : 'Sin tiempos'} <i className={`fa-solid fa-chevron-${abierto ? 'up' : 'down'} ml-2`} /></span>
      </button>
      {abierto && (
        <div className="px-4 pb-4 flex flex-col gap-3">
          <p className="text-[11px] text-white/50 leading-relaxed">
            Pega aquí la letra con tiempos (archivo .lrc, o lo que da <b>Lyric Studio → Sincronizar</b> empezando en el segundo 0).
            En la página de la letra, cuando alguien le da play, el verso que suena se ve grande. Los tiempos deben ir con el video de YouTube de la canción.
          </p>
          <textarea value={texto} onChange={e => setTexto(e.target.value)} placeholder={'[00:12.50] Primer verso\n[00:16.20] Segundo verso'}
            className="w-full h-48 bg-black border border-white/10 rounded-xl px-3 py-2 text-xs font-mono" />
          <div className="flex flex-wrap items-center gap-2">
            {contenidoTieneLrc && <button onClick={() => setTexto(contenido)} className="px-3 py-2 rounded-xl bg-white/10 text-xs font-bold"><i className="fa-solid fa-clock mr-2" />Usar los tiempos de la letra</button>}
            <label className="px-3 py-2 rounded-xl bg-white/5 text-xs font-bold cursor-pointer"><i className="fa-solid fa-file-arrow-up mr-2" />Cargar .lrc
              <input type="file" accept=".lrc,.txt,text/plain" className="hidden" onChange={e => { cargarArchivo(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 text-xs font-bold" title="Si la letra va adelantada o atrasada respecto al video">
              Ajuste
              <input type="number" step={0.25} value={desfase} onChange={e => setDesfase(Number(e.target.value) || 0)} className="w-16 bg-black border border-white/10 rounded-lg px-2 py-1" /> s
            </label>
            <span className="text-[11px] text-white/40">{lineas.length} versos con tiempo</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={ocupado || !lineas.length} onClick={guardar} className="px-4 py-2 rounded-xl bg-[#4a90d9] text-black text-xs font-black disabled:opacity-40"><i className="fa-solid fa-floppy-disk mr-2" />Guardar letra en vivo</button>
            {guardado && <button disabled={ocupado} onClick={quitar} className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-bold">Quitar</button>}
          </div>
          <p className="text-[10px] text-white/30">Ajuste positivo = la letra se adelanta; negativo = se atrasa.</p>
        </div>
      )}
    </div>
  );
};

export default KaraokeEditor;
