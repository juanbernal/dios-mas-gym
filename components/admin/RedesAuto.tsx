import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncFetch } from '../../services/adminSync';

// Redes en Automático: interruptor, vista previa e historial de lo que se publica solo en
// Instagram y Facebook. Lo que publica vive en api/_redesAuto.ts y lo dispara el cron diario.

type Red = 'ig' | 'fb';
interface Conexion { connected: boolean; pageName?: string; igUser?: string; igId?: string; error?: string }
interface Propuesta { clave: string; id: string; titulo: string; artista: string; caption: string; imagen: string }
interface Publicacion extends Propuesta { tipo: 'estreno' | 'dia'; en: number; estado: 'publicando' | 'listo' | 'parcial' | 'fallo'; resultados: Partial<Record<Red, { ok: boolean; url?: string; error?: string }>> }
interface Vinculo { app: string; regreso: string; elegida: string; paginas: { id: string; nombre: string; ig: string }[] }
interface Estado { activo: boolean; cuenta: Conexion; vinculo: Vinculo; historial: Publicacion[] }

const REDES: { id: Red; nombre: string; icono: string }[] = [
  { id: 'ig', nombre: 'Instagram', icono: 'fab fa-instagram' },
  { id: 'fb', nombre: 'Facebook', icono: 'fab fa-facebook-f' },
];
const PRIVACIDAD = 'https://www.diosmasgym.com/privacidad';
const BOTON = 'rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold disabled:opacity-40';
const CAMPO = 'mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#1877F2]';

const Copiar: React.FC<{ texto: string }> = ({ texto }) => {
  const [ok, setOk] = useState(false);
  return (
    <span className="mt-2 flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2">
      <code className="min-w-0 flex-1 break-all text-xs text-white/80">{texto}</code>
      <button type="button" onClick={() => navigator.clipboard?.writeText(texto).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); })} className="shrink-0 px-2 py-2 text-xs font-bold text-[#6fa8ff]">{ok ? 'Copiado' : 'Copiar'}</button>
    </span>
  );
};

const Enlace: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="font-bold text-[#6fa8ff] underline">{children}</a>
);

// Meta pide una app propia para publicar. Se crea una sola vez.
const Pasos: React.FC<{ regreso: string }> = ({ regreso }) => (
  <ol className="mt-4 list-decimal space-y-5 pl-5 text-sm text-white/80">
    <li>En Instagram, pon tu cuenta como <b>profesional</b> y lígala a tu página de Facebook.</li>
    <li>
      Abre <Enlace href="https://developers.facebook.com/apps/creation/">Crear app en Meta</Enlace> y ponle un nombre, por ejemplo “Diosmasgym publica”. En los casos de uso marca estos dos:
      <span className="mt-2 block text-white/60">• Administrar mensajes y contenido en Instagram<br />• Administrar todo en tu página</span>
      <span className="mt-2 block">En “Negocio” elige que todavía no quieres conectar uno.</span>
    </li>
    <li>
      Entra a personalizar el caso de <b>Instagram</b>, abre “Configuración de la API con inicio de sesión con Facebook” y toca “Agregar todos los permisos requeridos”.
    </li>
    <li>Entra a personalizar el caso de la <b>página</b> y agrega estos permisos: <Copiar texto="pages_manage_posts" /><Copiar texto="pages_read_engagement" /></li>
    <li>En “Inicio de sesión con Facebook para empresas”, abre Configuración y pega esta dirección en “URI de redireccionamiento de OAuth válidos”: <Copiar texto={regreso} /></li>
    <li>
      En Configuración de la app, Básica, pega la política de privacidad y la dirección para borrar datos. Como ícono usa <Enlace href="/app-512.png">este</Enlace>.
      <Copiar texto={PRIVACIDAD} /><Copiar texto={`${PRIVACIDAD}#borrar-datos`} />
    </li>
    <li>Toca <b>Publicar</b> en el menú de la app. Si no la publicas, tus posts de Facebook solo los ves tú.</li>
    <li>En esa misma pantalla Básica, copia el identificador y la clave secreta de la app y pégalos aquí abajo.</li>
  </ol>
);

let regresoProcesado = false; // el codigo de Facebook sirve una sola vez

