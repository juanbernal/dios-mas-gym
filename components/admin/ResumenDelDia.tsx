import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncFetch } from '../../services/adminSync';
import { estadoAvisos, activarAvisos, desactivarAvisos, enviarAvisoDePrueba } from '../../services/adminAvisos';

// Portada del panel: lo que pasó en las últimas 24 horas, de un vistazo.
// Los datos de oraciones, testimonios y pedidos llegan del panel (ya los descarga);
// aquí solo se piden las visitas (Google Analytics) y el último cambio del registro.

const DIA = 24 * 60 * 60 * 1000;

export interface ResumenDatos {
  oraciones: { createdAt?: number }[] | null;
  testimonios: { createdAt?: number }[] | null;
  pedidos: { creado?: number; estado?: string; total?: number }[] | null;
}

const haceCuanto = (ms: number) => {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ayer' : `hace ${d} días`;
};

const fmt = (n: number) => n.toLocaleString('es-MX');

const AvisosToggle: React.FC = () => {
  const [estado, setEstado] = useState<'cargando' | 'activos' | 'inactivos' | 'bloqueados' | 'no-disponible'>('cargando');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [prueba, setPrueba] = useState<'' | 'enviando' | 'enviada'>('');

  useEffect(() => { estadoAvisos().then(setEstado).catch(() => setEstado('inactivos')); }, []);

  const cambiar = async () => {
    setOcupado(true);
    setError('');
    try {
      setEstado(estado === 'activos' ? await desactivarAvisos() : await activarAvisos());
    } catch (e: any) {
      setError(e?.message || 'No se pudo cambiar');
    } finally {
      setOcupado(false);
    }
  };

  const probar = async () => {
    setPrueba('enviando');
    setError('');
    try {
      await enviarAvisoDePrueba();
      setPrueba('enviada');
    } catch (e: any) {
      setPrueba('');
      setError(e?.message || 'No se pudo enviar la prueba');
    }
  };

  const activos = estado === 'activos';
  const texto = {
    cargando: 'Revisando…',
    activos: 'Te llegan avisos de oraciones, testimonios y ventas.',
    inactivos: 'Recibe un aviso cuando llegue una oración, un testimonio o una venta.',
    bloqueados: 'Las notificaciones están bloqueadas en este navegador. Permítelas en los ajustes del sitio.',
    'no-disponible': 'Este navegador no acepta notificaciones. En iPhone, primero instala el panel como app.',
  }[estado];

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/5 bg-black/20 px-4 py-3">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${activos ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/5 text-white/40'}`}>
        <i className="fas fa-bell text-sm"></i>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-white">Avisos en este dispositivo</p>
        <p className="text-[11px] leading-snug text-white/40">{error || (prueba === 'enviada' ? 'Aviso enviado solo a este dispositivo. Debe llegar en unos segundos.' : texto)}</p>
        {activos && (
          <button type="button" onClick={probar} disabled={prueba === 'enviando'} className="mt-1.5 text-[11px] font-bold text-[#f2b33d] underline underline-offset-4 disabled:opacity-50">
            {prueba === 'enviando' ? 'Enviando…' : 'Enviar aviso de prueba'}
          </button>
        )}
      </div>
      {(estado === 'activos' || estado === 'inactivos') && (
        <button
          type="button"
          role="switch"
          aria-checked={activos}
          aria-label="Avisos en este dispositivo"
          onClick={cambiar}
          disabled={ocupado}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${activos ? 'bg-emerald-500' : 'bg-white/15'}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${activos ? 'left-6' : 'left-1'}`} />
        </button>
      )}
    </div>
  );
};

const ResumenDelDia: React.FC<ResumenDatos> = ({ oraciones, testimonios, pedidos }) => {
  const navigate = useNavigate();
  const [visitas, setVisitas] = useState<{ ayer: { visitantes: number; vistas: number }; hoy: { visitantes: number; vistas: number } } | null | 'error'>(null);
  const [ultimoCambio, setUltimoCambio] = useState<{ creado: number; accion: string; detalle: string } | null | 'sin-db'>(null);

  useEffect(() => {
    syncFetch('/api/analytics?action=resumen')
      .then(r => r.ok ? r.json() : null)
      .then(d => setVisitas(d?.status === 'ok' ? d : 'error'))
      .catch(() => setVisitas('error'));
    syncFetch('/api/common?action=registro&limite=1')
      .then(r => r.ok ? r.json() : null)
      .then(d => setUltimoCambio(d?.activa === false ? 'sin-db' : (d?.cambios?.[0] || null)))
      .catch(() => setUltimoCambio(null));
  }, []);

  const desde = Date.now() - DIA;
  const nuevas = (lista: { createdAt?: number }[] | null) => lista ? lista.filter(x => (x.createdAt || 0) >= desde).length : null;
  const ventas = pedidos ? pedidos.filter(p => (p.creado || 0) >= desde && p.estado && !['pendiente_pago', 'cancelado'].includes(p.estado)) : null;
  const totalVentas = ventas ? ventas.reduce((s, p) => s + (Number(p.total) || 0), 0) : 0;

  const visitasHoy = visitas && visitas !== 'error' ? visitas.hoy : null;
  const visitasAyer = visitas && visitas !== 'error' ? visitas.ayer : null;

  const tarjetas: { icon: string; color: string; valor: string; label: string; sub?: string; ruta?: string }[] = [
    {
      icon: 'fa-users', color: '#4a90d9',
      valor: visitas === null ? '…' : visitasAyer ? fmt(visitasAyer.visitantes) : '—',
      label: 'Visitantes ayer',
      sub: visitasHoy ? `${fmt(visitasHoy.visitantes)} hoy hasta ahora` : visitas === 'error' ? 'Sin datos de Analytics' : undefined,
      ruta: '/admin/analytics',
    },
    {
      icon: 'fa-shirt', color: '#009ee3',
      valor: ventas === null ? '…' : fmt(ventas.length),
      label: ventas?.length === 1 ? 'Venta nueva' : 'Ventas nuevas',
      sub: ventas && ventas.length > 0 ? `$${fmt(Math.round(totalVentas))} MXN` : undefined,
      ruta: '/admin/tienda',
    },
    { icon: 'fa-hands-praying', color: '#7eb8f7', valor: nuevas(oraciones) === null ? '…' : fmt(nuevas(oraciones)!), label: nuevas(oraciones) === 1 ? 'Oración nueva' : 'Oraciones nuevas', ruta: '/admin/oraciones' },
    { icon: 'fa-star', color: '#c5a059', valor: nuevas(testimonios) === null ? '…' : fmt(nuevas(testimonios)!), label: nuevas(testimonios) === 1 ? 'Testimonio nuevo' : 'Testimonios nuevos', ruta: '/admin/testimonios' },
  ];

  return (
    <div className="mb-12 rounded-[2rem] border border-white/5 bg-[#0f111a] p-5 md:p-7">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[9px] font-black uppercase tracking-[0.4em] text-white/30">Resumen · últimas 24 horas</p>
        <p className="text-[11px] text-white/30 first-letter:uppercase">
          {new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tarjetas.map(t => (
          <button
            key={t.label}
            type="button"
            onClick={() => t.ruta && navigate(t.ruta)}
            className="group rounded-2xl border border-white/5 bg-black/20 p-4 text-left transition-colors hover:border-white/15"
          >
            <i className={`fas ${t.icon} mb-3 text-sm`} style={{ color: t.color }}></i>
            <p className="font-serif text-3xl leading-none text-white">{t.valor}</p>
            <p className="mt-2 text-[10px] font-black uppercase tracking-widest text-white/50">{t.label}</p>
            {t.sub && <p className="mt-1 text-[11px] text-white/30">{t.sub}</p>}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <button
          type="button"
          onClick={() => navigate('/admin/registro')}
          className="flex items-center gap-4 rounded-2xl border border-white/5 bg-black/20 px-4 py-3 text-left transition-colors hover:border-white/15"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5 text-white/40">
            <i className="fas fa-history text-sm"></i>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white">Último cambio</p>
            <p className="truncate text-[11px] text-white/40">
              {ultimoCambio === null ? 'Todavía no hay cambios anotados.'
                : ultimoCambio === 'sin-db' ? 'El registro necesita la base de datos.'
                : `${ultimoCambio.accion}${ultimoCambio.detalle ? ` · ${ultimoCambio.detalle}` : ''} · ${haceCuanto(ultimoCambio.creado)}`}
            </p>
          </div>
          <i className="fas fa-chevron-right text-[10px] text-white/20"></i>
        </button>
        <AvisosToggle />
      </div>
    </div>
  );
};

export default ResumenDelDia;
