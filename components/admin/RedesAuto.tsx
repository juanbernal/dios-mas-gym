import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncFetch } from '../../services/adminSync';

// Redes en Automático: interruptor, vista previa e historial de lo que se publica solo en
// Instagram, Facebook y TikTok por medio de Buffer. Lo que publica vive en api/_redesAuto.ts y lo dispara el cron diario.

type Red = 'ig' | 'fb' | 'tt';
interface Cuenta { clave: boolean; connected: boolean; error?: string; redes: Red[]; elegidos: Record<Red, string>; canales: { id: string; red: Red; nombre: string; problema: string }[] }
interface Propuesta { clave: string; id: string; titulo: string; artista: string; caption: string; imagen: string }
interface Publicacion extends Propuesta { tipo: 'estreno' | 'dia' | 'versiculo'; en: number; estado: 'publicando' | 'listo' | 'parcial' | 'fallo'; resultados: Partial<Record<Red, { ok: boolean; url?: string; error?: string; pendiente?: boolean }>> }
interface Estado { activo: boolean; cuenta: Cuenta; historial: Publicacion[] }

const REDES: { id: Red; nombre: string; icono: string }[] = [
  { id: 'ig', nombre: 'Instagram', icono: 'fab fa-instagram' },
  { id: 'fb', nombre: 'Facebook', icono: 'fab fa-facebook-f' },
  { id: 'tt', nombre: 'TikTok', icono: 'fab fa-tiktok' },
];
const BOTON = 'rounded-xl bg-[#2c4bff] px-5 py-3 text-sm font-bold disabled:opacity-40';
const CAMPO = 'mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#6fa8ff]';

const Enlace: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="font-bold text-[#6fa8ff] underline">{children}</a>
);

const Pasos: React.FC = () => (
  <ol className="mt-4 list-decimal space-y-4 pl-5 text-sm text-white/80">
    <li>Entra a <Enlace href="https://publish.buffer.com/settings/channels">tus cuentas en Buffer</Enlace> y conecta tu Instagram, tu Facebook y tu TikTok. El plan gratis permite 3 cuentas en total. Tu Instagram tiene que ser cuenta <b>profesional</b>.</li>
    <li>Abre <Enlace href="https://publish.buffer.com/settings/api">la sección API de Buffer</Enlace>, entra a “Personal Access” y toca <b>New Key</b>.</li>
    <li>Ponle un nombre, por ejemplo “Diosmasgym”. Deja marcados todos los permisos y elige que dure <b>1 año</b>.</li>
    <li>Toca <b>Generate API Key</b>, luego <b>Copy key</b>, y pégala aquí abajo.</li>
  </ol>
);

