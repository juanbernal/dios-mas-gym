import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as piexif from 'piexifjs';
import { fetchAllSavedLyrics } from '../../services/musicService';
import { FUENTES, cargarFuentes } from './mando/fuentes';
import { VERSICULO_INICIAL, Versiculo, dibujarVersiculo } from './mando/versiculo';
import { FONDOS, crearFondo, cssFondo } from './mando/fondos';
import VersiculoPanel from './mando/VersiculoPanel';

type QueueItem = { id: string; name: string; src: string; width: number; height: number };

const SETTINGS_KEY = 'mando_ejecutivo_settings_v1';

// Valores iniciales de todos los ajustes (los mismos de los useState)
const DEFAULT_SETTINGS: Record<string, any> = {
    logoSelection: 'mando',
    logoSize: 19,
    logoOpacity: 100,
    logoPosition: 'bottom-right',
    showText: true,
    textPosition: 'bottom',
    textStyle: 'classic',
    ribbonStyle: 'none',
    ribbonText: '#PuroSeñorJesucristoCompa',
    ribbonColor: 'gold',
    ribbonOpacity: 90,
    showSocials: true,
    socialText: '@diosmasgym',
    socialInstagram: true,
    socialTikTok: true,
    socialYouTube: true,
    socialFacebook: true,
    socialSpotify: true,
    socialX: true,
    socialPosition: 'bottom-left',
    socialColor: 'white',
    socialBackground: true,
    socialOpacity: 90,
    socialBlockStyle: 'imperial-gold',
    socialLayout: 'classic-compact',
    socialPaddingScale: 1.0,
    socialIconScale: 1.1,
    socialGapScale: 1.0,
    socialFontSizeVal: 1.6,
    exportFormat: 'png',
    frameStyle: 'none',
    frameOpacity: 100,
    vignetteEnabled: false,
    vignetteStrength: 50,
    showMusicPlatforms: true,
    musicPlatformsText: 'Escucha nuestra música en:',
    musicSpotify: true,
    musicApple: true,
    musicYouTube: true,
    musicAmazon: true,
    musicTidal: true,
    musicDeezer: true,
    musicAudiomack: true,
    watermarkEnabled: true,
    watermarkStyle: 'diagonal',
    watermarkText: '#PuroSeñorJesucristoCompa',
    watermarkOpacity: 8,
    watermarkSize: 35,
    injectExif: true,
    // Foto: recorte por formato y ajustes de color
    cropFormat: 'original',
    cropX: 50,
    cropY: 50,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    warmth: 0,
    // Frase sobre la imagen (por ejemplo, de una letra)
    quoteText: '',
    quoteFont: 'serif',
    quotePosition: 'center',
    quoteSize: 6,
    quoteColor: 'white',
    // Versículo opcional (texto, cita y diseño)
    verse: VERSICULO_INICIAL,
};

const PLANTILLAS_KEY = 'mando_ejecutivo_plantillas_v1';

// Formatos de recorte (ancho / alto)
const CROP_FORMATS: { id: string; label: string; hint: string; ratio: number }[] = [
    { id: 'original', label: 'Original', hint: 'Sin recortar', ratio: 0 },
    { id: '1:1', label: 'Post 1:1', hint: 'Instagram / Facebook cuadrado', ratio: 1 },
    { id: '4:5', label: 'Vertical 4:5', hint: 'Post vertical de Instagram', ratio: 4 / 5 },
    { id: '9:16', label: 'Historia 9:16', hint: 'Historias, Reels, TikTok y Shorts', ratio: 9 / 16 },
    { id: '16:9', label: 'YouTube 16:9', hint: 'Miniatura o portada de YouTube', ratio: 16 / 9 },
];

// Filtros listos: brillo, contraste, saturacion, calidez
const FILTROS: { id: string; label: string; v: [number, number, number, number] }[] = [
    { id: 'natural', label: 'Natural', v: [0, 0, 0, 0] },
    { id: 'cine', label: 'Cine', v: [-5, 20, -15, 10] },
    { id: 'bn', label: 'B/N dramático', v: [0, 35, -100, 0] },
    { id: 'dorado', label: 'Dorado', v: [5, 10, 10, 30] },
    { id: 'frio', label: 'Frío', v: [0, 10, -10, -30] },
    { id: 'vivo', label: 'Vivo', v: [5, 15, 35, 0] },
];

const QUOTE_FONTS: typeof FUENTES = {
    serif: FUENTES.elegante,
    classic: FUENTES.clasica,
    poster: FUENTES.cartel,
    bold: FUENTES.fuerte,
    clean: FUENTES.limpia,
    script: FUENTES.manuscrita,
};

// Perfiles de un clic (los ajustes que no se mencionan se conservan)
const PRESETS: { id: string; label: string; icon: string; hint: string; settings: Record<string, any> }[] = [
    { id: 'lanzamiento', label: 'Lanzamiento', icon: 'fa-compact-disc', hint: 'Dorado y elegante, para anunciar una canción nueva',
      settings: { logoSelection: 'diosmasgym', showSocials: true, showMusicPlatforms: true, ribbonStyle: 'bottom', ribbonColor: 'gold', watermarkEnabled: false, frameStyle: 'luxury-gold', vignetteEnabled: true, vignetteStrength: 40, brightness: 0, contrast: 10, saturation: 10, warmth: 15 } },
    { id: 'versiculo', label: 'Versículo', icon: 'fa-book-bible', hint: 'Limpio, oscuro y con el versículo al centro',
      settings: { logoSelection: 'diosmasgym', logoSize: 12, showSocials: false, showMusicPlatforms: false, showText: true, ribbonStyle: 'none', watermarkEnabled: false, frameStyle: 'none', vignetteEnabled: true, vignetteStrength: 60, brightness: -15, contrast: 5, saturation: -25, warmth: 0, logoPosition: 'top-left', textPosition: 'bottom', textStyle: 'classic', verse: { activo: true, diseno: 'limpio', fuente: 'elegante', color: 'white', alinear: 'center', tamano: 6.5, ancho: 80, x: 50, y: 50, oscurecer: 25 } } },
    { id: 'gym', label: 'Gym', icon: 'fa-dumbbell', hint: 'Oscuro, con mucho contraste y fuerza',
      settings: { logoSelection: 'mando', showSocials: true, showMusicPlatforms: false, ribbonStyle: 'none', watermarkEnabled: false, frameStyle: 'none', vignetteEnabled: true, vignetteStrength: 70, brightness: -5, contrast: 30, saturation: -35, warmth: 0, quoteFont: 'bold', quoteColor: 'white' } },
    { id: 'juan614', label: 'Juan 614', icon: 'fa-star', hint: 'Cálido, estilo regional',
      settings: { logoSelection: 'juan614', showMusicPlatforms: true, ribbonStyle: 'bottom', ribbonColor: 'black', ribbonText: 'Puro Chihuahua', watermarkEnabled: false, frameStyle: 'vintage-film', vignetteEnabled: true, vignetteStrength: 45, brightness: 0, contrast: 10, saturation: 5, warmth: 25 } },
    { id: 'oficial', label: 'Oficial', icon: 'fa-shield-halved', hint: 'Sello, redes, listón y marca de fondo',
      settings: { logoSelection: 'mando', showSocials: true, showMusicPlatforms: true, ribbonStyle: 'bottom', watermarkEnabled: true, showText: true, textPosition: 'bottom', frameStyle: 'none', vignetteEnabled: false } },
    { id: 'sello-redes', label: 'Sello + redes', icon: 'fa-share-nodes', hint: 'Logo y tus redes, sin listón ni marca de fondo',
      settings: { logoSelection: 'mando', showSocials: true, showMusicPlatforms: false, ribbonStyle: 'none', watermarkEnabled: false, showText: false, frameStyle: 'none', vignetteEnabled: false } },
    { id: 'discreto', label: 'Solo sello', icon: 'fa-crown', hint: 'Únicamente el logo en la esquina',
      settings: { logoSelection: 'mando', showSocials: false, showMusicPlatforms: false, ribbonStyle: 'none', watermarkEnabled: false, showText: false, frameStyle: 'none', vignetteEnabled: false } },
    { id: 'proteccion', label: 'Protección', icon: 'fa-lock', hint: 'Marca de fondo repetida + sello + texto del sitio, para desalentar el uso sin crédito',
      settings: { logoSelection: 'mando', showSocials: false, showMusicPlatforms: false, ribbonStyle: 'none', watermarkEnabled: true, watermarkStyle: 'tiled', watermarkOpacity: 10, showText: true, textPosition: 'bottom', frameStyle: 'none', vignetteEnabled: false } },
];

