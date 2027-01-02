import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncFetch } from '../../services/adminSync';

// Redes en Automático: interruptor, vista previa e historial de lo que se publica solo en
// Instagram y Facebook. Lo que publica vive en api/_redesAuto.ts y lo dispara el cron diario.

type Cuenta = 'diosmasgym' | 'juan614';
type Red = 'ig' | 'fb';
interface Conexion { connected: boolean; pageName?: string; igUser?: string; igId?: string; error?: string }
interface Propuesta { clave: string; cuenta: Cuenta; id: string; titulo: string; artista: string; caption: string; imagen: string }
interface Publicacion extends Propuesta { tipo: 'estreno' | 'dia'; en: number; estado: 'publicando' | 'listo' | 'parcial' | 'fallo'; resultados: Partial<Record<Red, { ok: boolean; url?: string; error?: string }>> }
interface Estado { activo: boolean; cuentas: Record<Cuenta, Conexion>; proximas: Partial<Record<Cuenta, Propuesta>>; historial: Publicacion[] }

const CUENTAS: { id: Cuenta; nombre: string }[] = [{ id: 'diosmasgym', nombre: 'Diosmasgym' }, { id: 'juan614', nombre: 'Juan 614' }];
const REDES: { id: Red; nombre: string; icono: string }[] = [
  { id: 'ig', nombre: 'Instagram', icono: 'fab fa-instagram' },
  { id: 'fb', nombre: 'Facebook', icono: 'fab fa-facebook-f' },
];

