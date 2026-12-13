import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchMusicCatalog } from '../../services/musicService';
import { useOneSignal } from '../../services/useOneSignal';
import { syncFetch } from '../../services/adminSync';

interface ReleaseData {
    id?: string; // solo cuando vienen de la base de datos (Neon): se pueden editar y borrar
    Artista: string;
    name: string;
    releaseDate: string;
    preSaveLink?: string;
    audioUrl?: string;
    coverImageUrl?: string;
}

// ─── Push Notification Helpers ────────────────────────────────────────────────
const NOTIF_PREFS_KEY = 'dg_release_notif_prefs'; // { [releaseName]: boolean }

const getNotifPrefs = (): Record<string, boolean> => {
    try { return JSON.parse(localStorage.getItem(NOTIF_PREFS_KEY) || '{}'); } catch { return {}; }
};
const setNotifPref = (name: string, enabled: boolean) => {
    const prefs = getNotifPrefs();
    prefs[name] = enabled;
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs));
};
const FIRED_KEY = 'dg_release_notif_fired'; // { [releaseName-date]: true }
const wasFired = (key: string) => localStorage.getItem(`${FIRED_KEY}_${key}`) === 'true';
const markFired = (key: string) => localStorage.setItem(`${FIRED_KEY}_${key}`, 'true');

async function requestNotifPermission(): Promise<boolean> {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    const result = await Notification.requestPermission();
    return result === 'granted';
}

async function sendReleaseNotif(release: ReleaseData) {
    const granted = await requestNotifPermission();
    if (!granted) return;
    const reg = await navigator.serviceWorker?.ready;
    if (reg) {
        reg.active?.postMessage({
            type: 'SHOW_RELEASE_NOTIFICATION',
            title: `🎵 ¡Hoy sale! ${release.name}`,
            body: `${release.Artista} acaba de lanzar su nueva canción. ¡Es el momento de hacer ruido!`,
            cover: release.coverImageUrl || '',
            url: release.preSaveLink || '/admin/proximos-lanzamientos',
        });
    } else {
        // Fallback: direct Notification API
        new Notification(`🎵 ¡Hoy sale! ${release.name}`, {
            body: `${release.Artista} — ¡Es el momento de hacer ruido!`,
            icon: '/icon-192.png',
        });
    }
}

