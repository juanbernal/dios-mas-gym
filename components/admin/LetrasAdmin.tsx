import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncFetch } from '../../services/adminSync';
import { invalidateSavedLyricsCache, fetchMusicCatalog } from '../../services/musicService';
import { MusicItem } from '../../types';
import { limpiarLetra, quitarTimestamps } from '../../services/limpiadorLetras';
import KaraokeEditor from './KaraokeEditor';
import { EstadoMxm, FaltantesMxm, IdsMxm, guardarIdsMxm, idPorTitulo, URL_SCRIPT_PUENTE, enListaFaltantes, posicionEnFaltantes, guardarEstadoMxm, guardarFaltantesMxm, leerEstadosMxm, normTitulo, prepararParaMusixmatch, revisarEnMxm, urlMusixmatch, versionPuente } from '../../services/musixmatch';

// Módulo de Letras: ver, editar, corregir, cambiar de artista, subir y borrar
// todas las letras publicadas en la web (/api/lyrics + Google Sheets).

interface Letra {
    id: string;
    title: string;
    artist: string;
    content: string;
    status: string;
    date: string;
    album?: string;
    track?: number;
}

const ARTISTAS = ['Diosmasgym', 'Juan 614'];
const SHEET_URL = '/api/sheet-proxy?script=lyrics';

const toSlug = (t: string) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

const corregirLetra = limpiarLetra;

const normalizarArtista = (a: string) => /^\s*dios ?m[aá]s ?gym\s*$/i.test(a) ? 'Diosmasgym' : /juan\s*614/i.test(a) ? 'Juan 614' : a.trim();

// Palabras del titulo sin lo que va entre parentesis ni despues de una barra ("Perdón (Corrido)" -> perdon)
// Igual que la web (api/common.ts): asi se decide si la pagina de la cancion encuentra su letra
const palabras = (t: string) => toSlug((t || '').replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/\s*\|.*$/, '')).split('-').filter(w => w.length > 1);
const clavesTitulo = (t: string) => [toSlug(t), palabras(t).join('-')].filter(Boolean);
// Palabras que casi todos los titulos tienen: no cuentan para decidir si dos se parecen
const COMUNES = new Set('de del la el los las un una en mi tu te me no si se lo que y a al es por para con dios reflexion'.split(' '));
const clave = (t: string) => palabras(t).filter(w => !COMUNES.has(w));
// Que tanto se parecen dos titulos (0 a 1): palabras en comun, y 0.9 si uno contiene al otro
const parecido = (a: string, b: string) => {
    const pa = clave(a), pb = clave(b);
    if (!pa.length || !pb.length) return 0;
    const ja = pa.join(' '), jb = pb.join(' ');
    if (ja === jb) return 1;
    if (Math.min(pa.length, pb.length) >= 2 && (ja.includes(jb) || jb.includes(ja))) return 0.9;
    const sb = new Set(pb);
    const comunes = pa.filter(w => sb.has(w)).length;
    return comunes / new Set([...pa, ...pb]).size;
};

const vacia = (): Letra =>({ id: '', title: '', artist: 'Diosmasgym', content: '', status: 'LIVE', date: new Date().toISOString() });

