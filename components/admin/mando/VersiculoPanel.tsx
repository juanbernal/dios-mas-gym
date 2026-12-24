import React, { useRef, useState } from 'react';
import { fetchPassage } from '../../../services/bibleService';
import { FUENTES } from './fuentes';
import { DISENOS, ESTILOS_LISTOS, TEMAS, Versiculo, palabrasDe } from './versiculo';

interface Props {
    v: Versiculo;
    onChange: (cambio: Partial<Versiculo>) => void;
    hayFrase: boolean;
    onQuitarFrase: () => void;
}

const boton = (on: boolean) => `rounded-lg border transition-all ${on ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/70 border-white/10 hover:text-white hover:border-[#c5a059]/50'}`;

const Titulo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span className="text-[10px] font-black uppercase tracking-widest text-[#c5a059] block mb-2">{children}</span>
);

const Barra: React.FC<{ label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void }> = ({ label, value, min, max, step = 1, onChange }) => (
    <label className="block">
        <span className="flex justify-between text-[10px] text-white/60 mb-1"><span>{label}</span><span className="font-mono">{Math.round(value * 10) / 10}</span></span>
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full accent-[#c5a059]" />
    </label>
);

const VersiculoPanel: React.FC<Props> = ({ v, onChange, hayFrase, onQuitarFrase }) => {
    const [busca, setBusca] = useState('');
    const [tema, setTema] = useState('fuerza');
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');
    const ultima = useRef(0);

    const traer = async (cita: string) => {
        if (!cita.trim()) { setError('Escribe una cita, por ejemplo Juan 3:16'); return; }
        const turno = ++ultima.current; // si toca otra cita mientras carga, solo cuenta la última
        setCargando(true);
        setError('');
        try {
            const r = await fetchPassage(cita);
            if (turno === ultima.current) onChange({ activo: true, texto: r.text, cita: r.ref, resaltadas: [] });
        } catch (e: any) {
            if (turno === ultima.current) setError(e?.message || 'No se pudo buscar el versículo');
        } finally {
            if (turno === ultima.current) setCargando(false);
        }
    };

    const alAzar = () => {
        const citas = TEMAS.flatMap(t => t.citas);
        traer(citas[Math.floor(Math.random() * citas.length)]);
    };

    const citasTema = TEMAS.find(t => t.id === tema)?.citas || [];
    const palabras = palabrasDe(v.texto);

    return (
        <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
            <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm font-bold text-white">Poner versículo en la imagen</span>
                <input type="checkbox" checked={v.activo} onChange={e => onChange({ activo: e.target.checked })} className="accent-[#c5a059] w-5 h-5" />
            </label>

            <div>
                <Titulo>Buscar en la Biblia</Titulo>
                <form onSubmit={e => { e.preventDefault(); traer(busca); }} className="flex gap-2">
                    <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Juan 3:16 o Salmos 23:1-3" aria-label="Cita bíblica"
                        className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-[#c5a059]/50" />
                    <button type="submit" disabled={cargando} title="Buscar" aria-label="Buscar versículo" className="px-4 rounded-xl bg-[#c5a059] text-black disabled:opacity-50">
                        <i className={`fas ${cargando ? 'fa-circle-notch fa-spin' : 'fa-magnifying-glass'}`}></i>
                    </button>
                    <button type="button" onClick={alAzar} disabled={cargando} title="Uno al azar" aria-label="Versículo al azar" className="px-3.5 rounded-xl border border-white/10 bg-black/40 text-[#c5a059] disabled:opacity-50">
                        <i className="fas fa-shuffle"></i>
                    </button>
                </form>
                {error && <p role="alert" className="text-[11px] text-red-300 mt-2">{error}</p>}
                <div className="flex flex-wrap gap-1.5 mt-3">
                    {TEMAS.map(t => (
                        <button key={t.id} onClick={() => setTema(t.id)} className={`px-2.5 py-1.5 text-[10px] font-bold ${boton(tema === t.id)}`}>{t.label}</button>
                    ))}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                    {citasTema.map(c => (
                        <button key={c} onClick={() => traer(c)} className="px-2.5 py-1.5 rounded-lg text-[11px] text-white/70 bg-white/5 hover:bg-[#c5a059]/20 hover:text-white">{c}</button>
                    ))}
                </div>
                <p className="text-[10px] text-white/35 mt-2">Texto de la Reina Valera 1909. Si usas otra versión, corrígelo abajo.</p>
            </div>

            {hayFrase && v.activo && v.texto && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-100">
                    <span>También tienes una frase puesta y pueden encimarse.</span>
                    <button onClick={onQuitarFrase} className="underline shrink-0">Quitar frase</button>
                </div>
            )}

            <div>
                <Titulo>Texto y cita</Titulo>
                <textarea value={v.texto} rows={4} aria-label="Texto del versículo" placeholder="Busca un versículo o escríbelo aquí"
                    onChange={e => onChange({ texto: e.target.value, resaltadas: [], ...(e.target.value.trim() && !v.texto.trim() ? { activo: true } : {}) })}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-[#c5a059]/50 resize-y" />
                <input value={v.cita} onChange={e => onChange({ cita: e.target.value })} placeholder="Cita (ej. Juan 3:16)" aria-label="Cita que sale en la imagen"
                    className="w-full mt-2 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-[#c5a059]/50" />
            </div>

            {palabras.length > 0 && (
                <div>
                    <Titulo>Resaltar palabras</Titulo>
                    <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
                        {palabras.map((p, i) => {
                            const on = v.resaltadas.includes(i);
                            return (
                                <button key={i} aria-pressed={on} onClick={() => onChange({ resaltadas: on ? v.resaltadas.filter(n => n !== i) : [...v.resaltadas, i] })}
                                    className={`px-1.5 py-1 rounded text-xs ${on ? 'bg-[#c5a059] text-black font-bold' : 'text-white/70 hover:bg-white/10'}`}>{p}</button>
                            );
                        })}
                    </div>
                </div>
            )}

            <div>
                <Titulo>Estilos listos</Titulo>
                <div className="grid grid-cols-3 gap-2">
                    {ESTILOS_LISTOS.map(e => (
                        <button key={e.id} onClick={() => onChange(e.v)} className={`py-3 px-1 text-sm ${boton(Object.entries(e.v).every(([k, x]) => (v as any)[k] === x))}`}
                            style={{ fontFamily: FUENTES[e.v.fuente || 'elegante'].css }}>{e.label}</button>
                    ))}
                </div>
            </div>

            <details className="group">
                <summary className="cursor-pointer text-[10px] font-black uppercase tracking-widest text-[#c5a059]">Ajustar a mi gusto</summary>
                <div className="space-y-4 mt-3">
                    <div className="grid grid-cols-3 gap-2">
                        {DISENOS.map(d => <button key={d.id} onClick={() => onChange({ diseno: d.id })} className={`py-2 px-1 text-[10px] font-bold ${boton(v.diseno === d.id)}`}>{d.label}</button>)}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {Object.entries(FUENTES).map(([id, f]) => (
                            <button key={id} onClick={() => onChange({ fuente: id })} style={{ fontFamily: f.css }} className={`py-2 px-1 text-sm ${boton(v.fuente === id)}`}>{f.label}</button>
                        ))}
                    </div>
                    {v.diseno !== 'papel' && (
                        <div className="grid grid-cols-4 gap-2">
                            {([['white', 'Blanco'], ['gold', 'Dorado'], ['cream', 'Crema'], ['black', 'Negro']] as const).map(([id, t]) => (
                                <button key={id} onClick={() => onChange({ color: id })} className={`py-2 text-[10px] font-bold ${boton(v.color === id)}`}>{t}</button>
                            ))}
                        </div>
                    )}
                    <div className="grid grid-cols-3 gap-2">
                        {([['left', 'Izquierda'], ['center', 'Centro'], ['right', 'Derecha']] as const).map(([id, t]) => (
                            <button key={id} onClick={() => onChange({ alinear: id })} className={`py-2 text-[10px] font-bold ${boton(v.alinear === id)}`}>{t}</button>
                        ))}
                    </div>
                    <Barra label="Tamaño de letra" value={v.tamano} min={2.5} max={14} step={0.5} onChange={n => onChange({ tamano: n })} />
                    <Barra label="Ancho del texto" value={v.ancho} min={35} max={92} onChange={n => onChange({ ancho: n })} />
                    <Barra label="Oscurecer la foto" value={v.oscurecer} min={0} max={80} onChange={n => onChange({ oscurecer: n })} />
                </div>
            </details>

            <div>
                <Titulo>Posición</Titulo>
                <div className="grid grid-cols-3 gap-2">
                    {([[20, 'Arriba'], [50, 'Centro'], [78, 'Abajo']] as const).map(([y, t]) => (
                        <button key={y} onClick={() => onChange({ x: 50, y })} className={`py-2 text-[10px] font-bold ${boton(v.x === 50 && v.y === y)}`}>{t}</button>
                    ))}
                </div>
                <p className="text-[10px] text-white/40 mt-2">También puedes arrastrarlo con el dedo o el ratón en la vista previa.</p>
            </div>
        </div>
    );
};

export default VersiculoPanel;