const AntiAIWatermark: React.FC = () => {
    const navigate = useNavigate();
    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [originalSize, setOriginalSize] = useState<{width: number, height: number} | null>(null);
    const [activeTab, setActiveTab] = useState<'foto' | 'versiculo' | 'frase' | 'logo' | 'ribbon' | 'socials' | 'watermark' | 'frames'>('foto');
    
    // Logo States
    const [logoSelection, setLogoSelection] = useState<'mando' | 'diosmasgym' | 'juan614' | 'none'>('mando');
    const [logoSize, setLogoSize] = useState<number>(19); // 19% default size
    const [logoOpacity, setLogoOpacity] = useState<number>(100);
    const [logoPosition, setLogoPosition] = useState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center'>('bottom-right');
    const [showText, setShowText] = useState<boolean>(true);
    const [textPosition, setTextPosition] = useState<'bottom' | 'top' | 'left' | 'right'>('bottom');
    const [textStyle, setTextStyle] = useState<'classic' | 'neon' | 'luxury-gold' | 'cyber-box' | 'minimalist-pill' | 'bold-outline' | 'search-bar' | 'browser-tab' | 'cyber-scan' | 'logo-stacked' | 'logo-circular'>('classic');
    
    // Ribbon / Banner States
    const [ribbonStyle, setRibbonStyle] = useState<'none' | 'bottom' | 'top' | 'diagonal-left' | 'diagonal-right'>('none');
    const [ribbonText, setRibbonText] = useState<string>('#PuroSeñorJesucristoCompa');
    const [ribbonColor, setRibbonColor] = useState<'gold' | 'black' | 'white' | 'red' | 'blue' | 'green' | 'grey'>('gold');
    const [ribbonOpacity, setRibbonOpacity] = useState<number>(90);

    // Social Media States
    const [showSocials, setShowSocials] = useState<boolean>(true);
    const [socialText, setSocialText] = useState<string>('@diosmasgym');
    const [socialInstagram, setSocialInstagram] = useState<boolean>(true);
    const [socialTikTok, setSocialTikTok] = useState<boolean>(true);
    const [socialYouTube, setSocialYouTube] = useState<boolean>(true);
    const [socialFacebook, setSocialFacebook] = useState<boolean>(true);
    const [socialSpotify, setSocialSpotify] = useState<boolean>(true);
    const [socialX, setSocialX] = useState<boolean>(true);
    const [socialPosition, setSocialPosition] = useState<'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'>('bottom-left');
    const [socialColor, setSocialColor] = useState<'white' | 'gold' | 'black' | 'green' | 'blue'>('white');
    const [socialBackground, setSocialBackground] = useState<boolean>(true);
    const [socialOpacity, setSocialOpacity] = useState<number>(90);
    const [socialBlockStyle, setSocialBlockStyle] = useState<'glassmorphism-dark' | 'glassmorphism-light' | 'luxury-gold' | 'neon-glow' | 'cyber-hologram' | 'imperial-gold' | 'minimalist-pill' | 'crimson-velvet' | 'obsidian-edge' | 'quartz-crystal'>('imperial-gold');
    const [socialLayout, setSocialLayout] = useState<'classic-compact' | 'minimalist-strip' | 'split-inline' | 'icons-only-pill' | 'vertical-pilar' | 'dual-column'>('classic-compact');

    // Advanced Social badge configurations
    const [socialPaddingScale, setSocialPaddingScale] = useState<number>(1.0);
    const [socialIconScale, setSocialIconScale] = useState<number>(1.1);
    const [socialGapScale, setSocialGapScale] = useState<number>(1.0);
    const [socialFontSizeVal, setSocialFontSizeVal] = useState<number>(1.6);

    // Export Quality format selection
    const [exportFormat, setExportFormat] = useState<'png' | 'jpg'>('png');

    // Frame / Vignette States (New Options)
    const [frameStyle, setFrameStyle] = useState<'none' | 'cinematic' | 'luxury-gold' | 'minimalist' | 'vintage-film' | 'neon-border' | 'blood-edge'>('none');
    const [frameOpacity, setFrameOpacity] = useState<number>(100);
    const [vignetteEnabled, setVignetteEnabled] = useState<boolean>(false);
    const [vignetteStrength, setVignetteStrength] = useState<number>(50);

    // Music Platforms States (Listen to our music on...)
    const [showMusicPlatforms, setShowMusicPlatforms] = useState<boolean>(true);
    const [musicPlatformsText, setMusicPlatformsText] = useState<string>('Escucha nuestra música en:');
    const [musicSpotify, setMusicSpotify] = useState<boolean>(true);
    const [musicApple, setMusicApple] = useState<boolean>(true);
    const [musicYouTube, setMusicYouTube] = useState<boolean>(true);
    const [musicAmazon, setMusicAmazon] = useState<boolean>(true);
    const [musicTidal, setMusicTidal] = useState<boolean>(true);
    const [musicDeezer, setMusicDeezer] = useState<boolean>(true);
    const [musicAudiomack, setMusicAudiomack] = useState<boolean>(true);

    // Hashtag Watermark States
    const [watermarkEnabled, setWatermarkEnabled] = useState<boolean>(true);
    const [watermarkStyle, setWatermarkStyle] = useState<'diagonal' | 'tiled' | 'center'>('diagonal');
    const [watermarkText, setWatermarkText] = useState<string>('#PuroSeñorJesucristoCompa');
    const [watermarkOpacity, setWatermarkOpacity] = useState<number>(8); // 8% default opacity
    const [watermarkSize, setWatermarkSize] = useState<number>(35);

    const [injectExif, setInjectExif] = useState<boolean>(true);
    const [cropFormat, setCropFormat] = useState<string>('original');
    const [cropX, setCropX] = useState<number>(50);
    const [cropY, setCropY] = useState<number>(50);
    const [brightness, setBrightness] = useState<number>(0);
    const [contrast, setContrast] = useState<number>(0);
    const [saturation, setSaturation] = useState<number>(0);
    const [warmth, setWarmth] = useState<number>(0);
    const [quoteText, setQuoteText] = useState<string>('');
    const [quoteFont, setQuoteFont] = useState<string>('serif');
    const [quotePosition, setQuotePosition] = useState<'top' | 'center' | 'bottom'>('center');
    const [quoteSize, setQuoteSize] = useState<number>(6);
    const [quoteColor, setQuoteColor] = useState<'white' | 'gold' | 'black'>('white');
    const [verse, setVerse] = useState<Versiculo>(VERSICULO_INICIAL);
    const cambiarVersiculo = (cambio: Partial<Versiculo>) => setVerse(v => ({ ...v, ...cambio }));
    const verseRectRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
    const arrastreRef = useRef<{ dx: number; dy: number } | null>(null);
    const [fuentesListas, setFuentesListas] = useState(false);
    const [creandoFondo, setCreandoFondo] = useState(false);
    const fuentePreviaRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
    const [showSafeZone, setShowSafeZone] = useState<boolean>(true);
    const [plantillas, setPlantillas] = useState<{ nombre: string; settings: Record<string, any> }[]>(() => {
        try { return JSON.parse(localStorage.getItem(PLANTILLAS_KEY) || '[]'); } catch { return []; }
    });
    const [letras, setLetras] = useState<{ title: string; artist: string; content: string }[] | null>(null);
    const [letrasError, setLetrasError] = useState('');
    const [buscaLetra, setBuscaLetra] = useState('');
    const [letraElegida, setLetraElegida] = useState<string>('');
    const [isDownloading, setIsDownloading] = useState(false);
    const [queue, setQueue] = useState<QueueItem[]>([]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [currentName, setCurrentName] = useState('imagen');
    const [showOriginal, setShowOriginal] = useState(false); // mantener pulsado: ver la foto sin marca
    const [dragOver, setDragOver] = useState(false);
    const [batchProgress, setBatchProgress] = useState('');
    const [notice, setNotice] = useState('');
    const [sourceVersion, setSourceVersion] = useState(0);
    const [logosVersion, setLogosVersion] = useState(0);
    const [containerSize, setContainerSize] = useState({ w: 800, h: 600 });
    const [hydrated, setHydrated] = useState(false);
    const sourceImgRef = useRef<HTMLImageElement | null>(null);
    const previewBoxRef = useRef<HTMLDivElement>(null);
    
    const previewCanvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const mandoLogoRef = useRef<HTMLImageElement>(new Image());
    const diosmasgymLogoRef = useRef<HTMLImageElement>(new Image());
    const juan614LogoRef = useRef<HTMLImageElement>(new Image());

    useEffect(() => {
        const bump = () => setLogosVersion(v => v + 1);
        [mandoLogoRef.current, diosmasgymLogoRef.current, juan614LogoRef.current].forEach(img => { img.onload = bump; });
        mandoLogoRef.current.src = '/sello-mando.png';
        diosmasgymLogoRef.current.src = '/logo-diosmasgym.png';
        juan614LogoRef.current.src = '/logo-juan614-v2.png';
        cargarFuentes().then(() => setFuentesListas(true));
    }, []);

    // Mapa de todos los ajustes (para perfiles, guardado y restablecer)
    const settingSetters: Record<string, (v: any) => void> = {
        logoSelection: setLogoSelection,
        logoSize: setLogoSize,
        logoOpacity: setLogoOpacity,
        logoPosition: setLogoPosition,
        showText: setShowText,
        textPosition: setTextPosition,
        textStyle: setTextStyle,
        ribbonStyle: setRibbonStyle,
        ribbonText: setRibbonText,
        ribbonColor: setRibbonColor,
        ribbonOpacity: setRibbonOpacity,
        showSocials: setShowSocials,
        socialText: setSocialText,
        socialInstagram: setSocialInstagram,
        socialTikTok: setSocialTikTok,
        socialYouTube: setSocialYouTube,
        socialFacebook: setSocialFacebook,
        socialSpotify: setSocialSpotify,
        socialX: setSocialX,
        socialPosition: setSocialPosition,
        socialColor: setSocialColor,
        socialBackground: setSocialBackground,
        socialOpacity: setSocialOpacity,
        socialBlockStyle: setSocialBlockStyle,
        socialLayout: setSocialLayout,
        socialPaddingScale: setSocialPaddingScale,
        socialIconScale: setSocialIconScale,
        socialGapScale: setSocialGapScale,
        socialFontSizeVal: setSocialFontSizeVal,
        exportFormat: setExportFormat,
        frameStyle: setFrameStyle,
        frameOpacity: setFrameOpacity,
        vignetteEnabled: setVignetteEnabled,
        vignetteStrength: setVignetteStrength,
        showMusicPlatforms: setShowMusicPlatforms,
        musicPlatformsText: setMusicPlatformsText,
        musicSpotify: setMusicSpotify,
        musicApple: setMusicApple,
        musicYouTube: setMusicYouTube,
        musicAmazon: setMusicAmazon,
        musicTidal: setMusicTidal,
        musicDeezer: setMusicDeezer,
        musicAudiomack: setMusicAudiomack,
        watermarkEnabled: setWatermarkEnabled,
        watermarkStyle: setWatermarkStyle,
        watermarkText: setWatermarkText,
        watermarkOpacity: setWatermarkOpacity,
        watermarkSize: setWatermarkSize,
        injectExif: setInjectExif,
        cropFormat: setCropFormat,
        cropX: setCropX,
        cropY: setCropY,
        brightness: setBrightness,
        contrast: setContrast,
        saturation: setSaturation,
        warmth: setWarmth,
        quoteText: setQuoteText,
        quoteFont: setQuoteFont,
        quotePosition: setQuotePosition,
        quoteSize: setQuoteSize,
        quoteColor: setQuoteColor,
        verse: cambiarVersiculo, // los perfiles y plantillas solo cambian el diseño, no el texto
    };
    const currentSettings: Record<string, any> = {
        logoSelection,
        logoSize,
        logoOpacity,
        logoPosition,
        showText,
        textPosition,
        textStyle,
        ribbonStyle,
        ribbonText,
        ribbonColor,
        ribbonOpacity,
        showSocials,
        socialText,
        socialInstagram,
        socialTikTok,
        socialYouTube,
        socialFacebook,
        socialSpotify,
        socialX,
        socialPosition,
        socialColor,
        socialBackground,
        socialOpacity,
        socialBlockStyle,
        socialLayout,
        socialPaddingScale,
        socialIconScale,
        socialGapScale,
        socialFontSizeVal,
        exportFormat,
        frameStyle,
        frameOpacity,
        vignetteEnabled,
        vignetteStrength,
        showMusicPlatforms,
        musicPlatformsText,
        musicSpotify,
        musicApple,
        musicYouTube,
        musicAmazon,
        musicTidal,
        musicDeezer,
        musicAudiomack,
        watermarkEnabled,
        watermarkStyle,
        watermarkText,
        watermarkOpacity,
        watermarkSize,
        injectExif,
        cropFormat,
        cropX,
        cropY,
        brightness,
        contrast,
        saturation,
        warmth,
        quoteText,
        quoteFont,
        quotePosition,
        quoteSize,
        quoteColor,
        verse,
    };

    // ── Carga de imagenes (una o varias; arrastrar, pegar o elegir) ──
    const readImageFile = (file: File): Promise<QueueItem | null> => new Promise(resolve => {
        const src = URL.createObjectURL(file); // URL de objeto: no duplica la foto en memoria como un data-URL
        const img = new Image();
        img.onload = () => resolve({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name || 'imagen',
            src,
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
        });
        img.onerror = () => { URL.revokeObjectURL(src); resolve(null); };
        img.src = src;
    });

    const selectItem = (item: QueueItem) => {
        setActiveId(item.id);
        setImageSrc(item.src);
        setOriginalSize({ width: item.width, height: item.height });
        setCurrentName(item.name);
    };

    const handleFiles = async (fileList: FileList | File[]) => {
        const files = Array.from(fileList).filter(f => f.type.startsWith('image/'));
        if (files.length === 0) { setNotice('Elige archivos de imagen (JPG, PNG o WebP).'); return; }
        const items = (await Promise.all(files.map(readImageFile))).filter((x): x is QueueItem => !!x);
        if (items.length === 0) { setNotice('No se pudo leer la imagen.'); return; }
        setNotice('');
        setQueue(q => [...q, ...items]);
        selectItem(items[0]);
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.length) handleFiles(e.target.files);
        e.target.value = '';
    };

    const usarFondo = async (id: string) => {
        setCreandoFondo(true);
        try {
            await handleFiles([await crearFondo(id)]);
        } catch (e: any) {
            setNotice(e?.message || 'No se pudo crear el fondo');
        } finally {
            setCreandoFondo(false);
        }
    };

    const removeItem = (id: string) => {
        const item = queue.find(q => q.id === id);
        if (item) URL.revokeObjectURL(item.src);
        const rest = queue.filter(q => q.id !== id);
        setQueue(rest);
        if (activeId === id) {
            if (rest.length) selectItem(rest[0]);
            else { setActiveId(null); setImageSrc(null); setOriginalSize(null); }
        }
    };

    // Pegar una imagen desde el portapapeles (Ctrl+V)
    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => {
            const files = Array.from(e.clipboardData?.files || []);
            if (files.length) { e.preventDefault(); handleFiles(files); }
        };
        window.addEventListener('paste', onPaste);
        return () => window.removeEventListener('paste', onPaste);
    });

    // Ajustes: aplicar, recordar entre sesiones y restablecer
    const settingsJson = JSON.stringify(currentSettings);
    const applySettings = (s: Record<string, any>) => {
        Object.entries(s).forEach(([k, v]) => settingSetters[k]?.(v));
    };

    useEffect(() => {
        try {
            const raw = localStorage.getItem(SETTINGS_KEY);
            if (raw) {
                const saved = JSON.parse(raw);
                applySettings(Object.fromEntries(Object.entries(saved).filter(([k]) => k in DEFAULT_SETTINGS)));
            }
        } catch (e) { console.warn('No se pudieron leer los ajustes guardados:', e); }
        setHydrated(true);
    }, []);

    useEffect(() => {
        if (!hydrated) return;
        try { localStorage.setItem(SETTINGS_KEY, settingsJson); } catch { /* cuota o modo privado */ }
    }, [settingsJson, hydrated]);

    const handleResetSettings = () => {
        applySettings(DEFAULT_SETTINGS);
        try { localStorage.removeItem(SETTINGS_KEY); } catch { /* ignore */ }
    };

    // Plantillas propias (se guardan en este navegador)
    const guardarPlantillas = (lista: { nombre: string; settings: Record<string, any> }[]) => {
        setPlantillas(lista);
        try { localStorage.setItem(PLANTILLAS_KEY, JSON.stringify(lista)); } catch { /* cuota */ }
    };
    const guardarComoPlantilla = () => {
        const nombre = window.prompt('Nombre de la plantilla (ej. "Lanzamiento Juan 614")')?.trim();
        if (!nombre) return;
        // La frase y el texto del versículo no se guardan: cambian en cada imagen
        const { quoteText: _q, verse: _v, ...resto } = currentSettings;
        const { texto: _t, cita: _c, resaltadas: _r, ...disenoVersiculo } = verse;
        guardarPlantillas([...plantillas.filter(p => p.nombre !== nombre), { nombre, settings: { ...resto, verse: disenoVersiculo } }]);
        setNotice(`Plantilla "${nombre}" guardada.`);
    };
    const borrarPlantilla = (nombre: string) => {
        if (window.confirm(`¿Borrar la plantilla "${nombre}"?`)) guardarPlantillas(plantillas.filter(p => p.nombre !== nombre));
    };

    // Letras guardadas, para poner frases en la imagen
    useEffect(() => {
        if (activeTab !== 'frase' || letras) return;
        fetchAllSavedLyrics()
            .then(all => setLetras(all
                .filter((l: any) => (l.content || '').trim().length > 50)
                .map((l: any) => ({ title: l.title || '', artist: l.artist || '', content: l.content || '' }))
                .sort((a, b) => a.title.localeCompare(b.title))))
            .catch(e => setLetrasError(e?.message || 'No se pudieron cargar las letras'));
    }, [activeTab, letras]);
    const normaliza = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const letrasFiltradas = (letras || []).filter(l => {
        const q = normaliza(buscaLetra.trim());
        return !q || normaliza(`${l.title} ${l.artist}`).includes(q) || normaliza(l.content).includes(q);
    }).slice(0, 30);
    const letraActual = (letras || []).find(l => `${l.title}|${l.artist}` === letraElegida);
    const versosDeLetra = letraActual ? Array.from(new Set(letraActual.content.split(/\r?\n/)
        .map(v => v.trim())
        .filter(v => v.length > 3 && !/^\[.*\]$/.test(v) && !/^\(.*\)$/.test(v) && !/^(coro|verso|puente|intro|outro|estribillo)\b/i.test(v)))) : [];
    const agregarVerso = (v: string) => setQuoteText(t => (t.trim() ? `${t.trim()}\n${v}` : v));

    // Quick phrases for Ribbon
    const ribbonPhrases = [
        '#PuroSeñorJesucristoCompa',
        'Puro Chihuahua',
        'Saludos desde Chihuahua',
        'Diosmasgym Records',
        'Puro Señor Jesucristo',
        'La Gloria es de Dios',
        'Fe y Disciplina',
        'Diosmasgym'
    ];

    // Quick phrases for Watermark
    const watermarkPhrases = [
        '#PuroSeñorJesucristoCompa',
        'Diosmasgym.com',
        'Diosmasgym Records',
        'Puro Chihuahua',
        '#Diosmasgym',
        'La Gloria es de Dios'
    ];

    const drawComposition = (ctx: CanvasRenderingContext2D, width: number, height: number, sourceImage: CanvasImageSource, footerHeightPixels: number = 0) => {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        const imgHeight = height - footerHeightPixels;

        // Draw main image
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(sourceImage, 0, 0, width, imgHeight);

        // Oscurecer la foto (no los sellos) para que el versículo se lea bien
        if (verse.activo && verse.texto.trim() && verse.oscurecer > 0) {
            ctx.fillStyle = `rgba(0, 0, 0, ${verse.oscurecer / 100})`;
            ctx.fillRect(0, 0, width, imgHeight);
        }

        // Draw Footer Area background
        if (footerHeightPixels > 0) {
            ctx.fillStyle = '#050608'; // Very dark background for the footer
            ctx.fillRect(0, imgHeight, width, footerHeightPixels);
        }

        // 1. Draw Watermarks (Hashtags) in background
        if (watermarkEnabled && watermarkText) {
            ctx.save();
            ctx.globalAlpha = watermarkOpacity / 100;
            ctx.fillStyle = socialColor === 'gold' ? 'rgba(197, 160, 89, 0.9)' : 'rgba(255, 255, 255, 0.8)';
            ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
            ctx.shadowBlur = 6;
            const wSize = Math.max(16, width * (watermarkSize / 100) * 0.15);
            ctx.font = `italic 900 ${wSize}px Montserrat, Inter, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            if (watermarkStyle === 'diagonal') {
                ctx.translate(width / 2, height / 2);
                ctx.rotate(-Math.PI / 6); // -30 degrees
                ctx.fillText(watermarkText, 0, 0);
            } else if (watermarkStyle === 'tiled') {
                const stepX = width / 2.2;
                const stepY = height / 3.2;
                for (let x = -width * 0.2; x < width * 1.5; x += stepX) {
                    for (let y = -height * 0.2; y < height * 1.5; y += stepY) {
                        ctx.save();
                        ctx.translate(x, y);
                        ctx.rotate(-Math.PI / 12);
                        ctx.fillText(watermarkText, 0, 0);
                        ctx.restore();
                    }
                }
            } else {
                ctx.fillText(watermarkText, width / 2, height / 2);
            }
            ctx.restore();
        }

        // 2. Draw Ribbon / Listón
        if (ribbonStyle !== 'none' && ribbonText) {
            ctx.save();
            ctx.globalAlpha = ribbonOpacity / 100;
            
            const ribbonHeight = Math.max(45, height * 0.08);
            let fillStyle: string | CanvasGradient = 'rgba(15, 17, 26, 0.9)';
            
            if (ribbonColor === 'gold') {
                const grad = ctx.createLinearGradient(0, 0, width, 0);
                grad.addColorStop(0, '#78531b');
                grad.addColorStop(0.5, '#c5a059');
                grad.addColorStop(1, '#78531b');
                fillStyle = grad;
            } else if (ribbonColor === 'black') {
                fillStyle = 'rgba(10, 12, 20, 0.92)';
            } else if (ribbonColor === 'white') {
                fillStyle = 'rgba(255, 255, 255, 0.95)';
            } else if (ribbonColor === 'red') {
                const grad = ctx.createLinearGradient(0, 0, width, 0);
                grad.addColorStop(0, '#590909');
                grad.addColorStop(0.5, '#bd2c2c');
                grad.addColorStop(1, '#590909');
                fillStyle = grad;
            } else if (ribbonColor === 'blue') {
                const grad = ctx.createLinearGradient(0, 0, width, 0);
                grad.addColorStop(0, '#0a225c');
                grad.addColorStop(0.5, '#2b62d9');
                grad.addColorStop(1, '#0a225c');
                fillStyle = grad;
            } else if (ribbonColor === 'green') {
                const grad = ctx.createLinearGradient(0, 0, width, 0);
                grad.addColorStop(0, '#093a1d');
                grad.addColorStop(0.5, '#228b4c');
                grad.addColorStop(1, '#093a1d');
                fillStyle = grad;
            } else if (ribbonColor === 'grey') {
                fillStyle = 'rgba(60, 64, 74, 0.88)';
            }
            
            ctx.fillStyle = fillStyle;
            
            if (ribbonStyle === 'bottom') {
                ctx.fillRect(0, height - ribbonHeight, width, ribbonHeight);
                ctx.strokeStyle = 'rgba(197, 160, 89, 0.6)';
                ctx.lineWidth = Math.max(1.5, height * 0.003);
                ctx.beginPath();
                ctx.moveTo(0, height - ribbonHeight);
                ctx.lineTo(width, height - ribbonHeight);
                ctx.stroke();
                
                ctx.fillStyle = ribbonColor === 'white' ? '#000000' : '#ffffff';
                ctx.font = `italic 900 ${ribbonHeight * 0.38}px Montserrat, Inter, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(ribbonText, width / 2, height - (ribbonHeight / 2));
            } else if (ribbonStyle === 'top') {
                ctx.fillRect(0, 0, width, ribbonHeight);
                ctx.strokeStyle = 'rgba(197, 160, 89, 0.6)';
                ctx.lineWidth = Math.max(1.5, height * 0.003);
                ctx.beginPath();
                ctx.moveTo(0, ribbonHeight);
                ctx.lineTo(width, ribbonHeight);
                ctx.stroke();
                
                ctx.fillStyle = ribbonColor === 'white' ? '#000000' : '#ffffff';
                ctx.font = `italic 900 ${ribbonHeight * 0.38}px Montserrat, Inter, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(ribbonText, width / 2, ribbonHeight / 2);
            } else if (ribbonStyle === 'diagonal-left') {
                const diagWidth = ribbonHeight * 1.6;
                ctx.translate(0, 0);
                ctx.rotate(-Math.PI / 4);
                ctx.fillRect(-diagWidth * 2, diagWidth, diagWidth * 4, ribbonHeight);
                
                ctx.strokeStyle = 'rgba(197, 160, 89, 0.6)';
                ctx.lineWidth = Math.max(1, height * 0.002);
                ctx.strokeRect(-diagWidth * 2, diagWidth, diagWidth * 4, ribbonHeight);
                
                ctx.fillStyle = ribbonColor === 'white' ? '#000000' : '#ffffff';
                ctx.font = `900 ${ribbonHeight * 0.32}px Montserrat, Inter, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(ribbonText, 0, diagWidth + ribbonHeight / 2);
            } else if (ribbonStyle === 'diagonal-right') {
                const diagWidth = ribbonHeight * 1.6;
                ctx.translate(width, 0);
                ctx.rotate(Math.PI / 4);
                ctx.fillRect(-diagWidth * 2, diagWidth, diagWidth * 4, ribbonHeight);
                
                ctx.strokeStyle = 'rgba(197, 160, 89, 0.6)';
                ctx.lineWidth = Math.max(1, height * 0.002);
                ctx.strokeRect(-diagWidth * 2, diagWidth, diagWidth * 4, ribbonHeight);
                
                ctx.fillStyle = ribbonColor === 'white' ? '#000000' : '#ffffff';
                ctx.font = `900 ${ribbonHeight * 0.32}px Montserrat, Inter, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(ribbonText, 0, diagWidth + ribbonHeight / 2);
            }
            ctx.restore();
        }

        // 3. Draw Logos
        const margin = width * 0.05; // 5% margin
        const targetWidth = width * (logoSize / 100);
        
        ctx.globalAlpha = logoOpacity / 100;

        const drawLogo = (logoImg: HTMLImageElement, posX: number, posY: number) => {
            if (!logoImg.complete || logoImg.naturalWidth === 0) return;
            const aspect = logoImg.height / logoImg.width;
            const targetHeight = targetWidth * aspect;
            ctx.drawImage(logoImg, posX, posY, targetWidth, targetHeight);
        };

        const getCoordinates = (pos: string, logoW: number, logoH: number) => {
            let x = 0;
            let y = 0;
            switch (pos) {
                case 'bottom-right': x = width - logoW - margin; y = height - logoH - margin; break;
                case 'bottom-left': x = margin; y = height - logoH - margin; break;
                case 'top-right': x = width - logoW - margin; y = margin; break;
                case 'top-left': x = margin; y = margin; break;
                case 'center': x = (width / 2) - (logoW / 2); y = (height / 2) - (logoH / 2); break;
            }
            return { x, y };
        };

        let logoToDraw = null;
        if (logoSelection === 'mando') logoToDraw = mandoLogoRef.current;
        else if (logoSelection === 'diosmasgym') logoToDraw = diosmasgymLogoRef.current;
        else if (logoSelection === 'juan614') logoToDraw = juan614LogoRef.current;

        if (logoToDraw && logoToDraw.complete && logoToDraw.naturalWidth > 0) {
            const aspect = logoToDraw.height / logoToDraw.width;
            const lHeight = targetWidth * aspect;
            const { x, y } = getCoordinates(logoPosition, targetWidth, lHeight);
            drawLogo(logoToDraw, x, y);
        }

        // 4. Draw Social Media Badge Block (Premium Minimalist Glass Style with Music Platforms)
        if (showSocials && socialText) {
            ctx.save();
            ctx.globalAlpha = socialOpacity / 100;
            
            const fontSize = Math.max(10, width * (socialFontSizeVal / 100));
            ctx.font = `700 ${fontSize}px Montserrat, Inter, sans-serif`;
            
            // Set colors
            let drawColor = '#ffffff';
            if (socialColor === 'gold') drawColor = '#c5a059';
            else if (socialColor === 'black') drawColor = '#0a0c14';
            else if (socialColor === 'green') drawColor = '#00ff66';
            else if (socialColor === 'blue') drawColor = '#33ccff';
            
            // Auto adapt contrast for minimalist-pill
            if (socialBlockStyle === 'minimalist-pill' && socialColor === 'white') {
                drawColor = '#111111';
            }
            
            // Row 1 Dimensions
            let iconCount = 0;
            if (socialInstagram) iconCount++;
            if (socialTikTok) iconCount++;
            if (socialYouTube) iconCount++;
            if (socialFacebook) iconCount++;
            if (socialSpotify) iconCount++;
            if (socialX) iconCount++;
            
            const socialTextMetrics = ctx.measureText(socialText);
            const iconSize = fontSize * socialIconScale;
            const iconGap = fontSize * 0.45 * socialGapScale;
            const totalIconsWidth = iconCount > 0 ? (iconCount * iconSize) + ((iconCount - 1) * iconGap) : 0;
            const row1Width = socialTextMetrics.width + totalIconsWidth + (iconCount > 0 ? fontSize * 0.7 : 0);
            
            // Row 2 Dimensions
            let row2Width = 0;
            let musicIconCount = 0;
            if (showMusicPlatforms) {
                if (musicSpotify) musicIconCount++;
                if (musicApple) musicIconCount++;
                if (musicYouTube) musicIconCount++;
                if (musicAmazon) musicIconCount++;
                if (musicTidal) musicIconCount++;
                if (musicDeezer) musicIconCount++;
                if (musicAudiomack) musicIconCount++;
                
                ctx.font = `italic 600 ${fontSize * 0.85}px Montserrat, Inter, sans-serif`;
                const musicTextMetrics = ctx.measureText(musicPlatformsText);
                const totalMusicIconsWidth = musicIconCount > 0 ? (musicIconCount * iconSize) + ((musicIconCount - 1) * iconGap) : 0;
                row2Width = musicTextMetrics.width + totalMusicIconsWidth + (musicIconCount > 0 ? fontSize * 0.6 : 0);
            }
            
            // Reset main font
            ctx.font = `700 ${fontSize}px Montserrat, Inter, sans-serif`;
            
            const blockPaddingH = fontSize * 1.0 * socialPaddingScale;
            const blockPaddingV = fontSize * 0.7 * socialPaddingScale;
            const rowSpacing = fontSize * 0.6;
            
            // Layout calculations
            let blockWidth = 0;
            let blockHeight = 0;
            
            if (socialLayout === 'classic-compact') {
                blockWidth = Math.max(row1Width, row2Width) + (blockPaddingH * 2);
                blockHeight = fontSize + (showMusicPlatforms ? (fontSize * 0.85) + rowSpacing : 0) + (blockPaddingV * 2);
            } else if (socialLayout === 'icons-only-pill') {
                let totalIcons = iconCount;
                if (showMusicPlatforms) totalIcons += musicIconCount;
                const totalAllIconsWidth = totalIcons > 0 ? (totalIcons * iconSize) + ((totalIcons - 1) * iconGap) : 0;
                
                blockWidth = totalAllIconsWidth + (blockPaddingH * 2);
                blockHeight = iconSize + (blockPaddingV * 2);
            } else if (socialLayout === 'vertical-pilar') {
                const totalSocialIconsWidth = iconCount > 0 ? (iconCount * iconSize) + ((iconCount - 1) * iconGap) : 0;
                const socialRowWidth = socialTextMetrics.width + (iconCount > 0 ? fontSize * 0.7 + totalSocialIconsWidth : 0);
                
                let musicTextWidth = 0;
                let musicIconsWidth = 0;
                if (showMusicPlatforms) {
                    ctx.font = `italic 600 ${fontSize * 0.85}px Montserrat, Inter, sans-serif`;
                    musicTextWidth = ctx.measureText(musicPlatformsText).width;
                    musicIconsWidth = musicIconCount > 0 ? (musicIconCount * iconSize) + ((musicIconCount - 1) * iconGap) : 0;
                    ctx.font = `700 ${fontSize}px Montserrat, Inter, sans-serif`;
                }
                
                blockWidth = Math.max(socialRowWidth, musicTextWidth, musicIconsWidth) + (blockPaddingH * 2);
                blockHeight = fontSize + (blockPaddingV * 2);
                if (showMusicPlatforms) {
                    blockHeight += rowSpacing + (fontSize * 0.85) + rowSpacing + iconSize;
                }
            } else if (socialLayout === 'dual-column') {
                const totalSocialIconsWidth = iconCount > 0 ? (iconCount * iconSize) + ((iconCount - 1) * iconGap) : 0;
                const col1Width = socialTextMetrics.width + (iconCount > 0 ? fontSize * 0.7 + totalSocialIconsWidth : 0);
                
                let col2Width = 0;
                if (showMusicPlatforms) {
                    ctx.font = `italic 600 ${fontSize * 0.85}px Montserrat, Inter, sans-serif`;
                    const musicTextMetrics = ctx.measureText(musicPlatformsText);
                    const totalMusicIconsWidth = musicIconCount > 0 ? (musicIconCount * iconSize) + ((musicIconCount - 1) * iconGap) : 0;
                    col2Width = Math.max(musicTextMetrics.width, totalMusicIconsWidth);
                    ctx.font = `700 ${fontSize}px Montserrat, Inter, sans-serif`;
                }
                
                const colGap = fontSize * 1.5;
                blockWidth = col1Width + (showMusicPlatforms ? colGap + col2Width : 0) + (blockPaddingH * 2);
                
                const col1Height = fontSize;
                const col2Height = showMusicPlatforms ? (fontSize * 0.85 + rowSpacing + iconSize) : 0;
                blockHeight = Math.max(col1Height, col2Height) + (blockPaddingV * 2);
            } else {
                // Single row layouts (minimalist-strip and split-inline)
                let totalIcons = iconCount;
                if (showMusicPlatforms) totalIcons += musicIconCount;
                const totalAllIconsWidth = totalIcons > 0 ? (totalIcons * iconSize) + ((totalIcons - 1) * iconGap) : 0;
                
                blockWidth = totalAllIconsWidth + (totalIcons > 0 ? fontSize * 0.7 : 0) + socialTextMetrics.width + (blockPaddingH * 2);
                blockHeight = fontSize + (blockPaddingV * 2);
            }
            
            let bx = margin;
            let by = height - margin - blockHeight;
            
            if (socialPosition === 'bottom-right') {
                bx = width - margin - blockWidth;
                by = height - margin - blockHeight;
            } else if (socialPosition === 'top-left') {
                bx = margin;
                by = margin;
            } else if (socialPosition === 'top-right') {
                bx = width - margin - blockWidth;
                by = margin;
            }
            
            // Force socialBackground to false for split-inline layout
            const shouldDrawBackground = socialBackground && socialLayout !== 'split-inline';
            
            // Draw background block
            if (shouldDrawBackground) {
                ctx.save();
                
                // Add soft drop shadow
                ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
                ctx.shadowBlur = fontSize * 0.6;
                ctx.shadowOffsetY = fontSize * 0.15;
                
                if (socialBlockStyle === 'luxury-gold') {
                    // Dark gold theme
                    const grad = ctx.createLinearGradient(bx, by, bx, by + blockHeight);
                    grad.addColorStop(0, '#0a0d14');
                    grad.addColorStop(1, '#111622');
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, fontSize * 0.5);
                    ctx.fill();
                    
                    ctx.shadowBlur = 0;
                    ctx.shadowOffsetY = 0;
                    
                    // Left Gold Highlight stripe for modern-badge feel
                    ctx.fillStyle = '#c5a059';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, fontSize * 0.2, blockHeight, [fontSize * 0.5, 0, 0, fontSize * 0.5]);
                    ctx.fill();
                    
                    ctx.strokeStyle = 'rgba(197, 160, 89, 0.65)';
                    ctx.lineWidth = Math.max(1.5, fontSize * 0.07);
                    ctx.stroke();
                } else if (socialBlockStyle === 'imperial-gold') {
                    // Rich deep black capsule pill shape with thick gold borders
                    ctx.fillStyle = '#06080c';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, blockHeight * 0.5);
                    ctx.fill();
                    
                    ctx.shadowBlur = 0;
                    ctx.shadowOffsetY = 0;
                    
                    // Outer polished gold border
                    ctx.strokeStyle = '#c5a059';
                    ctx.lineWidth = Math.max(1.5, fontSize * 0.08);
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, blockHeight * 0.5);
                    ctx.stroke();

                    // Inner detail highlight
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
                    ctx.lineWidth = Math.max(0.7, fontSize * 0.03);
                    ctx.beginPath();
                    ctx.roundRect(bx + 2, by + 2, blockWidth - 4, blockHeight - 4, blockHeight * 0.5 - 2);
                    ctx.stroke();
                } else if (socialBlockStyle === 'cyber-hologram') {
                    // Futuristic glowing translucent dark cyan
                    ctx.fillStyle = 'rgba(5, 10, 20, 0.82)';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, fontSize * 0.4);
                    ctx.fill();
                    
                    ctx.shadowBlur = fontSize * 0.5;
                    ctx.shadowOffsetY = 0;
                    ctx.shadowColor = '#00ffff';
                    
                    // Dual neon border grad
                    const cyberGrad = ctx.createLinearGradient(bx, by, bx + blockWidth, by);
                    cyberGrad.addColorStop(0, '#00ffff');
                    cyberGrad.addColorStop(0.5, '#ff00ff');
                    cyberGrad.addColorStop(1, '#00ffff');
                    ctx.strokeStyle = cyberGrad;
                    ctx.lineWidth = Math.max(1.5, fontSize * 0.08);
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, fontSize * 0.4);
                    ctx.stroke();

                    // Cyber lines aesthetic
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = 'rgba(0, 255, 255, 0.05)';
                    for (let gx = bx + 5; gx < bx + blockWidth; gx += 16) {
                        ctx.fillRect(gx, by, 1, blockHeight);
                    }
                } else if (socialBlockStyle === 'minimalist-pill') {
                    // Pure white clean aesthetic pill
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, blockHeight * 0.5);
                    ctx.fill();
                    
                    ctx.shadowBlur = fontSize * 0.5;
                    ctx.shadowOffsetY = fontSize * 0.15;
                    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
                    
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, blockHeight * 0.5);
                    ctx.stroke();
                } else if (socialBlockStyle === 'glassmorphism-dark') {
                    // Frosty dark glass
                    ctx.fillStyle = 'rgba(15, 17, 26, 0.65)';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, fontSize * 0.5);
                    ctx.fill();
                    
                    ctx.shadowBlur = 0;
                    ctx.shadowOffsetY = 0;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
                    ctx.lineWidth = Math.max(1, fontSize * 0.05);
                    ctx.stroke();
                } else if (socialBlockStyle === 'glassmorphism-light') {
                    // Frosty white glass
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, fontSize * 0.5);
                    ctx.fill();
                    
                    ctx.shadowBlur = 0;
                    ctx.shadowOffsetY = 0;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                    ctx.lineWidth = Math.max(1, fontSize * 0.05);
                    ctx.stroke();
                } else if (socialBlockStyle === 'neon-glow') {
                    // Tech neon glow
                    ctx.fillStyle = 'rgba(5, 7, 12, 0.9)';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, fontSize * 0.5);
                    ctx.fill();
                    
                    ctx.shadowBlur = fontSize * 0.4;
                    ctx.shadowOffsetY = 0;
                    ctx.shadowColor = drawColor; // Glow matches the icon color!
                    ctx.strokeStyle = drawColor;
                    ctx.lineWidth = Math.max(1, fontSize * 0.06);
                    ctx.stroke();
                } else if (socialBlockStyle === 'crimson-velvet') {
                    const grad = ctx.createLinearGradient(bx, by, bx, by + blockHeight);
                    grad.addColorStop(0, '#2b0404');
                    grad.addColorStop(1, '#110101');
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, fontSize * 0.5);
                    ctx.fill();
                    ctx.strokeStyle = '#ff3333';
                    ctx.lineWidth = Math.max(1, fontSize * 0.04);
                    ctx.stroke();
                } else if (socialBlockStyle === 'obsidian-edge') {
                    ctx.fillStyle = '#030305';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, 0);
                    ctx.fill();
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = Math.max(2, fontSize * 0.1);
                    ctx.stroke();
                } else if (socialBlockStyle === 'quartz-crystal') {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, blockWidth, blockHeight, fontSize * 0.3);
                    ctx.fill();
                    ctx.shadowBlur = fontSize * 0.8;
                    ctx.shadowColor = 'rgba(255, 255, 255, 0.2)';
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                    ctx.lineWidth = Math.max(0.5, fontSize * 0.02);
                    ctx.stroke();
                }
                
                ctx.restore();
            }
            
            // --- DRAW ROW 1 (Socials) ---
            let currentIconX = bx + blockPaddingH;
            const currentIconY = by + blockPaddingV + (fontSize - iconSize) / 2;
            
            ctx.fillStyle = drawColor;
            ctx.strokeStyle = drawColor;
            
            // --- DRAWING SOCIAL CONTENT BASED ON LAYOUT ---
            ctx.fillStyle = drawColor;
            ctx.strokeStyle = drawColor;
            
            // If split-inline, add subtle text shadow for readability since there is no background
            if (socialLayout === 'split-inline') {
                ctx.save();
                ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
                ctx.shadowBlur = fontSize * 0.4;
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 2;
            }
            
            const drawIcon = (type: string, targetX: number, targetY: number) => {
                ctx.save();
                if (type === 'instagram') {
                    ctx.lineWidth = iconSize * 0.11;
                    ctx.beginPath();
                    ctx.roundRect(targetX, targetY, iconSize, iconSize, iconSize * 0.28);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(targetX + iconSize/2, targetY + iconSize/2, iconSize * 0.24, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.fillStyle = ctx.strokeStyle;
                    ctx.beginPath();
                    ctx.arc(targetX + iconSize * 0.76, targetY + iconSize * 0.24, iconSize * 0.08, 0, Math.PI * 2);
                    ctx.fill();
                } else if (type === 'tiktok') {
                    ctx.strokeStyle = drawColor;
                    ctx.lineWidth = iconSize * 0.14;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    const cx = targetX + iconSize * 0.55;
                    const cy = targetY + iconSize * 0.5;
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - iconSize * 0.35);
                    ctx.lineTo(cx, cy + iconSize * 0.15);
                    ctx.arc(cx - iconSize * 0.22, cy + iconSize * 0.15, iconSize * 0.22, 0, Math.PI * 1.25, false);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(cx + iconSize * 0.28, cy - iconSize * 0.35, iconSize * 0.28, Math.PI, Math.PI * 0.5, true);
                    ctx.stroke();
                } else if (type === 'youtube') {
                    ctx.fillStyle = drawColor;
                    ctx.beginPath();
                    ctx.roundRect(targetX, targetY + iconSize * 0.1, iconSize * 1.15, iconSize * 0.8, iconSize * 0.22);
                    ctx.fill();
                    ctx.fillStyle = (socialBackground && socialLayout !== 'split-inline') ? 'rgba(10, 12, 20, 0.95)' : '#000000';
                    ctx.beginPath();
                    ctx.moveTo(targetX + iconSize * 0.45, targetY + iconSize * 0.32);
                    ctx.lineTo(targetX + iconSize * 0.75, targetY + iconSize * 0.5);
                    ctx.lineTo(targetX + iconSize * 0.45, targetY + iconSize * 0.68);
                    ctx.closePath();
                    ctx.fill();
                } else if (type === 'facebook') {
                    ctx.fillStyle = drawColor;
                    ctx.beginPath();
                    ctx.roundRect(targetX, targetY, iconSize, iconSize, iconSize * 0.28);
                    ctx.fill();
                    ctx.fillStyle = (socialBackground && socialLayout !== 'split-inline') ? 'rgba(10, 12, 20, 0.95)' : '#000000';
                    ctx.font = `bold ${iconSize * 0.85}px Inter, Arial, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('f', targetX + iconSize * 0.5, targetY + iconSize * 0.48);
                } else if (type === 'spotify') {
                    ctx.fillStyle = drawColor;
                    ctx.beginPath();
                    ctx.arc(targetX + iconSize/2, targetY + iconSize/2, iconSize/2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = (socialBackground && socialLayout !== 'split-inline') ? 'rgba(10, 12, 20, 0.95)' : '#000000';
                    ctx.lineWidth = iconSize * 0.08;
                    ctx.lineCap = 'round';
                    const cx = targetX + iconSize/2;
                    const cy = targetY + iconSize/2;
                    const r = iconSize/2;
                    ctx.beginPath();
                    ctx.arc(cx - r * 0.05, cy + r * 0.55, r * 0.75, Math.PI * 1.25, Math.PI * 1.75);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(cx - r * 0.05, cy + r * 0.7, r * 0.6, Math.PI * 1.25, Math.PI * 1.75);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(cx - r * 0.05, cy + r * 0.85, r * 0.45, Math.PI * 1.25, Math.PI * 1.75);
                    ctx.stroke();
                } else if (type === 'x') {
                    ctx.strokeStyle = drawColor;
                    ctx.lineWidth = iconSize * 0.15;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(targetX + iconSize * 0.15, targetY + iconSize * 0.15);
                    ctx.lineTo(targetX + iconSize * 0.85, targetY + iconSize * 0.85);
                    ctx.moveTo(targetX + iconSize * 0.85, targetY + iconSize * 0.15);
                    ctx.lineTo(targetX + iconSize * 0.15, targetY + iconSize * 0.85);
                    ctx.stroke();
                } else if (type === 'apple') {
                    ctx.fillStyle = drawColor;
                    const acx = targetX + iconSize/2;
                    const acy = targetY + iconSize/2;
                    const mRadius = iconSize/2;
                    ctx.beginPath();
                    ctx.arc(acx, acy, mRadius, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = (socialBackground && socialLayout !== 'split-inline') ? 'rgba(10, 12, 20, 0.95)' : '#000000';
                    ctx.beginPath();
                    ctx.ellipse(acx - mRadius * 0.25, acy + mRadius * 0.3, mRadius * 0.18, mRadius * 0.12, -Math.PI/6, 0, Math.PI*2);
                    ctx.ellipse(acx + mRadius * 0.15, acy + mRadius * 0.2, mRadius * 0.18, mRadius * 0.12, -Math.PI/6, 0, Math.PI*2);
                    ctx.fill();
                    ctx.strokeStyle = (socialBackground && socialLayout !== 'split-inline') ? 'rgba(10, 12, 20, 0.95)' : '#000000';
                    ctx.lineWidth = mRadius * 0.09;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(acx - mRadius * 0.1, acy + mRadius * 0.3);
                    ctx.lineTo(acx - mRadius * 0.1, acy - mRadius * 0.35);
                    ctx.lineTo(acx + mRadius * 0.3, acy - mRadius * 0.45);
                    ctx.lineTo(acx + mRadius * 0.3, acy + mRadius * 0.2);
                    ctx.stroke();
                    ctx.lineWidth = mRadius * 0.22;
                    ctx.beginPath();
                    ctx.moveTo(acx - mRadius * 0.12, acy - mRadius * 0.28);
                    ctx.lineTo(acx + mRadius * 0.32, acy - mRadius * 0.38);
                    ctx.stroke();
                } else if (type === 'amazon') {
                    ctx.fillStyle = drawColor;
                    ctx.beginPath();
                    ctx.arc(targetX + iconSize/2, targetY + iconSize/2, iconSize/2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = (socialBackground && socialLayout !== 'split-inline') ? 'rgba(10, 12, 20, 0.95)' : '#000000';
                    ctx.lineWidth = iconSize * 0.08;
                    ctx.lineCap = 'round';
                    const cx = targetX + iconSize/2;
                    const cy = targetY + iconSize/2;
                    const r = iconSize/2;
                    ctx.beginPath();
                    ctx.arc(cx, cy - r * 0.1, r * 0.6, Math.PI * 0.1, Math.PI * 0.9);
                    ctx.stroke();
                    ctx.fillStyle = ctx.strokeStyle;
                    ctx.beginPath();
                    ctx.moveTo(cx + r * 0.6 * Math.cos(Math.PI * 0.1), cy - r * 0.1 + r * 0.6 * Math.sin(Math.PI * 0.1));
                    ctx.lineTo(cx + r * 0.45, cy + r * 0.05);
                    ctx.lineTo(cx + r * 0.7, cy - r * 0.25);
                    ctx.closePath();
                    ctx.fill();
                } else if (type === 'tidal') {
                    ctx.fillStyle = drawColor;
                    const cx = targetX + iconSize/2;
                    const cy = targetY + iconSize/2;
                    const sz = iconSize * 0.32;
                    const offset = sz * 0.85;
                    const drawDiamond = (dx: number, dy: number, size: number) => {
                        ctx.beginPath();
                        ctx.moveTo(dx, dy - size/2);
                        ctx.lineTo(dx + size/2, dy);
                        ctx.lineTo(dx, dy + size/2);
                        ctx.lineTo(dx - size/2, dy);
                        ctx.closePath();
                        ctx.fill();
                    };
                    drawDiamond(cx, cy - offset, sz); // Top
                    drawDiamond(cx - offset, cy, sz); // Left
                    drawDiamond(cx + offset, cy, sz); // Right
                    drawDiamond(cx, cy + offset, sz); // Bottom
                } else if (type === 'deezer') {
                    ctx.fillStyle = drawColor;
                    const cx = targetX;
                    const cy = targetY;
                    const colWidth = iconSize * 0.18;
                    const colGap = iconSize * 0.08;
                    const rowHeight = iconSize * 0.14;
                    const rowGap = iconSize * 0.06;
                    const colHeights = [2, 4, 3, 5, 3];
                    for (let c = 0; c < 5; c++) {
                        const colX = cx + c * (colWidth + colGap);
                        const numBlocks = colHeights[c];
                        for (let r = 0; r < numBlocks; r++) {
                            const blockY = cy + iconSize - (r + 1) * (rowHeight + rowGap);
                            ctx.beginPath();
                            ctx.roundRect(colX, blockY, colWidth, rowHeight, iconSize * 0.04);
                            ctx.fill();
                        }
                    }
                } else if (type === 'audiomack') {
                    ctx.fillStyle = drawColor;
                    ctx.beginPath();
                    ctx.arc(targetX + iconSize/2, targetY + iconSize/2, iconSize/2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = (socialBackground && socialLayout !== 'split-inline') ? 'rgba(10, 12, 20, 0.95)' : '#000000';
                    ctx.lineWidth = iconSize * 0.08;
                    ctx.lineCap = 'round';
                    const cx = targetX + iconSize/2;
                    const cy = targetY + iconSize/2;
                    const r = iconSize/2;
                    ctx.beginPath();
                    ctx.moveTo(cx - r * 0.4, cy + r * 0.4);
                    ctx.quadraticCurveTo(cx - r * 0.35, cy - r * 0.2, cx - r * 0.15, cy + r * 0.4);
                    ctx.moveTo(cx - r * 0.1, cy + r * 0.4);
                    ctx.quadraticCurveTo(cx, cy - r * 0.5, cx + r * 0.1, cy + r * 0.4);
                    ctx.moveTo(cx + r * 0.15, cy + r * 0.4);
                    ctx.quadraticCurveTo(cx + r * 0.35, cy - r * 0.1, cx + r * 0.4, cy + r * 0.4);
                    ctx.stroke();
                }
                ctx.restore();
            };
            
            if (socialLayout === 'classic-compact') {
                // --- CLASSIC COMPACT TWO ROW DRAWING ---
                let currentIconX = bx + blockPaddingH;
                if (socialBlockStyle === 'luxury-gold' && shouldDrawBackground) {
                    currentIconX += fontSize * 0.25; // Shift right to avoid overlapping left gold accent strip
                }
                const currentIconY = by + blockPaddingV + (fontSize - iconSize) / 2;
                
                if (socialInstagram) { drawIcon('instagram', currentIconX, currentIconY); currentIconX += iconSize + iconGap; }
                if (socialTikTok) { drawIcon('tiktok', currentIconX, currentIconY); currentIconX += iconSize + iconGap; }
                if (socialYouTube) { drawIcon('youtube', currentIconX, currentIconY); currentIconX += iconSize * 1.15 + iconGap; }
                if (socialFacebook) { drawIcon('facebook', currentIconX, currentIconY); currentIconX += iconSize + iconGap; }
                if (socialSpotify) { drawIcon('spotify', currentIconX, currentIconY); currentIconX += iconSize + iconGap; }
                if (socialX) { drawIcon('x', currentIconX, currentIconY); currentIconX += iconSize + iconGap; }
                
                ctx.fillStyle = drawColor;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(socialText, currentIconX, by + blockPaddingV + fontSize / 2);
                
                // Draw Row 2 (Music Platforms)
                if (showMusicPlatforms) {
                    ctx.font = `italic 600 ${fontSize * 0.85}px Montserrat, Inter, sans-serif`;
                    let mIconX = bx + blockPaddingH;
                    if (socialBlockStyle === 'luxury-gold' && shouldDrawBackground) {
                        mIconX += fontSize * 0.25;
                    }
                    const mIconY = by + blockPaddingV + fontSize + rowSpacing + ((fontSize * 0.85) - iconSize) / 2;
                    
                    ctx.fillStyle = drawColor;
                    ctx.fillText(musicPlatformsText, mIconX, by + blockPaddingV + fontSize + rowSpacing + (fontSize * 0.85) / 2);
                    mIconX += ctx.measureText(musicPlatformsText).width + fontSize * 0.5;
                    
                    if (musicSpotify) { drawIcon('spotify', mIconX, mIconY); mIconX += iconSize + iconGap; }
                    if (musicApple) { drawIcon('apple', mIconX, mIconY); mIconX += iconSize + iconGap; }
                    if (musicYouTube) { drawIcon('youtube', mIconX, mIconY); mIconX += iconSize + iconGap; }
                    if (musicAmazon) { drawIcon('amazon', mIconX, mIconY); mIconX += iconSize + iconGap; }
                    if (musicTidal) { drawIcon('tidal', mIconX, mIconY); mIconX += iconSize + iconGap; }
                    if (musicDeezer) { drawIcon('deezer', mIconX, mIconY); mIconX += iconSize + iconGap; }
                    if (musicAudiomack) { drawIcon('audiomack', mIconX, mIconY); mIconX += iconSize + iconGap; }
                }
            } else if (socialLayout === 'icons-only-pill') {
                let currentX = bx + blockPaddingH;
                const currentY = by + blockPaddingV;
                
                if (socialInstagram) { drawIcon('instagram', currentX, currentY); currentX += iconSize + iconGap; }
                if (socialTikTok) { drawIcon('tiktok', currentX, currentY); currentX += iconSize + iconGap; }
                if (socialYouTube) { drawIcon('youtube', currentX, currentY); currentX += iconSize * 1.15 + iconGap; }
                if (socialFacebook) { drawIcon('facebook', currentX, currentY); currentX += iconSize + iconGap; }
                if (socialSpotify) { drawIcon('spotify', currentX, currentY); currentX += iconSize + iconGap; }
                if (socialX) { drawIcon('x', currentX, currentY); currentX += iconSize + iconGap; }
                
                if (showMusicPlatforms) {
                    if (musicSpotify) { drawIcon('spotify', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicApple) { drawIcon('apple', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicYouTube) { drawIcon('youtube', currentX, currentY); currentX += iconSize * 1.15 + iconGap; }
                    if (musicAmazon) { drawIcon('amazon', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicTidal) { drawIcon('tidal', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicDeezer) { drawIcon('deezer', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicAudiomack) { drawIcon('audiomack', currentX, currentY); currentX += iconSize + iconGap; }
                }
            } else if (socialLayout === 'vertical-pilar') {
                let currentY = by + blockPaddingV;
                
                // Draw social row
                let currentIconX = bx + blockPaddingH;
                ctx.fillStyle = drawColor;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(socialText, currentIconX, currentY + fontSize / 2);
                currentIconX += ctx.measureText(socialText).width + fontSize * 0.7;
                
                const mIconY1 = currentY + (fontSize - iconSize) / 2;
                if (socialInstagram) { drawIcon('instagram', currentIconX, mIconY1); currentIconX += iconSize + iconGap; }
                if (socialTikTok) { drawIcon('tiktok', currentIconX, mIconY1); currentIconX += iconSize + iconGap; }
                if (socialYouTube) { drawIcon('youtube', currentIconX, mIconY1); currentIconX += iconSize * 1.15 + iconGap; }
                if (socialFacebook) { drawIcon('facebook', currentIconX, mIconY1); currentIconX += iconSize + iconGap; }
                if (socialSpotify) { drawIcon('spotify', currentIconX, mIconY1); currentIconX += iconSize + iconGap; }
                if (socialX) { drawIcon('x', currentIconX, mIconY1); currentIconX += iconSize + iconGap; }
                
                currentY += fontSize + rowSpacing;
                
                if (showMusicPlatforms) {
                    // Divider line
                    ctx.save();
                    ctx.strokeStyle = drawColor;
                    ctx.globalAlpha = 0.25;
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(bx + blockPaddingH, currentY - rowSpacing * 0.5);
                    ctx.lineTo(bx + blockWidth - blockPaddingH, currentY - rowSpacing * 0.5);
                    ctx.stroke();
                    ctx.restore();
                    
                    // Music Text
                    ctx.font = `italic 600 ${fontSize * 0.85}px Montserrat, Inter, sans-serif`;
                    ctx.fillStyle = drawColor;
                    ctx.fillText(musicPlatformsText, bx + blockPaddingH, currentY + (fontSize * 0.85) / 2);
                    
                    currentY += (fontSize * 0.85) + rowSpacing;
                    
                    // Music Icons
                    let mIconX = bx + blockPaddingH;
                    const mIconY2 = currentY;
                    if (musicSpotify) { drawIcon('spotify', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicApple) { drawIcon('apple', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicYouTube) { drawIcon('youtube', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicAmazon) { drawIcon('amazon', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicTidal) { drawIcon('tidal', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicDeezer) { drawIcon('deezer', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicAudiomack) { drawIcon('audiomack', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    
                    ctx.font = `700 ${fontSize}px Montserrat, Inter, sans-serif`;
                }
            } else if (socialLayout === 'dual-column') {
                let currentY = by + blockPaddingV;
                const colGap = fontSize * 1.5;
                
                // Left Column (Social)
                let currentIconX = bx + blockPaddingH;
                ctx.fillStyle = drawColor;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(socialText, currentIconX, currentY + fontSize / 2);
                currentIconX += ctx.measureText(socialText).width + fontSize * 0.7;
                
                const mIconY = currentY + (fontSize - iconSize) / 2;
                if (socialInstagram) { drawIcon('instagram', currentIconX, mIconY); currentIconX += iconSize + iconGap; }
                if (socialTikTok) { drawIcon('tiktok', currentIconX, mIconY); currentIconX += iconSize + iconGap; }
                if (socialYouTube) { drawIcon('youtube', currentIconX, mIconY); currentIconX += iconSize * 1.15 + iconGap; }
                if (socialFacebook) { drawIcon('facebook', currentIconX, mIconY); currentIconX += iconSize + iconGap; }
                if (socialSpotify) { drawIcon('spotify', currentIconX, mIconY); currentIconX += iconSize + iconGap; }
                if (socialX) { drawIcon('x', currentIconX, mIconY); currentIconX += iconSize + iconGap; }
                
                // Vertical Divider Line (if music is enabled)
                if (showMusicPlatforms) {
                    const dividerX = currentIconX + colGap * 0.5;
                    ctx.save();
                    ctx.strokeStyle = drawColor;
                    ctx.globalAlpha = 0.25;
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(dividerX, by + blockPaddingV);
                    ctx.lineTo(dividerX, by + blockHeight - blockPaddingV);
                    ctx.stroke();
                    ctx.restore();
                    
                    // Right Column (Music)
                    let musicStartX = dividerX + colGap * 0.5;
                    ctx.font = `italic 600 ${fontSize * 0.85}px Montserrat, Inter, sans-serif`;
                    ctx.fillStyle = drawColor;
                    ctx.fillText(musicPlatformsText, musicStartX, currentY + (fontSize * 0.85) / 2);
                    
                    // Music Icons under it (stacked in right column)
                    const mIconY2 = currentY + (fontSize * 0.85) + rowSpacing;
                    let mIconX = musicStartX;
                    if (musicSpotify) { drawIcon('spotify', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicApple) { drawIcon('apple', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicYouTube) { drawIcon('youtube', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicAmazon) { drawIcon('amazon', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicTidal) { drawIcon('tidal', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicDeezer) { drawIcon('deezer', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    if (musicAudiomack) { drawIcon('audiomack', mIconX, mIconY2); mIconX += iconSize + iconGap; }
                    
                    ctx.font = `700 ${fontSize}px Montserrat, Inter, sans-serif`;
                }
            } else {
                // --- SINGLE ROW MINIMALIST / INLINE LAYOUTS ---
                let currentX = bx + blockPaddingH;
                if (socialBlockStyle === 'luxury-gold' && shouldDrawBackground) {
                    currentX += fontSize * 0.25;
                }
                const currentY = by + blockPaddingV + (fontSize - iconSize) / 2;
                
                // 1. Draw Social Icons first
                if (socialInstagram) { drawIcon('instagram', currentX, currentY); currentX += iconSize + iconGap; }
                if (socialTikTok) { drawIcon('tiktok', currentX, currentY); currentX += iconSize + iconGap; }
                if (socialYouTube) { drawIcon('youtube', currentX, currentY); currentX += iconSize * 1.15 + iconGap; }
                if (socialFacebook) { drawIcon('facebook', currentX, currentY); currentX += iconSize + iconGap; }
                if (socialSpotify) { drawIcon('spotify', currentX, currentY); currentX += iconSize + iconGap; }
                if (socialX) { drawIcon('x', currentX, currentY); currentX += iconSize + iconGap; }
                
                // 2. Draw Music Icons inline as well
                if (showMusicPlatforms) {
                    if (musicSpotify) { drawIcon('spotify', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicApple) { drawIcon('apple', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicYouTube) { drawIcon('youtube', currentX, currentY); currentX += iconSize * 1.15 + iconGap; }
                    if (musicAmazon) { drawIcon('amazon', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicTidal) { drawIcon('tidal', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicDeezer) { drawIcon('deezer', currentX, currentY); currentX += iconSize + iconGap; }
                    if (musicAudiomack) { drawIcon('audiomack', currentX, currentY); currentX += iconSize + iconGap; }
                }
                
                // 3. Draw Divider Line
                ctx.save();
                ctx.strokeStyle = drawColor;
                ctx.globalAlpha = 0.4;
                ctx.lineWidth = Math.max(1, fontSize * 0.08);
                ctx.beginPath();
                ctx.moveTo(currentX - iconGap * 0.5, currentY + iconSize * 0.1);
                ctx.lineTo(currentX - iconGap * 0.5, currentY + iconSize * 0.9);
                ctx.stroke();
                ctx.restore();
                
                // 4. Draw handle Text
                ctx.fillStyle = drawColor;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(socialText, currentX, by + blockPaddingV + fontSize / 2);
            }
            
            if (socialLayout === 'split-inline') {
                ctx.restore(); // Restore shadow context
            }
            
            ctx.restore();
        }

        // Draw Frame Style
        if (frameStyle !== 'none') {
            ctx.save();
            ctx.globalAlpha = frameOpacity / 100;
            if (frameStyle === 'cinematic') {
                const barHeight = height * 0.08;
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, width, barHeight);
                ctx.fillRect(0, height - barHeight, width, barHeight);
            } else if (frameStyle === 'luxury-gold') {
                const borderOffset = Math.max(10, width * 0.015);
                ctx.strokeStyle = '#c5a059';
                ctx.lineWidth = Math.max(2, width * 0.003);
                ctx.strokeRect(borderOffset, borderOffset, width - borderOffset * 2, height - borderOffset * 2);
                
                ctx.strokeStyle = 'rgba(197, 160, 89, 0.4)';
                ctx.lineWidth = Math.max(1, width * 0.001);
                ctx.strokeRect(borderOffset + 8, borderOffset + 8, width - (borderOffset + 8) * 2, height - (borderOffset + 8) * 2);
            } else if (frameStyle === 'minimalist') {
                const borderOffset = Math.max(15, width * 0.02);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.lineWidth = Math.max(1, width * 0.0015);
                ctx.strokeRect(borderOffset, borderOffset, width - borderOffset * 2, height - borderOffset * 2);
            } else if (frameStyle === 'vintage-film') {
                const bWidth = width * 0.04;
                ctx.fillStyle = '#111';
                ctx.fillRect(0, 0, width, bWidth);
                ctx.fillRect(0, height - bWidth, width, bWidth);
                ctx.fillRect(0, 0, bWidth, height);
                ctx.fillRect(width - bWidth, 0, bWidth, height);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.lineWidth = 2;
                for (let i = bWidth; i < height - bWidth; i += height * 0.05) {
                   ctx.strokeRect(bWidth * 0.2, i, bWidth * 0.6, height * 0.02);
                   ctx.strokeRect(width - bWidth * 0.8, i, bWidth * 0.6, height * 0.02);
                }
            } else if (frameStyle === 'neon-border') {
                ctx.strokeStyle = '#00ffff';
                ctx.lineWidth = Math.max(4, width * 0.005);
                ctx.shadowColor = '#ff00ff';
                ctx.shadowBlur = 20;
                ctx.strokeRect(0, 0, width, height);
            } else if (frameStyle === 'blood-edge') {
                ctx.strokeStyle = 'rgba(180, 0, 0, 0.8)';
                ctx.lineWidth = Math.max(10, width * 0.015);
                ctx.shadowColor = '#500000';
                ctx.shadowBlur = 40;
                ctx.strokeRect(0, 0, width, height);
            }
            ctx.restore();
        }

        // Draw Vignette
        if (vignetteEnabled) {
            ctx.save();
            const grad = ctx.createRadialGradient(
                width / 2, height / 2, Math.min(width, height) * 0.3, 
                width / 2, height / 2, Math.max(width, height) * 0.7
            );
            grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
            grad.addColorStop(1, `rgba(0, 0, 0, ${vignetteStrength / 100})`);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, width, height);
            ctx.restore();
        }

        // 5. Add Default Brand Text if enabled
        if (showText) {
            ctx.save();
            ctx.globalAlpha = logoOpacity / 100;
            
            const fontSize = Math.max(16, width * 0.018); 
            ctx.font = `400 ${fontSize}px Montserrat, Inter, sans-serif`;
            if ('letterSpacing' in ctx) {
                (ctx as any).letterSpacing = `${fontSize * 0.6}px`;
            }
            
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const textToDraw = 'DIOSMASGYM.COM';
            const textMetrics = ctx.measureText(textToDraw);
            const actualWidth = textMetrics.width;
            const textHeight = fontSize;

            // Draw Background Gradients based on position (mainly for classic readability)
            if (textStyle === 'classic' || textStyle === 'luxury-gold' || textStyle === 'neon') {
                if (textPosition === 'bottom') {
                    const gradientHeight = Math.max(150, height * 0.15);
                    const grad = ctx.createLinearGradient(0, height - gradientHeight, 0, height);
                    grad.addColorStop(0, 'transparent');
                    grad.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, height - gradientHeight, width, gradientHeight);
                } else if (textPosition === 'top') {
                    const gradientHeight = Math.max(150, height * 0.15);
                    const grad = ctx.createLinearGradient(0, 0, 0, gradientHeight);
                    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
                    grad.addColorStop(1, 'transparent');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, width, gradientHeight);
                } else if (textPosition === 'left') {
                    const gradientWidth = Math.max(150, width * 0.15);
                    const grad = ctx.createLinearGradient(0, 0, gradientWidth, 0);
                    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
                    grad.addColorStop(1, 'transparent');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, gradientWidth, height);
                } else if (textPosition === 'right') {
                    const gradientWidth = Math.max(150, width * 0.15);
                    const grad = ctx.createLinearGradient(width - gradientWidth, 0, width, 0);
                    grad.addColorStop(0, 'transparent');
                    grad.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(width - gradientWidth, 0, gradientWidth, height);
                }
            }

            const drawStyledText = (x: number, y: number, rotate: number = 0) => {
                ctx.save();
                ctx.translate(x, y);
                if (rotate !== 0) ctx.rotate(rotate);

                if (textStyle === 'classic') {
                    ctx.shadowColor = 'rgba(0,0,0,0.9)';
                    ctx.shadowBlur = fontSize * 1.5;
                    ctx.shadowOffsetX = 0;
                    ctx.shadowOffsetY = 4;
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
                    ctx.fillText(textToDraw, 0, 0);
                    
                    ctx.shadowBlur = 0;
                    ctx.shadowOffsetY = 0;
                    ctx.strokeStyle = 'rgba(197, 160, 89, 0.7)';
                    ctx.lineWidth = Math.max(1, fontSize * 0.1);
                    ctx.beginPath();
                    ctx.moveTo(- (actualWidth / 3), fontSize * 1.2);
                    ctx.lineTo(+ (actualWidth / 3), fontSize * 1.2);
                    ctx.stroke();
                } else if (textStyle === 'neon') {
                    ctx.shadowColor = '#00ffff';
                    ctx.shadowBlur = 15;
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(textToDraw, 0, 0);
                    ctx.strokeStyle = '#ff00ff';
                    ctx.lineWidth = 1;
                    ctx.strokeText(textToDraw, 0, 0);
                } else if (textStyle === 'luxury-gold') {
                    ctx.shadowColor = 'rgba(0,0,0,0.8)';
                    ctx.shadowBlur = 10;
                    ctx.shadowOffsetY = 3;
                    const grad = ctx.createLinearGradient(-actualWidth/2, 0, actualWidth/2, 0);
                    grad.addColorStop(0, '#c5a059');
                    grad.addColorStop(0.5, '#f0d99c');
                    grad.addColorStop(1, '#c5a059');
                    ctx.fillStyle = grad;
                    ctx.fillText(textToDraw, 0, 0);
                } else if (textStyle === 'cyber-box') {
                    const padding = fontSize * 0.6;
                    ctx.fillStyle = 'rgba(10, 15, 30, 0.8)';
                    ctx.beginPath();
                    ctx.roundRect(-actualWidth/2 - padding, -textHeight/2 - padding, actualWidth + padding*2, textHeight + padding*2, 4);
                    ctx.fill();
                    ctx.strokeStyle = '#00ffff';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = '#00ffff';
                    ctx.shadowColor = '#00ffff';
                    ctx.shadowBlur = 5;
                    ctx.fillText(textToDraw, 0, 0);
                } else if (textStyle === 'minimalist-pill') {
                    const paddingH = fontSize;
                    const paddingV = fontSize * 0.5;
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
                    ctx.beginPath();
                    ctx.roundRect(-actualWidth/2 - paddingH, -textHeight/2 - paddingV, actualWidth + paddingH*2, textHeight + paddingV*2, 100);
                    ctx.fill();
                    ctx.shadowColor = 'rgba(0,0,0,0.2)';
                    ctx.shadowBlur = 10;
                    ctx.fillStyle = '#111111';
                    ctx.fillText(textToDraw, 0, 0);
                } else if (textStyle === 'bold-outline') {
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.lineWidth = Math.max(2, fontSize * 0.05);
                    ctx.strokeText(textToDraw, 0, 0);
                } else if (textStyle === 'search-bar') {
                    const iconWidth = fontSize * 1.5;
                    const padding = fontSize * 0.8;
                    const barWidth = actualWidth + iconWidth + padding * 2;
                    const barHeight = textHeight + padding * 1.5;
                    
                    ctx.fillStyle = 'rgba(20, 20, 20, 0.85)';
                    ctx.beginPath();
                    ctx.roundRect(-barWidth/2, -barHeight/2, barWidth, barHeight, barHeight/2);
                    ctx.fill();
                    
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();

                    // Draw magnifying glass icon
                    ctx.strokeStyle = '#c5a059';
                    ctx.lineWidth = fontSize * 0.12;
                    ctx.beginPath();
                    const cx = -barWidth/2 + padding + fontSize/2;
                    ctx.arc(cx, -fontSize * 0.1, fontSize * 0.35, 0, Math.PI * 2);
                    ctx.moveTo(cx + fontSize * 0.25, -fontSize * 0.1 + fontSize * 0.25);
                    ctx.lineTo(cx + fontSize * 0.55, -fontSize * 0.1 + fontSize * 0.55);
                    ctx.stroke();

                    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
                    ctx.textAlign = 'left';
                    ctx.fillText(textToDraw.toLowerCase(), cx + fontSize, 0);
                } else if (textStyle === 'browser-tab') {
                    const padding = fontSize * 0.8;
                    const tabWidth = actualWidth + padding * 3.5;
                    const tabHeight = textHeight + padding * 1.5;
                    
                    // Main tab background
                    ctx.fillStyle = 'rgba(30, 30, 35, 0.95)';
                    ctx.beginPath();
                    ctx.moveTo(-tabWidth/2 - padding, tabHeight/2);
                    ctx.bezierCurveTo(-tabWidth/2 - padding/2, tabHeight/2, -tabWidth/2, -tabHeight/2, -tabWidth/2 + padding/2, -tabHeight/2);
                    ctx.lineTo(tabWidth/2 - padding/2, -tabHeight/2);
                    ctx.bezierCurveTo(tabWidth/2, -tabHeight/2, tabWidth/2 + padding/2, tabHeight/2, tabWidth/2 + padding, tabHeight/2);
                    ctx.fill();
                    
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();

                    // Draw lock icon
                    ctx.fillStyle = '#10b981'; // secure green
                    const lx = -tabWidth/2 + padding * 1.5;
                    ctx.fillRect(lx - fontSize*0.2, -fontSize*0.1, fontSize*0.4, fontSize*0.3);
                    ctx.strokeStyle = '#10b981';
                    ctx.lineWidth = fontSize * 0.08;
                    ctx.beginPath();
                    ctx.arc(lx, -fontSize*0.1, fontSize*0.15, Math.PI, 0);
                    ctx.stroke();

                    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.textAlign = 'left';
                    ctx.fillText(textToDraw.toLowerCase(), lx + fontSize * 0.6, 0);
                } else if (textStyle === 'cyber-scan') {
                    const padding = fontSize * 1.2;
                    const boxW = actualWidth + padding * 2;
                    const boxH = textHeight + padding;
                    const edge = fontSize * 0.8;
                    
                    ctx.strokeStyle = '#00ffcc';
                    ctx.lineWidth = 3;
                    const hW = boxW/2;
                    const hH = boxH/2;
                    
                    // Top Left
                    ctx.beginPath(); ctx.moveTo(-hW, -hH + edge); ctx.lineTo(-hW, -hH); ctx.lineTo(-hW + edge, -hH); ctx.stroke();
                    // Top Right
                    ctx.beginPath(); ctx.moveTo(hW - edge, -hH); ctx.lineTo(hW, -hH); ctx.lineTo(hW, -hH + edge); ctx.stroke();
                    // Bottom Left
                    ctx.beginPath(); ctx.moveTo(-hW, hH - edge); ctx.lineTo(-hW, hH); ctx.lineTo(-hW + edge, hH); ctx.stroke();
                    // Bottom Right
                    ctx.beginPath(); ctx.moveTo(hW - edge, hH); ctx.lineTo(hW, hH); ctx.lineTo(hW, hH - edge); ctx.stroke();

                    // Scan line
                    ctx.fillStyle = 'rgba(0, 255, 204, 0.15)';
                    ctx.fillRect(-hW, -hH/4, boxW, hH/2);
                    ctx.fillStyle = '#00ffcc';
                    ctx.fillRect(-hW, -2, boxW, 4);

                    ctx.fillStyle = '#ffffff';
                    ctx.shadowColor = '#00ffcc';
                    ctx.shadowBlur = 10;
                    ctx.textAlign = 'center';
                    ctx.fillText(textToDraw, 0, 0);
                } else if (textStyle === 'logo-stacked') {
                    const blockPadding = fontSize * 0.8;
                    ctx.fillStyle = '#0a0c14';
                    ctx.beginPath();
                    ctx.roundRect(-fontSize * 3, -fontSize * 2.5, fontSize * 6, fontSize * 5, fontSize * 0.5);
                    ctx.fill();
                    
                    ctx.strokeStyle = '#c5a059';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    ctx.fillStyle = '#ffffff';
                    ctx.textAlign = 'center';
                    ctx.font = `900 ${fontSize * 1.4}px Montserrat, Inter, sans-serif`;
                    ctx.fillText('DIOS', 0, -fontSize * 0.8);
                    
                    ctx.font = `800 ${fontSize * 1.2}px Montserrat, Inter, sans-serif`;
                    ctx.fillStyle = '#c5a059';
                    ctx.fillText('MAS', 0, fontSize * 0.2);
                    
                    ctx.font = `900 ${fontSize * 1.4}px Montserrat, Inter, sans-serif`;
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText('GYM', 0, fontSize * 1.3);
                    
                    ctx.font = `400 ${fontSize * 0.4}px Montserrat, Inter, sans-serif`;
                    if ('letterSpacing' in ctx) (ctx as any).letterSpacing = '8px';
                    ctx.fillStyle = 'rgba(255,255,255,0.5)';
                    ctx.fillText('EST. 2024', 0, fontSize * 2.1);
                    if ('letterSpacing' in ctx) (ctx as any).letterSpacing = '0px';

                } else if (textStyle === 'logo-circular') {
                    const r = fontSize * 2.5;
                    ctx.fillStyle = 'rgba(10, 12, 20, 0.9)';
                    ctx.beginPath();
                    ctx.arc(0, 0, r + fontSize * 0.8, 0, Math.PI * 2);
                    ctx.fill();
                    
                    ctx.strokeStyle = '#c5a059';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(0, 0, r + fontSize * 0.5, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(0, 0, r - fontSize * 0.5, 0, Math.PI * 2);
                    ctx.stroke();

                    // Inner cross
                    ctx.lineWidth = fontSize * 0.15;
                    ctx.beginPath();
                    ctx.moveTo(0, -fontSize * 0.8); ctx.lineTo(0, fontSize * 0.8);
                    ctx.moveTo(-fontSize * 0.6, -fontSize * 0.2); ctx.lineTo(fontSize * 0.6, -fontSize * 0.2);
                    ctx.stroke();

                    // Circular text
                    const txt = " DIOSMASGYM • DIOSMASGYM •";
                    ctx.font = `800 ${fontSize * 0.7}px Montserrat, Inter, sans-serif`;
                    ctx.fillStyle = '#ffffff';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    
                    const angleStep = (Math.PI * 2) / txt.length;
                    for (let i = 0; i < txt.length; i++) {
                        ctx.save();
                        ctx.rotate(i * angleStep - Math.PI / 2);
                        ctx.translate(0, -r);
                        ctx.fillText(txt[i], 0, 0);
                        ctx.restore();
                    }
                }
                
                ctx.restore();
            };

            if (textPosition === 'bottom') {
                const textY = height - (margin * 0.6);
                drawStyledText(width / 2, textY);
            } else if (textPosition === 'top') {
                const textY = margin * 0.6 + fontSize;
                drawStyledText(width / 2, textY);
            } else if (textPosition === 'left') {
                const textX = margin * 0.6 + fontSize;
                drawStyledText(textX, height / 2, -Math.PI / 2);
            } else if (textPosition === 'right') {
                const textX = width - (margin * 0.6) - fontSize;
                drawStyledText(textX, height / 2, Math.PI / 2);
            }

            if ('letterSpacing' in ctx) {
                (ctx as any).letterSpacing = '0px';
            }
            ctx.restore();
        }

        ctx.globalAlpha = 1.0;
    };

    // Imagen origen decodificada UNA sola vez (antes se decodificaba de nuevo con cada cambio de un control)
    useEffect(() => {
        if (!imageSrc) { sourceImgRef.current = null; return; }
        let cancelled = false;
        const img = new Image();
        img.onload = () => {
            if (cancelled) return;
            sourceImgRef.current = img;
            setSourceVersion(v => v + 1);
        };
        img.src = imageSrc;
        return () => { cancelled = true; };
    }, [imageSrc]);

    // Tamano disponible de la mesa de trabajo (se recalcula al redimensionar la ventana)
    useEffect(() => {
        const el = previewBoxRef.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const update = () => setContainerSize({ w: Math.max(120, (el.clientWidth || 800) - 24), h: Math.max(120, (el.clientHeight || 600) - 24) });
        const ro = new ResizeObserver(update);
        ro.observe(el);
        update();
        return () => ro.disconnect();
    }, []);

    // Recorte por formato + ajustes de color. Devuelve un lienzo que reemplaza a la foto original.
    // Los ajustes se hacen pixel por pixel porque ctx.filter no existe en Safari.
    const prepareSource = (img: HTMLImageElement, maxSide = Infinity): HTMLCanvasElement => {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        let sx = 0, sy = 0, sw = iw, sh = ih;
        const ratio = CROP_FORMATS.find(f => f.id === cropFormat)?.ratio || 0;
        if (ratio) {
            if (iw / ih > ratio) { sw = ih * ratio; sx = (iw - sw) * cropX / 100; }
            else { sh = iw / ratio; sy = (ih - sh) * cropY / 100; }
        }
        const k = Math.min(1, maxSide / Math.max(sw, sh));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(sw * k));
        c.height = Math.max(1, Math.round(sh * k));
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('El navegador no pudo crear el lienzo');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
        if (brightness || contrast || saturation || warmth) {
            const data = ctx.getImageData(0, 0, c.width, c.height);
            const p = data.data; // Uint8ClampedArray: recorta solo a 0-255
            const b = brightness * 1.5;
            const ct = contrast * 1.28;
            const cf = (259 * (ct + 255)) / (255 * (259 - ct));
            const sat = 1 + saturation / 100;
            const w = warmth * 0.5;
            for (let i = 0; i < p.length; i += 4) {
                let r = cf * (p[i] - 128) + 128 + b;
                let g = cf * (p[i + 1] - 128) + 128 + b;
                let bl = cf * (p[i + 2] - 128) + 128 + b;
                const l = 0.299 * r + 0.587 * g + 0.114 * bl;
                r = l + (r - l) * sat;
                g = l + (g - l) * sat;
                bl = l + (bl - l) * sat;
                p[i] = r + w;
                p[i + 1] = g + w * 0.3;
                p[i + 2] = bl - w;
            }
            ctx.putImageData(data, 0, 0);
        }
        return c;
    };

    // Frase grande sobre la foto (respeta la zona segura de las historias)
    const drawQuote = (ctx: CanvasRenderingContext2D, width: number, imgHeight: number) => {
        const font = QUOTE_FONTS[quoteFont] || QUOTE_FONTS.serif;
        const text = font.mayus ? quoteText.trim().toUpperCase() : quoteText.trim();
        if (!text) return;
        const size = Math.max(10, Math.min(width, imgHeight) * quoteSize / 100);
        ctx.save();
        ctx.font = `${font.weight} ${size}px ${font.css}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const maxW = width * 0.84;
        const lines: string[] = [];
        text.split(/\r?\n/).forEach(par => {
            let line = '';
            par.split(/\s+/).filter(Boolean).forEach(word => {
                const test = line ? `${line} ${word}` : word;
                if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
                else line = test;
            });
            if (line) lines.push(line);
        });
        const lh = size * 1.25;
        const total = lines.length * lh;
        const y0 = quotePosition === 'top' ? imgHeight * 0.16
            : quotePosition === 'bottom' ? imgHeight * 0.76 - total
            : (imgHeight - total) / 2;
        const dark = quoteColor === 'black';
        ctx.shadowColor = dark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = size * 0.4;
        ctx.shadowOffsetY = size * 0.05;
        ctx.fillStyle = quoteColor === 'gold' ? '#e8c77e' : dark ? '#111111' : '#ffffff';
        lines.forEach((l, i) => ctx.fillText(l, width / 2, y0 + lh * i + lh / 2));
        ctx.restore();
    };

    const compose = (ctx: CanvasRenderingContext2D, width: number, height: number, src: CanvasImageSource, footerPixels: number) => {
        drawComposition(ctx, width, height, src, footerPixels);
        drawQuote(ctx, width, height - footerPixels);
        return dibujarVersiculo(ctx, width, height - footerPixels, verse, cropFormat === '9:16' ? { arriba: 0.14, abajo: 0.2, lado: 0.16 } : undefined);
    };

    // Arrastrar el versículo sobre la vista previa
    const puntoEnFoto = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        const kx = e.currentTarget.width / box.width;
        return { px: (e.clientX - box.left) * kx, py: (e.clientY - box.top) * kx };
    };
    const altoFoto = (canvas: HTMLCanvasElement) => canvas.height / (hasFooterNow ? 1.08 : 1);
    const empezarArrastre = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const zona = verseRectRef.current;
        if (!zona || showOriginal) return;
        const { px, py } = puntoEnFoto(e);
        if (px < zona.x || px > zona.x + zona.w || py < zona.y || py > zona.y + zona.h) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        arrastreRef.current = { dx: px - (zona.x + zona.w / 2), dy: py - (zona.y + zona.h / 2) };
        setActiveTab('versiculo');
    };
    const moverArrastre = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const a = arrastreRef.current;
        if (!a) return;
        const { px, py } = puntoEnFoto(e);
        const pct = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
        const x = pct((px - a.dx) / e.currentTarget.width * 100);
        const y = pct((py - a.dy) / altoFoto(e.currentTarget) * 100);
        // Se pega al centro cuando pasa cerca
        cambiarVersiculo({ x: Math.abs(x - 50) < 2 ? 50 : x, y: Math.abs(y - 50) < 2 ? 50 : y });
    };
    const soltarArrastre = () => { arrastreRef.current = null; };

    // Guia de zona segura (solo en la vista previa, no sale en la descarga)
    const drawSafeZone = (ctx: CanvasRenderingContext2D, width: number, imgHeight: number) => {
        const top = imgHeight * 0.14;
        const bottom = imgHeight * 0.20;
        const side = width * 0.16;
        ctx.save();
        ctx.fillStyle = 'rgba(255,40,40,0.22)';
        ctx.fillRect(0, 0, width, top);
        ctx.fillRect(0, imgHeight - bottom, width, bottom);
        ctx.fillRect(width - side, imgHeight * 0.45, side, imgHeight * 0.55 - bottom);
        ctx.strokeStyle = 'rgba(255,80,80,0.9)';
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2;
        ctx.strokeRect(1, top, width - side - 2, imgHeight - top - bottom);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = `700 ${Math.max(10, width * 0.028)}px Inter, Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('La app tapa esta zona', width / 2, top / 2 + 4);
        ctx.fillText('Textos y botones de la app', width / 2, imgHeight - bottom / 2 + 4);
        ctx.restore();
    };

    const hasFooterNow = (showText && textPosition === 'bottom') || (showSocials && socialPosition.startsWith('bottom'));

    // Vista previa: se pinta con requestAnimationFrame y solo cuando cambia algo
    useEffect(() => {
        const img = sourceImgRef.current;
        const canvas = previewCanvasRef.current;
        if (!img || !originalSize || !canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const raf = requestAnimationFrame(() => {
            // Se prepara a tamano de pantalla (mas rapido); la descarga usa la resolucion completa
            const dpr = Math.min(window.devicePixelRatio || 1, 3);
            const maxSide = Math.max(containerSize.w, containerSize.h) * dpr;
            const key = [sourceVersion, maxSide, cropFormat, cropX, cropY, brightness, contrast, saturation, warmth].join('|');
            if (fuentePreviaRef.current?.key !== key) fuentePreviaRef.current = { key, canvas: prepareSource(img, maxSide) };
            const src = fuentePreviaRef.current.canvas;
            const footerRatio = hasFooterNow && !showOriginal ? 0.08 : 0; // 8% de la altura para el pie
            const scale = Math.min(containerSize.w / src.width, containerSize.h / (src.height * (1 + footerRatio)), 1);
            // Se dibuja a la densidad de la pantalla para que la letra se vea nitida
            canvas.width = Math.max(1, Math.round(src.width * scale * dpr));
            const imgH = Math.max(1, Math.round(src.height * scale * dpr));
            const footerPixels = imgH * footerRatio;
            canvas.height = Math.max(1, Math.round(imgH + footerPixels));
            canvas.style.width = `${canvas.width / dpr}px`;
            canvas.style.height = `${canvas.height / dpr}px`;
            if (showOriginal) {
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(src, 0, 0, canvas.width, imgH);
            } else {
                verseRectRef.current = compose(ctx, canvas.width, canvas.height, src, footerPixels);
                if (showSafeZone && cropFormat === '9:16') drawSafeZone(ctx, canvas.width, imgH);
            }
        });
        return () => cancelAnimationFrame(raf);
    }, [sourceVersion, logosVersion, originalSize, containerSize, showOriginal, settingsJson, showSafeZone, fuentesListas]);

    // ── Exportacion ─────────────────────────────────────────────
    // Un canvas demasiado grande falla en silencio (sobre todo en Safari y moviles): se limita al maximo seguro
    const MAX_SIDE = 16384;
    const MAX_PIXELS = 120_000_000;
    const JPG_QUALITY = 0.97;

    const renderFull = (original: HTMLImageElement): { canvas: HTMLCanvasElement; downscaled: boolean; src: HTMLCanvasElement } => {
        const img = prepareSource(original, MAX_SIDE);
        let w = img.width;
        let h = img.height;
        const footerRatio = hasFooterNow ? 0.08 : 0;
        const totalH = h * (1 + footerRatio);
        const k = Math.min(1, MAX_SIDE / w, MAX_SIDE / totalH, Math.sqrt(MAX_PIXELS / (w * totalH)));
        w = Math.round(w * k);
        h = Math.round(h * k);
        const footerPixels = Math.round(h * footerRatio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h + footerPixels;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('El navegador no pudo crear el lienzo');
        compose(ctx, canvas.width, canvas.height, img, footerPixels);
        return { canvas, downscaled: k < 1, src: img };
    };

    // Portada para DistroKid / tiendas: cuadrada 3000x3000 (piden cuadrada, min 1500px, max 35MB).
    // La composicion completa (con pie y marcas) se centra sin recortar; el hueco se rellena
    // con la misma foto desenfocada y oscurecida. El desenfoque se hace reduciendo y ampliando,
    // porque ctx.filter no existe en Safari.
    const COVER_SIDE = 3000;
    const toCoverSquare = (comp: HTMLCanvasElement, img: HTMLCanvasElement | HTMLImageElement): HTMLCanvasElement => {
        const S = COVER_SIDE;
        const out = document.createElement('canvas');
        out.width = S;
        out.height = S;
        const ctx = out.getContext('2d');
        if (!ctx) throw new Error('El navegador no pudo crear el lienzo');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (comp.width !== comp.height) {
            const iw = img.width;
            const ih = img.height;
            const small = document.createElement('canvas');
            small.width = 40;
            small.height = 40;
            const sctx = small.getContext('2d');
            if (sctx) {
                const c = Math.max(40 / iw, 40 / ih);
                sctx.drawImage(img, (40 - iw * c) / 2, (40 - ih * c) / 2, iw * c, ih * c);
                ctx.drawImage(small, 0, 0, S, S);
            }
            ctx.fillStyle = 'rgba(0,0,0,0.55)';
            ctx.fillRect(0, 0, S, S);
        }
        const k = Math.min(S / comp.width, S / comp.height);
        const dw = Math.round(comp.width * k);
        const dh = Math.round(comp.height * k);
        ctx.drawImage(comp, Math.round((S - dw) / 2), Math.round((S - dh) / 2), dw, dh);
        return out;
    };

    const handleDownloadCover = async () => {
        const img = sourceImgRef.current;
        if (!img) return;
        setIsDownloading(true);
        setNotice('');
        try {
            await cargarFuentes();
            await new Promise(r => setTimeout(r, 30));
            const { canvas, src } = renderFull(img);
            const cover = toCoverSquare(canvas, src);
            // Siempre JPG: un PNG de 3000x3000 puede acercarse al limite de 35MB
            let blob: Blob;
            if (injectExif) {
                try {
                    const piexifLib = (piexif as any).default || piexif;
                    blob = dataUrlToBlob(piexifLib.insert(buildExifBytes(), cover.toDataURL('image/jpeg', 0.95)));
                } catch {
                    blob = await canvasToBlob(cover, 'image/jpeg', 0.95);
                }
            } else {
                blob = await canvasToBlob(cover, 'image/jpeg', 0.95);
            }
            downloadBlob(blob, `${baseName(currentName)}_portada_${COVER_SIDE}.jpg`);
            setNotice(`Portada lista: ${COVER_SIDE}×${COVER_SIDE}px, JPG de ${(blob.size / 1048576).toFixed(1)} MB. Sirve para DistroKid.`);
        } catch (e: any) {
            console.error(e);
            alert(`No se pudo exportar la portada: ${e?.message || 'error desconocido'}`);
        } finally {
            setIsDownloading(false);
        }
    };

    const canvasToBlob = (canvas: HTMLCanvasElement, mime: string, quality?: number) =>
        new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(b => (b ? resolve(b) : reject(new Error('No se pudo generar la imagen'))), mime, quality));

    const dataUrlToBlob = (dataUrl: string): Blob => {
        const [head, body] = dataUrl.split(',');
        const mime = head.match(/:(.*?);/)?.[1] || 'image/jpeg';
        const bin = atob(body);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return new Blob([arr], { type: mime });
    };

    const buildExifBytes = () => {
        const piexifLib = (piexif as any).default || piexif;
        const zeroth: any = {};
        const exif: any = {};
        const gps: any = {};
        zeroth[piexifLib.ImageIFD.Make] = "Diosmasgym Records";
        zeroth[piexifLib.ImageIFD.Model] = "Mando Ejecutivo Suite (DSLR-Simulation)";
        zeroth[piexifLib.ImageIFD.Software] = "Mando Ejecutivo Watermark Engine v5.3";
        zeroth[piexifLib.ImageIFD.Artist] = "Diosmasgym";
        zeroth[piexifLib.ImageIFD.Copyright] = `Copyright ${new Date().getFullYear()} Diosmasgym`;
        const now = new Date();
        const dateStr = `${now.getFullYear()}:${String(now.getMonth() + 1).padStart(2, '0')}:${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        exif[piexifLib.ExifIFD.DateTimeOriginal] = dateStr;
        exif[piexifLib.ExifIFD.DateTimeDigitized] = dateStr;
        return piexifLib.dump({ "0th": zeroth, "Exif": exif, "GPS": gps });
    };

    // PNG no admite EXIF: solo se genera el JPG con metadatos cuando de verdad se va a exportar JPG
    const encodeCanvas = async (canvas: HTMLCanvasElement): Promise<{ blob: Blob; ext: 'png' | 'jpg' }> => {
        if (exportFormat === 'png') return { blob: await canvasToBlob(canvas, 'image/png'), ext: 'png' };
        if (injectExif) {
            try {
                const piexifLib = (piexif as any).default || piexif;
                const withExif = piexifLib.insert(buildExifBytes(), canvas.toDataURL('image/jpeg', JPG_QUALITY));
                return { blob: dataUrlToBlob(withExif), ext: 'jpg' };
            } catch (e) {
                console.error('No se pudo inyectar EXIF, se exporta sin metadatos:', e);
                setNotice('No se pudieron inyectar los metadatos EXIF; la imagen se exportó sin ellos.');
            }
        }
        return { blob: await canvasToBlob(canvas, 'image/jpeg', JPG_QUALITY), ext: 'jpg' };
    };

    const baseName = (name: string) => (name || 'imagen').replace(/\.[^.]+$/, '').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'imagen';

    // La URL no se revoca de inmediato: hacerlo cancelaba la descarga en algunos navegadores
    const downloadBlob = (blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    };

    const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error('No se pudo leer una de las imágenes'));
        i.src = src;
    });

    const handleDownload = async () => {
        const img = sourceImgRef.current;
        if (!img) return;
        setIsDownloading(true);
        setNotice('');
        try {
            await cargarFuentes();
            await new Promise(r => setTimeout(r, 30)); // deja pintar el estado "Procesando"
            const { canvas, downscaled } = renderFull(img);
            const { blob, ext } = await encodeCanvas(canvas);
            downloadBlob(blob, `${baseName(currentName)}_mando.${ext}`);
            if (downscaled) setNotice('La imagen superaba el límite del navegador y se redujo ligeramente.');
        } catch (e: any) {
            console.error(e);
            alert(`No se pudo exportar: ${e?.message || 'error desconocido'}`);
        } finally {
            setIsDownloading(false);
        }
    };

    // Mandar directo a WhatsApp, Instagram, etc. Donde no se puede compartir archivos, se copia; si tampoco, se descarga.
    const handleShare = async () => {
        const img = sourceImgRef.current;
        if (!img) return;
        setIsDownloading(true);
        setNotice('');
        try {
            const { canvas } = renderFull(img);
            const nombre = `${baseName(currentName)}_mando`;
            const jpg = await canvasToBlob(canvas, 'image/jpeg', 0.95);
            const file = new File([jpg], `${nombre}.jpg`, { type: 'image/jpeg' });
            if (navigator.canShare?.({ files: [file] })) {
                try { await navigator.share({ files: [file] }); return; }
                catch (e: any) { if (e?.name === 'AbortError') return; }
            }
            try {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': await canvasToBlob(canvas, 'image/png') })]);
                setNotice('Imagen copiada: pégala en WhatsApp o donde quieras.');
            } catch {
                downloadBlob(jpg, `${nombre}.jpg`);
                setNotice('Este navegador no deja compartir; la imagen se descargó.');
            }
        } catch (e: any) {
            console.error(e);
            setNotice(`No se pudo compartir: ${e?.message || 'error desconocido'}`);
        } finally {
            setIsDownloading(false);
        }
    };

    // Todas las imagenes de la cola con la misma marca, en un ZIP
    const handleDownloadAll = async () => {
        if (queue.length === 0) return;
        setIsDownloading(true);
        setNotice('');
        try {
            const { default: JSZip } = await import('jszip');
            await cargarFuentes();
            const zip = new JSZip();
            const used = new Set<string>();
            for (let i = 0; i < queue.length; i++) {
                const item = queue[i];
                setBatchProgress(`${i + 1}/${queue.length}`);
                const img = await loadImage(item.src);
                const { canvas } = renderFull(img);
                const { blob, ext } = await encodeCanvas(canvas);
                let name = `${baseName(item.name)}_mando`;
                let n = 2;
                while (used.has(`${name}.${ext}`)) name = `${baseName(item.name)}_mando_${n++}`;
                used.add(`${name}.${ext}`);
                zip.file(`${name}.${ext}`, blob);
                await new Promise(r => setTimeout(r, 0)); // cede el hilo para que la pagina no se congele
            }
            setBatchProgress('Comprimiendo...');
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(zipBlob, `mando_ejecutivo_${queue.length}_imagenes.zip`);
        } catch (e: any) {
            console.error(e);
            alert(`No se pudo exportar el lote: ${e?.message || 'error desconocido'}`);
        } finally {
            setBatchProgress('');
            setIsDownloading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#05070a] text-white pt-24 pb-12 px-4 md:px-6">
            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6">
                
                {/* Control Sidebar */}
                <div className="w-full lg:w-[440px] shrink-0 bg-[#0f111a] border border-white/5 rounded-3xl p-6 md:p-8 flex flex-col max-h-none lg:max-h-[85vh] lg:overflow-y-auto custom-scrollbar">
                    <button 
                        onClick={() => navigate('/admin')}
                        className="mb-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/30 hover:text-[#c5a059] transition-all w-fit"
                    >
                        <i className="fas fa-arrow-left"></i>
                        Volver al Panel
                    </button>

                    <div className="mb-6">
                        <div className="flex items-center gap-3 mb-2">
                            <i className="fas fa-shield-halved text-[#c5a059] text-xl"></i>
                            <div className="flex flex-col">
                                <h1 className="text-xl md:text-2xl font-serif italic text-white leading-none">Mando Ejecutivo</h1>
                                <span className="text-[9px] font-black tracking-widest text-[#c5a059] uppercase mt-1">Marca y protección de imágenes</span>
                            </div>
                        </div>
                        <p className="text-white/40 text-[11px] leading-relaxed">
                            Aplica sellos oficiales, listones de fe personalizados y redes de Diosmasgym sin pérdida de resolución.
                        </p>
                    </div>

                    {/* Image Upload */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 block">1. Imágenes</label>
                            {queue.length > 0 && <span className="text-[9px] text-white/40">{queue.length} en la cola</span>}
                        </div>
                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            ref={fileInputRef}
                            onChange={handleImageUpload}
                            className="hidden"
                        />
                        <div
                            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                            onDragLeave={() => setDragOver(false)}
                            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
                            className={`rounded-xl border-2 border-dashed transition-all ${dragOver ? 'border-[#c5a059] bg-[#c5a059]/10' : 'border-white/10 hover:border-[#c5a059]/40'}`}
                        >
                            <button onClick={() => fileInputRef.current?.click()} className="w-full py-4 flex flex-col items-center gap-1.5">
                                <i className="fas fa-cloud-arrow-up text-lg text-white/30"></i>
                                <span className="text-[10px] font-bold text-white/60">{imageSrc ? 'Agregar más imágenes' : 'Subir, arrastrar o pegar (Ctrl+V)'}</span>
                                <span className="text-[8px] text-white/30 px-3 text-center">Puedes elegir varias: se les aplica la misma marca y las bajas juntas en un ZIP</span>
                            </button>
                        </div>
                        <div className="mt-3">
                            <span className="text-[10px] text-white/50 block mb-2">¿Sin foto? Empieza con un fondo:</span>
                            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                                {FONDOS.map(f => (
                                    <button key={f.id} onClick={() => usarFondo(f.id)} disabled={creandoFondo} title={`Fondo ${f.label}`} aria-label={`Fondo ${f.label}`}
                                        style={{ background: cssFondo(f.colores) }}
                                        className="h-11 sm:h-9 rounded-lg border border-white/15 hover:border-[#c5a059] disabled:opacity-50 transition-all" />
                                ))}
                            </div>
                        </div>
                        {queue.length > 0 && (
                            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 pt-2 px-1">
                                {queue.map(item => (
                                    <div key={item.id} className="relative shrink-0">
                                        <button
                                            onClick={() => selectItem(item)}
                                            title={item.name}
                                            className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${activeId === item.id ? 'border-[#c5a059]' : 'border-white/10 opacity-70 hover:opacity-100'}`}
                                        >
                                            <img src={item.src} alt={item.name} className="w-full h-full object-cover" />
                                        </button>
                                        <button onClick={() => removeItem(item.id)} title="Quitar de la cola" className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-500 text-white text-[8px] flex items-center justify-center">
                                            <i className="fas fa-times"></i>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Perfiles de marca */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
                        <div className="flex items-center justify-between mb-3">
                            <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 block">2. Perfil de marca</label>
                            <button onClick={handleResetSettings} className="text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-white underline underline-offset-2">Restablecer</button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {PRESETS.map(p => (
                                <button
                                    key={p.id}
                                    onClick={() => applySettings(p.settings)}
                                    title={p.hint}
                                    className="py-2.5 px-2 rounded-xl border border-white/10 bg-black/40 text-[9px] font-black uppercase tracking-wider text-white/70 hover:border-[#c5a059]/60 hover:text-[#c5a059] transition-all flex flex-col items-center gap-1"
                                >
                                    <i className={`fas ${p.icon} text-sm`}></i>
                                    {p.label}
                                </button>
                            ))}
                        </div>
                        <div className="mt-3 pt-3 border-t border-white/5">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400">Mis plantillas</span>
                                <button onClick={guardarComoPlantilla} className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] hover:text-white">
                                    <i className="fas fa-floppy-disk mr-1"></i>Guardar actual
                                </button>
                            </div>
                            {plantillas.length === 0 ? (
                                <p className="text-[9px] text-white/30">Deja la imagen como te guste y toca «Guardar actual» para reusarla con un clic.</p>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {plantillas.map(p => (
                                        <span key={p.nombre} className="inline-flex items-center rounded-lg border border-[#c5a059]/30 bg-black/40 overflow-hidden">
                                            <button onClick={() => applySettings(p.settings)} className="px-2.5 py-1.5 text-[10px] font-bold text-white/80 hover:text-[#c5a059]">{p.nombre}</button>
                                            <button onClick={() => borrarPlantilla(p.nombre)} title="Borrar" className="px-2 py-1.5 text-white/30 hover:text-red-400 border-l border-white/10"><i className="fas fa-xmark text-[10px]"></i></button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                        <p className="text-[9px] text-white/30 mt-3 leading-relaxed">Un clic aplica el perfil; luego afina en las pestañas. Tus ajustes se recuerdan la próxima vez.</p>
                    </div>

                    {/* Exif Metadata & Image Export Controls */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
                        <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 mb-3 block">Exportar & Calidad</label>
                        <div className="grid grid-cols-2 gap-2 mb-3">
                            <button 
                                onClick={() => setExportFormat('png')}
                                className={`py-2 px-2 text-[8px] font-black uppercase rounded-lg border transition-all ${exportFormat === 'png' ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/50 border-white/5'}`}
                            >
                                Lossless PNG (Máx Calidad)
                            </button>
                            <button 
                                onClick={() => setExportFormat('jpg')}
                                className={`py-2 px-2 text-[8px] font-black uppercase rounded-lg border transition-all ${exportFormat === 'jpg' ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/50 border-white/5'}`}
                            >
                                Exif JPG (Sello Exif)
                            </button>
                        </div>
                        <div className="flex items-center justify-between border-t border-white/5 pt-3">
                            <span className="text-[9px] text-white/40">Inyectar Metadata Oficial (Exif · solo JPG)</span>
                            <input 
                                type="checkbox" 
                                checked={injectExif} 
                                onChange={(e) => setInjectExif(e.target.checked)}
                                className="accent-[#c5a059] w-3.5 h-3.5 cursor-pointer"
                            />
                        </div>
                    </div>

                    {/* Tab Navigation in Sidebar */}
                    <div className="flex flex-wrap border-b border-white/10 mb-6 bg-black/20 rounded-xl p-1.5 gap-1">
                        <button
                            onClick={() => setActiveTab('foto')}
                            className={`flex-1 min-w-[60px] py-2 text-[8px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === 'foto' ? 'bg-[#c5a059] text-black' : 'text-white/40 hover:text-white'}`}
                        >
                            📐 Foto
                        </button>
                        <button
                            onClick={() => setActiveTab('versiculo')}
                            className={`flex-1 min-w-[60px] py-2 text-[8px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === 'versiculo' ? 'bg-[#c5a059] text-black' : 'text-white/40 hover:text-white'}`}
                        >
                            ✝️ Versículo
                        </button>
                        <button
                            onClick={() => setActiveTab('frase')}
                            className={`flex-1 min-w-[60px] py-2 text-[8px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === 'frase' ? 'bg-[#c5a059] text-black' : 'text-white/40 hover:text-white'}`}
                        >
                            ✍️ Frase
                        </button>
                        <button
                            onClick={() => setActiveTab('logo')}
                            className={`flex-1 min-w-[60px] py-2 text-[8px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === 'logo' ? 'bg-[#c5a059] text-black' : 'text-white/40 hover:text-white'}`}
                        >
                            🏆 Sello
                        </button>
                        <button
                            onClick={() => setActiveTab('ribbon')}
                            className={`flex-1 min-w-[60px] py-2 text-[8px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === 'ribbon' ? 'bg-[#c5a059] text-black' : 'text-white/40 hover:text-white'}`}
                        >
                            🎗️ Lema
                        </button>
                        <button
                            onClick={() => setActiveTab('socials')}
                            className={`flex-1 min-w-[60px] py-2 text-[8px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === 'socials' ? 'bg-[#c5a059] text-black' : 'text-white/40 hover:text-white'}`}
                        >
                            📱 Redes
                        </button>
                        <button
                            onClick={() => setActiveTab('frames')}
                            className={`flex-1 min-w-[60px] py-2 text-[8px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === 'frames' ? 'bg-[#c5a059] text-black' : 'text-white/40 hover:text-white'}`}
                        >
                            🖼️ Marcos
                        </button>
                        <button
                            onClick={() => setActiveTab('watermark')}
                            className={`flex-1 min-w-[60px] py-2 text-[8px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === 'watermark' ? 'bg-[#c5a059] text-black' : 'text-white/40 hover:text-white'}`}
                        >
                            🏷️ Fondo
                        </button>
                    </div>

                    {/* Tab Content */}
                    <div className="flex-1 mb-6">
                        
                        {/* FOTO: formato, encuadre y color */}
                        {activeTab === 'foto' && (
                            <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
                                <div>
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block mb-3">Formato</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {CROP_FORMATS.map(f => (
                                            <button key={f.id} onClick={() => setCropFormat(f.id)} title={f.hint}
                                                className={`py-2 px-2 text-[9px] font-black uppercase rounded-lg border transition-all ${cropFormat === f.id ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/60 border-white/10 hover:text-white'}`}>
                                                {f.label}
                                            </button>
                                        ))}
                                    </div>
                                    <p className="text-[9px] text-white/30 mt-2">{CROP_FORMATS.find(f => f.id === cropFormat)?.hint}</p>
                                </div>
                                {cropFormat !== 'original' && (
                                    <div className="space-y-3">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block">Encuadre</label>
                                    <div>
                                        <div className="flex justify-between text-[9px] text-white/50 mb-1"><span>Mover a los lados</span><span className="font-mono">{cropX}</span></div>
                                        <input type="range" min={0} max={100} value={cropX} onChange={e => setCropX(Number(e.target.value))} onDoubleClick={() => setCropX(50)} className="w-full accent-[#c5a059]" />
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-[9px] text-white/50 mb-1"><span>Mover arriba / abajo</span><span className="font-mono">{cropY}</span></div>
                                        <input type="range" min={0} max={100} value={cropY} onChange={e => setCropY(Number(e.target.value))} onDoubleClick={() => setCropY(50)} className="w-full accent-[#c5a059]" />
                                    </div>
                                        <p className="text-[9px] text-white/30">Según la foto solo se mueve en un sentido. Doble clic en una barra para centrar.</p>
                                        {cropFormat === '9:16' && (
                                            <label className="flex items-center justify-between text-[10px] text-white/60 pt-2 border-t border-white/5 cursor-pointer">
                                                <span>Mostrar zona segura (no sale en la descarga)</span>
                                                <input type="checkbox" checked={showSafeZone} onChange={e => setShowSafeZone(e.target.checked)} className="accent-[#c5a059] w-3.5 h-3.5" />
                                            </label>
                                        )}
                                    </div>
                                )}
                                <div>
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block mb-3">Filtros</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {FILTROS.map(f => {
                                            const on = brightness === f.v[0] && contrast === f.v[1] && saturation === f.v[2] && warmth === f.v[3];
                                            return (
                                                <button key={f.id} onClick={() => { setBrightness(f.v[0]); setContrast(f.v[1]); setSaturation(f.v[2]); setWarmth(f.v[3]); }}
                                                    className={`py-2 px-1 text-[9px] font-black uppercase rounded-lg border transition-all ${on ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/60 border-white/10 hover:text-white'}`}>
                                                    {f.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block">Ajustes</label>
                                    <div>
                                        <div className="flex justify-between text-[9px] text-white/50 mb-1"><span>Brillo</span><span className="font-mono">{brightness}</span></div>
                                        <input type="range" min={-100} max={100} value={brightness} onChange={e => setBrightness(Number(e.target.value))} onDoubleClick={() => setBrightness(0)} className="w-full accent-[#c5a059]" />
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-[9px] text-white/50 mb-1"><span>Contraste</span><span className="font-mono">{contrast}</span></div>
                                        <input type="range" min={-100} max={100} value={contrast} onChange={e => setContrast(Number(e.target.value))} onDoubleClick={() => setContrast(0)} className="w-full accent-[#c5a059]" />
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-[9px] text-white/50 mb-1"><span>Saturación</span><span className="font-mono">{saturation}</span></div>
                                        <input type="range" min={-100} max={100} value={saturation} onChange={e => setSaturation(Number(e.target.value))} onDoubleClick={() => setSaturation(0)} className="w-full accent-[#c5a059]" />
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-[9px] text-white/50 mb-1"><span>Calidez</span><span className="font-mono">{warmth}</span></div>
                                        <input type="range" min={-100} max={100} value={warmth} onChange={e => setWarmth(Number(e.target.value))} onDoubleClick={() => setWarmth(0)} className="w-full accent-[#c5a059]" />
                                    </div>
                                    <p className="text-[9px] text-white/30">Doble clic en una barra para regresarla a 0.</p>
                                </div>
                            </div>
                        )}

                        {activeTab === 'versiculo' && (
                            <VersiculoPanel v={verse} onChange={cambiarVersiculo} hayFrase={!!quoteText.trim()} onQuitarFrase={() => setQuoteText('')} />
                        )}

                        {/* FRASE: texto grande, con versos de tus letras */}
                        {activeTab === 'frase' && (
                            <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
                                <div>
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block mb-2">Frase en la imagen</label>
                                    <textarea value={quoteText} onChange={e => setQuoteText(e.target.value)} rows={3}
                                        placeholder="Escribe una frase o elige versos de tus letras abajo"
                                        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-[#c5a059]/50 resize-y" />
                                    {quoteText && <button onClick={() => setQuoteText('')} className="text-[9px] text-white/40 hover:text-white underline mt-1">Quitar frase</button>}
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.entries(QUOTE_FONTS).map(([id, f]) => (
                                        <button key={id} onClick={() => setQuoteFont(id)} style={{ fontFamily: f.css }}
                                            className={`py-2 text-sm rounded-lg border transition-all ${quoteFont === id ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/60 border-white/10 hover:border-[#c5a059]/50'}`}>
                                            {f.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    {([['top', 'Arriba'], ['center', 'Centro'], ['bottom', 'Abajo']] as const).map(([id, t]) => (
                                        <button key={id} onClick={() => setQuotePosition(id)}
                                            className={`py-2 text-[9px] font-black uppercase rounded-lg border ${quotePosition === id ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/60 border-white/10 hover:border-[#c5a059]/50'}`}>{t}</button>
                                    ))}
                                    {([['white', 'Blanco'], ['gold', 'Dorado'], ['black', 'Negro']] as const).map(([id, t]) => (
                                        <button key={id} onClick={() => setQuoteColor(id)}
                                            className={`py-2 text-[9px] font-black uppercase rounded-lg border ${quoteColor === id ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/60 border-white/10 hover:border-[#c5a059]/50'}`}>{t}</button>
                                    ))}
                                </div>
                                <div>
                                    <div className="flex justify-between text-[9px] text-white/50 mb-1"><span>Tamaño</span><span className="font-mono">{quoteSize}</span></div>
                                    <input type="range" min={3} max={14} step={0.5} value={quoteSize} onChange={e => setQuoteSize(Number(e.target.value))} className="w-full accent-[#c5a059]" />
                                </div>
                                <div className="pt-4 border-t border-white/5">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block mb-2">Frases de tus letras</label>
                                    {letrasError && <p className="text-[10px] text-red-400">{letrasError}</p>}
                                    {!letras && !letrasError && <p className="text-[10px] text-white/40">Cargando letras…</p>}
                                    {letras && !letraActual && (
                                        <>
                                            <input value={buscaLetra} onChange={e => setBuscaLetra(e.target.value)} placeholder="Busca canción o una palabra de la letra"
                                                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#c5a059]/50 mb-2" />
                                            <div className="max-h-56 overflow-y-auto divide-y divide-white/5 rounded-xl border border-white/5">
                                                {letrasFiltradas.length === 0 && <p className="p-3 text-[10px] text-white/40">Sin resultados</p>}
                                                {letrasFiltradas.map(l => (
                                                    <button key={`${l.title}|${l.artist}`} onClick={() => setLetraElegida(`${l.title}|${l.artist}`)}
                                                        className="w-full text-left px-3 py-2 hover:bg-white/5">
                                                        <span className="block text-xs text-white/80 truncate">{l.title}</span>
                                                        <span className="block text-[9px] text-white/40">{l.artist}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                    {letraActual && (
                                        <>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs text-white/80 truncate">{letraActual.title}</span>
                                                <button onClick={() => setLetraElegida('')} className="text-[9px] text-white/40 hover:text-white underline shrink-0 ml-2">Otra canción</button>
                                            </div>
                                            <p className="text-[9px] text-white/30 mb-2">Toca un verso para ponerlo; con «+» lo agregas como otro renglón.</p>
                                            <div className="max-h-72 overflow-y-auto space-y-1">
                                                {versosDeLetra.map(v => (
                                                    <div key={v} className="flex items-stretch gap-1">
                                                        <button onClick={() => setQuoteText(v)} className="flex-1 text-left text-[11px] text-white/70 px-2.5 py-1.5 rounded-lg bg-black/30 hover:bg-[#c5a059]/15 hover:text-white">{v}</button>
                                                        <button onClick={() => agregarVerso(v)} title="Agregar como otro renglón" className="px-2.5 rounded-lg bg-black/30 text-[#c5a059] hover:bg-[#c5a059]/20">+</button>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* LOGO TAB */}
                        {activeTab === 'logo' && (
                            <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
                                <div>
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block mb-3">Sello Oficial</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        <button 
                                            onClick={() => setLogoSelection('mando')}
                                            className={`py-3 px-2 text-[9px] font-black uppercase rounded-xl border transition-all ${logoSelection === 'mando' ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/50 border-white/5 hover:border-white/20'}`}
                                        >
                                            🛡️ Mando
                                        </button>
                                        <button 
                                            onClick={() => setLogoSelection('diosmasgym')}
                                            className={`py-3 px-2 text-[9px] font-black uppercase rounded-xl border transition-all ${logoSelection === 'diosmasgym' ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/50 border-white/5 hover:border-white/20'}`}
                                        >
                                            🏆 Diosmasgym
                                        </button>
                                        <button 
                                            onClick={() => setLogoSelection('juan614')}
                                            className={`py-3 px-2 text-[9px] font-black uppercase rounded-xl border transition-all ${logoSelection === 'juan614' ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/50 border-white/5 hover:border-white/20'}`}
                                        >
                                            👑 Juan 614
                                        </button>
                                        <button 
                                            onClick={() => setLogoSelection('none')}
                                            className={`py-3 px-2 text-[9px] font-black uppercase rounded-xl border transition-all ${logoSelection === 'none' ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/50 border-white/5 hover:border-white/20'}`}
                                        >
                                            Ninguno
                                        </button>
                                    </div>
                                </div>

                                {logoSelection !== 'none' && (
                                    <>
                                        <div>
                                            <label className="text-[10px] font-bold text-white/70 block mb-2">Posición del Sello</label>
                                            <select 
                                                value={logoPosition}
                                                onChange={(e) => setLogoPosition(e.target.value as any)}
                                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white/80 outline-none focus:border-[#c5a059]"
                                            >
                                                <option value="bottom-right">Abajo - Derecha</option>
                                                <option value="bottom-left">Abajo - Izquierda</option>
                                                <option value="top-right">Arriba - Derecha</option>
                                                <option value="top-left">Arriba - Izquierda</option>
                                                <option value="center">Centro</option>
                                            </select>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <div className="flex justify-between mb-1">
                                                    <label className="text-[10px] font-bold text-white/70">Tamaño (Def: 19%)</label>
                                                    <span className="text-[10px] text-[#c5a059]">{logoSize}%</span>
                                                </div>
                                                <input 
                                                    type="range" 
                                                    min="5" max="50" 
                                                    value={logoSize}
                                                    onChange={(e) => setLogoSize(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059]"
                                                />
                                            </div>
                                            <div>
                                                <div className="flex justify-between mb-1">
                                                    <label className="text-[10px] font-bold text-white/70">Opacidad</label>
                                                    <span className="text-[10px] text-[#c5a059]">{logoOpacity}%</span>
                                                </div>
                                                <input 
                                                    type="range" 
                                                    min="10" max="100" 
                                                    value={logoOpacity}
                                                    onChange={(e) => setLogoOpacity(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059]"
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {/* RIBBON TAB */}
                        {activeTab === 'ribbon' && (
                            <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
                                <div>
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block mb-2">Estilo de Listón</label>
                                    <select 
                                        value={ribbonStyle}
                                        onChange={(e) => setRibbonStyle(e.target.value as any)}
                                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white/80 outline-none focus:border-[#c5a059]"
                                    >
                                        <option value="none">Sin Listón</option>
                                        <option value="bottom">Cinta Inferior (Completa)</option>
                                        <option value="top">Cinta Superior (Completa)</option>
                                        <option value="diagonal-left">Esquina Superior Izquierda</option>
                                        <option value="diagonal-right">Esquina Superior Derecha</option>
                                    </select>
                                </div>

                                {ribbonStyle !== 'none' && (
                                    <>
                                        <div>
                                            <label className="text-[10px] font-bold text-white/70 block mb-2">Lema o Frase del Listón</label>
                                            <input 
                                                type="text"
                                                value={ribbonText}
                                                onChange={(e) => setRibbonText(e.target.value)}
                                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-[#c5a059] mb-3"
                                                placeholder="#PuroSeñorJesucristoCompa"
                                            />
                                            
                                            {/* Quick Phrases for Ribbon */}
                                            <label className="text-[9px] font-black uppercase tracking-wider text-zinc-400 block mb-2">Frases Rápidas del Lema</label>
                                            <div className="grid grid-cols-2 gap-1.5 max-h-[140px] overflow-y-auto pr-1 scrollbar-thin">
                                                {ribbonPhrases.map((phrase) => (
                                                    <button
                                                        key={phrase}
                                                        type="button"
                                                        onClick={() => setRibbonText(phrase)}
                                                        className={`p-1.5 text-[8.5px] font-bold text-left rounded bg-white/5 border border-white/5 hover:border-[#c5a059]/30 hover:bg-white/[0.08] transition-all truncate ${ribbonText === phrase ? 'border-[#c5a059] bg-[#c5a059]/10 text-[#c5a059]' : 'text-zinc-300'}`}
                                                    >
                                                        {phrase}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[10px] font-bold text-white/70 block mb-2">Color del Listón</label>
                                                <select 
                                                    value={ribbonColor}
                                                    onChange={(e) => setRibbonColor(e.target.value as any)}
                                                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white/80 outline-none"
                                                >
                                                    <option value="gold">🏆 Oro Degradado</option>
                                                    <option value="black">🖤 Negro Carbón</option>
                                                    <option value="white">🤍 Blanco Nítido</option>
                                                    <option value="red">❤️ Rojo Pasión</option>
                                                    <option value="blue">💙 Azul Rey</option>
                                                    <option value="green">💚 Verde Esmeralda</option>
                                                    <option value="grey">🩶 Gris Traslúcido</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold text-white/70 block mb-2">Opacidad</label>
                                                <input 
                                                    type="range" 
                                                    min="30" max="100" 
                                                    value={ribbonOpacity}
                                                    onChange={(e) => setRibbonOpacity(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059] mt-2"
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {/* SOCIALS TAB (Includes social media + music platforms) */}
                        {activeTab === 'socials' && (
                            <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
                                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059]">Mostrar Redes Diosmasgym</label>
                                    <input 
                                        type="checkbox" 
                                        checked={showSocials} 
                                        onChange={(e) => setShowSocials(e.target.checked)}
                                        className="accent-[#c5a059] w-4 h-4 cursor-pointer"
                                    />
                                </div>

                                {showSocials && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-[10px] font-bold text-white/70 block mb-2">Texto de Redes (Usuario)</label>
                                            <input 
                                                type="text"
                                                value={socialText}
                                                onChange={(e) => setSocialText(e.target.value)}
                                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white outline-none focus:border-[#c5a059]"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-[10px] font-black uppercase tracking-widest text-[#c5a059] block mb-3">Redes a Activar</label>
                                            <div className="grid grid-cols-2 gap-3 mb-4">
                                                {[
                                                    { id: 'insta', name: 'Instagram', checked: socialInstagram, set: setSocialInstagram, icon: 'fab fa-instagram', color: 'hover:border-[#E1306C]/50 hover:bg-[#E1306C]/10', activeColor: 'bg-[#E1306C]/20 border-[#E1306C] text-white shadow-[0_0_15px_rgba(225,48,108,0.2)]', brandColor: '#E1306C' },
                                                    { id: 'tiktok', name: 'TikTok', checked: socialTikTok, set: setSocialTikTok, icon: 'fab fa-tiktok', color: 'hover:border-white/30 hover:bg-white/5', activeColor: 'bg-white/10 border-white text-white shadow-[0_0_15px_rgba(255,255,255,0.15)]', brandColor: '#ffffff' },
                                                    { id: 'youtube', name: 'YouTube', checked: socialYouTube, set: setSocialYouTube, icon: 'fab fa-youtube', color: 'hover:border-[#FF0000]/50 hover:bg-[#FF0000]/10', activeColor: 'bg-[#FF0000]/20 border-[#FF0000] text-white shadow-[0_0_15px_rgba(255,0,0,0.2)]', brandColor: '#FF0000' },
                                                    { id: 'facebook', name: 'Facebook', checked: socialFacebook, set: setSocialFacebook, icon: 'fab fa-facebook-f', color: 'hover:border-[#1877F2]/50 hover:bg-[#1877F2]/10', activeColor: 'bg-[#1877F2]/20 border-[#1877F2] text-white shadow-[0_0_15px_rgba(24,119,242,0.2)]', brandColor: '#1877F2' },
                                                    { id: 'spotify', name: 'Spotify', checked: socialSpotify, set: setSocialSpotify, icon: 'fab fa-spotify', color: 'hover:border-[#1DB954]/50 hover:bg-[#1DB954]/10', activeColor: 'bg-[#1DB954]/20 border-[#1DB954] text-white shadow-[0_0_15px_rgba(29,185,84,0.2)]', brandColor: '#1DB954' },
                                                    { id: 'x', name: 'X / Twitter', checked: socialX, set: setSocialX, icon: 'fab fa-x-twitter', color: 'hover:border-white/20 hover:bg-white/5', activeColor: 'bg-white/10 border-white/40 text-white', brandColor: '#ffffff' }
                                                ].map(net => (
                                                    <button
                                                        key={net.id}
                                                        type="button"
                                                        onClick={() => net.set(!net.checked)}
                                                        className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                                                            net.checked 
                                                                ? net.activeColor 
                                                                : 'bg-black/30 border-white/5 text-white/40 ' + net.color
                                                        }`}
                                                    >
                                                        <i className={`${net.icon} text-lg`} style={{ color: net.checked ? net.brandColor : undefined }}></i>
                                                        <span className="text-[10px] font-black uppercase tracking-wider">{net.name}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="mb-4">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-[#c5a059] block mb-2">Distribución / Layout</label>
                                            <select 
                                                value={socialLayout}
                                                onChange={(e) => setSocialLayout(e.target.value as any)}
                                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white/80 outline-none focus:border-[#c5a059]"
                                            >
                                                <option value="classic-compact">💼 Clásico Compacto (Dos Filas)</option>
                                                <option value="minimalist-strip">📱 Tira Minimalista (Una Fila con Fondo)</option>
                                                <option value="split-inline">✨ Estilo Dividido (Una Fila Sin Fondo)</option>
                                                <option value="icons-only-pill">🏷️ Solo Iconos (Sin textos, ultra compacto)</option>
                                                <option value="vertical-pilar">💈 Pilar Vertical Apilado (Ideal para vertical)</option>
                                                <option value="dual-column">📐 Doble Columna (Izquierda redes, Derecha música)</option>
                                            </select>
                                        </div>

                                        {socialLayout !== 'split-inline' && (
                                            <div className="flex items-center justify-between bg-black/40 p-3 rounded-lg border border-white/10 mb-4">
                                                <label className="text-[10px] font-bold text-white/70">Fondo de Bloque</label>
                                                <input 
                                                    type="checkbox" 
                                                    checked={socialBackground} 
                                                    onChange={(e) => setSocialBackground(e.target.checked)}
                                                    className="accent-[#c5a059] w-4 h-4 cursor-pointer"
                                                />
                                            </div>
                                        )}

                                        {socialBackground && socialLayout !== 'split-inline' && (
                                            <div className="mb-4">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-[#c5a059] block mb-2">Estilo de Bloque</label>
                                                <select 
                                                    value={socialBlockStyle}
                                                    onChange={(e) => setSocialBlockStyle(e.target.value as any)}
                                                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white/80 outline-none focus:border-[#c5a059]"
                                                >
                                                    <option value="imperial-gold">🏆 Oro Imperial (Lujoso, Redondeado)</option>
                                                    <option value="luxury-gold">🏅 Oro Diosmasgym (Clásico + Borde Oro)</option>
                                                    <option value="cyber-hologram">⚡ Holograma Cyberpunk (Líneas + Neón)</option>
                                                    <option value="minimalist-pill">💊 Cápsula Minimalista (Limpio, Blanco)</option>
                                                    <option value="glassmorphism-dark">🌫️ Vidrio Esmerilado Oscuro (Efecto Glass)</option>
                                                    <option value="glassmorphism-light">❄️ Vidrio Esmerilado Claro</option>
                                                    <option value="neon-glow">⚡ Brillo de Neón (Borde Resplandeciente)</option>
                                                    <option value="crimson-velvet">🩸 Terciopelo Carmesí</option>
                                                    <option value="obsidian-edge">🪨 Filo de Obsidiana</option>
                                                    <option value="quartz-crystal">💎 Cristal de Cuarzo</option>
                                                </select>
                                            </div>
                                        )}

                                        {/* Ajustes finos: plegados por defecto */}
                                        <details className="mb-4 rounded-xl border border-white/5 bg-black/20 p-3 [&_summary::-webkit-details-marker]:hidden">
                                        <summary className="cursor-pointer text-[9px] font-black uppercase tracking-widest text-[#c5a059] flex items-center gap-2"><i className="fas fa-sliders text-[8px]"></i> Ajustes finos de la insignia</summary>
                                        <div className="pt-3">
                                        <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3.5 space-y-3.5 mb-4">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block">Ajustes Finos de la Insignia</label>
                                            
                                            <div>
                                                <div className="flex justify-between mb-1">
                                                    <label className="text-[10px] text-white/70">Tamaño del Texto (Def: 1.6%)</label>
                                                    <span className="text-[10px] text-[#c5a059]">{socialFontSizeVal}%</span>
                                                </div>
                                                <input 
                                                    type="range" min="0.8" max="4.0" step="0.1"
                                                    value={socialFontSizeVal} onChange={(e) => setSocialFontSizeVal(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059]"
                                                />
                                            </div>

                                            <div>
                                                <div className="flex justify-between mb-1">
                                                    <label className="text-[10px] text-white/70">Escala de Iconos</label>
                                                    <span className="text-[10px] text-[#c5a059]">{socialIconScale}x</span>
                                                </div>
                                                <input 
                                                    type="range" min="0.8" max="2.0" step="0.1"
                                                    value={socialIconScale} onChange={(e) => setSocialIconScale(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059]"
                                                />
                                            </div>

                                            <div>
                                                <div className="flex justify-between mb-1">
                                                    <label className="text-[10px] text-white/70">Espaciado del Relleno (Padding)</label>
                                                    <span className="text-[10px] text-[#c5a059]">{socialPaddingScale}x</span>
                                                </div>
                                                <input 
                                                    type="range" min="0.5" max="2.5" step="0.1"
                                                    value={socialPaddingScale} onChange={(e) => setSocialPaddingScale(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059]"
                                                />
                                            </div>

                                            <div>
                                                <div className="flex justify-between mb-1">
                                                    <label className="text-[10px] text-white/70">Distancia entre Iconos (Gap)</label>
                                                    <span className="text-[10px] text-[#c5a059]">{socialGapScale}x</span>
                                                </div>
                                                <input 
                                                    type="range" min="0.3" max="2.5" step="0.1"
                                                    value={socialGapScale} onChange={(e) => setSocialGapScale(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059]"
                                                />
                                            </div>
                                        </div>

                                        </div>
                                        </details>

                                        {/* Music Platforms Section (New) */}
                                        <div className="border-t border-white/5 pt-4">
                                            <div className="flex items-center justify-between mb-3">
                                                <label className="text-[10px] font-bold text-white/70">Cinta "Escucha nuestra música en:"</label>
                                                <input 
                                                    type="checkbox" 
                                                    checked={showMusicPlatforms} 
                                                    onChange={(e) => setShowMusicPlatforms(e.target.checked)}
                                                    className="accent-[#c5a059] w-4 h-4 cursor-pointer"
                                                />
                                            </div>

                                            {showMusicPlatforms && (
                                                <div className="space-y-3 pl-2 border-l border-white/10">
                                                    <div>
                                                        <label className="text-[9px] font-bold text-white/50 block mb-1">Frase Escucha</label>
                                                        <input 
                                                            type="text"
                                                            value={musicPlatformsText}
                                                            onChange={(e) => setMusicPlatformsText(e.target.value)}
                                                            className="w-full bg-black/40 border border-white/10 rounded p-1.5 text-xs text-white outline-none focus:border-[#c5a059]"
                                                        />
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-[9px] font-bold text-white/50 block mb-2">Plataformas a Activar (Cinta)</label>
                                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                                            {[
                                                                { id: 'spotify', name: 'Spotify', checked: musicSpotify, set: setMusicSpotify, icon: 'fab fa-spotify', color: 'hover:border-[#1DB954]/50 hover:bg-[#1DB954]/5', activeColor: 'bg-[#1DB954]/20 border-[#1DB954] text-white shadow-[0_0_15px_rgba(29,185,84,0.15)]', brandColor: '#1DB954' },
                                                                { id: 'apple', name: 'Apple Music', checked: musicApple, set: setMusicApple, icon: 'fab fa-apple', color: 'hover:border-[#FC3C44]/50 hover:bg-[#FC3C44]/5', activeColor: 'bg-[#FC3C44]/20 border-[#FC3C44] text-white shadow-[0_0_15px_rgba(252,60,68,0.15)]', brandColor: '#FC3C44' },
                                                                { id: 'youtube', name: 'YouTube', checked: musicYouTube, set: setMusicYouTube, icon: 'fab fa-youtube', color: 'hover:border-[#FF0000]/50 hover:bg-[#FF0000]/5', activeColor: 'bg-[#FF0000]/20 border-[#FF0000] text-white shadow-[0_0_15px_rgba(255,0,0,0.15)]', brandColor: '#FF0000' },
                                                                { id: 'amazon', name: 'Amazon Music', checked: musicAmazon, set: setMusicAmazon, icon: 'fab fa-amazon', color: 'hover:border-[#00A8E1]/50 hover:bg-[#00A8E1]/5', activeColor: 'bg-[#00A8E1]/20 border-[#00A8E1] text-white shadow-[0_0_15px_rgba(0,168,225,0.15)]', brandColor: '#00A8E1' },
                                                                { id: 'tidal', name: 'Tidal', checked: musicTidal, set: setMusicTidal, icon: 'fas fa-water', color: 'hover:border-[#00FFE0]/50 hover:bg-[#00FFE0]/5', activeColor: 'bg-[#00FFE0]/20 border-[#00FFE0] text-white shadow-[0_0_15px_rgba(0,255,224,0.15)]', brandColor: '#00FFE0' },
                                                                { id: 'deezer', name: 'Deezer', checked: musicDeezer, set: setMusicDeezer, icon: 'fab fa-deezer', color: 'hover:border-[#FEAA2D]/50 hover:bg-[#FEAA2D]/5', activeColor: 'bg-[#FEAA2D]/20 border-[#FEAA2D] text-white shadow-[0_0_15px_rgba(254,170,45,0.15)]', brandColor: '#FEAA2D' },
                                                                { id: 'audiomack', name: 'Audiomack', checked: musicAudiomack, set: setMusicAudiomack, icon: 'fas fa-music', color: 'hover:border-[#FFA500]/50 hover:bg-[#FFA500]/5', activeColor: 'bg-[#FFA500]/20 border-[#FFA500] text-white shadow-[0_0_15px_rgba(255,165,0,0.15)]', brandColor: '#FFA500' }
                                                            ].map(net => (
                                                                <button
                                                                    key={net.id}
                                                                    type="button"
                                                                    onClick={() => net.set(!net.checked)}
                                                                    className={`flex items-center gap-2 p-2.5 rounded-lg border text-left transition-all ${
                                                                        net.checked 
                                                                            ? net.activeColor 
                                                                            : 'bg-black/30 border-white/5 text-white/40 ' + net.color
                                                                    }`}
                                                                >
                                                                    <i className={`${net.icon} text-sm`} style={{ color: net.checked ? net.brandColor : undefined }}></i>
                                                                    <span className="text-[9px] font-black uppercase tracking-wider">{net.name}</span>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
                                            <div>
                                                <label className="text-[10px] font-bold text-white/70 block mb-2">Ubicación</label>
                                                <select 
                                                    value={socialPosition}
                                                    onChange={(e) => setSocialPosition(e.target.value as any)}
                                                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white/80 outline-none"
                                                >
                                                    <option value="bottom-left">Abajo - Izquierda</option>
                                                    <option value="bottom-right">Abajo - Derecha</option>
                                                    <option value="top-left">Arriba - Izquierda</option>
                                                    <option value="top-right">Arriba - Derecha</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold text-white/70 block mb-2">Color Redes</label>
                                                <select 
                                                    value={socialColor}
                                                    onChange={(e) => setSocialColor(e.target.value as any)}
                                                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white/80 outline-none"
                                                >
                                                    <option value="white">🤍 Blanco Nítido</option>
                                                    <option value="gold">🏆 Oro Diosmasgym</option>
                                                    <option value="black">🖤 Negro Oscuro</option>
                                                    <option value="green">💚 Verde Neón</option>
                                                    <option value="blue">🩵 Azul Claro</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between bg-black/40 p-3 rounded-lg border border-white/10">
                                            <label className="text-[10px] font-bold text-white/70">Diseño en Bloque de Vidrio</label>
                                            <input 
                                                type="checkbox" 
                                                checked={socialBackground} 
                                                onChange={(e) => setSocialBackground(e.target.checked)}
                                                className="accent-[#c5a059] w-4 h-4 cursor-pointer"
                                            />
                                        </div>

                                        <div>
                                            <div className="flex justify-between mb-1">
                                                <label className="text-[10px] font-bold text-white/70">Opacidad de Redes</label>
                                                <span className="text-[10px] text-[#c5a059]">{socialOpacity}%</span>
                                            </div>
                                            <input 
                                                type="range" 
                                                min="30" max="100" 
                                                value={socialOpacity}
                                                onChange={(e) => setSocialOpacity(Number(e.target.value))}
                                                className="w-full accent-[#c5a059]"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* FRAMES TAB (New Options) */}
                        {activeTab === 'frames' && (
                            <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
                                <div>
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059] block mb-2">Marco Estético</label>
                                    <select 
                                        value={frameStyle}
                                        onChange={(e) => setFrameStyle(e.target.value as any)}
                                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white/80 outline-none focus:border-[#c5a059]"
                                    >
                                        <option value="none">Sin Marco</option>
                                        <option value="cinematic">🎬 Formato Cine (Franjas Negras)</option>
                                        <option value="luxury-gold">🏆 Doble Filete Dorado</option>
                                        <option value="minimalist">🤍 Borde Blanco Minimalista</option>
                                        <option value="vintage-film">🎞️ Película Vintage</option>
                                        <option value="neon-border">🌟 Borde Neón</option>
                                        <option value="blood-edge">🩸 Filo de Sangre</option>
                                    </select>
                                </div>

                                {frameStyle !== 'none' && (
                                    <div>
                                        <div className="flex justify-between mb-1">
                                            <label className="text-[10px] font-bold text-white/70">Opacidad del Marco</label>
                                            <span className="text-[10px] text-[#c5a059]">{frameOpacity}%</span>
                                        </div>
                                        <input 
                                            type="range" 
                                            min="20" max="100" 
                                            value={frameOpacity}
                                            onChange={(e) => setFrameOpacity(Number(e.target.value))}
                                            className="w-full accent-[#c5a059]"
                                        />
                                    </div>
                                )}

                                <div className="border-t border-white/5 pt-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <label className="text-[10px] font-bold text-white/70">Efecto Viñeta (Bordes Oscuros)</label>
                                        <input 
                                            type="checkbox" 
                                            checked={vignetteEnabled} 
                                            onChange={(e) => setVignetteEnabled(e.target.checked)}
                                            className="accent-[#c5a059] w-4 h-4 cursor-pointer"
                                        />
                                    </div>

                                    {vignetteEnabled && (
                                        <div>
                                            <div className="flex justify-between mb-1">
                                                <label className="text-[10px] font-bold text-white/70">Intensidad de Sombra</label>
                                                <span className="text-[10px] text-[#c5a059]">{vignetteStrength}%</span>
                                            </div>
                                            <input 
                                                type="range" 
                                                min="10" max="90" 
                                                value={vignetteStrength}
                                                onChange={(e) => setVignetteStrength(Number(e.target.value))}
                                                className="w-full accent-[#c5a059]"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* WATERMARK TAB */}
                        {activeTab === 'watermark' && (
                            <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
                                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-[#c5a059]">Fondo Marca de Fe</label>
                                    <input 
                                        type="checkbox" 
                                        checked={watermarkEnabled} 
                                        onChange={(e) => setWatermarkEnabled(e.target.checked)}
                                        className="accent-[#c5a059] w-4 h-4 cursor-pointer"
                                    />
                                </div>

                                {watermarkEnabled && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-[10px] font-bold text-white/70 block mb-2">Frase o Hashtag de Fondo</label>
                                            <input 
                                                type="text"
                                                value={watermarkText}
                                                onChange={(e) => setWatermarkText(e.target.value)}
                                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-[#c5a059] mb-3"
                                            />
                                            
                                            {/* Quick Phrases for Watermark */}
                                            <label className="text-[9px] font-black uppercase tracking-wider text-zinc-400 block mb-2">Frases Rápidas de Fondo</label>
                                            <div className="grid grid-cols-2 gap-1.5 max-h-[140px] overflow-y-auto pr-1 scrollbar-thin">
                                                {watermarkPhrases.map((phrase) => (
                                                    <button
                                                        key={phrase}
                                                        type="button"
                                                        onClick={() => setWatermarkText(phrase)}
                                                        className={`p-1.5 text-[8.5px] font-bold text-left rounded bg-white/5 border border-white/5 hover:border-[#c5a059]/30 hover:bg-white/[0.08] transition-all truncate ${watermarkText === phrase ? 'border-[#c5a059] bg-[#c5a059]/10 text-[#c5a059]' : 'text-zinc-300'}`}
                                                    >
                                                        {phrase}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-[10px] font-bold text-white/70 block mb-2">Estilo de Malla</label>
                                            <select 
                                                value={watermarkStyle}
                                                onChange={(e) => setWatermarkStyle(e.target.value as any)}
                                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white/80 outline-none"
                                            >
                                                <option value="diagonal">Diagonal Grande (Centro)</option>
                                                <option value="tiled">Malla Repetitiva (Patrón)</option>
                                                <option value="center">Central Horizontal</option>
                                            </select>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <div className="flex justify-between mb-1">
                                                    <label className="text-[10px] font-bold text-white/70">Opacidad (Def: 8%)</label>
                                                    <span className="text-[10px] text-[#c5a059]">{watermarkOpacity}%</span>
                                                </div>
                                                <input 
                                                    type="range" 
                                                    min="2" max="80" 
                                                    value={watermarkOpacity}
                                                    onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059]"
                                                />
                                            </div>
                                            <div>
                                                <div className="flex justify-between mb-1">
                                                    <label className="text-[10px] font-bold text-white/70">Tamaño</label>
                                                    <span className="text-[10px] text-[#c5a059]">{watermarkSize}%</span>
                                                </div>
                                                <input 
                                                    type="range" 
                                                    min="15" max="80" 
                                                    value={watermarkSize}
                                                    onChange={(e) => setWatermarkSize(Number(e.target.value))}
                                                    className="w-full accent-[#c5a059]"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                    </div>

                    {/* Exif and Bottom Branding Option */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
                        <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-3 block">Seguridad Anti-IA</label>
                        <div className="space-y-3">
                            <div className="flex items-center justify-between bg-black/20 p-2.5 rounded-lg border border-white/5 hover:border-[#c5a059]/40 transition-all cursor-pointer" onClick={() => setInjectExif(!injectExif)}>
                                <div>
                                    <label className="text-[10px] font-bold text-white/70 block cursor-pointer">Inyectar Metadatos EXIF</label>
                                    <span className="text-[8px] text-white/40 uppercase tracking-widest">Firma digital de cámara física real</span>
                                </div>
                                <input 
                                    type="checkbox" 
                                    checked={injectExif} 
                                    onChange={(e) => setInjectExif(e.target.checked)}
                                    className="accent-[#c5a059] w-4 h-4 cursor-pointer"
                                />
                            </div>

                            <div className="flex flex-col gap-2 bg-black/20 p-2.5 rounded-lg border border-white/5">
                                <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-white/70">Texto "DIOSMASGYM.COM"</label>
                                    <input 
                                        type="checkbox" 
                                        checked={showText} 
                                        onChange={(e) => setShowText(e.target.checked)}
                                        className="accent-[#c5a059] w-4 h-4 cursor-pointer"
                                    />
                                </div>
                                {showText && (
                                    <div className="space-y-2 mt-1">
                                        <select 
                                            value={textPosition}
                                            onChange={(e) => setTextPosition(e.target.value as any)}
                                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-[10px] text-white/80 outline-none focus:border-[#c5a059]"
                                        >
                                            <option value="bottom">Abajo (Pie de Imagen)</option>
                                            <option value="top">Arriba</option>
                                            <option value="left">Izquierda (Lateral)</option>
                                            <option value="right">Derecha (Lateral)</option>
                                        </select>
                                        <select 
                                            value={textStyle}
                                            onChange={(e) => setTextStyle(e.target.value as any)}
                                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-[10px] text-white/80 outline-none focus:border-[#c5a059]"
                                        >
                                            <option value="classic">Clásico (Limpio + Sombra)</option>
                                            <option value="neon">⚡ Neón Cyberpunk</option>
                                            <option value="luxury-gold">🏆 Dorado Lujoso</option>
                                            <option value="cyber-box">🧊 Caja Tecnológica</option>
                                            <option value="minimalist-pill">💊 Cápsula Minimalista</option>
                                            <option value="bold-outline">🔲 Contorno Transparente</option>
                                            <option value="search-bar">🔍 Barra de Búsqueda Moderna</option>
                                            <option value="browser-tab">🌐 Pestaña de Navegador Web</option>
                                            <option value="cyber-scan">🤖 Escáner Cyber (Con Lector)</option>
                                            <option value="logo-stacked">🧊 Logo Tipográfico (Bloque)</option>
                                            <option value="logo-circular">🏅 Logo Sello Circular</option>
                                        </select>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Export Button */}
                    <div className="pt-2 mt-auto space-y-2">
                        {queue.length > 1 && (
                            <button
                                onClick={handleDownloadAll}
                                disabled={isDownloading}
                                className="w-full py-3 bg-white/5 border border-[#c5a059]/40 text-[#c5a059] font-black uppercase tracking-widest rounded-xl hover:bg-[#c5a059] hover:text-black transition-all disabled:opacity-40 flex justify-center items-center gap-2 text-[10px]"
                            >
                                <i className={`fas ${batchProgress ? 'fa-circle-notch fa-spin' : 'fa-file-zipper'}`}></i>
                                {batchProgress ? `Procesando ${batchProgress}` : `Descargar las ${queue.length} en ZIP`}
                            </button>
                        )}
                        <button 
                            onClick={handleDownload}
                            disabled={!imageSrc || isDownloading}
                            className="w-full py-4 bg-[#c5a059] text-black font-black uppercase tracking-widest rounded-xl hover:bg-white transition-all transform active:scale-95 disabled:opacity-30 disabled:hover:bg-[#c5a059] flex justify-center items-center gap-3 text-xs shadow-xl"
                        >
                            {isDownloading ? (
                                <><i className="fas fa-circle-notch fa-spin"></i> Procesando HD...</>
                            ) : (
                                <><i className="fas fa-download"></i> Descargar Master HD</>
                            )}
                        </button>
                        <button
                            onClick={handleDownloadCover}
                            disabled={!imageSrc || isDownloading}
                            title="Cuadrada 3000×3000 JPG: lo que piden DistroKid y las tiendas de música"
                            className="w-full py-3 bg-white/5 border border-[#c5a059]/40 text-[#c5a059] font-black uppercase tracking-widest rounded-xl hover:bg-[#c5a059] hover:text-black transition-all disabled:opacity-30 flex justify-center items-center gap-2 text-[10px]"
                        >
                            <i className="fas fa-compact-disc"></i> Portada DistroKid (3000×3000)
                        </button>
                    </div>
                </div>

                {/* Preview Area */}
                <div className={`lg:flex-1 bg-black rounded-3xl border border-white/5 flex flex-col overflow-hidden shadow-2xl lg:relative ${imageSrc ? 'order-first lg:order-none sticky top-2 z-30 lg:top-auto lg:z-auto h-[46vh] lg:h-auto' : 'h-56 lg:h-auto'}`}>
                    <div className="px-3 py-2 lg:p-4 border-b border-white/5 flex flex-wrap gap-2 justify-between items-center bg-[#0a0c14]">
                        <span className="hidden lg:inline text-[9px] font-black uppercase tracking-widest text-[#c5a059]">Mesa de Trabajo / Master HD</span>
                        {imageSrc && (
                            <button
                                onMouseDown={() => setShowOriginal(true)}
                                onMouseUp={() => setShowOriginal(false)}
                                onMouseLeave={() => setShowOriginal(false)}
                                onTouchStart={() => setShowOriginal(true)}
                                onTouchEnd={() => setShowOriginal(false)}
                                title="Mantén pulsado para ver la foto original sin marca"
                                className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border transition-all select-none ${showOriginal ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'border-white/15 text-white/60 hover:text-white'}`}
                            >
                                <i className="fas fa-eye mr-1.5"></i>Ver original
                            </button>
                        )}
                        {imageSrc && (
                            <div className="flex gap-2">
                                <button onClick={handleShare} disabled={isDownloading} title="Mandar por WhatsApp, Instagram… o copiar la imagen"
                                    className="text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border border-white/15 text-white/80 hover:text-white disabled:opacity-40">
                                    <i className="fas fa-share-nodes mr-1.5"></i>Compartir
                                </button>
                                <button onClick={handleDownload} disabled={isDownloading} className="text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full bg-[#c5a059] text-black disabled:opacity-40">
                                    <i className={`fas ${isDownloading ? 'fa-circle-notch fa-spin' : 'fa-download'} mr-1.5`}></i>Bajar
                                </button>
                            </div>
                        )}
                        {notice && <span className="text-[9px] text-amber-300 max-w-[260px] leading-snug">{notice}</span>}
                        {originalSize && (
                            <span className="hidden lg:inline text-[9px] font-mono text-white/40 bg-white/5 px-3 py-1 rounded-full">
                                {originalSize.width}x{originalSize.height}px (resolución original)
                            </span>
                        )}
                    </div>
                    
                    <div ref={previewBoxRef} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }} className="flex-1 min-h-0 relative bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHJlY3Qgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiBmaWxsPSIjMDkwOTA5Ii8+PHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiBmaWxsPSIjMTExIi8+PHJlY3QgeD0iMTAiIHk9IjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIGZpbGw9IiMxMTEiLz48L3N2Zz4=')]">
                        {/* Absoluto: el lienzo se acomoda al espacio sin empujar el alto de la caja */}
                        <div className="absolute inset-0 flex items-center justify-center">
                        {imageSrc ? (
                            <canvas 
                                ref={previewCanvasRef} 
                                onPointerDown={empezarArrastre}
                                onPointerMove={moverArrastre}
                                onPointerUp={soltarArrastre}
                                onPointerCancel={soltarArrastre}
                                style={{ touchAction: verse.activo && verse.texto.trim() ? 'none' : 'auto' }}
                                className={`shadow-2xl ring-1 ring-white/10 rounded ${verse.activo && verse.texto.trim() ? 'cursor-move' : ''}`}
                            ></canvas>
                        ) : (
                            <div className="text-center opacity-30 p-6">
                                <i className="fas fa-image text-6xl mb-4 text-[#c5a059]"></i>
                                <p className="text-xs font-black uppercase tracking-[0.2em] max-w-xs mx-auto">Sube una imagen o elige un fondo para ver tu diseño</p>
                            </div>
                        )}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default AntiAIWatermark;