const LetrasAdmin: React.FC = () => {
    const navigate = useNavigate();
    const [letras, setLetras] = useState<Letra[]>([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const [filtroArtista, setFiltroArtista] = useState('TODOS');
    const [filtroEstado, setFiltroEstado] = useState('TODOS');
    const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
    const [editando, setEditando] = useState<Letra | null>(null);
    const [original, setOriginal] = useState<Letra | null>(null);
    const [aviso, setAviso] = useState('');
    const [artistaMasivo, setArtistaMasivo] = useState('Juan 614');
    const [autoLimpiar, setAutoLimpiar] = useState(true);
    const archivoRef = useRef<HTMLInputElement>(null);

    // Musixmatch: estado de cada letra (falta / enviada / publicada) y el script del navegador
    const [estadosMxm, setEstadosMxm] = useState<Record<string, EstadoMxm>>({});
    const [apiMxm, setApiMxm] = useState(false);
    const [puente, setPuente] = useState('');
    const [revisando, setRevisando] = useState('');
    const [filtroMxm, setFiltroMxm] = useState('TODOS');
    // Lista "Missing lyrics or sync" de Musixmatch Pro (la trae el script de Tampermonkey)
    const [faltantesMxm, setFaltantesMxm] = useState<FaltantesMxm | null>(null);
    const [verSinEscribir, setVerSinEscribir] = useState(false);
    const tsFaltantes = useRef(0);
    // Enlace de cada canción en Musixmatch Pro (para que "Enviar" abra su editor directo)
    const [idsMxm, setIdsMxm] = useState<IdsMxm>({});
    const idsRef = useRef<IdsMxm>({});
    useEffect(() => {
        leerEstadosMxm().then(r => {
            setEstadosMxm(r.estados); setApiMxm(r.apiConfigurada);
            idsRef.current = { ...r.ids, ...idsRef.current }; setIdsMxm(idsRef.current);
            if (r.faltantes && r.faltantes.ts > tsFaltantes.current) { tsFaltantes.current = r.faltantes.ts; setFaltantesMxm(r.faltantes); }
        }).catch(() => { /* sin base de datos */ });
        setPuente(versionPuente());
        const alAvisar = (e: MessageEvent) => {
            if (e.origin !== window.location.origin || e.data?.fuente !== 'dmg-puente') return;
            if (e.data.tipo === 'musixmatch-ids' && e.data.ids && typeof e.data.ids === 'object') {
                const nuevos: IdsMxm = {};
                for (const [t, v] of Object.entries(e.data.ids)) if (Number(v) > 0 && idsRef.current[t] !== Number(v)) nuevos[t] = Number(v);
                if (Object.keys(nuevos).length) {
                    idsRef.current = { ...idsRef.current, ...nuevos }; setIdsMxm(idsRef.current);
                    guardarIdsMxm(nuevos).catch(() => { /* se quedan solo en pantalla */ });
                }
            }
            if (e.data.tipo === 'musixmatch-puente-listo') setPuente(String(e.data.version || '1'));
            if (e.data.tipo === 'musixmatch-faltantes' && Array.isArray(e.data.titulos) && Number(e.data.ts) > tsFaltantes.current) {
                const f: FaltantesMxm = { titulos: e.data.titulos.map(String), ts: Number(e.data.ts) };
                tsFaltantes.current = f.ts;
                setFaltantesMxm(f);
                guardarFaltantesMxm(f).then(() => notificar(`📥 Lista de Musixmatch actualizada: ${f.titulos.length} canciones sin letra`)).catch(() => { /* se queda solo en pantalla */ });
            }
        };
        window.addEventListener('message', alAvisar);
        window.postMessage({ fuente: 'dmg-admin', tipo: 'pedir-faltantes' }, window.location.origin);
        return () => window.removeEventListener('message', alAvisar);
    }, []);
    const normFaltantes = useMemo(() => (faltantesMxm?.titulos || []).map(normTitulo).filter(Boolean), [faltantesMxm]);
    // Estado en Musixmatch: un cambio a mano más nuevo que la lista manda; si está en la lista de Musixmatch Pro
    // es "falta". Lo que no viene en la lista queda sin dato (no se puede saber si ya está)
    const estadoMxm = (l: Letra): string => {
        const e = estadosMxm[l.id];
        if (!faltantesMxm) return e?.estado || '';
        if (e?.estado && (e.fecha || 0) > faltantesMxm.ts) return e.estado;
        if (enListaFaltantes(l.title, normFaltantes)) return 'falta';
        return e?.estado === 'falta' ? '' : (e?.estado || '');
    };
    const faltaMxm = (l: Letra) => faltantesMxm ? estadoMxm(l) === 'falta' : !['enviada', 'publicada'].includes(estadoMxm(l));

    const cambiarEstadoMxm = async (l: Letra, estado: NonNullable<EstadoMxm['estado']>) => {
        try {
            const nuevo = await guardarEstadoMxm(l.id, estado);
            setEstadosMxm(p => ({ ...p, [l.id]: nuevo }));
        } catch (e: any) { notificar('❌ ' + e.message); }
    };

    const enviarAMusixmatch = async (l: Letra) => {
        if (!l.id || !l.content.trim()) { notificar('⚠️ Guarda la letra primero'); return; }
        const listo = prepararParaMusixmatch(l); // entrega la letra al script antes de abrir la pestaña
        window.open(urlMusixmatch(estadosMxm[l.id]?.commontrackId || idPorTitulo(l.title, idsMxm)), '_blank', 'noopener');
        const { copiada } = await listo;
        notificar(puente
            ? '🎵 Letra lista en Musixmatch: haz clic en el cuadro de la letra y pulsa "Rellenar editor"'
            : copiada ? '📋 Letra limpia copiada: pégala en Musixmatch (instala el puente para rellenarla solo)' : '⚠️ No se pudo copiar la letra');
        if (estadoMxm(l) !== 'publicada') cambiarEstadoMxm(l, 'enviada');
    };

    const revisarMusixmatch = async () => {
        const lista = letras.filter(l => l.content.trim() && l.status !== 'DRAFT');
        if (!lista.length) return;
        if (!confirm(`¿Revisar ${lista.length} letras en Musixmatch? Usa ${lista.length} consultas de la API gratis.`)) return;
        setRevisando(`0/${lista.length}`);
        try {
            const est = await revisarEnMxm(lista, (n, e) => { setRevisando(`${n}/${lista.length}`); setEstadosMxm(e); });
            const faltan = lista.filter(l => est[l.id]?.estado !== 'publicada').length;
            notificar(`✅ Revisadas. Faltan ${faltan} de ${lista.length} en Musixmatch`);
        } catch (e: any) {
            if (e.estados) setEstadosMxm(e.estados);
            notificar('❌ ' + e.message);
        } finally { setRevisando(''); }
    };

    // Pone texto nuevo en el editor (pegado o de archivo), limpiándolo si Auto-limpiar está activo
    const ponerTexto = (texto: string, origen: string) => {
        if (!editando) return;
        const content = autoLimpiar ? limpiarLetra(texto) : texto.trim();
        setEditando({ ...editando, content });
        notificar(`✅ Letra ${origen}${autoLimpiar ? ' y limpiada' : ''}`);
    };

    const pegar = async () => {
        try {
            const t = await navigator.clipboard.readText();
            if (t.trim()) ponerTexto(t, 'pegada'); else notificar('⚠️ El portapapeles está vacío');
        } catch { notificar('⚠️ No se pudo leer el portapapeles. Pégala directo en el cuadro.'); }
    };

    const cargarArchivo = (f?: File) => {
        if (!f) return;
        const r = new FileReader();
        r.onload = () => ponerTexto(String(r.result || ''), `cargada de "${f.name}"`);
        r.onerror = () => notificar('❌ No se pudo leer el archivo');
        r.readAsText(f, 'utf-8');
    };

    const notificar = (m: string) => { setAviso(m); setTimeout(() => setAviso(''), 4000); };

    const cargar = async () => {
        setCargando(true);
        try {
            const res = await syncFetch(`/api/lyrics?refresh=1&todas=1&t=${Date.now()}`, { cache: 'no-store' });
            const data = await res.json();
            const lista: Letra[] = (data.lyrics || []).map((l: any) => ({
                id: String(l.id || toSlug(l.title)),
                title: String(l.title ?? ''),
                artist: String(l.artist || 'Diosmasgym'),
                content: String(l.content ?? ''),
                status: String(l.status || 'LIVE'),
                date: String(l.date || ''),
                ...(l.album ? { album: String(l.album), track: Number(l.track) || undefined } : {})
            }));
            setLetras(lista);
        } catch (e: any) {
            notificar('❌ No se pudieron cargar las letras: ' + e.message);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => { cargar(); }, []);

    // Canciones del catalogo que todavia no tienen letra en la web
    const [catalogo, setCatalogo] = useState<MusicItem[]>([]);
    const [verSinLetra, setVerSinLetra] = useState(false);
    const [eleccion, setEleccion] = useState<Record<string, string>>({});
    useEffect(() => {
        Promise.all([fetchMusicCatalog('diosmasgym', true), fetchMusicCatalog('juan614', true)])
            .then(([d, j]) => setCatalogo([...d, ...j]))
            .catch(() => notificar('⚠️ No se pudo leer el catálogo de canciones'));
    }, []);

    const conLetra = useMemo(() => letras.filter(l => l.content.trim().length > 50), [letras]);
    const sinLetra = useMemo(() => {
        const claves = new Set(conLetra.flatMap(l => clavesTitulo(l.title)));
        const vistas = new Set<string>();
        return catalogo
            .filter(s => s.name && !clavesTitulo(s.name).some(k => claves.has(k)))
            .filter(s => { const k = toSlug(s.name); if (vistas.has(k)) return false; vistas.add(k); return true; })
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
            .map(s => ({
                cancion: s,
                sugerencias: conLetra
                    .map(l => ({ letra: l, puntos: parecido(s.name, l.title) }))
                    .filter(x => x.puntos >= 0.34)
                    .sort((a, b) => b.puntos - a.puntos)
                    .slice(0, 3),
            }));
    }, [catalogo, conLetra]);

    // Copia la letra elegida con el titulo y artista de la cancion nueva (la letra original no se toca)
    const asignar = async (s: MusicItem, l: Letra) => {
        if (!confirm(`¿Usar la letra de "${l.title}" para "${s.name}" (${s.artist})?`)) return;
        setGuardando(true);
        try {
            const nueva: Letra = { ...vacia(), title: s.name.trim(), artist: normalizarArtista(s.artist) || 'Diosmasgym', content: l.content, status: 'LIVE' };
            const { id } = await guardarUna(nueva, null);
            invalidateSavedLyricsCache?.();
            setLetras(prev => [{ ...nueva, id }, ...prev]);
            notificar(`✅ Letra asignada a "${s.name}"`);
        } catch (e: any) {
            notificar('❌ ' + e.message);
        } finally {
            setGuardando(false);
        }
    };
    const escribirPara = (s: MusicItem) => {
        setEditando({ ...vacia(), title: s.name.trim(), artist: normalizarArtista(s.artist) || 'Diosmasgym' });
        setOriginal(null);
        setVerSinLetra(false);
    };

    // Canciones que faltan en Musixmatch y que tampoco tienen letra en la web: hay que escribirlas
    const sinEscribir = useMemo(() => {
        if (!faltantesMxm) return [];
        const mias = conLetra.map(l => normTitulo(l.title)).filter(Boolean);
        return faltantesMxm.titulos.filter(t => !enListaFaltantes(t, mias));
    }, [faltantesMxm, conLetra]);

    const artistasEnLista = useMemo(() => Array.from(new Set([...ARTISTAS, ...letras.map(l => l.artist)])).sort(), [letras]);

    const filtradas = useMemo(() => {
        const t = busqueda.trim().toLowerCase();
        return letras
            .filter(l => filtroArtista === 'TODOS' || l.artist === filtroArtista)
            .filter(l => filtroEstado === 'TODOS' || l.status === filtroEstado)
            .filter(l => filtroMxm === 'TODOS' || (filtroMxm === 'falta' ? faltaMxm(l) : estadoMxm(l) === filtroMxm))
            .filter(l => !t || l.title.toLowerCase().includes(t) || l.artist.toLowerCase().includes(t) || l.content.toLowerCase().includes(t) || (l.album || '').toLowerCase().includes(t))
            .sort((a, b) => {
                // "Faltan en Musixmatch": primero las canciones más nuevas (orden de la lista de Musixmatch Pro)
                if (filtroMxm === 'falta' && faltantesMxm) return posicionEnFaltantes(a.title, normFaltantes) - posicionEnFaltantes(b.title, normFaltantes);
                return (b.date || '').localeCompare(a.date || '');
            });
    }, [letras, busqueda, filtroArtista, filtroEstado, filtroMxm, estadosMxm, normFaltantes]);

    const problemas = (l: Letra) => {
        const p: string[] = [];
        if (!l.content.trim()) p.push('sin letra');
        if (l.content && corregirLetra(l.content) !== l.content) p.push('formato');
        if (normalizarArtista(l.artist) !== l.artist) p.push('artista');
        return p;
    };

    // Guarda una letra. Si cambió título o artista, borra la fila vieja en Sheets para no duplicar.
    const guardarUna = async (l: Letra, previa: Letra | null) => {
        const id = l.id || toSlug(`${l.artist}-${l.title}`);
        const res = await syncFetch('/api/lyrics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...l, id })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
        if (previa && (previa.title !== l.title || previa.artist !== l.artist)) {
            await borrarEnSheets(previa);
        }
        return { id, data };
    };

    const borrarEnSheets = (l: Letra) => syncFetch(`${SHEET_URL}&${new URLSearchParams({ action: 'delete', title: l.title, artist: l.artist })}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', title: l.title, artist: l.artist })
    });

    const guardarEdicion = async () => {
        if (!editando) return;
        if (!editando.title.trim() || !editando.content.trim()) { notificar('⚠️ Falta título o letra'); return; }
        setGuardando(true);
        try {
            const limpia = { ...editando, title: editando.title.trim(), artist: normalizarArtista(editando.artist) || 'Diosmasgym' };
            const { id, data } = await guardarUna(limpia, original);
            invalidateSavedLyricsCache?.();
            setLetras(prev => {
                const sin = prev.filter(x => x.id !== (original?.id ?? '') && x.id !== id);
                return [{ ...limpia, id }, ...sin];
            });
            setEditando(null); setOriginal(null);
            notificar(data.syncedToSheets === false ? '⚠️ ' + data.message : '✅ Letra guardada');
        } catch (e: any) {
            notificar('❌ ' + e.message);
        } finally {
            setGuardando(false);
        }
    };

    const borrar = async (l: Letra) => {
        if (!confirm(`¿Borrar "${l.title}" de ${l.artist}? Se quita de la web y de Google Sheets.`)) return;
        setGuardando(true);
        try {
            await borrarEnSheets(l);
            const resto = letras.filter(x => x.id !== l.id);
            await syncFetch('/api/lyrics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lyrics: resto })
            });
            invalidateSavedLyricsCache?.();
            setLetras(resto);
            if (editando?.id === l.id) { setEditando(null); setOriginal(null); }
            notificar('🗑️ Letra borrada');
        } catch (e: any) {
            notificar('❌ ' + e.message);
        } finally {
            setGuardando(false);
        }
    };

    // Aplica un cambio a varias letras seleccionadas, una por una
    const aplicarMasivo = async (cambio: (l: Letra) => Letra, etiqueta: string) => {
        const objetivo = letras.filter(l => seleccion.has(l.id));
        if (!objetivo.length) return;
        if (!confirm(`${etiqueta} en ${objetivo.length} letra(s)?`)) return;
        setGuardando(true);
        let ok = 0;
        const nuevas = [...letras];
        for (const l of objetivo) {
            const cambiada = cambio(l);
            if (JSON.stringify(cambiada) === JSON.stringify(l)) { ok++; continue; }
            try {
                await guardarUna(cambiada, l);
                const i = nuevas.findIndex(x => x.id === l.id);
                if (i >= 0) nuevas[i] = cambiada;
                ok++;
            } catch { /* sigue con las demás */ }
        }
        invalidateSavedLyricsCache?.();
        setLetras(nuevas);
        setSeleccion(new Set());
        setGuardando(false);
        notificar(`✅ ${ok} de ${objetivo.length} actualizadas`);
    };

    const alternar = (id: string) => setSeleccion(prev => {
        const n = new Set(prev);
        n.has(id) ? n.delete(id) : n.add(id);
        return n;
    });

    const todasMarcadas = filtradas.length > 0 && filtradas.every(l => seleccion.has(l.id));

    const abrir = (l: Letra) => { setEditando({ ...l }); setOriginal(l); };
    const nueva = () => { setEditando(vacia()); setOriginal(null); };

    const exportar = () => {
        const blob = new Blob([JSON.stringify({ lyrics: letras }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `letras-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
    };

    const cuenta = (a: string) => letras.filter(l => l.artist === a).length;

    return (
        <div className="min-h-screen bg-[#050505] text-white px-4 py-6 md:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate('/admin')} className="w-10 h-10 rounded-full bg-white/5 border border-white/10 hover:bg-white/10" aria-label="Volver">
                            <i className="fa-solid fa-arrow-left" />
                        </button>
                        <div>
                            <h1 className="text-2xl font-black tracking-tight">Letras</h1>
                            <p className="text-xs text-white/40">{letras.length} letras · {ARTISTAS.map(a => `${a}: ${cuenta(a)}`).join(' · ')}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button onClick={nueva} className="px-4 py-2 rounded-xl bg-[#00ffcc] text-black text-xs font-black uppercase"><i className="fa-solid fa-plus mr-2" />Nueva letra</button>
                        <button onClick={() => navigate('/admin/lyrics-manager')} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold"><i className="fa-solid fa-layer-group mr-2" />Subir EP / álbum</button>
                        <button onClick={exportar} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold"><i className="fa-solid fa-download mr-2" />Respaldo</button>
                        <button onClick={cargar} disabled={cargando} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold"><i className={`fa-solid fa-rotate mr-2 ${cargando ? 'fa-spin' : ''}`} />Recargar</button>
                    </div>
                </div>

                <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/5">
                    <button onClick={() => setVerSinLetra(v => !v)} className="w-full flex items-center justify-between px-4 py-3 text-left">
                        <span className="font-bold text-sm text-amber-200">
                            <i className="fa-solid fa-music mr-2" />Canciones sin letra: {catalogo.length ? sinLetra.length : '…'}
                        </span>
                        <span className="text-xs text-white/40">{verSinLetra ? 'Ocultar' : 'Ver y asignar'} <i className={`fa-solid fa-chevron-${verSinLetra ? 'up' : 'down'} ml-1`} /></span>
                    </button>
                    {verSinLetra && (
                        <ul className="divide-y divide-white/5 border-t border-white/10 max-h-[60vh] overflow-y-auto">
                            {sinLetra.length === 0 && <li className="p-4 text-sm text-white/50">Todas las canciones del catálogo ya tienen letra 🎉</li>}
                            {sinLetra.map(({ cancion: s, sugerencias }) => {
                                // Buscador: de los dos artistas, por titulo o por un pedazo de la letra
                                const q = toSlug(eleccion[s.id] || '').replace(/-/g, ' ');
                                const encontradas = q.length < 2 ? [] : conLetra
                                    .filter(l => toSlug(`${l.title} ${l.artist}`).replace(/-/g, ' ').includes(q) || toSlug(l.content).replace(/-/g, ' ').includes(q))
                                    .sort((a, b) => Number(toSlug(b.title).replace(/-/g, ' ').includes(q)) - Number(toSlug(a.title).replace(/-/g, ' ').includes(q)))
                                    .slice(0, 8);
                                return (
                                    <li key={s.id} className="p-3 flex flex-col md:flex-row md:items-center gap-3">
                                        <div className="flex items-center gap-3 md:w-72 shrink-0 min-w-0">
                                            {s.cover && <img src={s.cover} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />}
                                            <div className="min-w-0">
                                                <p className="font-bold text-sm truncate">{s.name}</p>
                                                <p className="text-xs text-white/40 truncate">{s.artist} · {(s.date || '').slice(0, 10)}</p>
                                            </div>
                                        </div>
                                        <div className="flex-1 flex flex-wrap items-center gap-2 text-xs">
                                            {sugerencias.map(({ letra: l, puntos }) => (
                                                <button key={l.id} disabled={guardando} onClick={() => asignar(s, l)} title={l.content.slice(0, 200)}
                                                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 font-bold hover:bg-emerald-500/25">
                                                    <i className="fa-solid fa-link mr-1" />{l.title} <span className="text-white/40 font-normal">· {l.artist} · {Math.round(puntos * 100)}%</span>
                                                </button>
                                            ))}
                                            <div className="relative">
                                                <i className="fa-solid fa-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" />
                                                <input value={eleccion[s.id] || ''} onChange={e => setEleccion(p => ({ ...p, [s.id]: e.target.value }))}
                                                    placeholder="Buscar en mis letras (título o una frase)…"
                                                    className="bg-black border border-white/15 rounded-lg pl-7 pr-2 py-1.5 w-64 outline-none focus:border-[#00ffcc]" />
                                            </div>
                                            <button onClick={() => escribirPara(s)} className="px-3 py-1.5 rounded-lg bg-white/10 font-bold"><i className="fa-solid fa-pen mr-1" />Escribir letra</button>
                                            {q.length >= 2 && (
                                                <div className="w-full mt-1 rounded-lg border border-white/10 bg-black/60 divide-y divide-white/5">
                                                    {encontradas.length === 0 && <p className="px-3 py-2 text-white/40">Ninguna letra de Diosmasgym ni de Juan 614 coincide con "{eleccion[s.id]}"</p>}
                                                    {encontradas.map(l => (
                                                        <div key={l.id} className="flex items-center gap-2 px-3 py-2">
                                                            <div className="flex-1 min-w-0">
                                                                <p className="font-bold truncate">{l.title} <span className="text-white/40 font-normal">· {l.artist}{l.status === 'DRAFT' ? ' · borrador' : ''}</span></p>
                                                                <p className="text-white/40 truncate">{l.content.replace(/\s+/g, ' ').slice(0, 110)}</p>
                                                            </div>
                                                            <button disabled={guardando} onClick={() => asignar(s, l)} className="px-3 py-1 rounded-lg bg-[#00ffcc] text-black font-bold shrink-0">Asignar</button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                <div className="flex flex-col md:flex-row gap-2 mb-4">
                    <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar por título, artista, álbum o texto…"
                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#00ffcc]" />
                    <select value={filtroArtista} onChange={e => setFiltroArtista(e.target.value)} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm">
                        <option value="TODOS">Todos los artistas</option>
                        {artistasEnLista.map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                    <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm">
                        <option value="TODOS">Todos los estados</option>
                        <option value="LIVE">Publicadas</option>
                        <option value="DRAFT">Borradores</option>
                    </select>
                    <select value={filtroMxm} onChange={e => setFiltroMxm(e.target.value)} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm">
                        <option value="TODOS">Musixmatch: todas</option>
                        <option value="falta">Faltan en Musixmatch</option>
                        <option value="enviada">Enviadas (en revisión)</option>
                        <option value="publicada">Ya están en Musixmatch</option>
                    </select>
                </div>

                <div className="flex flex-wrap items-center gap-2 mb-4 px-4 py-3 rounded-2xl border border-[#ff6050]/30 bg-[#ff6050]/5 text-xs">
                    <span className="font-bold text-sm mr-1"><i className="fa-solid fa-paper-plane mr-2 text-[#ff6050]" />Musixmatch</span>
                    <span className="text-white/50">
                        Ya están: {letras.filter(l => estadoMxm(l) === 'publicada').length} · Enviadas: {letras.filter(l => estadoMxm(l) === 'enviada').length} · Faltan y tienes letra: {letras.filter(faltaMxm).length}
                    </span>
                    <button onClick={() => setFiltroMxm('falta')} className="px-3 py-1.5 rounded-lg bg-white/10 font-bold">Ver las que faltan</button>
                    {apiMxm ? (
                        <button onClick={revisarMusixmatch} disabled={!!revisando} className="px-3 py-1.5 rounded-lg bg-white/10 font-bold">
                            <i className={`fa-solid ${revisando ? 'fa-spinner fa-spin' : 'fa-magnifying-glass'} mr-1`} />{revisando ? `Revisando ${revisando}` : 'Revisar cuáles ya están'}
                        </button>
                    ) : (
                        <span className="text-white/40" title="Saca una clave gratis en developer.musixmatch.com y ponla en Vercel como MUSIXMATCH_API_KEY">Para revisar solas cuáles ya están falta la clave MUSIXMATCH_API_KEY</span>
                    )}
                    {faltantesMxm ? (
                        <button onClick={() => setVerSinEscribir(v => !v)} className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-200 font-bold">
                            Sin letra en tu web: {sinEscribir.length} <i className={`fa-solid fa-chevron-${verSinEscribir ? 'up' : 'down'} ml-1`} />
                        </button>
                    ) : null}
                    <span className="ml-auto">
                        {puente
                            ? <span className="text-emerald-300 font-bold"><i className="fa-solid fa-circle-check mr-1" />Puente instalado (v{puente})</span>
                            : <a href={URL_SCRIPT_PUENTE} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-[#ff6050] text-black font-bold inline-block" title="Necesitas la extensión Tampermonkey en tu navegador">
                                <i className="fa-solid fa-plug mr-1" />Instalar puente (Tampermonkey)
                            </a>}
                    </span>
                    <p className="w-full text-white/40">
                        {faltantesMxm
                            ? `Lista de Musixmatch Pro leída el ${new Date(faltantesMxm.ts).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}: ${faltantesMxm.titulos.length} canciones sin letra. Para actualizarla abre "Distribute" en Musixmatch Pro y pulsa "Llevar faltantes a mi página" en el panel del puente.`
                            : 'Para saber cuáles faltan: en Musixmatch Pro abre "Distribute" y pulsa "Llevar faltantes a mi página" en el panel del puente.'}
                    </p>
                    {verSinEscribir && faltantesMxm && (
                        <ul className="w-full max-h-72 overflow-y-auto divide-y divide-white/5 rounded-xl border border-white/10 bg-black/40">
                            {sinEscribir.length === 0 && <li className="p-3 text-white/50">Todas las que faltan en Musixmatch ya tienen letra en tu web 🎉</li>}
                            {sinEscribir.map(t => (
                                <li key={t} className="flex items-center gap-2 px-3 py-2">
                                    <span className="flex-1 truncate">{t}</span>
                                    <button onClick={() => { setEditando({ ...vacia(), title: t }); setOriginal(null); }} className="px-3 py-1 rounded-lg bg-white/10 font-bold shrink-0"><i className="fa-solid fa-pen mr-1" />Escribir letra</button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {seleccion.size > 0 && (
                    <div className="flex flex-wrap items-center gap-2 mb-4 p-3 rounded-xl bg-[#00ffcc]/10 border border-[#00ffcc]/30 text-xs">
                        <span className="font-bold">{seleccion.size} seleccionadas</span>
                        <span className="text-white/40">Cambiar artista a</span>
                        <select value={artistaMasivo} onChange={e => setArtistaMasivo(e.target.value)} className="bg-black border border-white/20 rounded-lg px-2 py-1">
                            {artistasEnLista.map(a => <option key={a} value={a}>{a}</option>)}
                        </select>
                        <button disabled={guardando} onClick={() => aplicarMasivo(l => ({ ...l, artist: artistaMasivo }), `Cambiar artista a ${artistaMasivo}`)} className="px-3 py-1 rounded-lg bg-[#00ffcc] text-black font-bold">Aplicar</button>
                        <button disabled={guardando} onClick={() => aplicarMasivo(l => ({ ...l, content: corregirLetra(l.content), artist: normalizarArtista(l.artist) }), 'Corregir formato')} className="px-3 py-1 rounded-lg bg-white/10 font-bold"><i className="fa-solid fa-wand-magic-sparkles mr-1" />Corregir</button>
                        <button disabled={guardando} onClick={() => aplicarMasivo(l => ({ ...l, status: 'LIVE' }), 'Publicar')} className="px-3 py-1 rounded-lg bg-white/10 font-bold">Publicar</button>
                        <button disabled={guardando} onClick={() => aplicarMasivo(l => ({ ...l, status: 'DRAFT' }), 'Pasar a borrador')} className="px-3 py-1 rounded-lg bg-white/10 font-bold">Borrador</button>
                        <button onClick={() => setSeleccion(new Set())} className="ml-auto text-white/50">Quitar selección</button>
                    </div>
                )}

                <div className={`grid gap-4 ${editando ? 'lg:grid-cols-[1fr_1.2fr]' : ''}`}>
                    <div className={`rounded-2xl border border-white/10 overflow-hidden ${editando ? 'hidden lg:block' : ''}`}>
                        <div className="flex items-center gap-3 px-4 py-2 bg-white/5 text-[10px] uppercase tracking-widest text-white/40">
                            <input type="checkbox" checked={todasMarcadas} onChange={() => setSeleccion(todasMarcadas ? new Set() : new Set(filtradas.map(l => l.id)))} />
                            <span>{filtradas.length} resultados</span>
                        </div>
                        {cargando ? (
                            <p className="p-8 text-center text-white/40 text-sm"><i className="fa-solid fa-spinner fa-spin mr-2" />Cargando letras…</p>
                        ) : filtradas.length === 0 ? (
                            <p className="p-8 text-center text-white/40 text-sm">No hay letras con esos filtros.</p>
                        ) : (
                            <ul className="divide-y divide-white/5 max-h-[70vh] overflow-y-auto">
                                {filtradas.map(l => {
                                    const p = problemas(l);
                                    return (
                                        <li key={l.id} className={`flex items-center gap-3 px-4 py-3 hover:bg-white/5 ${editando?.id === l.id ? 'bg-white/10' : ''}`}>
                                            <input type="checkbox" checked={seleccion.has(l.id)} onChange={() => alternar(l.id)} />
                                            <button onClick={() => abrir(l)} className="flex-1 text-left min-w-0">
                                                <p className="font-bold text-sm truncate">{l.title || 'Sin título'}</p>
                                                <p className="text-xs text-white/40 truncate">
                                                    {l.artist}{l.album ? ` · ${l.album}` : ''} · {l.status === 'DRAFT' ? 'Borrador' : 'Publicada'}
                                                    {p.length > 0 && <span className="ml-2 text-amber-400">⚠ {p.join(', ')}</span>}
                                                    {estadoMxm(l) === 'publicada' && <span className="ml-2 text-emerald-300">● Musixmatch</span>}
                                                    {estadoMxm(l) === 'enviada' && <span className="ml-2 text-sky-300">● Enviada a Musixmatch</span>}
                                                    {estadoMxm(l) === 'falta' && faltantesMxm && <span className="ml-2 text-amber-300">● Falta en Musixmatch</span>}
                                                </p>
                                            </button>
                                            <button onClick={() => borrar(l)} disabled={guardando} className="text-white/30 hover:text-red-400" aria-label="Borrar"><i className="fa-solid fa-trash" /></button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    {editando && (
                        <div className="rounded-2xl border border-white/10 p-4 space-y-3 bg-white/[0.02]">
                            <div className="flex items-center justify-between">
                                <h2 className="font-black">{original ? 'Editar letra' : 'Nueva letra'}</h2>
                                <button onClick={() => { setEditando(null); setOriginal(null); }} className="text-white/40 hover:text-white" aria-label="Cerrar"><i className="fa-solid fa-xmark" /></button>
                            </div>
                            <input value={editando.title} onChange={e => setEditando({ ...editando, title: e.target.value })} placeholder="Título"
                                className="w-full bg-black border border-white/10 rounded-xl px-3 py-2 text-sm" />
                            <div className="grid grid-cols-2 gap-2">
                                <input list="artistas-letras" value={editando.artist} onChange={e => setEditando({ ...editando, artist: e.target.value })} placeholder="Artista"
                                    className="bg-black border border-white/10 rounded-xl px-3 py-2 text-sm" />
                                <datalist id="artistas-letras">{artistasEnLista.map(a => <option key={a} value={a} />)}</datalist>
                                <select value={editando.status} onChange={e => setEditando({ ...editando, status: e.target.value })} className="bg-black border border-white/10 rounded-xl px-3 py-2 text-sm">
                                    <option value="LIVE">Publicada</option>
                                    <option value="DRAFT">Borrador</option>
                                </select>
                                <input value={editando.album || ''} onChange={e => setEditando({ ...editando, album: e.target.value || undefined })} placeholder="EP / álbum (opcional)"
                                    className="bg-black border border-white/10 rounded-xl px-3 py-2 text-sm" />
                                <input type="number" min={1} value={editando.track || ''} onChange={e => setEditando({ ...editando, track: Number(e.target.value) || undefined })} placeholder="Pista #"
                                    className="bg-black border border-white/10 rounded-xl px-3 py-2 text-sm" />
                            </div>
                            <textarea value={editando.content} onChange={e => setEditando({ ...editando, content: e.target.value })} placeholder="Pega o escribe la letra…"
                                className="w-full h-[45vh] bg-black border border-white/10 rounded-xl px-3 py-2 text-sm font-mono leading-relaxed" />
                            <p className="text-[11px] text-white/30">{editando.content.split('\n').filter(Boolean).length} líneas · {editando.content.length} caracteres</p>
                            <div className="flex flex-wrap gap-2">
                                <button onClick={guardarEdicion} disabled={guardando} className="px-4 py-2 rounded-xl bg-[#00ffcc] text-black text-xs font-black uppercase">
                                    {guardando ? <i className="fa-solid fa-spinner fa-spin" /> : <><i className="fa-solid fa-floppy-disk mr-2" />Guardar</>}
                                </button>
                                <button onClick={() => {
                                    const content = corregirLetra(editando.content);
                                    const artist = normalizarArtista(editando.artist);
                                    if (content === editando.content && artist === editando.artist) { notificar('✔️ La letra ya estaba bien, no hubo nada que corregir'); return; }
                                    const antes = editando.content.split('\n').length, despues = content.split('\n').length;
                                    setEditando({ ...editando, content, artist });
                                    notificar(`✨ Corregida (${antes} → ${despues} líneas). Revisa y pulsa Guardar`);
                                }} className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold">
                                    <i className="fa-solid fa-wand-magic-sparkles mr-2" />Limpiador de letras
                                </button>
                                <button onClick={pegar} className="px-4 py-2 rounded-xl bg-white/5 text-xs font-bold"><i className="fa-solid fa-clipboard mr-2" />Pegar</button>
                                <button onClick={() => archivoRef.current?.click()} className="px-4 py-2 rounded-xl bg-white/5 text-xs font-bold"><i className="fa-solid fa-file-arrow-up mr-2" />Cargar .txt / .lrc</button>
                                <input ref={archivoRef} type="file" accept=".txt,.lrc,text/plain" className="hidden" onChange={e => { cargarArchivo(e.target.files?.[0]); e.target.value = ''; }} />
                                {/\[\d{1,2}:\d{2}/.test(editando.content) && (
                                    <button onClick={() => { setEditando({ ...editando, content: quitarTimestamps(editando.content).trim() }); notificar('Marcas de tiempo (LRC) quitadas'); }} className="px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold"><i className="fa-solid fa-clock mr-2" />Quitar timestamps</button>
                                )}
                                <button onClick={() => navigate('/admin/lyric-cleaner', { state: { initialLyrics: editando.content } })} className="px-4 py-2 rounded-xl bg-white/5 text-xs font-bold"><i className="fa-solid fa-arrow-up-right-from-square mr-2" />Estudio</button>
                                <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 text-xs font-bold cursor-pointer select-none">
                                    <input type="checkbox" checked={autoLimpiar} onChange={e => setAutoLimpiar(e.target.checked)} /> Auto-limpiar
                                </label>
                                {original && <button onClick={() => setEditando({ ...original })} className="px-4 py-2 rounded-xl bg-white/5 text-xs font-bold">Deshacer cambios</button>}
                            </div>
                            {original && (
                                <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl border border-[#ff6050]/30 bg-[#ff6050]/5 text-xs">
                                    <button onClick={() => enviarAMusixmatch(editando)} disabled={editando.content !== original.content}
                                        title={editando.content !== original.content ? 'Guarda los cambios primero' : 'Limpia la letra, la copia y abre Musixmatch'}
                                        className="px-4 py-2 rounded-xl bg-[#ff6050] text-black font-black uppercase disabled:opacity-40">
                                        <i className="fa-solid fa-paper-plane mr-2" />Enviar a Musixmatch
                                    </button>
                                    <select value={estadoMxm(editando) || 'falta'} onChange={e => cambiarEstadoMxm(editando, e.target.value as any)} className="bg-black border border-white/15 rounded-lg px-2 py-1.5">
                                        <option value="falta">Falta en Musixmatch</option>
                                        <option value="enviada">Enviada (en revisión)</option>
                                        <option value="publicada">Ya está en Musixmatch</option>
                                    </select>
                                    {estadosMxm[editando.id]?.url && <a href={estadosMxm[editando.id].url} target="_blank" rel="noreferrer" className="text-white/60 underline">Ver en Musixmatch</a>}
                                    <span className="text-white/40 w-full">Tú revisas y pulsas Enviar en Musixmatch; el puente solo rellena el editor.</span>
                                </div>
                            )}
                            <KaraokeEditor titulo={editando.title} contenido={editando.content} notificar={notificar} />
                        </div>
                    )}
                </div>
            </div>

            {aviso && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-5 py-3 rounded-xl bg-black border border-white/20 text-sm shadow-xl z-50">{aviso}</div>}
        </div>
    );
};

export default LetrasAdmin;
