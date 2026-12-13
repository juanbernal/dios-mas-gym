import React, { useEffect, useMemo, useState } from 'react';
import { pedirTurnoPopup } from '../services/popupTurno';

// Ventana de estrenos de la portada, con el estilo del sitio (azul, serif en cursiva).
// Lee los proximos lanzamientos (Admin > Proximos Lanzamientos) y sale una vez por cada grupo
// de estrenos nuevos: al cerrarla no vuelve a salir hasta que haya otro. Con #estrenos o
// #landing en la direccion sale siempre.

interface Estreno {
    id: string;
    artista: string;
    nombre: string;
    fecha: string;
    portada: string;
    enlace: string;
    audio: string;
}

const VISTO_KEY = 'dmg_estrenos_visto';
const DIAS_RECIENTES = 15;

const parseFecha = (s: string): Date => {
    const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
    if (m) {
        let y = parseInt(m[3], 10);
        if (y < 100) y += 2000;
        return new Date(y, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
    }
    // AAAA-MM-DD: medianoche local, no UTC (si no, en Mexico saldria un dia antes)
    return new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00:00` : s);
};

const faltante = (fecha: string, ahora: number) => {
    const diff = parseFecha(fecha).getTime() - ahora;
    if (!(diff > 0)) return null;
    return {
        dias: Math.floor(diff / 86400000),
        horas: Math.floor((diff / 3600000) % 24),
        min: Math.floor((diff / 60000) % 60),
        seg: Math.floor((diff / 1000) % 60),
    };
};

const EstrenosModal: React.FC = () => {
    const [estrenos, setEstrenos] = useState<Estreno[]>([]);
    const [abierta, setAbierta] = useState(false);
    const [ahora, setAhora] = useState(Date.now());

    useEffect(() => {
        let cancelado = false;
        fetch('/api/sheet-proxy?read=true')
            .then(r => (r.ok ? r.json() : []))
            .then((filas: any[]) => {
                if (cancelado || !Array.isArray(filas)) return;
                const limite = Date.now() - DIAS_RECIENTES * 86400000;
                const lista: Estreno[] = filas
                    .map(f => ({
                        id: String(f.rowId || f.id || ''),
                        artista: String(f.Artista || 'Diosmasgym'),
                        nombre: String(f.name || '').trim(),
                        fecha: String(f.releaseDate || '').trim(),
                        portada: String(f.coverImageUrl || ''),
                        enlace: String(f.preSaveLink || '') || (f.rowId || f.id ? `/link/prx-${f.rowId || f.id}` : ''),
                        audio: String(f.audioUrl || ''),
                    }))
                    .filter(e => e.nombre && e.fecha && !e.artista.toLowerCase().startsWith('config'))
                    .filter(e => { const t = parseFecha(e.fecha).getTime(); return !isNaN(t) && t >= limite; })
                    .sort((a, b) => parseFecha(b.fecha).getTime() - parseFecha(a.fecha).getTime());
                // Uno por artista, maximo 3
                const vistos = new Set<string>();
                const unoPorArtista = lista.filter(e => {
                    const k = e.artista.toLowerCase();
                    if (vistos.has(k)) return false;
                    vistos.add(k);
                    return true;
                }).slice(0, 3);
                if (!unoPorArtista.length) return;
                setEstrenos(unoPorArtista);
                const forzada = /^#(estrenos|landing)$/.test(window.location.hash);
                let visto = '';
                try { visto = localStorage.getItem(VISTO_KEY) || ''; } catch { /* modo privado */ }
                if (forzada || (visto !== firma(unoPorArtista) && pedirTurnoPopup('estrenos'))) setAbierta(true);
            })
            .catch(() => {});
        return () => { cancelado = true; };
    }, []);

    useEffect(() => {
        if (!abierta) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const t = setInterval(() => setAhora(Date.now()), 1000);
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar(); };
        window.addEventListener('keydown', esc);
        return () => { document.body.style.overflow = prev; clearInterval(t); window.removeEventListener('keydown', esc); };
    }, [abierta]);

    const firmaActual = useMemo(() => firma(estrenos), [estrenos]);

    function cerrar() {
        setAbierta(false);
        try { localStorage.setItem(VISTO_KEY, firmaActual); } catch { /* modo privado */ }
    }

    if (!abierta || !estrenos.length) return null;

    const hayProximo = estrenos.some(e => faltante(e.fecha, ahora));

    return (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4 md:p-8 font-['Poppins']" role="dialog" aria-modal="true" aria-label="Estrenos">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={cerrar} />

            <div className="relative w-full max-w-4xl max-h-full overflow-y-auto rounded-[2rem] border border-[#4a90d9]/20 bg-[#05070a] shadow-[0_0_80px_rgba(37,99,168,0.25)]">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full -mr-64 -mt-64 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(74,144,217,0.15), transparent 70%)' }}></div>

                <button onClick={cerrar} aria-label="Cerrar" className="absolute top-4 right-4 z-20 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white/80 hover:text-white transition-colors">
                    <i className="fas fa-xmark text-lg"></i>
                </button>

                <div className="relative z-10 px-6 pt-10 pb-8 md:px-12 md:pt-12">
                    <div className="text-center mb-8 md:mb-10">
                        <div className="inline-flex items-center gap-3 mb-5 px-6 py-2 rounded-full border border-[#4a90d9]/30 bg-[#4a90d9]/10">
                            <i className="fas fa-satellite-dish text-[#4a90d9] text-xs"></i>
                            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#4a90d9]">{hayProximo ? 'Cuenta regresiva' : 'Recién salido'}</span>
                        </div>
                        <h2 className="font-serif italic text-4xl md:text-6xl text-white leading-none">
                            {estrenos.length > 1 ? (hayProximo ? 'Próximos' : 'Nuevos') : (hayProximo ? 'Próximo' : 'Nuevo')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4a90d9] via-[#9cc8f5] to-[#4a90d9]">{estrenos.length > 1 ? 'Estrenos' : 'Estreno'}</span>
                        </h2>
                    </div>

                    <div className="flex flex-col gap-5">
                        {estrenos.map((e, i) => {
                            const falta = faltante(e.fecha, ahora);
                            const d = parseFecha(e.fecha);
                            return (
                                <div key={e.id || i} className="flex flex-col sm:flex-row gap-5 sm:gap-6 p-4 md:p-5 rounded-[1.5rem] bg-[#0a0c14] border border-[#4a90d9]/10 opacity-0 animate-fade-in-up" style={{ animationDelay: `${i * 120}ms`, animationFillMode: 'forwards' }}>
                                    <div className="relative w-full sm:w-44 md:w-52 shrink-0 aspect-square rounded-2xl overflow-hidden bg-white/5">
                                        {e.portada && <img src={e.portada} alt={e.nombre} className={`w-full h-full object-cover ${falta ? 'grayscale-[40%]' : ''}`} />}
                                        <div className="absolute top-3 left-3 py-1 px-3 rounded-full bg-[#4a90d9]/90 text-[8px] font-black uppercase tracking-[0.2em] text-black">
                                            {!isNaN(d.getTime()) ? d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : 'Pronto'}
                                        </div>
                                    </div>

                                    <div className="flex flex-col flex-1 min-w-0">
                                        <div className="text-[10px] font-black text-white/40 uppercase tracking-[0.25em] mb-1">{e.artista}</div>
                                        <h3 className="font-serif italic text-3xl md:text-4xl text-white leading-tight mb-4 break-words">{e.nombre}</h3>

                                        {falta ? (
                                            <div className="grid grid-cols-4 gap-2 md:gap-3 text-center mb-4">
                                                {([['Días', falta.dias], ['Horas', falta.horas], ['Min', falta.min], ['Seg', falta.seg]] as const).map(([l, v]) => (
                                                    <div key={l} className="bg-white/[0.03] border border-white/10 py-2.5 rounded-xl">
                                                        <div className="font-serif text-2xl md:text-3xl text-white font-black" style={{ fontVariantNumeric: 'tabular-nums' }}>{String(v).padStart(2, '0')}</div>
                                                        <div className="text-[7px] font-black uppercase tracking-[0.3em] text-[#4a90d9]">{l}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="mb-4 py-3 rounded-xl bg-[#4a90d9]/15 border border-[#4a90d9]/30 text-center">
                                                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#4a90d9]">Ya disponible en todas las plataformas</span>
                                            </div>
                                        )}

                                        <div className="mt-auto flex flex-wrap items-center gap-3">
                                            {e.enlace && (
                                                <a href={e.enlace} className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full bg-[#4a90d9] hover:bg-white text-black text-[10px] font-black uppercase tracking-[0.2em] transition-colors">
                                                    <i className={`fas ${falta ? 'fa-link' : 'fa-play'}`}></i>{falta ? 'Pre-Save' : 'Escuchar'}
                                                </a>
                                            )}
                                            {e.audio && (
                                                <a href={e.audio} target="_blank" rel="noreferrer" aria-label={`Ver ${e.nombre} en YouTube`} className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-white/20 text-white/70 hover:text-red-500 hover:border-red-500/40 transition-colors">
                                                    <i className="fab fa-youtube"></i>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="text-center mt-8">
                        <button onClick={cerrar} className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30 hover:text-white transition-colors py-3">
                            Entrar al sitio <i className="fas fa-arrow-right ml-2"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

function firma(lista: Estreno[]): string {
    return lista.map(e => `${e.nombre}|${e.fecha}`).join('§');
}

export default EstrenosModal;
