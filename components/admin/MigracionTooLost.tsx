import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchMusicCatalogCompleto, fetchAllSavedLyrics } from '../../services/musicService';
import {
  DatosDisco, Disco, ESTADOS, Estado, EstadoMigracion, GENEROS, Meta,
  armarDiscos, cargarEstado, conEstadoPistas, estadoPista, cargarMetadatos, exportarCSV, fichaDisco, guardarEstado,
} from '../../services/migracionService';

// Mismo dia que en el servidor (api/common.ts): desde aqui todo se publico ya con TooLost
const MIGRACION_INICIO = '2026-10-13';
// Propuestas a las que dijiste "No, todavía no": no se vuelven a proponer en este navegador
const DESCARTADAS_KEY = 'migracion_propuestas_descartadas';
interface Propuesta { id: string; titulo: string; artista: string; disco: string; motivo: string }
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
const TIPO_COLOR: Record<Disco['tipo'], string> = {
  Sencillo: 'bg-violet-500/15 text-violet-300', EP: 'bg-sky-500/15 text-sky-300', 'Álbum': 'bg-amber-500/15 text-amber-300', 'Sin disco': 'bg-white/10 text-white/50',
};
const fechaCorta = (f: string) => (f ? f.split('-').reverse().join('/') : '—');

const copiar = async (texto: string, aviso: (m: string) => void, que: string) => {
  try { await navigator.clipboard.writeText(texto); aviso(`${que} copiado`); } catch { aviso('No se pudo copiar'); }
};

