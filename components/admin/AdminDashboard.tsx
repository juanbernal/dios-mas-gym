import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchMusicCatalog, deduplicateCatalog } from '../../services/musicService';
import { MusicItem } from '../../types';
import WeeklyContentAssistant from './WeeklyContentAssistant';
import ResumenDelDia, { ResumenDatos } from './ResumenDelDia';
import { syncFetch } from '../../services/adminSync';
import { fetchMaintenanceStatus } from '../../services/maintenanceService';
import { readToolUsage } from '../../services/adminUsage';
import { getAdminSessionExpiry, logoutAdmin } from '../../services/adminKey';

const normalize = (text: string) => (text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [isInstalled, setIsInstalled] = useState(false);
    const [musicCatalog, setMusicCatalog] = useState<MusicItem[]>([]);
    const [isSyncingMusic, setIsSyncingMusic] = useState(false);
    const [lastMusicSync, setLastMusicSync] = useState<string>('Pendiente');
    const [toolSearch, setToolSearch] = useState('');
    const [favoriteToolIds, setFavoriteToolIds] = useState<string[]>(() => {
        try { return JSON.parse(localStorage.getItem('admin_favorite_tools') || '[]'); } catch { return []; }
    });
    const [recentToolIds, setRecentToolIds] = useState<string[]>(() => {
        try { return JSON.parse(localStorage.getItem('admin_recent_tools') || '[]'); } catch { return []; }
    });
    const [collapsedSections, setCollapsedSections] = useState<string[]>(() => {
        try { return JSON.parse(localStorage.getItem('admin_collapsed_sections') || '[]'); } catch { return []; }
    });
    const [showAssistant, setShowAssistant] = useState(() => localStorage.getItem('admin_show_assistant') !== '0');
    const [pendingPrayers, setPendingPrayers] = useState(0);
    const [pendingTestimonios, setPendingTestimonios] = useState(0);
    const [pendingOrders, setPendingOrders] = useState(0);
    const [maintenanceOn, setMaintenanceOn] = useState(false);
    const [resumen, setResumen] = useState<ResumenDatos>({ oraciones: null, testimonios: null, pedidos: null });
    const [showCatalogModal, setShowCatalogModal] = useState(false);
    const [catalogFilter, setCatalogFilter] = useState<'oficiales' | 'unicas' | 'raw' | 'diosmasgym' | 'juan614'>('oficiales');
    const [catalogSearch, setCatalogSearch] = useState('');
    const sessionExpiry = useMemo(() => getAdminSessionExpiry(), []);


    const loadMusicCatalog = async (forceRefresh = false) => {
        setIsSyncingMusic(true);
        try {
            const [diosmasgym, juan614] = await Promise.all([
                fetchMusicCatalog('diosmasgym', forceRefresh),
                fetchMusicCatalog('juan614', forceRefresh)
            ]);
            setMusicCatalog([
                ...diosmasgym.map(s => ({ ...s, artistGroup: 'diosmasgym' as const })),
                ...juan614.map(s => ({ ...s, artistGroup: 'juan614' as const }))
            ]);
            setLastMusicSync(new Date().toLocaleTimeString('es-US', { hour: '2-digit', minute: '2-digit' }));
        } catch (error) {
            console.error('Error sincronizando musica:', error);
        } finally {
            setIsSyncingMusic(false);
        }
    };

    useEffect(() => {
        // El SW ya se registra para todo el sitio desde index.tsx con scope '/',
        // que cubre /admin. Aqui solo forzamos un chequeo de actualizacion al entrar al panel.
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistration('/').then(reg => reg?.update());
        }

        // El manifiesto ahora se carga de forma estática en index.html para mayor fiabilidad

        // Comprobar si ya existe el evento capturado globalmente
        if ((window as any).deferredPWAEvent) {
            setDeferredPrompt((window as any).deferredPWAEvent);
        }

        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            console.log('✅ PWA: Capturado en Dashboard');
            setDeferredPrompt(e);
        };

        const handlePWAReady = () => {
            if ((window as any).deferredPWAEvent) {
                setDeferredPrompt((window as any).deferredPWAEvent);
            }
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('pwa-ready', handlePWAReady);

        // Solo marcar como admin por defecto si no se ha configurado previamente (para permitir apagar el filtro en analíticas)
        if (localStorage.getItem('pwa_admin_user') === null) {
            localStorage.setItem('pwa_admin_user', 'true');
            document.cookie = "is_admin_user=true; path=/; max-age=31536000; samesite=lax"; // Cookie de respaldo
        }
        if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true) {
            setIsInstalled(true);
        }

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('pwa-ready', handlePWAReady);
            // Opcional: no removemos el manifest para que la App siga funcionando tras instalar
        };
    }, []);

    useEffect(() => {
        loadMusicCatalog();

        syncFetch(`/api/oraciones?all=1&t=${Date.now()}`)
            .then(r => r.ok ? r.json() : [])
            .then(data => { if (Array.isArray(data)) { setPendingPrayers(data.filter((o: any) => o?.status === 'pendiente').length); setResumen(r => ({ ...r, oraciones: data })); } })
            .catch(() => {});

        syncFetch(`/api/testimonios?all=1&t=${Date.now()}`)
            .then(r => r.ok ? r.json() : [])
            .then(data => { if (Array.isArray(data)) { setPendingTestimonios(data.filter((t: any) => t?.status === 'pendiente').length); setResumen(r => ({ ...r, testimonios: data })); } })
            .catch(() => {});

        syncFetch('/api/tienda?op=pedidos')
            .then(r => r.ok ? r.json() : ({} as any))
            .then(data => {
                const pedidos: any[] = Array.isArray(data?.pedidos) ? data.pedidos : [];
                setResumen(r => ({ ...r, pedidos }));
                setPendingOrders(pedidos.filter(p => p?.estado === 'pagado' || p?.estado === 'error_printful' || (p?.estado === 'enviado_printful' && p?.printfulEstado === 'draft')).length);
            })
            .catch(() => {});

        fetchMaintenanceStatus()
            .then(s => setMaintenanceOn(!!s?.enabled))
            .catch(() => {});
    }, []);

    const handleInstall = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            setDeferredPrompt(null);
            setIsInstalled(true);
        }
    };

    // Secciones del panel, en el orden en que aparecen
    const sections = [
        { id: 'musica', title: 'Música y lanzamientos', icon: 'fa-compact-disc', color: '#c5a059', hint: 'Catálogo, estrenos, distribución y papeles de cada canción' },
        { id: 'letras', title: 'Letras', icon: 'fa-pen-nib', color: '#00ffcc', hint: 'Escribir, corregir y publicar letras' },
        { id: 'diseno', title: 'Imágenes y video', icon: 'fa-wand-magic-sparkles', color: '#a855f7', hint: 'Banners, portadas, stories y videos para redes' },
        { id: 'promo', title: 'Promoción y redes', icon: 'fa-bullhorn', color: '#3b82f6', hint: 'Enlaces, calendario y publicaciones' },
        { id: 'sitio', title: 'Tu sitio web', icon: 'fa-globe', color: '#ff4b2b', hint: 'Lo que ve la gente en diosmasgym.com' }
    ];

    const tools = [
        // ── Música y lanzamientos ──
        { id: 'proximos-lanzamientos', title: 'Próximos Lanzamientos', description: 'Programa tus estrenos con fecha y portada desde la base de datos de Google.', icon: 'fa-rocket', color: '#ff4b2b', route: '/admin/proximos-lanzamientos', section: 'musica' },
        { id: 'migracion', title: 'Migración a TooLost', description: 'Tu catálogo agrupado por disco con fecha, sello y género, para subirlo a TooLost y marcar tu avance.', icon: 'fa-compact-disc', color: '#a855f7', route: '/admin/migracion', section: 'musica' },
        { id: 'documentacion-ia', title: 'Documentación IA (TooLost)', description: 'El PDF que TooLost pide en "AI Documentation Required" para cada sencillo, EP o álbum.', icon: 'fa-shield-check', color: '#f59e0b', route: '/admin/documentacion-ia', section: 'musica' },
        { id: 'audio-studio', title: 'Audio Studio Pro', description: 'Sube tu WAV/MP3, edita metadatos ID3, marca el artwork, separa pistas y exporta todo corregido.', icon: 'fa-sliders', color: '#a855f7', route: '/admin/audio-studio', section: 'musica' },

        // ── Letras ──
        { id: 'letras-admin', title: 'Administrar Letras', description: 'Todas tus letras en un solo lugar: edita, corrige, cambia el artista, publica, pasa a borrador o sube nuevas.', icon: 'fa-pen-to-square', color: '#00ffcc', route: '/admin/letras', section: 'letras' },
        { id: 'lyrics-manager', title: 'Gestor de Letras (Blogger)', description: 'Tus letras de Blogger (publicadas y borradores) con historial de versiones y prueba de autoría.', icon: 'fa-file-lines', color: '#00ffcc', route: '/admin/lyrics-manager', section: 'letras' },
        { id: 'lyric-cleaner', title: 'Limpiador de Letras', description: 'Deja letras en bruto de IA con el formato de Musixmatch en segundos.', icon: 'fa-align-left', color: '#10b981', route: '/admin/lyric-cleaner', section: 'letras' },
        { id: 'lyric-studio', title: 'Lyric Studio Pro', description: 'Videos líricos sincronizados con el audio y efectos visuales.', icon: 'fa-clapperboard', color: '#00ffcc', route: '/admin/lyric-studio', section: 'letras' },

        // ── Imágenes y video ──
        { id: 'custom-promo', title: 'Studio HD (Banners)', description: '8 estilos de diseño (Dark Cinematic, Gold Luxury, Neon Noir...) exportados a 1920×1920.', icon: 'fa-wand-magic-sparkles', color: '#c5a059', route: '/admin/custom-promo', section: 'diseno' },
        { id: 'anuncio-studio', title: 'Anuncio Studio', description: 'Imágenes tipo anuncio con logo, titular, beneficios y tu página web para estrenos o eventos.', icon: 'fa-bullhorn', color: '#f26a1b', route: '/admin/anuncio-studio', section: 'diseno' },
        { id: 'promo-image', title: 'Promo de Canción', description: 'Imágenes para Instagram y Stories a partir de una canción del catálogo.', icon: 'fa-image', color: '#4a90d9', route: '/admin/promo-image', section: 'diseno' },
        { id: 'anti-ai-watermark', title: 'Marca en Fotos', description: 'Mando Ejecutivo: pon un versículo, tu logo, listones y redes a tus fotos, con recortes y filtros.', icon: 'fa-shield-halved', color: '#4a90d9', route: '/admin/watermark', section: 'diseno' },
        { id: 'municion-fe', title: 'Munición de Fe', description: 'Tarjetas con versículos o frases motivadoras en alta resolución.', icon: 'fa-quote-left', color: '#4a90d9', route: '/admin/municion-fe', section: 'diseno' },
        { id: 'top5-social', title: 'Top 5 Canciones', description: 'Imagen con tu Top 5 de canciones para redes.', icon: 'fa-list-ol', color: '#38bdf8', route: '/admin/top5-social', section: 'diseno' },
        { id: 'smartlink-video', title: 'Imagen de Smart Link', description: 'Imagen vertical 9:16 con el diseño de tu Smart Link para Stories.', icon: 'fa-mobile-screen', color: '#4a90d9', route: '/admin/smartlink-video', section: 'diseno' },
        { id: 'video-snippet', title: 'Video Snippet', description: 'Clip corto de una canción con su portada para Reels y TikTok.', icon: 'fa-film', color: '#ef4444', route: '/admin/video-snippet', section: 'diseno' },

        // ── Promoción y redes ──
        { id: 'smart-links', title: 'Smart Links', description: 'Enlaces únicos (pre-saves) con página propia para cada canción.', icon: 'fa-link', color: '#3b82f6', route: '/admin/smart-links', section: 'promo' },
        { id: 'link-bio', title: 'Link-in-Bio', description: 'Tu página de enlaces para Instagram y TikTok.', icon: 'fa-user-astronaut', color: '#4a90d9', route: '/admin/links', section: 'promo' },
        { id: 'content-calendar', title: 'Calendario de Contenido', description: 'Planea qué publicar cada día del mes.', icon: 'fa-calendar-week', color: '#38bdf8', route: '/admin/content-calendar', section: 'promo' },
        { id: 'redes-auto', title: 'Redes en Automático', description: 'Tus estrenos y una canción al día se publican solos en Instagram y Facebook.', icon: 'fa-robot', color: '#E1306C', route: '/admin/redes', section: 'promo' },
        { id: 'post-scheduler', title: 'Programar Posts', description: 'Arma publicaciones y déjalas en cola.', icon: 'fa-clock', color: '#fbbf24', route: '/admin/post-scheduler', section: 'promo' },

        // ── Tu sitio web ──
        { id: 'analytics', title: 'Centro de Análisis', description: 'Qué reflexiones y canciones están impactando más, en tiempo real.', icon: 'fa-chart-pie', color: '#4a90d9', route: '/admin/analytics', section: 'sitio' },
        { id: 'oraciones', title: 'Muro de Oración', description: 'Aprueba o borra las peticiones de oración que deja la comunidad.', icon: 'fa-hands-praying', color: '#4a90d9', route: '/admin/oraciones', section: 'sitio' },
        { id: 'testimonios', title: 'Testimonios', description: 'Publica o borra los testimonios que deja la comunidad en /testimonios.', icon: 'fa-star', color: '#c5a059', route: '/admin/testimonios', section: 'sitio' },
        { id: 'tienda', title: 'Tienda de Merch', description: 'Productos de Printful, precios en pesos y pedidos pagados con Mercado Pago.', icon: 'fa-shirt', color: '#009ee3', route: '/admin/tienda', section: 'sitio' },
        { id: 'rutinas', title: 'Rutinas Fe + Gym', description: 'Crea y edita rutinas de casa y gym con ejercicios, fotos y videos.', icon: 'fa-dumbbell', color: '#4a90d9', route: '/admin/rutinas', section: 'sitio' },
        { id: 'registro', title: 'Registro de Cambios', description: 'Qué se guardó o borró desde el panel, quién lo hizo y a qué hora.', icon: 'fa-history', color: '#7eb8f7', route: '/admin/registro', section: 'sitio' },
        { id: 'maintenance', title: 'Modo Mantenimiento', description: 'Apaga o prende la página para el público y elige el video de espera.', icon: 'fa-screwdriver-wrench', color: '#ff4b2b', route: '/admin/maintenance', section: 'sitio' }
    ];

    const sectionTitle = (id: string) => sections.find(s => s.id === id)?.title || '';
    // Más usadas: cuenta las visitas a cada ruta del panel (services/adminUsage)
    const routeKey = (route: string) => route.replace('/admin/', '');
    const usage = readToolUsage();
    const usageOf = (tool: typeof tools[number]) => usage[routeKey(tool.route)] || { n: 0, last: 0 };
    const mostUsedTools = tools
        .filter(tool => usageOf(tool).n > 0)
        .sort((a, b) => usageOf(b).n - usageOf(a).n || usageOf(b).last - usageOf(a).last)
        .slice(0, 6);
    const recentTools = (mostUsedTools.length > 0 ? mostUsedTools : recentToolIds
        .map(id => tools.find(tool => tool.id === id))
        .filter(Boolean)) as typeof tools;
    const favoriteTools = favoriteToolIds
        .map(id => tools.find(tool => tool.id === id))
        .filter(Boolean) as typeof tools;
    const searchTerm = normalize(toolSearch.trim());
    const searchResults = searchTerm
        ? tools.filter(tool => normalize(`${tool.title} ${tool.description} ${sectionTitle(tool.section)}`).includes(searchTerm))
        : [];

    const openTool = (tool: typeof tools[number]) => {
        const nextRecent = [tool.id, ...recentToolIds.filter(id => id !== tool.id)].slice(0, 4);
        setRecentToolIds(nextRecent);
        localStorage.setItem('admin_recent_tools', JSON.stringify(nextRecent));
        if (tool.route) navigate(tool.route);
    };

    const toggleFavorite = (toolId: string) => {
        const nextFavorites = favoriteToolIds.includes(toolId)
            ? favoriteToolIds.filter(id => id !== toolId)
            : [toolId, ...favoriteToolIds];
        setFavoriteToolIds(nextFavorites);
        localStorage.setItem('admin_favorite_tools', JSON.stringify(nextFavorites));
    };

    const deduplicatedMusic = deduplicateCatalog(musicCatalog);

    const isOfficialType = (type?: string) => {
        if (!type) return false;
        const t = type.toLowerCase();
        return t.includes('sencillo') || t.includes('álbum') || t.includes('album') || t.includes('ep') || t.includes('single');
    };

    const musicStats = {
        official: musicCatalog.filter(song => isOfficialType(song.type)).length,
        dedupTotal: deduplicatedMusic.length,
        autoSync: musicCatalog.filter(song => !isOfficialType(song.type)).length,
        totalRaw: musicCatalog.length,
        diosmasgym: deduplicatedMusic.filter(song => song.artist.toLowerCase().includes('dios')).length,
        juan614: deduplicatedMusic.filter(song => song.artist.toLowerCase().includes('juan')).length,
        missingCover: deduplicatedMusic.filter(song => !song.cover).length,
        missingDate: deduplicatedMusic.filter(song => !song.date).length,
        latest: [...deduplicatedMusic]
            .filter(song => song.date)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    };

    const filteredModalCatalog = useMemo(() => {
        let list: MusicItem[] = [];
        if (catalogFilter === 'oficiales') {
            list = musicCatalog.filter(s => isOfficialType(s.type));
        } else if (catalogFilter === 'unicas') {
            list = deduplicatedMusic;
        } else if (catalogFilter === 'raw') {
            list = musicCatalog.filter(s => !isOfficialType(s.type));
        } else if (catalogFilter === 'diosmasgym') {
            list = deduplicatedMusic.filter(s => s.artist.toLowerCase().includes('dios'));
        } else if (catalogFilter === 'juan614') {
            list = deduplicatedMusic.filter(s => s.artist.toLowerCase().includes('juan'));
        }

        if (catalogSearch.trim()) {
            const query = catalogSearch.toLowerCase().trim();
            list = list.filter(s => 
                (s.name && s.name.toLowerCase().includes(query)) ||
                (s.artist && s.artist.toLowerCase().includes(query)) ||
                (s.type && s.type.toLowerCase().includes(query))
            );
        }
        return list;
    }, [catalogFilter, catalogSearch, musicCatalog, deduplicatedMusic]);


    const toggleSection = (sectionId: string) => {
        const next = collapsedSections.includes(sectionId)
            ? collapsedSections.filter(id => id !== sectionId)
            : [...collapsedSections, sectionId];
        setCollapsedSections(next);
        localStorage.setItem('admin_collapsed_sections', JSON.stringify(next));
    };

    const toggleAssistant = () => {
        const next = !showAssistant;
        setShowAssistant(next);
        localStorage.setItem('admin_show_assistant', next ? '1' : '0');
    };

    const renderToolCard = (tool: typeof tools[number], showSection = false) => (
        <div
            key={tool.id}
            onClick={() => openTool(tool)}
            className="group bg-[#0f111a] border border-white/5 p-5 rounded-2xl cursor-pointer hover:border-[#4a90d9]/40 transition-all hover:-translate-y-1 relative"
        >
            <button
                onClick={(event) => {
                    event.stopPropagation();
                    toggleFavorite(tool.id);
                }}
                className={`absolute top-4 right-4 z-10 w-7 h-7 rounded-full border transition-all ${favoriteToolIds.includes(tool.id) ? 'bg-[#4a90d9] border-[#4a90d9] text-black' : 'bg-white/5 border-white/10 text-white/20 hover:text-white'}`}
                title={favoriteToolIds.includes(tool.id) ? 'Quitar de favoritas' : 'Marcar como favorita'}
            >
                <i className="fas fa-star text-[9px]"></i>
            </button>
            <div className="flex items-center gap-3 mb-3 pr-8">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/5"
                     style={{ backgroundColor: `${tool.color}10`, color: tool.color }}>
                    <i className={`fas ${tool.icon}`}></i>
                </div>
                <div className="min-w-0">
                    {showSection && <p className="text-[8px] font-black uppercase tracking-widest text-white/20 mb-0.5">{sectionTitle(tool.section)}</p>}
                    <h4 className="text-white font-bold text-sm leading-tight group-hover:text-[#4a90d9] transition-colors">{tool.title}</h4>
                </div>
            </div>
            <p className="text-white/35 text-[11px] leading-relaxed">{tool.description}</p>
        </div>
    );

    // Avisos de lo que está esperando (cada uno falla en silencio si su servicio no responde)
    const pendingItems: { label: string; icon: string; color: string; route?: string; onClick?: () => void }[] = [];
    if (maintenanceOn) pendingItems.push({ label: 'La página está en mantenimiento', icon: 'fa-triangle-exclamation', color: '#ff4b2b', route: '/admin/maintenance' });
    if (pendingPrayers > 0) pendingItems.push({ label: `${pendingPrayers} ${pendingPrayers === 1 ? 'oración por revisar' : 'oraciones por revisar'}`, icon: 'fa-hands-praying', color: '#4a90d9', route: '/admin/oraciones' });
    if (pendingTestimonios > 0) pendingItems.push({ label: `${pendingTestimonios} ${pendingTestimonios === 1 ? 'testimonio por revisar' : 'testimonios por revisar'}`, icon: 'fa-star', color: '#c5a059', route: '/admin/testimonios' });
    if (pendingOrders > 0) pendingItems.push({ label: `${pendingOrders} ${pendingOrders === 1 ? 'pedido necesita' : 'pedidos necesitan'} acción`, icon: 'fa-shirt', color: '#009ee3', route: '/admin/tienda' });
    if (musicStats.missingCover > 0) pendingItems.push({ label: `${musicStats.missingCover} ${musicStats.missingCover === 1 ? 'canción sin portada' : 'canciones sin portada'}`, icon: 'fa-image', color: '#c5a059', onClick: () => { setCatalogFilter('unicas'); setShowCatalogModal(true); } });

    return (
        <div className="min-h-screen bg-transparent pt-32 pb-40 px-6 md:px-8 font-sans relative z-10">
            <div className="max-w-7xl mx-auto">
                {/* Header / Saludo Premium */}
                <div className="mb-12 md:mb-20 flex flex-col lg:flex-row lg:items-end justify-between gap-8 md:gap-10">
                    <div className="text-left">
                        <h1 className="text-[7px] md:text-[10px] font-black uppercase tracking-[0.3em] md:tracking-[0.6em] text-[#4a90d9] mb-3 md:mb-4 flex items-center gap-2 md:gap-4">
                            <span className="w-6 md:w-12 h-px bg-[#4a90d9]/30"></span> Mando Ejecutivo
                        </h1>
                        <h2 className="h1-gothic text-5xl md:text-8xl text-white leading-tight">
                            Hola, <span className="text-[#4a90d9] drop-shadow-[0_0_30px_rgba(197,160,89,0.2)]">Juan</span>
                        </h2>
                    </div>

                    {/* Stats Compactos (Quick Look) */}
                    <div className="flex items-center gap-6 md:gap-12 border-l border-white/5 pl-6 md:pl-12 h-fit mb-2 md:mb-4">
                        <div className="text-left">
                            <p className="text-[8px] md:text-[9px] font-black text-white/20 uppercase tracking-[0.3em] mb-1 md:mb-2">Build</p>
                            <p className="text-[10px] md:text-xs font-mono text-white/60">v5.0.4 Premium</p>
                        </div>
                        <div className="text-left">
                            <p className="text-[8px] md:text-[9px] font-black text-white/20 uppercase tracking-[0.3em] mb-1 md:mb-2">Estado</p>
                            <div className="flex items-center gap-2">
                                <div className={`w-1.5 h-1.5 md:w-2 md:h-2 rounded-full animate-pulse ${isInstalled ? 'bg-green-500' : 'bg-[#4a90d9]'}`}></div>
                                <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-white/80">
                                    {isInstalled ? 'Instalado' : 'Navegador'}
                                </p>
                            </div>
                        </div>
                        <div className="text-left">
                            <p className="text-[8px] md:text-[9px] font-black text-white/20 uppercase tracking-[0.3em] mb-1 md:mb-2">
                                {sessionExpiry ? `Sesión hasta ${sessionExpiry.toLocaleTimeString('es-US', { hour: 'numeric', minute: '2-digit' })}` : 'Sesión'}
                            </p>
                            <button
                                onClick={logoutAdmin}
                                className="flex items-center gap-2 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-red-400 transition-colors"
                            >
                                <i className="fas fa-door-open"></i> Cerrar sesión
                            </button>
                        </div>
                    </div>
                </div>

                {/* Resumen de las últimas 24 horas, avisos al celular y último cambio */}
                <ResumenDelDia {...resumen} />

                {/* Pendientes: lo que necesita tu atención hoy */}
                {pendingItems.length > 0 && (
                    <div className="mb-12">
                        <p className="text-[9px] font-black uppercase tracking-[0.4em] text-white/30 mb-4">Necesita tu atención</p>
                        <div className="flex flex-wrap gap-3">
                            {pendingItems.map(item => (
                                <button
                                    key={item.label}
                                    onClick={() => item.onClick ? item.onClick() : navigate(item.route!)}
                                    className="flex items-center gap-3 bg-[#0f111a] border rounded-2xl px-5 py-4 hover:-translate-y-0.5 transition-all text-left"
                                    style={{ borderColor: `${item.color}55` }}
                                >
                                    <i className={`fas ${item.icon}`} style={{ color: item.color }}></i>
                                    <span className="text-xs font-bold text-white">{item.label}</span>
                                    <i className="fas fa-arrow-right text-[9px] text-white/30"></i>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Grid Superior: Instalación + Stats Rápidos */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16">
                    {/* Tarjeta de Instalación (si no está instalada) */}
                    {!isInstalled && (
                        <div className="lg:col-span-8 bg-[#0f111a] border border-[#4a90d9]/20 rounded-[2.5rem] p-8 md:p-10 relative overflow-hidden group shadow-2xl">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-[#4a90d9]/5 rounded-full blur-[100px] -mr-32 -mt-32"></div>
                            <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
                                <div className="w-20 h-20 bg-gradient-to-br from-[#4a90d9] to-[#8B5A2B] rounded-3xl flex items-center justify-center shrink-0 shadow-2xl rotate-3 group-hover:rotate-0 transition-all duration-500">
                                    <i className="fas fa-rocket text-black text-3xl"></i>
                                </div>
                                <div className="flex-1 text-center md:text-left">
                                    <h3 className="text-2xl font-serif italic text-white mb-2">Instala la app de Diosmasgym</h3>
                                    <p className="text-white/40 text-sm max-w-md">Es la misma app que usan tus visitantes. Para entrar aquí, deja presionado su ícono y toca Panel.</p>
                                </div>
                                <button 
                                    onClick={handleInstall}
                                    className="px-10 py-5 bg-[#4a90d9] text-black text-[10px] font-black uppercase tracking-[0.3em] rounded-2xl hover:bg-white transition-all transform active:scale-95 shadow-xl"
                                >
                                    Instalar App
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Stats Compactos (Bento Style) */}
                    <div className={`${isInstalled ? 'lg:col-span-12' : 'lg:col-span-4'} grid grid-cols-2 md:grid-cols-4 gap-4 h-full`}>
                        <div 
                            onClick={() => { setCatalogFilter('oficiales'); setShowCatalogModal(true); }}
                            className="bg-[#0f111a] border border-[#c5a059]/40 rounded-3xl p-6 flex flex-col justify-between cursor-pointer hover:border-[#c5a059] hover:bg-[#c5a059]/5 transition-all group"
                        >
                            <div className="flex items-center justify-between">
                                <i className="fas fa-compact-disc text-[#c5a059] text-xl"></i>
                                <span className="text-[8px] font-black uppercase tracking-widest text-[#c5a059] opacity-0 group-hover:opacity-100 transition-opacity">Ver Lista →</span>
                            </div>
                            <div>
                                <p className="text-3xl font-serif italic text-white">{musicStats.official}</p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-[#c5a059]">Lanzamientos Oficiales</p>
                            </div>
                        </div>

                        <div 
                            onClick={() => { setCatalogFilter('unicas'); setShowCatalogModal(true); }}
                            className="bg-[#0f111a] border border-white/5 rounded-3xl p-6 flex flex-col justify-between cursor-pointer hover:border-[#4a90d9]/40 hover:bg-[#4a90d9]/5 transition-all group"
                        >
                            <div className="flex items-center justify-between">
                                <i className="fas fa-music text-[#4a90d9] text-xl"></i>
                                <span className="text-[8px] font-black uppercase tracking-widest text-[#4a90d9] opacity-0 group-hover:opacity-100 transition-opacity">Ver Lista →</span>
                            </div>
                            <div>
                                <p className="text-3xl font-serif italic text-white">{musicStats.dedupTotal}</p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-white/40">Canciones Únicas</p>
                            </div>
                        </div>

                        <div 
                            onClick={() => { setCatalogFilter('raw'); setShowCatalogModal(true); }}
                            className="bg-[#0f111a] border border-white/5 rounded-3xl p-6 flex flex-col justify-between cursor-pointer hover:border-red-500/40 hover:bg-red-500/5 transition-all group"
                        >
                            <div className="flex items-center justify-between">
                                <i className="fab fa-youtube text-red-500/80 text-xl"></i>
                                <span className="text-[8px] font-black uppercase tracking-widest text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">Ver Lista →</span>
                            </div>
                            <div>
                                <p className="text-3xl font-serif italic text-white">{musicStats.autoSync}</p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-white/30">Sync YouTube Raw</p>
                            </div>
                        </div>

                        <div className="bg-[#0f111a] border border-white/5 rounded-3xl p-6 flex flex-col justify-between">
                            <i className="fas fa-rotate text-white/20 text-xl"></i>
                            <div>
                                <p className="text-xs font-bold text-white/60">{lastMusicSync}</p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-white/20">Última Sync</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
                    {[
                        { label: 'Nueva Letra', icon: 'fa-file-circle-plus', route: '/admin/letras', color: '#00ffcc' },
                        { label: 'Nuevo Post', icon: 'fa-bullhorn', route: '/admin/post-scheduler', color: '#fbbf24' },
                        { label: 'Smart Link', icon: 'fa-link', route: '/admin/smart-links', color: '#3b82f6' },
                        { label: 'Calendario', icon: 'fa-calendar-plus', route: '/admin/content-calendar', color: '#38bdf8' }
                    ].map(action => (
                        <button
                            key={action.label}
                            onClick={() => navigate(action.route)}
                            className="bg-[#0f111a] border border-white/5 rounded-3xl p-5 text-left hover:-translate-y-1 hover:border-[#4a90d9]/30 transition-all group"
                        >
                            <i className={`fas ${action.icon} text-xl mb-6`} style={{ color: action.color }}></i>
                            <p className="text-white text-xs font-black uppercase tracking-widest group-hover:text-[#4a90d9] transition-colors">{action.label}</p>
                        </button>
                    ))}
                </div>

                {/* Herramientas, agrupadas por lo que vas a hacer */}
                <div className="mb-20">
                    <div className="flex flex-col xl:flex-row xl:items-center gap-6 mb-10">
                        <h3 className="text-white text-[11px] font-black uppercase tracking-[0.6em] shrink-0">Herramientas</h3>
                        <div className="h-px bg-white/5 flex-1"></div>
                        <div className="relative w-full xl:w-80">
                            <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-white/20 text-xs"></i>
                            <input
                                value={toolSearch}
                                onChange={e => setToolSearch(e.target.value)}
                                placeholder="Buscar herramienta..."
                                className="w-full bg-[#0f111a] border border-white/10 rounded-full pl-11 pr-10 py-3 text-xs text-white outline-none focus:border-[#4a90d9]/40"
                            />
                            {toolSearch && (
                                <button onClick={() => setToolSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white" title="Borrar búsqueda">
                                    <i className="fas fa-xmark text-xs"></i>
                                </button>
                            )}
                        </div>
                    </div>

                    {searchTerm ? (
                        <div className="mb-12">
                            <p className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 mb-4">{searchResults.length} resultado{searchResults.length === 1 ? '' : 's'}</p>
                            {searchResults.length === 0
                                ? <p className="text-white/30 text-sm">No hay herramientas con “{toolSearch}”.</p>
                                : <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">{searchResults.map(tool => renderToolCard(tool, true))}</div>}
                        </div>
                    ) : (
                        <>
                            {favoriteTools.length > 0 && (
                                <div className="mb-12">
                                    <p className="text-[9px] font-black uppercase tracking-[0.4em] text-[#4a90d9] mb-4"><i className="fas fa-star mr-2"></i>Tus favoritas</p>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {favoriteTools.map(tool => renderToolCard(tool, true))}
                                    </div>
                                </div>
                            )}

                            {recentTools.length > 0 && (
                                <div className="mb-12">
                                    <p className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 mb-4">{mostUsedTools.length > 0 ? 'Las que más usas' : 'Últimas usadas'}</p>
                                    <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                                        {recentTools.map(tool => (
                                            <button
                                                key={tool.id}
                                                onClick={() => openTool(tool)}
                                                className="shrink-0 bg-white/[0.03] border border-white/5 rounded-2xl px-5 py-4 flex items-center gap-3 hover:border-[#4a90d9]/30 transition-all"
                                            >
                                                <i className={`fas ${tool.icon}`} style={{ color: tool.color }}></i>
                                                <span className="text-[10px] font-bold text-white/70">{tool.title}</span>
                                                {usageOf(tool).n > 0 && <span className="text-[9px] font-mono text-white/30">{usageOf(tool).n}×</span>}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="space-y-4">
                                {sections.map(section => {
                                    const sectionTools = tools.filter(tool => tool.section === section.id);
                                    const isOpen = !collapsedSections.includes(section.id);
                                    return (
                                        <div key={section.id} className="bg-white/[0.015] border border-white/5 rounded-[2rem]">
                                            <button
                                                onClick={() => toggleSection(section.id)}
                                                className="w-full flex items-center gap-4 p-5 md:p-6 text-left"
                                            >
                                                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${section.color}15`, color: section.color }}>
                                                    <i className={`fas ${section.icon}`}></i>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-white font-bold text-sm md:text-base">{section.title} <span className="text-white/25 font-normal text-xs ml-1">{sectionTools.length}</span></h4>
                                                    <p className="text-white/30 text-[10px] md:text-xs truncate">{section.hint}</p>
                                                </div>
                                                <i className={`fas fa-chevron-down text-white/30 text-xs transition-transform ${isOpen ? 'rotate-180' : ''}`}></i>
                                            </button>
                                            {isOpen && (
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 px-5 pb-5 md:px-6 md:pb-6">
                                                    {sectionTools.map(tool => renderToolCard(tool))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>

                {/* Asistente semanal (se puede plegar) */}
                <div className="mb-16">
                    <button
                        onClick={toggleAssistant}
                        className="w-full flex items-center gap-4 mb-6 text-left"
                    >
                        <h3 className="text-white text-[11px] font-black uppercase tracking-[0.6em] shrink-0">Asistente de la semana</h3>
                        <div className="h-px bg-white/5 flex-1"></div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/30">{showAssistant ? 'Ocultar' : 'Mostrar'}</span>
                        <i className={`fas fa-chevron-down text-white/30 text-xs transition-transform ${showAssistant ? 'rotate-180' : ''}`}></i>
                    </button>
                    {showAssistant && <WeeklyContentAssistant catalog={deduplicatedMusic} />}
                </div>

                {/* Footer del Catálogo (Más discreto) */}
                <div className="border-t border-white/5 pt-20">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 opacity-60 hover:opacity-100 transition-opacity">
                        <div className="flex items-center gap-8">
                            <img src="/logo-diosmasgym.png" className="w-12 h-12 grayscale opacity-50" alt="Logo" />
                            <div>
                                <p className="text-white text-xs font-bold mb-1">Base de Datos Centralizada</p>
                                <p className="text-white/30 text-[10px] uppercase tracking-widest">Conectado a Google Sheets Cloud</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <button 
                                onClick={() => loadMusicCatalog(true)}
                                disabled={isSyncingMusic}
                                className="text-[9px] font-black uppercase tracking-[0.4em] text-white/40 hover:text-[#4a90d9] transition-all flex items-center gap-3"
                            >
                                <i className={`fas ${isSyncingMusic ? 'fa-spinner fa-spin' : 'fa-rotate'}`}></i>
                                Sincronizar Catálogo
                            </button>
                            <span className="w-1 h-1 rounded-full bg-white/10"></span>
                            <button 
                                onClick={() => { setCatalogFilter('oficiales'); setShowCatalogModal(true); }}
                                className="text-[9px] font-black uppercase tracking-[0.4em] text-[#c5a059] hover:text-white transition-all flex items-center gap-2"
                            >
                                <i className="fas fa-list font-normal"></i>
                                Explorar Catálogo
                            </button>
                            <span className="w-1 h-1 rounded-full bg-white/10"></span>
                            <button 
                                onClick={() => navigate('/')}
                                className="text-[9px] font-black uppercase tracking-[0.4em] text-white/40 hover:text-white transition-all"
                            >
                                Ver Web Pública
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* MODAL DE EXPLORADOR DE CATÁLOGO */}
            {showCatalogModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 md:p-8 animate-fade-in">
                    <div className="bg-[#0f111a] border border-white/10 rounded-[2.5rem] w-full max-w-5xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
                        {/* Header del Modal */}
                        <div className="p-6 md:p-8 border-b border-white/5 flex items-center justify-between gap-4">
                            <div>
                                <h3 className="text-xl md:text-2xl font-serif italic text-white flex items-center gap-3">
                                    <i className="fas fa-compact-disc text-[#c5a059]"></i> Explorador del Catálogo Oficial
                                </h3>
                                <p className="text-white/40 text-xs mt-1">
                                    Visualiza e inspecciona todas las canciones del catálogo en vivo.
                                </p>
                            </div>
                            <button
                                onClick={() => setShowCatalogModal(false)}
                                className="w-10 h-10 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white flex items-center justify-center hover:bg-white/10 transition-all"
                            >
                                <i className="fas fa-xmark text-lg"></i>
                            </button>
                        </div>

                        {/* Tabs de Filtro & Búsqueda */}
                        <div className="p-6 md:px-8 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/[0.01]">
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { id: 'oficiales', label: '🌟 Lanzamientos Oficiales', count: musicStats.official, color: '#c5a059' },
                                    { id: 'unicas', label: '🎵 Canciones Únicas', count: musicStats.dedupTotal, color: '#4a90d9' },
                                    { id: 'raw', label: '🔴 YouTube Sync', count: musicStats.autoSync, color: '#ef4444' },
                                    { id: 'diosmasgym', label: '📱 Diosmasgym', count: musicStats.diosmasgym, color: '#2563eb' },
                                    { id: 'juan614', label: '🤠 Juan 614', count: musicStats.juan614, color: '#d97706' },
                                ].map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setCatalogFilter(tab.id as any)}
                                        className={`px-4 py-2 rounded-full border text-[9px] font-black uppercase tracking-widest transition-all ${
                                            catalogFilter === tab.id
                                                ? 'bg-[#4a90d9] text-black border-[#4a90d9]'
                                                : 'bg-white/5 text-white/50 border-white/10 hover:text-white'
                                        }`}
                                    >
                                        {tab.label} <span className="opacity-60 ml-1">({tab.count})</span>
                                    </button>
                                ))}
                            </div>

                            <div className="relative w-full md:w-64">
                                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-white/30 text-xs"></i>
                                <input
                                    type="text"
                                    value={catalogSearch}
                                    onChange={e => setCatalogSearch(e.target.value)}
                                    placeholder="Buscar por nombre..."
                                    className="w-full bg-white/5 border border-white/10 rounded-full pl-10 pr-4 py-2 text-xs text-white outline-none focus:border-[#4a90d9]"
                                />
                            </div>
                        </div>

                        {/* Lista de Canciones */}
                        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
                            {filteredModalCatalog.length === 0 ? (
                                <div className="text-center py-16 text-white/30">
                                    <i className="fas fa-folder-open text-4xl mb-3 block opacity-30"></i>
                                    <p className="text-sm font-mono">No se encontraron canciones en esta categoría.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {filteredModalCatalog.map((item, idx) => {
                                        const isOfficial = isOfficialType(item.type);
                                        return (
                                            <div
                                                key={item.id + '_' + idx}
                                                className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-4 hover:border-white/20 transition-all group"
                                            >
                                                <div className="flex items-center gap-4 min-w-0">
                                                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-black/40 border border-white/10 shrink-0 relative">
                                                        {item.cover ? (
                                                            <img src={item.cover} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-white/20 text-xs">
                                                                <i className="fas fa-music"></i>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                            <span className={`text-[7px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${
                                                                isOfficial
                                                                    ? 'bg-[#c5a059]/20 text-[#c5a059] border border-[#c5a059]/40'
                                                                    : 'bg-white/5 text-white/40 border border-white/10'
                                                            }`}>
                                                                {item.type || 'Canción'}
                                                            </span>
                                                            <span className="text-[8px] text-white/30 font-mono">
                                                                {item.artist}
                                                            </span>
                                                        </div>
                                                        <h4 className="text-white text-xs font-bold truncate group-hover:text-[#4a90d9] transition-colors">
                                                            {item.name}
                                                        </h4>
                                                        {item.date && (
                                                            <p className="text-[8px] text-white/20 font-mono mt-0.5">
                                                                {item.date.split('T')[0]}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                {item.url && (
                                                    <a
                                                        href={item.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-white hover:bg-[#4a90d9] hover:border-[#4a90d9] transition-all shrink-0"
                                                        title="Escuchar / Ver enlace"
                                                    >
                                                        <i className="fas fa-external-link-alt text-xs"></i>
                                                    </a>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 md:px-8 border-t border-white/5 flex items-center justify-between bg-black/40 text-[9px] font-black uppercase tracking-widest text-white/40">
                            <span>Mostrando {filteredModalCatalog.length} de {musicCatalog.length} registros</span>
                            <button
                                onClick={() => setShowCatalogModal(false)}
                                className="px-6 py-2 bg-white/10 text-white hover:bg-white hover:text-black transition-all rounded-xl text-[8px]"
                            >
                                Cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
