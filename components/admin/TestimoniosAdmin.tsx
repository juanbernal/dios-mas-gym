import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncFetch } from '../../services/adminSync';
import { timeAgo } from '../../services/oracionService';

interface Testimonio { id: string; name: string; location: string; text: string; createdAt: number; status: 'pendiente' | 'aprobado' }

// Moderacion de testimonios: llegan pendientes desde /testimonios y se publican al aprobarlos
const TestimoniosAdmin: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<Testimonio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await syncFetch(`/api/testimonios?all=1&t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Respuesta inesperada');
      if (data.length && !data[0].status) throw new Error('La base de datos no está conectada: los testimonios siguen en la hoja de Google.');
      setItems(data);
    } catch (e: any) {
      setError(e?.message || 'No se pudo cargar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const act = async (id: string, op: 'aprobar' | 'borrar') => {
    if (op === 'borrar' && !confirm('¿Borrar este testimonio?')) return;
    setBusy(id);
    try {
      const res = await syncFetch('/api/testimonios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op, id }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || `Error ${res.status}`);
      setItems(prev => op === 'borrar' ? prev.filter(t => t.id !== id) : prev.map(t => t.id === id ? { ...t, status: 'aprobado' } : t));
    } catch (e: any) {
      alert(e?.message || 'No se pudo');
    } finally {
      setBusy(null);
    }
  };

  const pendientes = items.filter(t => t.status === 'pendiente');
  const publicados = items.filter(t => t.status === 'aprobado');

  const Row = ({ t }: { t: Testimonio }) => (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-sm text-white/85 whitespace-pre-wrap">{t.text}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-white/50"><b className="text-white">{t.name}</b>{t.location && <> · {t.location}</>}{t.createdAt > 100000 && <> · {timeAgo(t.createdAt)}</>}</span>
        <div className="flex gap-2">
          {t.status === 'pendiente' && (
            <button disabled={busy === t.id} onClick={() => act(t.id, 'aprobar')} className="px-4 py-2 rounded-lg bg-emerald-500 text-black text-xs font-black disabled:opacity-50">
              <i className="fas fa-check mr-1.5"></i>Publicar
            </button>
          )}
          <button disabled={busy === t.id} onClick={() => act(t.id, 'borrar')} className="px-4 py-2 rounded-lg bg-red-500/15 text-red-400 border border-red-500/40 text-xs font-black disabled:opacity-50">
            <i className="fas fa-trash mr-1.5"></i>Borrar
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#05070a] text-white p-5 md:p-10">
      <div className="max-w-3xl mx-auto">
        <button onClick={() => navigate('/admin')} className="text-xs text-white/50 hover:text-white mb-6"><i className="fas fa-arrow-left mr-2"></i>Panel</button>
        <div className="flex items-center justify-between gap-4 mb-8">
          <h1 className="text-3xl font-black"><i className="fas fa-star text-[#c5a059] mr-3"></i>Testimonios</h1>
          <button onClick={load} className="px-4 py-2 rounded-lg bg-white/10 text-xs font-bold"><i className={`fas fa-rotate mr-2 ${loading ? 'fa-spin' : ''}`}></i>Actualizar</button>
        </div>
        {error && <p className="mb-6 text-sm text-red-400">{error}</p>}

        <h2 className="text-xs font-black uppercase tracking-[0.3em] text-amber-400 mb-3">Pendientes ({pendientes.length})</h2>
        <div className="flex flex-col gap-3 mb-10">
          {pendientes.length === 0 ? <p className="text-sm text-white/40">No hay testimonios por revisar.</p> : pendientes.map(t => <Row key={t.id} t={t} />)}
        </div>

        <h2 className="text-xs font-black uppercase tracking-[0.3em] text-emerald-400 mb-3">Publicados ({publicados.length})</h2>
        <div className="flex flex-col gap-3">
          {publicados.length === 0 ? <p className="text-sm text-white/40">Todavía no hay testimonios publicados.</p> : publicados.map(t => <Row key={t.id} t={t} />)}
        </div>
      </div>
    </div>
  );
};

export default TestimoniosAdmin;