const RedesAuto: React.FC = () => {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState('');

  const pedir = async (body?: Record<string, string>) => {
    const r = await syncFetch('/api/common?action=redes-auto', body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d?.error || `Error ${r.status}`);
    return d;
  };
  const hacer = async (clave: string, tarea: () => Promise<void>) => {
    setOcupado(clave); setError(''); setAviso('');
    try { await tarea(); } catch (e: any) { setError(e?.message || 'Algo falló'); } finally { setOcupado(''); }
  };
  const cargar = () => hacer('cargar', async () => setEstado(await pedir()));
  useEffect(() => { cargar(); }, []);

  const cambiar = () => hacer('activo', async () => setEstado(await pedir({ op: estado?.activo ? 'desactivar' : 'activar' })));
  const mandar = (clave: string, body: Record<string, string>) => hacer(clave, async () => {
    const p: Publicacion = (await pedir(body)).publicacion;
    setEstado(await pedir());
    const fallas = REDES.filter(r => !p.resultados[r.id]?.ok).map(r => r.nombre);
    if (fallas.length) setError(`No se publicó en ${fallas.join(' ni en ')}. Abajo está el motivo.`);
    else setAviso(`“${p.titulo}” ya está en Instagram y Facebook.`);
  });
  const publicarYa = (p: Propuesta) => {
    if (window.confirm(`¿Publicar ahora “${p.titulo}” en Instagram y Facebook de ${p.artista}?\n\nQueda visible para todos.`)) mandar(p.clave, { op: 'publicar', cuenta: p.cuenta, id: p.id });
  };

  const hayCuenta = !!estado && CUENTAS.some(c => estado.cuentas[c.id]?.connected);

  return (
    <div className="min-h-screen bg-[#05070a] text-white p-5 md:p-10">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate('/admin')} className="text-xs text-white/50 hover:text-white mb-6"><i className="fas fa-arrow-left mr-2"></i>Panel</button>
        <h1 className="text-3xl font-black mb-2"><i className="fas fa-robot text-[#E1306C] mr-3"></i>Redes en automático</h1>
        <p className="text-sm text-white/60 mb-8">Cada estreno se publica solo en Instagram y Facebook. Los días sin estreno sale una canción de tu catálogo.</p>

        {error && <p role="alert" className="mb-6 text-sm text-red-400">{error}</p>}
        {aviso && <p role="status" className="mb-6 text-sm text-green-400">{aviso}</p>}
        {!estado && ocupado && <p className="text-sm text-white/50"><i className="fas fa-spinner fa-spin mr-2"></i>Cargando…</p>}
        {!estado && !ocupado && <button onClick={cargar} className="px-4 py-2 rounded-lg bg-white/10 text-xs font-bold">Volver a intentar</button>}

        {estado && (
          <>
            <section className="flex items-center justify-between gap-5 rounded-2xl border border-white/10 bg-[#0f111a] p-5 mb-10">
              <div>
                <h2 className="font-bold">{estado.activo ? 'Encendido' : 'Apagado'}</h2>
                <p className="text-sm text-white/60 mt-1">
                  {!hayCuenta && !estado.activo ? 'Vincula una cuenta para poder encenderlo.'
                    : estado.activo ? 'Publica entre 9 y 10 AM. Si sale un estreno en la tarde, entre 6 y 7 PM.'
                    : 'No se publica nada hasta que lo enciendas.'}
                </p>
              </div>
              <button role="switch" aria-checked={estado.activo} aria-label="Publicación automática" onClick={cambiar}
                disabled={!!ocupado || (!hayCuenta && !estado.activo)}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-40 ${estado.activo ? 'bg-green-500' : 'bg-white/20'}`}>
                <span className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white transition-transform ${estado.activo ? 'translate-x-6' : ''}`}></span>
              </button>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
              {CUENTAS.map(({ id, nombre }) => {
                const c = estado.cuentas[id];
                const p = estado.proximas[id];
                return (
                  <section key={id} className="min-w-0 rounded-2xl border border-white/10 bg-[#0f111a] p-5">
                    <h2 className="text-lg font-black">{nombre}</h2>
                    <p className={`text-sm mt-1 mb-4 break-words ${c.connected ? 'text-green-400' : c.error ? 'text-red-400' : 'text-white/50'}`}>
                      {c.connected ? `Facebook: ${c.pageName} · ${c.igId ? `Instagram: @${c.igUser}` : 'falta ligar el Instagram a la página'}`
                        : c.error ? `La conexión falló: ${c.error}` : 'Sin vincular'}
                    </p>
                    {p ? (
                      <>
                        <h3 className="text-sm font-bold mb-3">Próxima canción del día</h3>
                        <img src={p.imagen} alt={`Publicación de ${p.titulo}`} className="w-full aspect-[4/5] rounded-xl bg-white/5 object-cover" />
                        <p className="whitespace-pre-line break-words text-sm text-white/80 mt-4">{p.caption}</p>
                        {c.connected && (
                          <button onClick={() => publicarYa(p)} disabled={!!ocupado} className="mt-4 w-full rounded-xl bg-[#E1306C] py-3 text-sm font-bold disabled:opacity-40">
                            {ocupado === p.clave ? 'Publicando…' : 'Publicar ahora'}
                          </button>
                        )}
                      </>
                    ) : <p className="text-sm text-white/50">No hay una canción disponible para mostrar.</p>}
                  </section>
                );
              })}
            </div>

            <h2 className="text-lg font-black mb-3">Ya publicado</h2>
            {estado.historial.length === 0 && <p className="text-sm text-white/50">Todavía nada.</p>}
            <ul className="space-y-2">
              {estado.historial.map(h => (
                <li key={h.clave} className="rounded-xl border border-white/5 bg-[#0f111a] px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-bold break-words">{h.titulo} <span className="font-normal text-white/50">· {h.artista}{h.tipo === 'estreno' ? ' · Estreno' : ''}</span></p>
                    <time className="shrink-0 text-xs text-white/50">{new Date(h.en).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}</time>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs">
                    {h.estado === 'publicando' && <span className="text-amber-300">Sin confirmar: revisa tus redes</span>}
                    {h.estado !== 'publicando' && REDES.map(r => {
                      const res = h.resultados[r.id];
                      return res?.ok
                        ? <a key={r.id} href={res.url} target="_blank" rel="noopener noreferrer" className="text-green-400 underline"><i className={`${r.icono} mr-1`}></i>Ver en {r.nombre}</a>
                        : <span key={r.id} className="text-red-400 break-words"><i className={`${r.icono} mr-1`}></i>{res?.error || 'No se publicó'}</span>;
                    })}
                    {(h.estado === 'parcial' || h.estado === 'fallo') && (
                      <button onClick={() => mandar(h.clave, { op: 'reintentar', clave: h.clave })} disabled={!!ocupado} className="font-bold underline disabled:opacity-40">
                        {ocupado === h.clave ? 'Publicando…' : 'Reintentar'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

export default RedesAuto;