const RedesAuto: React.FC = () => {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState('');
  const [proxima, setProxima] = useState<Propuesta | null | undefined>(undefined);
  const [appId, setAppId] = useState('');
  const [secreto, setSecreto] = useState('');
  const [editarApp, setEditarApp] = useState(false);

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
  const cargar = () => hacer('cargar', async () => setEstado(await pedir()));
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const code = q.get('code');
    const fallo = q.get('error');
    if (code || fallo) window.history.replaceState(window.history.state, '', '/admin/redes');
    cargarProxima();
    if (code && !regresoProcesado) {
      regresoProcesado = true;
      hacer('conectar', async () => {
        try { setEstado(await pedir({ op: 'terminar', code, state: q.get('state') || '' })); setAviso('Listo, Facebook quedó conectado.'); }
        catch (e) { setEstado(await pedir()); throw e; }
      });
    } else {
      cargar().then(() => { if (fallo) setError('Cancelaste la conexión en Facebook. Puedes intentarlo otra vez.'); });
    }
  }, []);

  const guardarApp = (e: React.FormEvent) => {
    e.preventDefault();
    hacer('app', async () => { setEstado(await pedir({ op: 'app', appId, secreto })); setSecreto(''); setEditarApp(false); setAviso('Datos guardados. Ahora conecta con Facebook.'); });
  };
  const conectar = () => hacer('conectar', async () => { window.location.href = (await pedir({ op: 'conectar' })).url; });
  const desconectar = () => {
    if (window.confirm('¿Desconectar Facebook e Instagram? Ya no se publicará nada.')) hacer('conectar', async () => setEstado(await pedir({ op: 'desvincular' })));
  };
  const cambiar = () => hacer('activo', async () => setEstado(await pedir({ op: estado?.activo ? 'desactivar' : 'activar' })));
  const mandar = (clave: string, body: Record<string, string>) => hacer(clave, async () => {
    const p: Publicacion = (await pedir(body)).publicacion;
    setEstado(await pedir());
    cargarProxima();
    const fallas = REDES.filter(r => !p.resultados[r.id]?.ok).map(r => r.nombre);
    if (fallas.length) setError(`No se publicó en ${fallas.join(' ni en ')}. Abajo está el motivo.`);
    else setAviso(`“${p.titulo}” ya está en Instagram y Facebook.`);
  });
  const publicarYa = (p: Propuesta) => {
    if (window.confirm(`¿Publicar ahora “${p.titulo}” en tu Instagram y Facebook?\n\nQueda visible para todos.`)) mandar(p.clave, { op: 'publicar', id: p.id });
  };

  const c = estado?.cuenta;
  const v = estado?.vinculo;
  const hayCuenta = !!c?.connected;
  const pideApp = !!v && (editarApp || (!v.app && !hayCuenta));

  return (
    <div className="min-h-screen bg-[#05070a] text-white p-5 md:p-10">
      <div className="max-w-3xl mx-auto">
        <button onClick={() => navigate('/admin')} className="text-xs text-white/50 hover:text-white mb-6"><i className="fas fa-arrow-left mr-2"></i>Panel</button>
        <h1 className="text-3xl font-black mb-2"><i className="fas fa-robot text-[#E1306C] mr-3"></i>Redes en automático</h1>
        <p className="text-sm text-white/60 mb-8">Cada estreno se publica solo en Instagram y Facebook. Los días sin estreno sale una canción de tu catálogo, un día de Diosmasgym y otro de Juan 614.</p>

        {error && <p role="alert" className="mb-6 text-sm text-red-400">{error}</p>}
        {aviso && <p role="status" className="mb-6 text-sm text-green-400">{aviso}</p>}
        {!estado && ocupado && <p className="text-sm text-white/50"><i className="fas fa-spinner fa-spin mr-2"></i>Cargando…</p>}
        {!estado && !ocupado && <button onClick={cargar} className="px-4 py-2 rounded-lg bg-white/10 text-xs font-bold">Volver a intentar</button>}

        {estado && c && v && (
          <>
            <section className="flex items-center justify-between gap-5 rounded-2xl border border-white/10 bg-[#0f111a] p-5 mb-10">
              <div>
                <h2 className="font-bold">{estado.activo ? 'Encendido' : 'Apagado'}</h2>
                <p className="text-sm text-white/60 mt-1">
                  {!hayCuenta && !estado.activo ? 'Conecta tu cuenta para poder encenderlo.'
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
              <h2 className="text-lg font-black">Tu cuenta</h2>
              <p className={`text-sm mt-1 break-words ${hayCuenta ? 'text-green-400' : c.error ? 'text-red-400' : 'text-white/60'}`}>
                {hayCuenta ? `Facebook: ${c.pageName} · ${c.igId ? `Instagram: @${c.igUser}` : 'falta ligar el Instagram a esta página'}`
                  : c.error ? `La conexión falló: ${c.error}`
                  : v.paginas.length ? 'Elige en qué página se publica.'
                  : v.app ? 'Tu app está guardada. Solo falta conectar.' : 'Sin conectar. Los pasos se hacen una sola vez.'}
              </p>

              {pideApp && (
                <>
                  <Pasos regreso={v.regreso} />
                  <form onSubmit={guardarApp} className="mt-6 space-y-4">
                    <label className="block text-sm font-bold">Identificador de la app
                      <input value={appId} onChange={e => setAppId(e.target.value)} inputMode="numeric" autoComplete="off" required className={CAMPO} />
                    </label>
                    <label className="block text-sm font-bold">Clave secreta de la app
                      <input value={secreto} onChange={e => setSecreto(e.target.value)} type="password" autoComplete="off" required className={CAMPO} />
                    </label>
                    <p className="text-xs text-white/60">Se guarda cifrada. No la mandes por chat ni la compartas.</p>
                    <button type="submit" disabled={!!ocupado} className={BOTON}>{ocupado === 'app' ? 'Revisando…' : 'Guardar'}</button>
                  </form>
                </>
              )}

              {v.app && !editarApp && (
                <>
                  {v.paginas.length > 0 && (
                    <label className="mt-4 block text-sm font-bold">Página donde se publica
                      <select value={v.elegida} disabled={!!ocupado} onChange={e => { const pagina = e.target.value; hacer('pagina', async () => setEstado(await pedir({ op: 'pagina', pagina }))); }} className={`${CAMPO} bg-[#0f111a]`}>
                        {!v.elegida && <option value="">Elige una página</option>}
                        {v.paginas.map(p => <option key={p.id} value={p.id}>{p.nombre}{p.ig ? ` · @${p.ig}` : ' · sin Instagram'}</option>)}
                      </select>
                    </label>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <button onClick={conectar} disabled={!!ocupado} className={v.paginas.length ? 'text-sm font-bold underline disabled:opacity-40' : BOTON}>
                      {ocupado === 'conectar' ? 'Conectando…' : v.paginas.length ? 'Volver a conectar' : 'Conectar con Facebook'}
                    </button>
                    {v.paginas.length > 0 && <button onClick={desconectar} disabled={!!ocupado} className="text-sm underline text-white/60 disabled:opacity-40">Desconectar</button>}
                    <button onClick={() => setEditarApp(true)} disabled={!!ocupado} className="text-sm underline text-white/60 disabled:opacity-40">Ver los pasos o cambiar la app</button>
                  </div>
                </>
              )}
              {editarApp && <button onClick={() => setEditarApp(false)} className="mt-4 text-sm underline text-white/60">Cancelar</button>}
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#0f111a] p-5 mb-10">
              <h2 className="text-lg font-black mb-4">Próxima canción del día</h2>
              {proxima ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <img src={proxima.imagen} alt={`Publicación de ${proxima.titulo}`} className="w-full aspect-[4/5] rounded-xl bg-white/5 object-cover" />
                  <div className="min-w-0">
                    <p className="whitespace-pre-line break-words text-sm text-white/80">{proxima.caption}</p>
                    {hayCuenta && (
                      <button onClick={() => publicarYa(proxima)} disabled={!!ocupado} className="mt-5 w-full rounded-xl bg-[#E1306C] py-3 text-sm font-bold disabled:opacity-40">
                        {ocupado === proxima.clave ? 'Publicando…' : 'Publicar ahora'}
                      </button>
                    )}
                  </div>
                </div>
              ) : <p className="text-sm text-white/60">{proxima === undefined ? 'Cargando…' : 'No se pudo cargar la canción. Recarga la página.'}</p>}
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