const ProximosLanzamientos: React.FC = () => {
    const navigate = useNavigate();
    const { testNotification } = useOneSignal();
    const [status, setStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error', message?: string }>({ type: 'idle' });
    const [currentReleases, setCurrentReleases] = useState<ReleaseData[]>([]);
    const [loadingReleases, setLoadingReleases] = useState(true);
    const [pendingSync, setPendingSync] = useState<ReleaseData[]>([]);
    const [isSyncing, setIsSyncing] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [scanLog, setScanLog] = useState<{name: string, artist: string, found: boolean}[]>([]);
    const syncStartedRef = React.useRef(false);
    const [notifPrefs, setNotifPrefs] = useState<Record<string, boolean>>(getNotifPrefs);
    const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
        'Notification' in window ? Notification.permission : 'denied'
    );
    
    const [formData, setFormData] = useState({
        artista: 'Diosmasgym',
        titulo: '',
        fecha: '',
        spotify: '',
        youtube: '',
        apple: '',
        imagen: ''
    });

    const handleAutoSync = async (itemsToSync?: ReleaseData[]) => {
        const originalItems = itemsToSync || pendingSync;
        if (originalItems.length === 0) return;
        
        // Reverse to sync oldest first, so the newest ends up at the top after insert.
        const items = [...originalItems].reverse();
        
        setIsSyncing(true);
        const failed: ReleaseData[] = [];
        for (let i = 0; i < items.length; i++) {
            const release = items[i];
            setStatus({ type: 'loading', message: `Sincronizando ${i+1} de ${items.length}: ${release.name}` });
            try {
                const payload = {
                    Artista: release.Artista,
                    name: release.name,
                    releaseDate: release.releaseDate,
                    preSaveLink: release.preSaveLink || '',
                    audioUrl: release.audioUrl || '',
                    coverImageUrl: release.coverImageUrl || ''
                };
                // Send data ONLY in the JSON body — the sheet-proxy forwards this to Google Apps Script
                const res = await syncFetch(`/api/sheet-proxy`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                await new Promise(r => setTimeout(r, 200));
            } catch (e) {
                failed.push(release);
                console.error("Error syncing item:", release.name, e);
            }
        }
        setIsSyncing(false);
        if (failed.length === 0) {
            setPendingSync([]);
            setStatus({ type: 'success', message: `¡Lanzamientos guardados! Enviando notificaciones...` });
            try {
                await testNotification();
            } catch (notifErr) {
                console.warn('[AutoSync] Error enviando notificaciones automáticas:', notifErr);
            }
            syncStartedRef.current = false;
            setTimeout(() => {
                setStatus({ type: 'idle' });
                fetchCurrentReleases(true);
            }, 2500);
        } else {
            setPendingSync(failed);
            setStatus({ type: 'error', message: `${failed.length} lanzamientos fallaron al sincronizar. Reintenta manualmente.` });
        }
    };

    const processCatalogSync = (existing: ReleaseData[], dM: any[], j6: any[], force = false) => {
        if (force) syncStartedRef.current = false;
        if (syncStartedRef.current && !force) return;
        
        try {
            const normalize = (s: string) => s.toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/\(feat\..*?\)/g, '')
                .replace(/\(ft\..*?\)/g, '')
                .replace(/^album\s*:\s*/g, '') // Strips "album: "
                .replace(/^album\s+/g, '')     // Strips "album "
                .replace(/[^a-z0-9]+/g, '')
                .trim();


            // Group songs by exact date OR cover: same date = same album → one entry
            const groupIntoAlbums = (songs: typeof dM): typeof dM => {
                const groupMap = new Map<string, typeof dM>();
                songs.forEach(song => {
                    // Precise ISO date is a strong grouping key
                    const key = song.date ? `date-${song.date}` : (song.cover && song.cover.trim() ? song.cover.trim() : `single-${song.id}`);
                    if (!groupMap.has(key)) groupMap.set(key, []);
                    groupMap.get(key)!.push(song);
                });
                const result: typeof dM = [];
                groupMap.forEach((group) => {
                    if (group.length === 1) {
                        result.push(group[0]);
                    } else {
                        const sorted = [...group].sort((a, b) => a.name.length - b.name.length);
                        const rep = { ...sorted[0] };
                        rep.name = rep.name.replace(/\s*\(feat\..*?\)/gi, '').trim();
                        // If it's a significant group, mark as album
                        if (group.length >= 3) {
                            rep.name = `Álbum: ${rep.name}`;
                        }
                        result.push(rep);
                    }
                });
                return result;
            };

            const now = new Date();
            const fiveDaysAgo = new Date(now.getTime() - (5 * 24 * 60 * 60 * 1000));

            const latestCatalog = [
                ...groupIntoAlbums(dM), // Scan full catalog
                ...groupIntoAlbums(j6)
            ].filter(item => {
                if (!item.date) return false;
                const itemDate = new Date(item.date);
                return itemDate >= fiveDaysAgo;
            }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
            
            console.log(`[Sync] Catalog items after grouping/filtering: ${latestCatalog.length}`);
            const logs: {name: string, artist: string, found: boolean}[] = [];
            
            const missing = latestCatalog.filter((cat) => {
                const normCatName = normalize(cat.name).replace(/[^a-z0-9]/g, '');
                
                const catDay = String(cat.date || '').slice(0, 10);
                const foundItem = existing.find(ex => {
                    // La hoja guarda una fila por artista: si ya tiene un estreno igual o mas nuevo
                    // de ese artista, este ya quedo atras (si no, se pisarian y se avisaria de nuevo)
                    if (ex.Artista && ex.Artista.toLowerCase() === String(cat.artist || '').toLowerCase() &&
                        String(ex.releaseDate || '').slice(0, 10) >= catDay) return true;
                    const normExName = normalize(ex.name || '').replace(/[^a-z0-9]/g, '');
                    return normExName === normCatName;
                });
                
                const isFound = !!foundItem;
                if (!isFound) console.log(`[Sync] MISSING: ${cat.name} (${cat.date})`);
                
                logs.push({ name: cat.name, artist: cat.artist, found: isFound });
                return !isFound;
            }).map(cat => ({
                Artista: cat.artist,
                name: cat.name,
                releaseDate: cat.date ? cat.date.split('T')[0] : new Date().toISOString().split('T')[0],
                preSaveLink: `https://www.diosmasgym.com/link/${cat.id}`,
                audioUrl: cat.url,
                coverImageUrl: cat.cover
            }));

            setScanLog(logs.slice(0, 20)); // Limit display logs
            if (missing.length > 0) {
                setPendingSync(missing);
                console.log(`[Sync] Se detectaron ${missing.length} lanzamientos nuevos. Guardando automáticamente...`);
                handleAutoSync(missing);
            } else if (force) {
                setStatus({ type: 'success', message: 'El catálogo ya está 100% sincronizado.' });
            }
        } catch (e) {
            console.error("Error checking catalog sync:", e);
        }
    };

    const fetchCurrentReleases = async (force = false) => {
        setLoadingReleases(true);
        setStatus({ type: 'idle' });
        try {
            const sheetUrl = force
                ? `/api/sheet-proxy?read=true&nocache=true&t=${Date.now()}`
                : `/api/sheet-proxy?read=true`;

            // La hoja se muestra en cuanto llega; el catalogo (lo lento) se revisa despues
            // sin bloquear la pantalla. El servidor tambien hace esta revision solo, varias veces al dia.
            const catalogsPromise = Promise.all([
                fetchMusicCatalog('diosmasgym', force),
                fetchMusicCatalog('juan614', force)
            ]);
            const response = await fetch(sheetUrl);

            let filtered: ReleaseData[] = [];
            if (response.ok) {
                const data = await response.json();
                const normalized = (data as any[]).map(r => {
                    const findKey = (keys: string[]) => {
                        const k = Object.keys(r).find(key => keys.includes(key.replace(/\s+/g, '').trim().toLowerCase()));
                        return k && r[k] != null ? String(r[k]) : '';
                    };
                    
                    let rawDate = findKey(['releasedate', 'fecha']);
                    // Convert DD/MM/YYYY to YYYY-MM-DD if needed
                    if (rawDate && rawDate.includes('/') && !rawDate.includes('-')) {
                        const [d, m, y] = rawDate.split('/');
                        if (d && m && y) rawDate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
                    }

                    return {
                        id: r.id ? String(r.id) : undefined,
                        Artista: findKey(['artista']),
                        name: findKey(['name', 'nombre', 'titulo', 'título']),
                        releaseDate: rawDate,
                        preSaveLink: findKey(['presavelink', 'spotify', 'presave']),
                        audioUrl: findKey(['audiourl', 'youtube', 'audio']),
                        coverImageUrl: findKey(['coverimageurl', 'imagen', 'portada'])
                    } as ReleaseData;
                });
                filtered = normalized.filter(r => !r.Artista || !r.Artista.toLowerCase().startsWith('config'));
                setCurrentReleases(filtered);
            }
            setLoadingReleases(false);
            const [dM, j6] = await catalogsPromise;
            processCatalogSync(filtered, dM, j6, force);
        } catch (error) {
            console.error("Error fetching admin releases:", error);
        } finally {
            setLoadingReleases(false);
        }
    };

    useEffect(() => {
        fetchCurrentReleases();
    }, []);

    const checkTodaysReleases = useCallback((releases: ReleaseData[]) => {
        // Today in YYYY-MM-DD
        const todayStr = new Date().toISOString().split('T')[0];
        releases.forEach(r => {
            // Ensure r.releaseDate is in YYYY-MM-DD for comparison
            let checkDate = r.releaseDate;
            if (checkDate && checkDate.includes('/') && !checkDate.includes('-')) {
                const [d, m, y] = checkDate.split('/');
                checkDate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
            }

            const key = `${r.name}-${checkDate}`;
            const prefs = getNotifPrefs();
            if (checkDate === todayStr && prefs[r.name] !== false && !wasFired(key)) {
                markFired(key);
                sendReleaseNotif(r);
            }
        });
    }, []);

    useEffect(() => {
        if (currentReleases.length > 0) checkTodaysReleases(currentReleases);
        const interval = setInterval(() => {
            fetchCurrentReleases().then(() => checkTodaysReleases(currentReleases));
        }, 60 * 60 * 1000);
        return () => clearInterval(interval);
    }, [currentReleases, checkTodaysReleases]);

    const toggleNotif = async (releaseName: string, current: boolean) => {
        if (!current && notifPermission !== 'granted') {
            const granted = await requestNotifPermission();
            setNotifPermission(granted ? 'granted' : 'denied');
            if (!granted) return;
        }
        const next = !current;
        setNotifPref(releaseName, next);
        setNotifPrefs(prev => ({ ...prev, [releaseName]: next }));
    };

    const handleRequestPermission = async () => {
        const granted = await requestNotifPermission();
        setNotifPermission(granted ? 'granted' : 'denied');
    };

    const handleManualPush = async () => {
        setStatus({ type: 'loading', message: 'Enviando notificaciones...' });
        try {
            const data = await testNotification();
            
            if (data.sent > 0) {
                setStatus({ type: 'success', message: `¡Notificaciones de hoy enviadas con éxito!` });
            } else {
                let msg = data.message || 'No hay estrenos hoy para notificar.';
                setStatus({ type: 'success', message: msg });
            }
        } catch (e: any) {
            console.error('[Push] Catch error:', e);
            setStatus({ type: 'error', message: 'Error de conexión con el servidor.' });
            alert(`Error de Conexión: ${e.message}`);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus({ type: 'loading' });
        try {
            const payload = {
                Artista: formData.artista,
                name: formData.titulo,
                releaseDate: formData.fecha,
                preSaveLink: formData.spotify,
                audioUrl: formData.youtube,
                coverImageUrl: formData.imagen
            };
            // Editar uno que ya existe va directo a la base de datos; uno nuevo pasa por sheet-proxy,
            // que lo guarda en la base de datos (o en la hoja si Neon no esta conectado)
            const res = editingId
                ? await syncFetch(`/api/common?action=lanzamientos`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...payload, id: editingId })
                })
                : await syncFetch(`/api/sheet-proxy`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            setStatus({ type: 'success', message: editingId ? '¡Lanzamiento actualizado!' : '¡Lanzamiento guardado!' });
            setEditingId(null);
            setFormData({ artista: 'Diosmasgym', titulo: '', fecha: '', spotify: '', youtube: '', apple: '', imagen: '' });
            setTimeout(() => { setStatus({ type: 'idle' }); fetchCurrentReleases(true); }, 1500);
        } catch (error) {
            setStatus({ type: 'error', message: 'No se pudo guardar el lanzamiento.' });
        }
    };

    const startEdit = (rev: ReleaseData) => {
        if (!rev.id) return;
        setEditingId(rev.id);
        setFormData({
            artista: rev.Artista || 'Diosmasgym',
            titulo: rev.name || '',
            fecha: (rev.releaseDate || '').slice(0, 10),
            spotify: rev.preSaveLink || '',
            youtube: rev.audioUrl || '',
            apple: '',
            imagen: rev.coverImageUrl || ''
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setFormData({ artista: 'Diosmasgym', titulo: '', fecha: '', spotify: '', youtube: '', apple: '', imagen: '' });
    };

    const deleteRelease = async (rev: ReleaseData) => {
        if (!rev.id || !window.confirm(`¿Borrar "${rev.name}" de los próximos lanzamientos?`)) return;
        setStatus({ type: 'loading', message: 'Borrando...' });
        try {
            const res = await syncFetch(`/api/common?action=lanzamientos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ op: 'borrar', id: rev.id })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            if (editingId === rev.id) cancelEdit();
            setStatus({ type: 'success', message: 'Lanzamiento borrado.' });
            fetchCurrentReleases(true);
        } catch {
            setStatus({ type: 'error', message: 'No se pudo borrar el lanzamiento.' });
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    return (
        <div className="min-h-screen bg-[#05070a] pt-32 pb-40 px-8 font-['Poppins']">
            <div className="max-w-6xl mx-auto">
                <button onClick={() => navigate('/admin')} className="mb-12 text-[10px] font-black uppercase tracking-[0.4em] text-[#c5a059] hover:text-white transition-all flex items-center gap-4 group">
                    <i className="fas fa-arrow-left group-hover:-translate-x-2 transition-all"></i> Volver al Panel
                </button>

                {notifPermission === 'default' && (
                    <div className="mb-8 bg-[#c5a059]/10 border border-[#c5a059]/20 rounded-2xl p-5 flex items-center justify-between gap-4 animate-fade-in">
                        <div className="flex items-center gap-4">
                            <i className="fas fa-bell text-[#c5a059] text-xl"></i>
                            <div>
                                <p className="text-white font-bold text-sm">Activar Notificaciones</p>
                                <p className="text-white/40 text-[10px] uppercase tracking-widest">Recibe una alerta el día de cada estreno.</p>
                            </div>
                        </div>
                        <button onClick={handleRequestPermission} className="px-6 py-3 bg-[#c5a059] text-black text-[10px] font-black uppercase tracking-[0.3em] rounded-full hover:bg-white transition-all shrink-0">
                            Activar
                        </button>
                    </div>
                )}

                {status.type !== 'idle' && (
                    <div className={`mb-12 p-6 rounded-2xl border flex items-center gap-4 animate-fade-in ${
                        status.type === 'loading' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
                        status.type === 'success' ? 'bg-green-500/10 border-green-500/30 text-green-400' :
                        'bg-red-500/10 border-red-500/30 text-red-400'
                    }`}>
                        <i className={`fas ${
                            status.type === 'loading' ? 'fa-circle-notch animate-spin' :
                            status.type === 'success' ? 'fa-check-circle' :
                            'fa-exclamation-circle'
                        } text-xl`}></i>
                        <span className="text-[11px] font-black uppercase tracking-widest">{status.message || 'Procesando...'}</span>
                        {status.type !== 'loading' && (
                            <button onClick={() => setStatus({ type: 'idle' })} className="ml-auto text-[10px] opacity-40 hover:opacity-100">CERRAR</button>
                        )}
                    </div>
                )}

                <div className="mb-20 flex flex-col md:flex-row md:items-end justify-between gap-8">
                    <div>
                        <h1 className="font-serif italic text-6xl md:text-8xl text-white mb-6">Próximos <br /><span className="text-[#c5a059]">Lanzamientos</span> <span className="text-[10px] font-black tracking-widest text-white/20 not-italic">v5.1</span></h1>
                        <p className="text-[10px] font-bold uppercase tracking-[0.5em] text-white/40">Sincronización Crítica</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <button onClick={handleManualPush} disabled={status.type === 'loading'} className="px-8 py-4 bg-[#c5a059]/10 border border-[#c5a059]/30 text-[#c5a059] text-[10px] font-black uppercase tracking-[0.3em] hover:bg-[#c5a059] hover:text-black transition-all rounded-full disabled:opacity-50">
                            <i className={`fas ${status.type === 'loading' ? 'fa-spinner animate-spin' : 'fa-bell'} mr-3`}></i> Enviar Notif. de Hoy
                        </button>
                        <button onClick={() => fetchCurrentReleases(true)} disabled={loadingReleases || isSyncing} className="px-8 py-4 bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-[0.3em] hover:bg-[#c5a059] hover:text-black transition-all rounded-full disabled:opacity-30">
                            <i className={`fas fa-sync-alt mr-3 ${loadingReleases ? 'animate-spin' : ''}`}></i> Rastrear de nuevo
                        </button>
                    </div>
                </div>

                {(pendingSync.length > 0 || isSyncing) && (
                    <div className="mb-12 bg-[#c5a059]/10 border border-[#c5a059]/30 p-8 rounded-3xl animate-fade-in">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex items-center gap-6">
                                <div className="w-12 h-12 bg-[#c5a059] rounded-full flex items-center justify-center text-black shrink-0">
                                    <i className={`fas ${isSyncing ? 'fa-circle-notch animate-spin' : (status.type === 'error' ? 'fa-exclamation-triangle' : 'fa-magic')} text-xl`}></i>
                                </div>
                                <div>
                                    <h4 className="text-white font-bold text-lg">
                                        {isSyncing ? 'Sincronizando...' : (status.type === 'error' ? 'Error al sincronizar' : 'Nueva música detectada')}
                                    </h4>
                                    <p className="text-white/40 text-[10px] uppercase tracking-widest font-bold">
                                        {isSyncing ? (status.message || 'Sincronizando...') : (status.type === 'error' ? status.message : `${pendingSync.length} canciones listas para sincronizar.`)}
                                    </p>
                                </div>
                            </div>
                            {!isSyncing && (
                                <button onClick={() => handleAutoSync()} className="px-10 py-4 bg-[#c5a059] text-black text-[10px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all rounded-full min-w-[250px] shrink-0">
                                    Sincronizar Todo Ahora
                                </button>
                            )}
                        </div>
                        {!isSyncing && pendingSync.length > 0 && (
                            <div className="mt-6 pt-6 border-t border-[#c5a059]/20">
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#c5a059] mb-4">
                                    <i className="fas fa-list mr-2"></i>
                                    Canciones detectadas ({pendingSync.length})
                                </p>
                                <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                                    {pendingSync.map((item, i) => (
                                        <div key={i} className="flex items-center gap-3 text-sm bg-black/20 px-4 py-2.5 rounded-xl">
                                            <span className="text-white/30 font-mono text-xs w-5 text-right shrink-0">{i + 1}.</span>
                                            <span className="text-[#c5a059] font-bold shrink-0">{item.Artista}</span>
                                            <span className="text-white/30 shrink-0">—</span>
                                            <span className="text-white/90 truncate">{item.name}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                    <div className="lg:col-span-2">
                        <div className="bg-[#0f111a] border border-white/5 p-8 md:p-16 rounded-3xl shadow-2xl">
                            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                <div className="col-span-1 md:col-span-2">
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#c5a059] mb-4">Artista Principal</label>
                                    <select name="artista" value={formData.artista} onChange={handleChange} className="w-full bg-black/40 border-b border-white/10 py-4 text-xl text-white outline-none appearance-none cursor-pointer">
                                        <option value="Diosmasgym">Diosmasgym</option>
                                        <option value="Juan 614">Juan 614</option>
                                        <option value="Otro / Colaboración">Otro / Colaboración</option>
                                        {!['Diosmasgym', 'Juan 614', 'Otro / Colaboración'].includes(formData.artista) && (
                                            <option value={formData.artista}>{formData.artista}</option>
                                        )}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#c5a059] mb-4">Título del Lanzamiento</label>
                                    <input required type="text" name="titulo" value={formData.titulo} onChange={handleChange} placeholder="Nombre..." className="w-full bg-transparent border-b border-white/10 py-4 text-xl text-white outline-none" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#c5a059] mb-4">Fecha de Estreno</label>
                                    <input required type="date" name="fecha" value={formData.fecha} onChange={handleChange} className="w-full bg-transparent border-b border-white/10 py-4 text-xl text-white outline-none [color-scheme:dark]" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#c5a059] mb-4">Spotify URL</label>
                                    <input type="url" name="spotify" value={formData.spotify} onChange={handleChange} className="w-full bg-transparent border-b border-white/10 py-4 text-sm text-white outline-none" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#c5a059] mb-4">YouTube URL</label>
                                    <input type="url" name="youtube" value={formData.youtube} onChange={handleChange} className="w-full bg-transparent border-b border-white/10 py-4 text-sm text-white outline-none" />
                                </div>
                                <div className="col-span-1 md:col-span-2">
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#c5a059] mb-4">Portada (URL de la imagen)</label>
                                    <input type="url" name="imagen" value={formData.imagen} onChange={handleChange} className="w-full bg-transparent border-b border-white/10 py-4 text-sm text-white outline-none" />
                                </div>
                                <div className="col-span-1 md:col-span-2 mt-12 flex flex-col gap-4">
                                    <button disabled={status.type === 'loading'} type="submit" className="w-full py-8 text-[11px] font-black uppercase tracking-[0.5em] bg-[#c5a059] text-black hover:bg-white transition-all rounded-full">
                                        {status.type === 'loading' ? 'Guardando...' : (editingId ? 'Guardar Cambios' : 'Programar Lanzamiento')}
                                    </button>
                                    {editingId && (
                                        <button type="button" onClick={cancelEdit} className="w-full py-4 text-[10px] font-black uppercase tracking-[0.4em] border border-white/10 text-white/60 hover:text-white rounded-full">
                                            Cancelar edición
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>
                    </div>

                    <div className="lg:col-span-1">
                        <div className="bg-[#0f111a] border border-white/5 p-8 rounded-3xl h-full flex flex-col">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#c5a059] mb-8"><i className="fas fa-database mr-2"></i> Base de Datos</h3>
                            {loadingReleases ? (
                                <div className="py-20 text-center animate-pulse"><i className="fas fa-circle-notch animate-spin text-white/20 text-3xl"></i></div>
                            ) : (
                                <div className="space-y-6 overflow-y-auto max-h-[800px] pr-2 custom-scrollbar">
                                    {currentReleases.length === 0 ? (
                                        <p className="text-[10px] text-white/20 uppercase text-center py-10">Sin lanzamientos activos</p>
                                    ) : (
                                        currentReleases.map((rev, idx) => {
                                            const isToday = rev.releaseDate === new Date().toISOString().split('T')[0];
                                            const notifOn = notifPrefs[rev.name] !== false;
                                            return (
                                                <div key={idx} className={`bg-black/40 border p-6 rounded-2xl transition-all ${isToday ? 'border-[#c5a059]/40 shadow-[0_0_20px_rgba(197,160,89,0.1)]' : 'border-white/5'}`}>
                                                    {isToday && <div className="text-[#c5a059] text-[9px] font-black uppercase mb-3 animate-pulse">¡Estreno HOY!</div>}
                                                    <div className="flex items-start gap-4 mb-4">
                                                        {rev.coverImageUrl && <img src={rev.coverImageUrl} className="w-12 h-12 rounded object-cover" />}
                                                        <div className="flex-1 min-w-0">
                                                            <div className="text-[8px] font-black uppercase text-[#c5a059]">{rev.Artista}</div>
                                                            <div className="text-sm font-bold text-white truncate">{rev.name}</div>
                                                            <div className="text-[8px] text-white/40 mt-1 uppercase tracking-widest">{rev.releaseDate}</div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center justify-between pt-4 border-t border-white/5">
                                                        <div className="flex gap-4 items-center">
                                                            {rev.preSaveLink && <a href={rev.preSaveLink} target="_blank" rel="noreferrer" className="text-white/20 hover:text-[#1DB954]"><i className="fab fa-spotify"></i></a>}
                                                            {rev.id && (
                                                                <>
                                                                    <button onClick={() => startEdit(rev)} title="Editar" className="text-white/30 hover:text-[#c5a059]"><i className="fas fa-pen"></i></button>
                                                                    <button onClick={() => deleteRelease(rev)} title="Borrar" className="text-white/30 hover:text-red-400"><i className="fas fa-trash"></i></button>
                                                                </>
                                                            )}
                                                        </div>
                                                        <button onClick={() => toggleNotif(rev.name, notifOn)} className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-full border ${notifOn ? 'border-[#c5a059] text-[#c5a059]' : 'border-white/10 text-white/30'}`}>
                                                            {notifOn ? 'Notif. ON' : 'Notif. OFF'}
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(197, 160, 89, 0.2); border-radius: 10px; }
            `}</style>
        </div>
    );
};

export default ProximosLanzamientos;
