import React from 'react';
import { LOGOS } from './logos';

// Piezas de interfaz que comparten los pasos de Mando Ejecutivo
export const boton = (on: boolean) => `rounded-lg border transition-all ${on ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/70 border-white/10 hover:text-white hover:border-[#c5a059]/50'}`;

export const CAMPO = 'w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-[#c5a059]/60';

export const Titulo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span className="text-[11px] font-bold text-[#c5a059] block mb-2">{children}</span>
);

export const Barra: React.FC<{ label: string; value: number; min: number; max: number; step?: number; inicial?: number; onChange: (n: number) => void }> = ({ label, value, min, max, step = 1, inicial, onChange }) => (
    <label className="block" onDoubleClick={() => inicial !== undefined && onChange(inicial)}>
        <span className="flex justify-between text-[11px] text-white/60 mb-1"><span>{label}</span><span className="tabular-nums">{Math.round(value * 10) / 10}</span></span>
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full accent-[#c5a059]" />
    </label>
);

// `onChange` recibe el id elegido; es any porque cada ajuste tiene su propia lista de valores
export const Opciones: React.FC<{ valor: string | null; opciones: readonly (readonly [string, string])[]; onChange: (v: any) => void; columnas?: 2 | 3 | 4 }> = ({ valor, opciones, onChange, columnas = 3 }) => {
    const cols = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' }[columnas];
    return (
        <div className={`grid ${cols} gap-2`}>
            {opciones.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={valor === id} onClick={() => onChange(id)} className={`py-2.5 px-1 text-xs font-semibold ${boton(valor === id)}`}>{label}</button>
            ))}
        </div>
    );
};

// Sección con interruptor: apagada solo ocupa un renglón
export const Seccion: React.FC<{ titulo: string; ayuda?: string; activo?: boolean; onActivo?: (v: boolean) => void; children?: React.ReactNode }> = ({ titulo, ayuda, activo, onActivo, children }) => (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
        <label className={`flex items-center justify-between gap-3 ${onActivo ? 'cursor-pointer' : ''}`}>
            <span>
                <span className="block text-sm font-bold text-white">{titulo}</span>
                {ayuda && <span className="block text-[11px] text-white/45 mt-0.5">{ayuda}</span>}
            </span>
            {onActivo && <input type="checkbox" checked={!!activo} onChange={e => onActivo(e.target.checked)} className="accent-[#c5a059] w-5 h-5 shrink-0" />}
        </label>
        {(!onActivo || activo) && children && <div className="mt-4 space-y-4">{children}</div>}
    </section>
);

export const ListaLogos: React.FC<{ opciones: { id: string; label: string }[]; elegidas: string[]; onChange: (ids: string[]) => void }> = ({ opciones, elegidas, onChange }) => (
    <div className="flex flex-wrap gap-2">
        {opciones.map(o => {
            const on = elegidas.includes(o.id);
            // Se guarda siempre en el orden de la lista
            const alternar = () => onChange(opciones.map(x => x.id).filter(id => (id === o.id ? !on : elegidas.includes(id))));
            return (
                <button key={o.id} type="button" title={o.label} aria-label={o.label} aria-pressed={on} onClick={alternar} className={`w-11 h-11 flex items-center justify-center ${boton(on)}`}>
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden="true"><path d={LOGOS[o.id]} /></svg>
                </button>
            );
        })}
    </div>
);