// Plan para volver a subir todo el catalogo en TooLost, disco por disco
const MigracionTooLost: React.FC = () => {
  const navigate = useNavigate();
  const [discos, setDiscos] = useState<Disco[]>([]);
  const [estado, setEstado] = useState<EstadoMigracion>({ discos: {}, pistas: {} });
  const [cargando, setCargando] = useState(true);
  const [progreso, setProgreso] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [artista, setArtista] = useState<'todos' | 'Diosmasgym' | 'Juan 614'>('todos');
  const [filtroEstado, setFiltroEstado] = useState<Estado | 'todos' | 'faltan'>('faltan');
  const [tipo, setTipo] = useState<Disco['tipo'] | 'todos'>('todos');
  const [orden, setOrden] = useState<'viejos' | 'nuevos'>('viejos');
  const [q, setQ] = useState('');
  const [abierto, setAbierto] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<'ok' | 'guardando' | 'error'>('ok');
  const [aviso, setAviso] = useState('');
  const listo = useRef(false);
  const timer = useRef<number | null>(null);

  const avisar = (m: string) => { setAviso(m); window.setTimeout(() => setAviso(''), 1800); };

  const cargar = async (forzar = false) => {
    setCargando(true);
    setError(null);
    try {
      setProgreso('Leyendo catálogos…');
      const [dmg, j614, letrasWeb, est] = await Promise.all([
        fetchMusicCatalogCompleto('diosmasgym'), fetchMusicCatalogCompleto('juan614'), fetchAllSavedLyrics().catch(() => []), cargarEstado(),
      ]);
      const canciones = [...dmg, ...j614];
      const ids = Array.from(new Set(canciones.map(c => c.url?.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)?.[1]).filter(Boolean) as string[]));
      setProgreso(`Buscando el disco de ${ids.length} canciones…`);
      const meta: Record<string, Meta | 0> = await cargarMetadatos(ids, forzar, (h, t) => setProgreso(`Buscando discos en YouTube… ${h}/${t}`));
      const letras = new Map<string, string>();
      (letrasWeb || []).forEach((l: any) => { if (l?.title && typeof l.content === 'string' && l.content.trim().length > 50) letras.set(norm(l.title), l.content); });
      const armados = armarDiscos(canciones, meta, letras);
      setDiscos(armados);
      setEstado(est);
      listo.current = true;
      setPropuestas(detectarYaSubidas(canciones, armados, est));
    } catch (e: any) {
      setError(e?.message || 'No se pudo cargar');
    } finally {
      setCargando(false);
      setProgreso('');
    }
  };

  useEffect(() => { cargar(); }, []);

  // Guardado automatico un momento despues de cada cambio
  const cambiar = (fn: (e: EstadoMigracion) => EstadoMigracion) => {
    setEstado(prev => {
      const next = fn(prev);
      if (timer.current) clearTimeout(timer.current);
      setGuardado('guardando');
      timer.current = window.setTimeout(async () => setGuardado((await guardarEstado(next)) ? 'ok' : 'error'), 1000);
      return next;
    });
  };
  // Lo publicado desde el inicio de la migracion ya esta en TooLost: esa cancion y su version
  // vieja (mismo titulo, aunque cambie lo que va entre parentesis) se PROPONEN como ya subidas;
  // tu confirmas cada una (o todas) y entonces se marcan
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const detectarYaSubidas = (canciones: { name: string; url?: string; date?: string }[], armados: Disco[], est: EstadoMigracion): Propuesta[] => {
    const ytId = (u?: string) => u?.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)?.[1];
    const claves = (t: string) => {
      const completo = norm(t);
      const base = norm(t.replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/\s*\|.*$/, ''));
      return [completo, base].filter(Boolean);
    };
    const nuevas = canciones.filter(c => (c.date || '').slice(0, 10) >= MIGRACION_INICIO);
    const porId = new Map(nuevas.map(c => [ytId(c.url), c] as const));
    const porTitulo = new Map<string, { name: string; date?: string }>();
    nuevas.forEach(c => claves(c.name).forEach(k => { if (!porTitulo.has(k)) porTitulo.set(k, c); }));
    const hecho = (s: Estado) => ['subido', 'publicado', 'omitir'].includes(s);
    let descartadas: string[] = [];
    try { descartadas = JSON.parse(localStorage.getItem(DESCARTADAS_KEY) || '[]'); } catch { /* sin memoria del navegador */ }
    const vistas = new Set<string>();
    return armados.flatMap(d => d.pistas.map(p => ({ d, p })))
      .filter(({ p }) => !hecho(estadoPista(est, p.id)) && !descartadas.includes(p.id) && !vistas.has(p.id) && (vistas.add(p.id), true))
      .flatMap(({ d, p }) => {
        const misma = porId.get(p.id);
        if (misma) return [{ id: p.id, titulo: p.titulo, artista: d.artista, disco: d.nombre, motivo: `Se publicó el ${fechaCorta((misma.date || '').slice(0, 10))} (ya es de TooLost)` }];
        const k = claves(p.titulo).find(k => porTitulo.has(k));
        if (!k) return [];
        const nueva = porTitulo.get(k)!;
        return [{ id: p.id, titulo: p.titulo, artista: d.artista, disco: d.nombre, motivo: `Ya hay versión nueva: “${nueva.name}” (${fechaCorta((nueva.date || '').slice(0, 10))})` }];
      });
  };
  const descartar = (ids: string[]) => {
    setPropuestas(prev => prev.filter(x => !ids.includes(x.id)));
    try {
      const prev: string[] = JSON.parse(localStorage.getItem(DESCARTADAS_KEY) || '[]');
      localStorage.setItem(DESCARTADAS_KEY, JSON.stringify(Array.from(new Set([...prev, ...ids]))));
    } catch { /* sin memoria del navegador: solo se quita de la lista por ahora */ }
  };
  const confirmarSubidas = (ids: string[]) => {
    if (!ids.length) return;
    setPropuestas(prev => prev.filter(x => !ids.includes(x.id)));
    marcarSubidas(ids);
    avisar(`${ids.length} ${ids.length === 1 ? 'canción marcada' : 'canciones marcadas'} como ya subida${ids.length === 1 ? '' : 's'} a TooLost`);
  };
  const marcarSubidas = (pistasPorMarcar: string[]) => {
    const hecho = (s: Estado) => ['subido', 'publicado', 'omitir'].includes(s);
    const armados = discos;
    const marcadas = new Set(pistasPorMarcar);
    cambiar(e => {
      let next = conEstadoPistas(e, pistasPorMarcar, 'publicado');
      // Si ya estan todas las canciones de un disco, el disco tambien queda publicado
      armados.forEach(d => {
        const estadoDisco = next.discos[d.key]?.estado || 'pendiente';
        if (d.tipo === 'Sin disco' || hecho(estadoDisco)) return;
        if (d.pistas.every(p => marcadas.has(p.id) || hecho(estadoPista(next, p.id)))) {
          next = { ...next, discos: { ...next.discos, [d.key]: { ...(next.discos[d.key] || {}), estado: 'publicado', fecha: Date.now() } } };
        }
      });
      return next;
    });
  };

  // Canciones elegidas (de uno o varios discos) para hacer un solo PDF de IA
  const [paraPDF, setParaPDF] = useState<{ id: string; titulo: string; artista: string; disco: string }[]>([]);
  const elegidaPDF = (id: string) => paraPDF.some(x => x.id === id);
  const alternarPDF = (d: Disco, p: Disco['pistas'][number]) => setParaPDF(prev =>
    prev.some(x => x.id === p.id) ? prev.filter(x => x.id !== p.id) : [...prev, { id: p.id, titulo: p.titulo, artista: d.artista, disco: d.nombre }]);
  const hacerPDF = () => {
    if (!paraPDF.length) return;
    const discosUsados = Array.from(new Set(paraPDF.map(x => x.disco)));
    const artistas = paraPDF.map(x => x.artista);
    const artista = artistas.sort((a, b) => artistas.filter(x => x === b).length - artistas.filter(x => x === a).length)[0];
    const n = paraPDF.length;
    navigate('/admin/documentacion-ia', { state: { lanzamiento: {
      artista, nombre: discosUsados.length === 1 ? discosUsados[0] : '',
      tipo: n === 1 ? 'Sencillo' : n <= 6 ? 'EP' : 'Álbum', fecha: '', sello: '',
      pistas: paraPDF.map(x => x.titulo),
    } } });
  };

  const setDisco = (key: string, datos: Partial<DatosDisco>) =>
    cambiar(e => ({ ...e, discos: { ...e.discos, [key]: { ...(e.discos[key] || { estado: 'pendiente' }), ...datos } } }));
  const setEstadoDisco = (d: Disco, est: Estado) => {
    setDisco(d.key, { estado: est, fecha: Date.now() });
    // El estado del disco pasa a todas sus canciones; luego cada una se puede cambiar sola
    cambiar(e => conEstadoPistas(e, d.pistas.map(p => p.id), est));
  };
  const setEstadoPista = (id: string, est: Estado) => cambiar(e => conEstadoPistas(e, [id], est));

  const estadoDe = (d: Disco): Estado => estado.discos[d.key]?.estado || 'pendiente';

  const delArtista = useMemo(() => discos.filter(d => artista === 'todos' || d.artista === artista), [discos, artista]);
  const visibles = useMemo(() => {
    const t = norm(q);
    return delArtista
      // El filtro tambien encuentra el disco si alguna de sus canciones tiene ese estado
      .filter(d => {
        if (filtroEstado === 'todos') return true;
        const estados = [estadoDe(d), ...d.pistas.map(p => estadoPista(estado, p.id))];
        return filtroEstado === 'faltan' ? estados.some(s => !['subido', 'publicado', 'omitir'].includes(s)) : estados.includes(filtroEstado as Estado);
      })
      .filter(d => tipo === 'todos' || d.tipo === tipo)
      .filter(d => !t || norm(`${d.nombre} ${d.pistas.map(p => p.titulo).join(' ')}`).includes(t))
      .sort((a, b) => (a.tipo === 'Sin disco' ? 1 : 0) - (b.tipo === 'Sin disco' ? 1 : 0) || (orden === 'viejos' ? a.fecha.localeCompare(b.fecha) : b.fecha.localeCompare(a.fecha)));
  }, [delArtista, filtroEstado, tipo, q, orden, estado]);

  const stats = useMemo(() => {
    const conDisco = delArtista.filter(d => d.tipo !== 'Sin disco');
    const hechos = conDisco.filter(d => ['subido', 'publicado'].includes(estadoDe(d)));
    const pistas = conDisco.flatMap(d => d.pistas);
    const porEstado = Object.fromEntries(ESTADOS.map(s => [s.id, conDisco.filter(d => estadoDe(d) === s.id).length]));
    return {
      discos: conDisco.length, hechos: hechos.length, pistas: pistas.length,
      pistasHechas: pistas.filter(p => estado.pistas[p.id]).length,
      sinDisco: delArtista.filter(d => d.tipo === 'Sin disco').reduce((a, d) => a + d.pistas.length, 0),
      porEstado, sencillos: conDisco.filter(d => d.tipo === 'Sencillo').length, eps: conDisco.filter(d => d.tipo === 'EP').length, albums: conDisco.filter(d => d.tipo === 'Álbum').length,
    };
  }, [delArtista, estado]);

  const siguiente = useMemo(() => delArtista
    .filter(d => d.tipo !== 'Sin disco' && ['pendiente', 'preparando'].includes(estadoDe(d)))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0], [delArtista, estado]);

  const descargarCSV = () => {
    const blob = new Blob([exportarCSV(delArtista, estado)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `migracion-toolost-${artista === 'todos' ? 'catalogo' : norm(artista).replace(/ /g, '-')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const pct = stats.discos ? Math.round((stats.hechos / stats.discos) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#05070a] text-white p-4 md:p-10">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => navigate('/admin')} className="text-xs text-white/50 hover:text-white mb-6"><i className="fas fa-arrow-left mr-2"></i>Panel</button>
        <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl md:text-3xl font-black"><i className="fas fa-compact-disc text-[#a855f7] mr-3"></i>Migración a TooLost</h1>
            <p className="text-sm text-white/55 mt-2 max-w-2xl">Tus canciones agrupadas en los mismos discos con los que salieron (según YouTube Music). Sube un disco a la vez, márcalo y aquí queda el avance, en cualquier dispositivo.</p>
          </div>
          <div className="flex gap-2">
            <span className={`px-3 py-2 rounded-lg text-[11px] font-bold ${guardado === 'error' ? 'bg-red-500/15 text-red-300' : 'bg-white/5 text-white/50'}`}>
              {guardado === 'guardando' ? <><i className="fas fa-rotate fa-spin mr-1.5"></i>Guardando</> : guardado === 'error' ? <><i className="fas fa-triangle-exclamation mr-1.5"></i>Guardado solo aquí</> : <><i className="fas fa-check mr-1.5"></i>Guardado</>}
            </span>
            <button onClick={() => cargar(true)} disabled={cargando} className="px-3 py-2 rounded-lg bg-white/10 text-xs font-bold disabled:opacity-50" title="Volver a leer catálogos y discos"><i className={`fas fa-rotate mr-1.5 ${cargando ? 'fa-spin' : ''}`}></i>Actualizar</button>
            <button onClick={descargarCSV} disabled={!discos.length} className="px-3 py-2 rounded-lg bg-white/10 text-xs font-bold disabled:opacity-50"><i className="fas fa-download mr-1.5"></i>CSV</button>
          </div>
        </div>

        {error && <p className="my-4 text-sm text-red-400 rounded-xl border border-red-500/30 bg-red-500/10 p-3">{error}</p>}
        {cargando && <p className="my-6 text-sm text-white/60"><i className="fas fa-rotate fa-spin mr-2"></i>{progreso || 'Cargando…'}</p>}

        {!cargando && discos.length > 0 && (
          <>
            {/* Artista */}
            <div className="mt-6 inline-flex p-1 rounded-xl bg-white/5 border border-white/10">
              {(['todos', 'Diosmasgym', 'Juan 614'] as const).map(a => (
                <button key={a} onClick={() => setArtista(a)} aria-pressed={artista === a} className={`px-4 py-2 rounded-lg text-xs font-black ${artista === a ? 'bg-[#a855f7] text-white' : 'text-white/60 hover:text-white'}`}>{a === 'todos' ? 'Ambos artistas' : a}</button>
              ))}
            </div>

            {/* Avance */}
            <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="col-span-2 rounded-2xl border border-[#a855f7]/30 bg-[#a855f7]/10 p-4">
                <div className="flex items-end justify-between">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-200/80">Discos migrados</p>
                  <p className="text-2xl font-black">{stats.hechos}<span className="text-sm text-white/50"> / {stats.discos}</span></p>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 mt-3 overflow-hidden"><div className="h-full bg-gradient-to-r from-[#a855f7] to-emerald-400 transition-all" style={{ width: `${pct}%` }}></div></div>
                <p className="text-[11px] text-white/55 mt-2">{pct}% · {stats.pistasHechas} de {stats.pistas} canciones subidas</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Lanzamientos</p>
                <p className="text-sm mt-2 leading-relaxed"><b>{stats.albums}</b> álbumes<br /><b>{stats.eps}</b> EPs<br /><b>{stats.sencillos}</b> sencillos</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Por estado</p>
                <ul className="text-[11px] mt-2 space-y-0.5">
                  {ESTADOS.map(s => <li key={s.id} className="flex justify-between"><span className="text-white/60">{s.label}</span><b>{stats.porEstado[s.id] || 0}</b></li>)}
                </ul>
              </div>
            </div>
            {stats.sinDisco > 0 && <p className="text-[11px] text-white/45 mt-3"><i className="fas fa-circle-info mr-1.5"></i>{stats.sinDisco} canciones solo están como video en YouTube (no salieron por distribuidora). Están al final, por si quieres subirlas como sencillos nuevos.</p>}

            {/* Propuestas: canciones que parecen ya subidas a TooLost */}
            {propuestas.length > 0 && (
              <div className="mt-5 rounded-2xl border border-sky-400/30 bg-sky-500/[0.06]">
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 border-b border-white/10">
                  <p className="font-bold text-sm text-sky-200"><i className="fas fa-wand-magic-sparkles mr-2"></i>Detecté {propuestas.length} {propuestas.length === 1 ? 'canción que parece' : 'canciones que parecen'} ya subida{propuestas.length === 1 ? '' : 's'} a TooLost</p>
                  <div className="flex gap-2">
                    <button onClick={() => { if (confirm(`¿Marcar las ${propuestas.length} como ya subidas?`)) confirmarSubidas(propuestas.map(x => x.id)); }} className="px-3 py-1.5 rounded-lg bg-emerald-500 text-black text-xs font-black">Sí, todas</button>
                    <button onClick={() => descartar(propuestas.map(x => x.id))} className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold">Ninguna</button>
                  </div>
                </div>
                <ul className="divide-y divide-white/5 max-h-[45vh] overflow-y-auto">
                  {propuestas.map(x => (
                    <li key={x.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold truncate">{x.titulo}</span>
                        <span className="block text-[11px] text-white/45 truncate">{x.artista} · {x.disco} · <span className="text-sky-200/80">{x.motivo}</span></span>
                      </span>
                      <button onClick={() => confirmarSubidas([x.id])} className="px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-black"><i className="fas fa-check mr-1"></i>Sí, ya se subió</button>
                      <button onClick={() => descartar([x.id])} className="px-2.5 py-1 rounded-md bg-white/5 text-[11px] font-bold text-white/60">No</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Siguiente */}
            {siguiente && (
              <button onClick={() => { setAbierto(siguiente.key); setQ(''); setFiltroEstado('faltan'); setTipo('todos'); setTimeout(() => document.getElementById(`disco-${siguiente.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}
                className="mt-5 w-full flex items-center gap-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-3 text-left hover:bg-emerald-500/[0.12] transition-colors">
                <img src={siguiente.portada} alt="" referrerPolicy="no-referrer" className="w-14 h-14 rounded-lg object-cover bg-black" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300">Sigue con este (el más antiguo que falta)</span>
                  <span className="block font-bold truncate">{siguiente.nombre}</span>
                  <span className="block text-[11px] text-white/50">{siguiente.artista} · {siguiente.tipo} · {siguiente.pistas.length} {siguiente.pistas.length === 1 ? 'canción' : 'canciones'} · {fechaCorta(siguiente.fecha)}</span>
                </span>
                <i className="fas fa-chevron-right text-white/40"></i>
              </button>
            )}

            {/* Filtros */}
            <div className="mt-5 flex flex-wrap gap-2 items-center">
              <div className="flex-1 min-w-[200px] flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3">
                <i className="fas fa-magnifying-glass text-white/40 text-xs"></i>
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar disco o canción…" className="flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-white/30" />
              </div>
              <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value as any)} className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-xs font-bold">
                <option value="faltan" className="bg-[#0a1322]">Faltan por subir</option>
                <option value="todos" className="bg-[#0a1322]">Todos los estados</option>
                {ESTADOS.map(s => <option key={s.id} value={s.id} className="bg-[#0a1322]">{s.label}</option>)}
              </select>
              <select value={tipo} onChange={e => setTipo(e.target.value as any)} className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-xs font-bold">
                <option value="todos" className="bg-[#0a1322]">Todos los tipos</option>
                {(['Álbum', 'EP', 'Sencillo', 'Sin disco'] as const).map(t => <option key={t} value={t} className="bg-[#0a1322]">{t}</option>)}
              </select>
              <select value={orden} onChange={e => setOrden(e.target.value as any)} className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-xs font-bold">
                <option value="viejos" className="bg-[#0a1322]">Más antiguos primero</option>
                <option value="nuevos" className="bg-[#0a1322]">Más recientes primero</option>
              </select>
            </div>
            <p className="text-[11px] text-white/40 mt-2">{visibles.length} {visibles.length === 1 ? 'disco' : 'discos'}</p>

            {/* Discos */}
            <div className="mt-3 flex flex-col gap-2.5">
              {visibles.map(d => {
                const datos = estado.discos[d.key];
                const est = estadoDe(d);
                const info = ESTADOS.find(s => s.id === est)!;
                const abiertoEste = abierto === d.key;
                const subidas = d.pistas.filter(p => estado.pistas[p.id]).length;
                const repetidas = d.pistas.filter(p => p.otrosDiscos.length).length;
                return (
                  <div key={d.key} id={`disco-${d.key}`} className={`rounded-2xl border bg-white/[0.03] ${abiertoEste ? 'border-[#a855f7]/50' : 'border-white/10'} scroll-mt-4`}>
                    <div className="flex items-center gap-3 p-3">
                      <button onClick={() => setAbierto(abiertoEste ? null : d.key)} className="flex items-center gap-3 min-w-0 flex-1 text-left" aria-expanded={abiertoEste}>
                        <img src={d.portada} alt="" loading="lazy" referrerPolicy="no-referrer" className="w-14 h-14 rounded-lg object-cover bg-black flex-shrink-0" />
                        <span className="min-w-0">
                          <span className="block font-bold truncate">{d.nombre}</span>
                          <span className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                            <span className={`px-2 py-0.5 rounded-full font-black ${TIPO_COLOR[d.tipo]}`}>{d.tipo}</span>
                            <span className="text-white/50">{d.artista} · {d.pistas.length} {d.pistas.length === 1 ? 'canción' : 'canciones'} · {fechaCorta(d.fecha)}</span>
                            {d.tipo !== 'Sin disco' && <span className="text-white/40">· {datos?.genero || d.generoSugerido}</span>}
                            {repetidas > 0 && <span className="text-amber-300/80" title="Canciones que también salieron en otro disco"><i className="fas fa-layer-group mr-1"></i>{repetidas} repetida{repetidas > 1 ? 's' : ''}</span>}
                            {subidas > 0 && subidas < d.pistas.length && <span className="text-sky-300/80">{subidas}/{d.pistas.length} subidas</span>}
                          </span>
                        </span>
                      </button>
                      <select value={est} onChange={e => setEstadoDisco(d, e.target.value as Estado)} className={`rounded-lg border px-2 py-2 text-[11px] font-black max-w-[150px] ${info.color}`} aria-label={`Estado de ${d.nombre}`}>
                        {ESTADOS.map(s => <option key={s.id} value={s.id} className="bg-[#0a1322] text-white">{s.label}</option>)}
                      </select>
                    </div>

                    {abiertoEste && (
                      <div className="border-t border-white/10 p-4 grid md:grid-cols-[1fr_260px] gap-5">
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/45">Canciones (cada una tiene su propio estado)</p>
                            <button onClick={() => {
                              const todas = d.pistas.every(p => elegidaPDF(p.id));
                              setParaPDF(prev => todas ? prev.filter(x => !d.pistas.some(p => p.id === x.id))
                                : [...prev, ...d.pistas.filter(p => !prev.some(x => x.id === p.id)).map(p => ({ id: p.id, titulo: p.titulo, artista: d.artista, disco: d.nombre }))]);
                            }} className="text-[10px] font-bold text-amber-200/80 hover:text-amber-200"><i className="fas fa-file-shield mr-1"></i>{d.pistas.every(p => elegidaPDF(p.id)) ? 'Quitar todas del PDF' : 'Elegir todas para PDF'}</button>
                          </div>
                          <ol className="flex flex-col gap-1">
                            {d.pistas.map((p, i) => {
                              const estP = estadoPista(estado, p.id);
                              const infoP = ESTADOS.find(s => s.id === estP)!;
                              const hecha = estP === 'subido' || estP === 'publicado';
                              return (
                              <li key={p.id} className="flex flex-wrap items-start gap-2.5 rounded-lg px-2 py-1.5 hover:bg-white/5">
                                <input type="checkbox" checked={elegidaPDF(p.id)} onChange={() => alternarPDF(d, p)} className="mt-1 accent-amber-400" title="Elegir para el PDF de IA" aria-label={`Elegir ${p.titulo} para el PDF`} />
                                <span className="text-xs text-white/40 w-5 text-right mt-0.5">{i + 1}.</span>
                                <span className="min-w-0 flex-1">
                                  <span className={`block text-sm ${hecha ? 'text-white/45 line-through' : estP === 'omitir' ? 'text-white/35' : 'text-white/90'}`}>{p.titulo}</span>
                                  {p.creditos && <span className="block text-[10px] text-white/35 truncate">{p.creditos}</span>}
                                  {p.otrosDiscos.length > 0 && <span className="block text-[10px] text-amber-300/80"><i className="fas fa-layer-group mr-1"></i>También en: {p.otrosDiscos.join(', ')}</span>}
                                </span>
                                <span className="flex gap-1 flex-shrink-0 items-center">
                                  <select value={estP} onChange={e => setEstadoPista(p.id, e.target.value as Estado)} className={`rounded-md border px-1.5 py-1 text-[10px] font-black max-w-[130px] ${infoP.color}`} aria-label={`Estado de ${p.titulo}`}>
                                    {ESTADOS.map(s => <option key={s.id} value={s.id} className="bg-[#0a1322] text-white">{s.label}</option>)}
                                  </select>
                                  {p.letra && <button onClick={() => copiar(p.letra!, avisar, 'Letra')} className="px-2 py-1 rounded-md bg-white/5 text-[10px] text-white/70 hover:bg-white/10" title="Copiar letra"><i className="fas fa-align-left mr-1"></i>Letra</button>}
                                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="px-2 py-1 rounded-md bg-white/5 text-[10px] text-white/70 hover:bg-white/10" title="Escuchar en YouTube Music"><i className="fab fa-youtube"></i></a>
                                </span>
                              </li>
                              );
                            })}
                          </ol>
                          <p className="text-[10px] text-white/35 mt-2">El orden es el de tu catálogo; confírmalo con el disco original antes de subir.</p>
                        </div>

                        <div className="flex flex-col gap-3">
                          <a href={d.portada.replace(/(hq|mq|sd)default\.jpg/, 'maxresdefault.jpg')} target="_blank" rel="noopener noreferrer" className="block rounded-xl overflow-hidden border border-white/10 bg-black">
                            <img src={d.portada} alt={`Portada de ${d.nombre}`} referrerPolicy="no-referrer" className="w-full aspect-video object-cover" />
                          </a>
                          <dl className="text-[11px] grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                            <dt className="text-white/40">Fecha original</dt><dd>{fechaCorta(d.fecha)}</dd>
                            {d.sello && <><dt className="text-white/40">Sello ℗</dt><dd>{d.sello}</dd></>}
                            {d.distribuidor && <><dt className="text-white/40">Antes en</dt><dd>{d.distribuidor}</dd></>}
                          </dl>
                          <label className="text-[10px] font-black uppercase tracking-[0.15em] text-white/45">Género principal
                            <select value={datos?.genero || d.generoSugerido} onChange={e => setDisco(d.key, { genero: e.target.value })} className="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-2 py-2 text-xs normal-case tracking-normal font-bold text-white">
                              {GENEROS.map(g => <option key={g} value={g} className="bg-[#0a1322]">{g}{!datos?.genero && g === d.generoSugerido ? ' (sugerido)' : ''}</option>)}
                            </select>
                          </label>
                          <label className="text-[10px] font-black uppercase tracking-[0.15em] text-white/45">Género secundario
                            <select value={datos?.genero2 || d.genero2Sugerido} onChange={e => setDisco(d.key, { genero2: e.target.value })} className="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-2 py-2 text-xs normal-case tracking-normal font-bold text-white">
                              {GENEROS.map(g => <option key={g} value={g} className="bg-[#0a1322]">{g}</option>)}
                            </select>
                          </label>
                          <label className="text-[10px] font-black uppercase tracking-[0.15em] text-white/45">UPC anterior (opcional)
                            <input value={datos?.upc || ''} onChange={e => setDisco(d.key, { upc: e.target.value })} placeholder="Para conservar el historial" className="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-2 py-2 text-xs normal-case tracking-normal text-white placeholder:text-white/25" />
                          </label>
                          <label className="text-[10px] font-black uppercase tracking-[0.15em] text-white/45">Notas
                            <textarea value={datos?.nota || ''} onChange={e => setDisco(d.key, { nota: e.target.value })} rows={2} placeholder="Ej. falta el WAV de la pista 3" className="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-2 py-2 text-xs normal-case tracking-normal text-white placeholder:text-white/25" />
                          </label>
                          <button onClick={() => copiar(fichaDisco(d, datos), avisar, 'Ficha')} className="w-full px-3 py-2.5 rounded-xl bg-[#a855f7] text-white text-xs font-black"><i className="fas fa-copy mr-2"></i>Copiar ficha para TooLost</button>
                          {d.tipo !== 'Sin disco' && (
                            <button onClick={() => navigate('/admin/documentacion-ia', { state: { lanzamiento: { artista: d.artista, nombre: d.nombre, tipo: d.tipo, fecha: d.fecha, sello: d.sello, pistas: d.pistas.map(p => p.titulo) } } })}
                              className="w-full px-3 py-2 rounded-xl bg-amber-500/15 text-amber-200 text-xs font-bold"><i className="fas fa-file-shield mr-2"></i>PDF de IA para TooLost</button>
                          )}
                          <button onClick={() => copiar(d.pistas.map(p => p.titulo).join('\n'), avisar, 'Lista')} className="w-full px-3 py-2 rounded-xl bg-white/10 text-xs font-bold"><i className="fas fa-list-ol mr-2"></i>Copiar lista de canciones</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {visibles.length === 0 && <p className="text-sm text-white/40 rounded-2xl border border-dashed border-white/10 p-6 text-center">No hay discos con esos filtros.</p>}
            </div>

            <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-[12px] text-white/55 leading-relaxed">
              <p className="font-bold text-white/80 mb-1"><i className="fas fa-lightbulb text-amber-400 mr-2"></i>Para que la migración no te afecte</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Usa la <b>fecha de lanzamiento original</b> de cada disco; así el catálogo conserva su orden.</li>
                <li>Sube primero el disco nuevo en TooLost y quita el de la distribuidora anterior hasta que ya esté publicado, para no desaparecer de las plataformas.</li>
                <li>Si una canción salió en varios discos, decide si la subes en todos o solo en el principal (las marcadas con <i className="fas fa-layer-group"></i>).</li>
                <li>Las portadas de aquí son de YouTube (baja resolución): usa tus archivos originales de 3000×3000.</li>
              </ul>
            </div>
          </>
        )}
      </div>

      {paraPDF.length > 0 && (
        <div className="fixed bottom-4 left-3 right-3 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-[560px] z-40 rounded-2xl border border-amber-400/40 bg-[#0d0f16] shadow-2xl p-3 flex flex-wrap items-center gap-2">
          <span className="flex-1 min-w-0 text-sm">
            <b className="text-amber-200">{paraPDF.length} {paraPDF.length === 1 ? 'canción' : 'canciones'}</b> para el PDF
            <span className="block text-[11px] text-white/45 truncate">{paraPDF.map(x => x.titulo).join(' · ')}</span>
          </span>
          <button onClick={hacerPDF} className="px-3 py-2 rounded-xl bg-amber-400 text-black text-xs font-black"><i className="fas fa-file-shield mr-1.5"></i>Hacer PDF</button>
          <button onClick={() => setParaPDF([])} className="px-3 py-2 rounded-xl bg-white/10 text-xs font-bold">Quitar</button>
        </div>
      )}

      {aviso && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-emerald-500 text-black text-sm font-black shadow-xl">{aviso}</div>}
    </div>
  );
};

export default MigracionTooLost;
