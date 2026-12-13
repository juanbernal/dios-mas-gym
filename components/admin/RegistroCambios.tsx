import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncFetch } from '../../services/adminSync';

// Registro de cambios: todo lo que se guarda o borra desde el panel, con quién y cuándo.
// Los cambios se anotan en el servidor (api/_registro.ts) en la tabla registro_cambios de Neon.

interface Cambio { id: number; creado: number; quien: string; area: string; accion: string; detalle: string }

const ICONOS: Record<string, string> = {
  Letras: 'fa-pen-nib', Links: 'fa-link', Mantenimiento: 'fa-screwdriver-wrench', Oraciones: 'fa-hands-praying',
  Testimonios: 'fa-star', Rutinas: 'fa-dumbbell', Migración: 'fa-compact-disc', Lanzamientos: 'fa-rocket',
  Blog: 'fa-newspaper', Imágenes: 'fa-image', Redes: 'fa-share-nodes', Tienda: 'fa-shirt',
};

const diaDe = (ms: number) => {
  const d = new Date(ms);
  const hoy = new Date();
  const ayer = new Date(Date.now() - 86400000);
  if (d.toDateString() === hoy.toDateString()) return 'Hoy';
  if (d.toDateString() === ayer.toDateString()) return 'Ayer';
  const t = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const RegistroCambios: React.FC = () => {
  const navigate = useNavigate();
  const [cambios, setCambios] = useState<Cambio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [sinDb, setSinDb] = useState(false);
  const [area, setArea] = useState('');
  const [buscar, setBuscar] = useState('');

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const r = await syncFetch(`/api/common?action=registro&limite=500&t=${Date.now()}`);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error || `Error ${r.status}`);
      setSinDb(d.activa === false);
      setCambios(Array.isArray(d.cambios) ? d.cambios : []);
    } catch (e: any) {
      setError(e?.message || 'No se pudo cargar el registro');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const areas = useMemo(() => Array.from(new Set(cambios.map(c => c.area))).sort(), [cambios]);
  const visibles = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return cambios.filter(c => (!area || c.area === area) && (!q || `${c.accion} ${c.detalle} ${c.quien}`.toLowerCase().includes(q)));
  }, [cambios, area, buscar]);

  const porDia = useMemo(() => {
    const grupos: { dia: string; items: Cambio[] }[] = [];
    for (const c of visibles) {
      const dia = diaDe(c.creado);
      const ultimo = grupos[grupos.length - 1];
      if (ultimo?.dia === dia) ultimo.items.push(c); else grupos.push({ dia, items: [c] });
    }
    return grupos;
  }, [visibles]);

  return (
    <div className="min-h-screen bg-[#05070a] text-white p-5 md:p-10">
      <div className="max-w-3xl mx-auto">
        <button onClick={() => navigate('/admin')} className="text-xs text-white/50 hover:text-white mb-6"><i className="fas fa-arrow-left mr-2"></i>Panel</button>
        <div className="flex items-center justify-between gap-4 mb-2">
          <h1 className="text-3xl font-black"><i className="fas fa-history text-[#4a90d9] mr-3"></i>Registro de cambios</h1>
          <button onClick={cargar} className="px-4 py-2 rounded-lg bg-white/10 text-xs font-bold shrink-0"><i className={`fas fa-rotate mr-2 ${cargando ? 'fa-spin' : ''}`}></i>Actualizar</button>
        </div>
        <p className="text-sm text-white/40 mb-8">Lo que se guarda o borra desde el panel, con quién lo hizo y a qué hora. Se guardan los últimos 2,000 cambios.</p>

        {error && <p className="mb-6 text-sm text-red-400">{error}</p>}
        {sinDb && <p className="mb-6 text-sm text-amber-300">El registro necesita la base de datos (Neon) conectada en Vercel.</p>}

        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="flex-1 flex items-center rounded-xl border border-white/10 bg-white/5 focus-within:border-[#4a90d9]">
            <i className="fas fa-magnifying-glass ml-4 text-xs text-white/30"></i>
            <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar (canción, acción…)" className="flex-1 bg-transparent px-3 py-3 text-sm outline-none placeholder:text-white/25" />
          </div>
          <select value={area} onChange={e => setArea(e.target.value)} className="rounded-xl border border-white/10 bg-[#0f111a] px-4 py-3 text-sm outline-none">
            <option value="">Todas las áreas</option>
            {areas.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>

        {!cargando && !error && visibles.length === 0 && (
          <p className="text-sm text-white/40">{cambios.length === 0 ? 'Todavía no hay cambios anotados. Aparecerán aquí la próxima vez que guardes algo en el panel.' : 'Nada coincide con la búsqueda.'}</p>
        )}

        <div className="space-y-8">
          {porDia.map(g => (
            <section key={g.dia}>
              <h2 className="text-xs font-black uppercase tracking-[0.3em] text-white/30 mb-3">{g.dia}</h2>
              <ol className="relative border-l border-white/10 ml-4 space-y-2">
                {g.items.map(c => (
                  <li key={c.id} className="ml-6">
                    <span className="absolute -left-4 mt-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#0f111a] text-[#4a90d9]">
                      <i className={`fas ${ICONOS[c.area] || 'fa-circle-dot'} text-[11px]`}></i>
                    </span>
                    <div className="rounded-xl border border-white/5 bg-[#0f111a] px-4 py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-bold">{c.accion}</p>
                        <time className="shrink-0 text-[11px] text-white/40">{new Date(c.creado).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}</time>
                      </div>
                      {c.detalle && <p className="text-xs text-white/60 mt-0.5 break-words">{c.detalle}</p>}
                      <p className="text-[10px] uppercase tracking-widest text-white/25 mt-1">{c.area} · {c.quien || 'panel'}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RegistroCambios;