const RedesAuto: React.FC = () => {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState('');
  const [proxima, setProxima] = useState<Propuesta | null | undefined>(undefined);
  const [dias, setDias] = useState(0); // 0 = la que sigue; lo demas son ejemplos
  const [clave, setClave] = useState('');
  const [verPasos, setVerPasos] = useState(false);

  const pedir = async (body?: Record<string, string>, ver = '') => {
    const r = await syncFetch(`/api/common?action=redes-auto${ver}`, body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d?.error || `Error ${r.status}`);
    return d;
  };
  const hacer = async (clave: string, tarea: () => Promise<void>) => {
    setOcupado(clave); setError(''); setAviso('');
    try { await tarea(); } catch (e: any) { setError(e?.message || 'Algo falló'); } finally { setOcupado(''); }
  };
  const cargarProxima = () => pedir(undefined, '&ver=proximas').then(d => setProxima(d.proxima || null)).catch(() => setProxima(null));
  const verOtro = async () => { const n = dias >= 7 ? 0 : dias + 1; setProxima((await pedir(undefined, n ? `&ver=muestra&dias=${n + 1}` : '&ver=proximas')).proxima || null); setDias(n); };
  const cargar = () => hacer('cargar', async () => setEstado(await pedir()));
  useEffect(() => { cargarProxima(); cargar(); }, []);

  const guardarClave = (e: React.FormEvent) => {
    e.preventDefault();
    hacer('clave', async () => {
      const d: Estado = await pedir({ op: 'clave', clave });
      setEstado(d); setClave(''); setVerPasos(false);
      if (d.cuenta.connected) setAviso('Listo, Buffer quedó conectado.');
    });
  };
  const desconectar = () => {
    if (window.confirm('¿Desconectar Buffer? Ya no se publicará nada.')) hacer('desvincular', async () => setEstado(await pedir({ op: 'desvincular' })));
  };
  const cambiar = () => hacer('activo', async () => setEstado(await pedir({ op: estado?.activo ? 'desactivar' : 'activar' })));
  const mandar = (clave: string, body: Record<string, string>) => hacer(clave, async () => {
    const p: Publicacion = (await pedir(body)).publicacion;
    setEstado(await pedir());
    setDias(0);
    cargarProxima();
    const fallas = REDES.filter(r => p.resultados[r.id]?.ok === false).map(r => r.nombre);
    const buenas = REDES.filter(r => p.resultados[r.id]?.ok);
    if (fallas.length) setError(`No se publicó en ${fallas.join(' ni en ')}. Abajo está el motivo.`);
    else if (buenas.some(r => p.resultados[r.id]?.pendiente)) setAviso(`“${p.titulo}” va en camino. Recarga en unos minutos para ver si ya salió.`);
    else setAviso(`“${p.titulo}” ya está en ${buenas.map(r => r.nombre).join(', ')}.`);
  });
  const publicarYa = (p: Propuesta) => {
    if (window.confirm(`¿Publicar ahora “${p.titulo}” en ${REDES.filter(r => c?.redes.includes(r.id)).map(r => r.nombre).join(', ')}?\n\nQueda visible para todos.`)) mandar(p.clave, { op: 'publicar', id: p.id });
  };

  const c = estado?.cuenta;
  const hayCuenta = !!c?.connected;
  const pideClave = !!c && (!c.clave || verPasos || (!!c.error && /clave/.test(c.error)));

  return (
    <div className="min-h-screen bg-[#05070a] text-white p-5 md:p-10">
      <div className="max-w-3xl mx-auto">
        <button onClick={() => navigate('/admin')} className="text-xs text-white/50 hover:text-white mb-6"><i className="fas fa-arrow-left mr-2"></i>Panel</button>
        <h1 className="text-3xl font-black mb-2"><i className="fas fa-robot text-[#E1306C] mr-3"></i>Redes en automático</h1>
        <p className="text-sm text-white/60 mb-8">Cada estreno se publica solo en las redes que elijas. Los días sin estreno sale un día una canción de tu catálogo y al siguiente un versículo de Munición de Fe.</p>

        {error && <p role="alert" className="mb-6 text-sm text-red-400">{error}</p>}
        {aviso && <p role="status" className="mb-6 text-sm text-green-400">{aviso}</p>}
        {!estado && ocupado && <p className="text-sm text-white/50"><i className="fas fa-spinner fa-spin mr-2"></i>Cargando…</p>}
        {!estado && !ocupado && <button onClick={cargar} className="px-4 py-2 rounded-lg bg-white/10 text-xs font-bold">Volver a intentar</button>}

        {estado && c && (
          <>
            <section className="flex items-center justify-between gap-5 rounded-2xl border border-white/10 bg-[#0f111a] p-5 mb-10">
              <div>
                <h2 className="font-bold">{estado.activo ? 'Encendido' : 'Apagado'}</h2>
                <p className="text-sm text-white/60 mt-1">
                  {!hayCuenta && !estado.activo ? 'Conecta y elige al menos una red para poder encenderlo.'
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

            <section className="rounded-2xl border border-white/10 bg-[#0f111a] p-5 mb-10">
              <h2 className="text-lg font-black">Tus redes</h2>
              {c.error && <p className="mt-1 text-sm break-words text-red-400">{c.error}</p>}
              {!c.clave && <p className="mt-1 text-sm text-white/60">Se publica por Buffer, que es gratis. Estos pasos se hacen una sola vez.</p>}

              {c.clave && !c.error && (
                <ul className="mt-3 space-y-3">
                  {REDES.map(r => {
                    const suyos = c.canales.filter(x => x.red === r.id);
                    const actual = suyos.find(x => x.id === c.elegidos[r.id]);
                    return (
                      <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="w-28 shrink-0 font-bold"><i className={`${r.icono} mr-2`}></i>{r.nombre}</span>
                        {suyos.length > 0 ? (
                          <select aria-label={`Cuenta de ${r.nombre}`} value={actual?.id || ''} disabled={!!ocupado} onChange={e => { const cuenta = e.target.value; hacer('cuenta', async () => setEstado(await pedir({ op: 'cuenta', red: r.id, cuenta }))); }}
                            className="min-w-0 rounded-xl border border-white/15 bg-[#0f111a] px-3 py-2 text-sm">
                            <option value="">No publicar aquí</option>
                            {suyos.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                          </select>
                        ) : <span className="min-w-0 text-amber-300">Falta conectarla en Buffer</span>}
                        {actual?.problema && <span className="text-amber-300">{actual.problema}</span>}
                      </li>
                    );
                  })}
                </ul>
              )}
              {c.clave && !pideClave && (
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
                  <Enlace href="https://publish.buffer.com/settings/channels">Abrir mis cuentas en Buffer</Enlace>
                  <button onClick={cargar} disabled={!!ocupado} className="underline text-white/60 disabled:opacity-40">{ocupado === 'cargar' ? 'Revisando…' : 'Revisar otra vez'}</button>
                  <button onClick={() => setVerPasos(true)} disabled={!!ocupado} className="underline text-white/60 disabled:opacity-40">Cambiar la clave</button>
                  <button onClick={desconectar} disabled={!!ocupado} className="underline text-white/60 disabled:opacity-40">Desconectar</button>
                </div>
              )}

              {pideClave && (
                <>
                  <Pasos />
                  <form onSubmit={guardarClave} className="mt-6 space-y-4">
                    <label className="block text-sm font-bold">Clave de Buffer
                      <input value={clave} onChange={e => setClave(e.target.value)} name="clave-buffer" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} required
                        // No es type="password": Chrome lo rellenaba con la contraseña del panel
                        className={CAMPO} style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties} />
                    </label>
                    <p className="text-xs text-white/60">Se guarda cifrada. No la mandes por chat ni la compartas.</p>
                    <div className="flex items-center gap-5">
                      <button type="submit" disabled={!!ocupado} className={BOTON}>{ocupado === 'clave' ? 'Revisando…' : 'Conectar'}</button>
                      {verPasos && <button type="button" onClick={() => setVerPasos(false)} className="text-sm underline text-white/60">Cancelar</button>}
                    </div>
                  </form>
                </>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#0f111a] p-5 mb-10">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-lg font-black">{dias ? 'Ejemplo de otro día' : 'Próxima publicación del día'}</h2>
                <button onClick={() => hacer('muestra', verOtro)} disabled={!!ocupado} className="text-sm underline text-white/60 disabled:opacity-40">{ocupado === 'muestra' ? 'Cargando…' : 'Ver otro ejemplo'}</button>
              </div>
              {proxima ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <img src={proxima.imagen} alt={`Publicación de ${proxima.titulo}`} className="w-full aspect-[4/5] rounded-xl bg-white/5 object-cover" />
                  <div className="min-w-0">
                    <p className="max-h-96 overflow-y-auto whitespace-pre-line break-words text-sm text-white/80">{proxima.caption}</p>
                    {hayCuenta && !dias && (
                      <button onClick={() => publicarYa(proxima)} disabled={!!ocupado} className="mt-5 w-full rounded-xl bg-[#E1306C] py-3 text-sm font-bold disabled:opacity-40">
                        {ocupado === proxima.clave ? 'Publicando…' : 'Publicar ahora'}
                      </button>
                    )}
                  </div>
                </div>
              ) : <p className="text-sm text-white/60">{proxima === undefined ? 'Cargando…' : 'No se pudo cargar. Recarga la página.'}</p>}
            </section>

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
                      if (!res) return null;
                      if (res.ok && res.url) return <a key={r.id} href={res.url} target="_blank" rel="noopener noreferrer" className="text-green-400 underline"><i className={`${r.icono} mr-1`}></i>Ver en {r.nombre}</a>;
                      if (res.ok) return <span key={r.id} className={res.pendiente ? 'text-amber-300' : 'text-green-400'}><i className={`${r.icono} mr-1`}></i>{res.pendiente ? `Saliendo en ${r.nombre}` : `Publicado en ${r.nombre}`}</span>;
                      return <span key={r.id} className="min-w-0 text-red-400 break-words"><i className={`${r.icono} mr-1`}></i>{res.error || 'No se publicó'}</span>;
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
