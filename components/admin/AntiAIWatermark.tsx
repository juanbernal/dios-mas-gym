import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as piexif from 'piexifjs';
import { fetchAllSavedLyrics } from '../../services/musicService';
import { FUENTES, cargarFuentes } from './mando/fuentes';
import { DEFAULT_SETTINGS, PRESETS, guardarAjustes, leerAjustes, ponerAlDia } from './mando/ajustes';
import { BloqueRedes, Esquina, EstiloRedes, OrdenRedes, PLATAFORMAS, REDES, dibujarRedes } from './mando/redes';
import { Barra, CAMPO, ListaLogos, Opciones, Seccion, Titulo, boton } from './mando/ui';
import { VERSICULO_INICIAL, Versiculo, dibujarVersiculo } from './mando/versiculo';
import { Sello, cargarSellos } from './mando/sellos';
import { FONDOS, crearFondo, cssFondo } from './mando/fondos';
import VersiculoPanel from './mando/VersiculoPanel';

type QueueItem = { id: string; name: string; src: string; width: number; height: number };

type Paso = 'foto' | 'texto' | 'marca' | 'bajar';
const PASOS: { id: Paso; label: string }[] = [
    { id: 'foto', label: 'Foto' }, { id: 'texto', label: 'Texto' }, { id: 'marca', label: 'Marca' }, { id: 'bajar', label: 'Bajar' },
];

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

const AntiAIWatermark: React.FC = () => {
    const navigate = useNavigate();
    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [originalSize, setOriginalSize] = useState<{width: number, height: number} | null>(null);
    const [paso, setPaso] = useState<Paso>('foto');
    const [textoTab, setTextoTab] = useState<'versiculo' | 'frase' | 'liston'>('versiculo');
    const panelRef = useRef<HTMLDivElement>(null);
    const pasosRef = useRef<HTMLDivElement>(null);
    const irA = (p: Paso) => {
        setPaso(p);
        panelRef.current?.scrollTo(0, 0);
        // En el celular baja toda la página: se regresa al inicio del paso
        if (window.innerWidth < 1024) requestAnimationFrame(() => {
            const inicio = panelRef.current?.getBoundingClientRect().top ?? 0;
            const pasos = pasosRef.current?.getBoundingClientRect().bottom ?? 0;
            if (inicio < pasos) window.scrollBy(0, inicio - pasos);
        });
    };
    const siguiente = PASOS[PASOS.findIndex(p => p.id === paso) + 1];
    
    // Logo States
    const [logoSelection, setLogoSelection] = useState<Sello | 'none'>('mando');
    const [logoSize, setLogoSize] = useState<number>(19); // 19% default size
    const [logoOpacity, setLogoOpacity] = useState<number>(100);
    const [logoPosition, setLogoPosition] = useState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center'>('bottom-right');
    const [showText, setShowText] = useState<boolean>(true);
    const [textPosition, setTextPosition] = useState<'bottom' | 'top' | 'left' | 'right'>('bottom');
    const [textStyle, setTextStyle] = useState<'classic' | 'luxury-gold' | 'minimalist-pill' | 'search-bar'>('classic');
    
    // Ribbon / Banner States
    const [ribbonStyle, setRibbonStyle] = useState<'none' | 'bottom' | 'top' | 'diagonal-left' | 'diagonal-right'>('none');
    const [ribbonText, setRibbonText] = useState<string>('#PuroSeñorJesucristoCompa');
    const [ribbonColor, setRibbonColor] = useState<'gold' | 'black' | 'white' | 'red'>('gold');
    const [ribbonOpacity, setRibbonOpacity] = useState<number>(100);

    // Redes y plataformas de música
    const [showSocials, setShowSocials] = useState<boolean>(false);
    const [socialText, setSocialText] = useState<string>('@diosmasgym');
    const [redes, setRedes] = useState<string[]>(DEFAULT_SETTINGS.redes);
    const [socialPosition, setSocialPosition] = useState<Esquina>('bottom-left');
    const [socialColor, setSocialColor] = useState<BloqueRedes['color']>('white');
    const [socialBlockStyle, setSocialBlockStyle] = useState<EstiloRedes>('capsula');
    const [socialLayout, setSocialLayout] = useState<OrdenRedes>('renglones');
    const [socialFontSizeVal, setSocialFontSizeVal] = useState<number>(2.2);
    const [showMusicPlatforms, setShowMusicPlatforms] = useState<boolean>(false);
    const [musicPlatformsText, setMusicPlatformsText] = useState<string>(DEFAULT_SETTINGS.musicPlatformsText);
    const [plataformas, setPlataformas] = useState<string[]>(DEFAULT_SETTINGS.plataformas);

    // Export Quality format selection
    const [exportFormat, setExportFormat] = useState<'png' | 'jpg'>('png');

    // Frame / Vignette States (New Options)
    const [frameStyle, setFrameStyle] = useState<'none' | 'cinematic' | 'luxury-gold' | 'minimalist'>('none');
    const [vignetteEnabled, setVignetteEnabled] = useState<boolean>(false);
    const [vignetteStrength, setVignetteStrength] = useState<number>(50);

    // Hashtag Watermark States
    const [watermarkEnabled, setWatermarkEnabled] = useState<boolean>(false);
    const [watermarkStyle, setWatermarkStyle] = useState<'diagonal' | 'tiled' | 'center'>('diagonal');
    const [watermarkText, setWatermarkText] = useState<string>('#PuroSeñorJesucristoCompa');
    const [watermarkOpacity, setWatermarkOpacity] = useState<number>(8); // 8% default opacity
    const [watermarkSize, setWatermarkSize] = useState<number>(35);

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

    const sellosRef = useRef<Partial<Record<Sello, HTMLCanvasElement>>>({});

    useEffect(() => {
        cargarSellos().then(sellos => { sellosRef.current = sellos; setLogosVersion(v => v + 1); });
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
        redes: setRedes,
        plataformas: setPlataformas,
        socialPosition: setSocialPosition,
        socialColor: setSocialColor,
        socialBlockStyle: setSocialBlockStyle,
        socialLayout: setSocialLayout,
        socialFontSizeVal: setSocialFontSizeVal,
        exportFormat: setExportFormat,
        frameStyle: setFrameStyle,
        vignetteEnabled: setVignetteEnabled,
        vignetteStrength: setVignetteStrength,
        showMusicPlatforms: setShowMusicPlatforms,
        musicPlatformsText: setMusicPlatformsText,
        watermarkEnabled: setWatermarkEnabled,
        watermarkStyle: setWatermarkStyle,
        watermarkText: setWatermarkText,
        watermarkOpacity: setWatermarkOpacity,
        watermarkSize: setWatermarkSize,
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
        redes,
        plataformas,
        socialPosition,
        socialColor,
        socialBlockStyle,
        socialLayout,
        socialFontSizeVal,
        exportFormat,
        frameStyle,
        vignetteEnabled,
        vignetteStrength,
        showMusicPlatforms,
        musicPlatformsText,
        watermarkEnabled,
        watermarkStyle,
        watermarkText,
        watermarkOpacity,
        watermarkSize,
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
        const guardados = leerAjustes();
        if (guardados) applySettings(guardados);
        setHydrated(true);
    }, []);

    useEffect(() => {
        if (!hydrated) return;
        guardarAjustes(settingsJson);
    }, [settingsJson, hydrated]);

    const handleResetSettings = () => {
        applySettings(DEFAULT_SETTINGS);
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
        if (paso !== 'texto' || textoTab !== 'frase' || letras) return;
        fetchAllSavedLyrics()
            .then(all => setLetras(all
                .filter((l: any) => (l.content || '').trim().length > 50)
                .map((l: any) => ({ title: l.title || '', artist: l.artist || '', content: l.content || '' }))
                .sort((a, b) => a.title.localeCompare(b.title))))
            .catch(e => setLetrasError(e?.message || 'No se pudieron cargar las letras'));
    }, [paso, textoTab, letras]);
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

    const drawComposition = (ctx: CanvasRenderingContext2D, width: number, height: number, sourceImage: CanvasImageSource) => {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        

        // Draw main image
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(sourceImage, 0, 0, width, height);

        // Oscurecer la foto (no los sellos) para que el versículo se lea bien
        if (verse.activo && verse.texto.trim() && verse.oscurecer > 0) {
            ctx.fillStyle = `rgba(0, 0, 0, ${verse.oscurecer / 100})`;
            ctx.fillRect(0, 0, width, height);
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
        // Espacio que ocupan el listón y tu página: el sello y las redes se acomodan encima
        const altoListon = Math.max(45, height * 0.08);
        const abajo = Math.max(margin, (ribbonStyle === 'bottom' ? altoListon : 0) + (showText && textPosition === 'bottom' ? width * 0.085 : margin * 0.6));
        const arriba = Math.max(margin, (ribbonStyle === 'top' ? altoListon : 0) + (showText && textPosition === 'top' ? width * 0.085 : margin * 0.6));
        const sello = logoSelection === 'none' ? undefined : sellosRef.current[logoSelection];
        // Con los dos logos se usa más ancho, para que cada uno se siga leyendo
        const anchoSello = Math.min(width * 0.9, width * (logoSize / 100) * (logoSelection === 'ambos' ? 1.7 : 1));
        if (sello) {
            const altoSello = anchoSello * sello.height / sello.width;
            const x = logoPosition === 'center' ? (width - anchoSello) / 2 : logoPosition.endsWith('left') ? margin : width - anchoSello - margin;
            const y = logoPosition === 'center' ? (height - altoSello) / 2 : logoPosition.startsWith('top') ? arriba : height - altoSello - abajo;
            ctx.globalAlpha = logoOpacity / 100;
            // Sombra suave: el blanco de los logos se lee también sobre fotos claras
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.6)';
            ctx.shadowBlur = altoSello * 0.08;
            ctx.drawImage(sello, x, y, anchoSello, altoSello);
            ctx.restore();
            ctx.globalAlpha = 1;
        }

        // 4. Redes y plataformas (sin chocar con el sello si están en la misma orilla)
        if (showSocials) {
            const selloAlLado = !!sello && logoPosition.split('-')[0] === socialPosition.split('-')[0] && logoPosition !== socialPosition;
            dibujarRedes(ctx, width, height, {
                texto: socialText, redes, plataformas: showMusicPlatforms ? plataformas : [], textoMusica: musicPlatformsText,
                posicion: socialPosition, color: socialColor, estilo: socialBlockStyle, orden: socialLayout, tamano: socialFontSizeVal,
            }, { x: margin, arriba, abajo }, width - margin * 2 - (selloAlLado ? anchoSello + margin * 0.6 : 0));
        }

        ctx.globalAlpha = 1;

        // Draw Frame Style
        if (frameStyle !== 'none') {
            ctx.save();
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
            if (textStyle === 'classic' || textStyle === 'luxury-gold') {
                if (textPosition === 'bottom') {
                    const gradientHeight = height * 0.16;
                    const grad = ctx.createLinearGradient(0, height - gradientHeight, 0, height);
                    grad.addColorStop(0, 'transparent');
                    grad.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, height - gradientHeight, width, gradientHeight);
                } else if (textPosition === 'top') {
                    const gradientHeight = height * 0.16;
                    const grad = ctx.createLinearGradient(0, 0, 0, gradientHeight);
                    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
                    grad.addColorStop(1, 'transparent');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, width, gradientHeight);
                } else if (textPosition === 'left') {
                    const gradientWidth = width * 0.16;
                    const grad = ctx.createLinearGradient(0, 0, gradientWidth, 0);
                    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
                    grad.addColorStop(1, 'transparent');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, gradientWidth, height);
                } else if (textPosition === 'right') {
                    const gradientWidth = width * 0.16;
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
                } else if (textStyle === 'minimalist-pill') {
                    const paddingH = fontSize;
                    const paddingV = fontSize * 0.5;
                    ctx.fillStyle = '#0c0a08';
                    ctx.beginPath();
                    ctx.roundRect(-actualWidth/2 - paddingH, -textHeight/2 - paddingV, actualWidth + paddingH*2, textHeight + paddingV*2, 100);
                    ctx.fill();
                    ctx.strokeStyle = '#c5a059';
                    ctx.lineWidth = Math.max(1, fontSize * 0.08);
                    ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(textToDraw, 0, 0);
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
                }
                
                ctx.restore();
            };

            if (textPosition === 'bottom') {
                const textY = height - (ribbonStyle === 'bottom' ? altoListon : 0) - margin * 0.75;
                drawStyledText(width / 2, textY);
            } else if (textPosition === 'top') {
                const textY = (ribbonStyle === 'top' ? altoListon : 0) + margin * 0.75;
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

    const compose = (ctx: CanvasRenderingContext2D, width: number, height: number, src: CanvasImageSource) => {
        drawComposition(ctx, width, height, src);
        drawQuote(ctx, width, height);
        const pie = showText && textPosition === 'bottom' ? Math.min(0.2, width * 0.085 / height) : 0.03;
        return dibujarVersiculo(ctx, width, height, verse, cropFormat === '9:16' ? { arriba: 0.14, abajo: 0.2, lado: 0.16 } : { arriba: 0.03, abajo: pie, lado: 0.03 });
    };

    // Arrastrar el versículo sobre la vista previa
    const puntoEnFoto = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        const kx = e.currentTarget.width / box.width;
        return { px: (e.clientX - box.left) * kx, py: (e.clientY - box.top) * kx };
    };
    const empezarArrastre = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const zona = verseRectRef.current;
        if (!zona || showOriginal) return;
        const { px, py } = puntoEnFoto(e);
        if (px < zona.x || px > zona.x + zona.w || py < zona.y || py > zona.y + zona.h) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        arrastreRef.current = { dx: px - (zona.x + zona.w / 2), dy: py - (zona.y + zona.h / 2) };
        setPaso('texto');
        setTextoTab('versiculo');
    };
    const moverArrastre = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const a = arrastreRef.current;
        if (!a) return;
        const { px, py } = puntoEnFoto(e);
        const pct = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
        const x = pct((px - a.dx) / e.currentTarget.width * 100);
        const y = pct((py - a.dy) / e.currentTarget.height * 100);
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
            const scale = Math.min(containerSize.w / src.width, containerSize.h / src.height, 1);
            // Se dibuja a la densidad de la pantalla para que la letra se vea nitida
            canvas.width = Math.max(1, Math.round(src.width * scale * dpr));
            const imgH = Math.max(1, Math.round(src.height * scale * dpr));
            canvas.height = imgH;
            canvas.style.width = `${canvas.width / dpr}px`;
            canvas.style.height = `${canvas.height / dpr}px`;
            if (showOriginal) {
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(src, 0, 0, canvas.width, imgH);
            } else {
                verseRectRef.current = compose(ctx, canvas.width, canvas.height, src);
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
        const k = Math.min(1, MAX_SIDE / w, MAX_SIDE / h, Math.sqrt(MAX_PIXELS / (w * h)));
        w = Math.round(w * k);
        h = Math.round(h * k);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('El navegador no pudo crear el lienzo');
        compose(ctx, canvas.width, canvas.height, img);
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
            try {
                const piexifLib = (piexif as any).default || piexif;
                blob = dataUrlToBlob(piexifLib.insert(buildExifBytes(), cover.toDataURL('image/jpeg', 0.95)));
            } catch {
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

    // Autor y derechos dentro del JPG
    const buildExifBytes = () => {
        const piexifLib = (piexif as any).default || piexif;
        return piexifLib.dump({
            '0th': {
                [piexifLib.ImageIFD.Artist]: 'Diosmasgym',
                [piexifLib.ImageIFD.Copyright]: `Copyright ${new Date().getFullYear()} Diosmasgym`,
                [piexifLib.ImageIFD.Software]: 'diosmasgym.com',
            },
            Exif: {}, GPS: {},
        });
    };

    // PNG no admite EXIF: solo se genera el JPG con metadatos cuando de verdad se va a exportar JPG
    const encodeCanvas = async (canvas: HTMLCanvasElement): Promise<{ blob: Blob; ext: 'png' | 'jpg' }> => {
        if (exportFormat === 'png') return { blob: await canvasToBlob(canvas, 'image/png'), ext: 'png' };
        try {
            const piexifLib = (piexif as any).default || piexif;
            const conAutor = piexifLib.insert(buildExifBytes(), canvas.toDataURL('image/jpeg', JPG_QUALITY));
            return { blob: dataUrlToBlob(conAutor), ext: 'jpg' };
        } catch (e) {
            console.error('No se pudo poner el autor, se exporta sin ese dato:', e);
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
                
                <input type="file" accept="image/*" multiple ref={fileInputRef} onChange={handleImageUpload} className="hidden" />

                {/* Panel: 4 pasos */}
                <div className="w-full lg:w-[440px] shrink-0 bg-[#0f111a] border border-white/5 rounded-3xl flex flex-col lg:h-[85vh] lg:overflow-hidden">
                    <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-3">
                        <div>
                            <h1 className="text-xl font-serif text-white leading-none">Mando Ejecutivo</h1>
                            <p className="text-[11px] text-white/45 mt-1.5">Tus fotos listas para publicar</p>
                        </div>
                        <button onClick={() => navigate('/admin')} className="text-xs text-white/50 hover:text-white shrink-0">
                            <i className="fas fa-arrow-left mr-1.5"></i>Volver
                        </button>
                    </div>

                    <div role="tablist" aria-label="Pasos" ref={pasosRef} className={`grid grid-cols-4 border-y border-white/[0.08] bg-[#0a0b11] ${imageSrc ? 'sticky lg:static top-[calc(40vh+0.5rem)] z-20 scroll-mt-[calc(40vh+0.5rem)]' : ''}`}>
                        {PASOS.map((p, i) => (
                            <button key={p.id} role="tab" aria-selected={paso === p.id} onClick={() => irA(p.id)}
                                className={`py-3 text-[13px] font-bold border-b-2 transition-colors ${paso === p.id ? 'text-[#e8c77e] border-[#c5a059] bg-white/[0.04]' : 'text-white/50 border-transparent hover:text-white'}`}>
                                <span className="opacity-60 mr-1">{i + 1}</span>{p.label}
                            </button>
                        ))}
                    </div>

                    <div ref={panelRef} className="flex-1 min-h-0 lg:overflow-y-auto custom-scrollbar p-4 space-y-4">
                        {/* ── 1. FOTO ── */}
                        {paso === 'foto' && (
                            <>
                                <Seccion titulo="Tus fotos" ayuda={queue.length > 1 ? `${queue.length} en la fila: todas llevan el mismo diseño` : 'Puedes elegir varias y bajarlas juntas'}>
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                                        onDragLeave={() => setDragOver(false)}
                                        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
                                        className={`w-full py-5 rounded-xl border-2 border-dashed text-sm font-semibold transition-all ${dragOver ? 'border-[#c5a059] bg-[#c5a059]/10 text-white' : 'border-white/15 text-white/70 hover:border-[#c5a059]/50 hover:text-white'}`}
                                    >
                                        <i className="fas fa-cloud-arrow-up mr-2"></i>{imageSrc ? 'Agregar más fotos' : 'Subir, arrastrar o pegar fotos'}
                                    </button>
                                    {queue.length > 0 && (
                                        <div className="flex gap-3 overflow-x-auto pt-2 pb-1 px-1">
                                            {queue.map(item => (
                                                <div key={item.id} className="relative shrink-0">
                                                    <button onClick={() => selectItem(item)} title={item.name} className={`block w-14 h-14 rounded-lg overflow-hidden border-2 ${activeId === item.id ? 'border-[#c5a059]' : 'border-white/10 opacity-70 hover:opacity-100'}`}>
                                                        <img src={item.src} alt={item.name} className="w-full h-full object-cover" />
                                                    </button>
                                                    <button onClick={() => removeItem(item.id)} title="Quitar" aria-label={`Quitar ${item.name}`} style={{ minWidth: 0, minHeight: 0 }} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-black border border-white/30 text-white text-[10px] flex items-center justify-center">
                                                        <i className="fas fa-times"></i>
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <div>
                                        <Titulo>¿Sin foto? Empieza con un fondo</Titulo>
                                        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                                            {FONDOS.map(f => (
                                                <button key={f.id} onClick={() => usarFondo(f.id)} disabled={creandoFondo} title={`Fondo ${f.label}`} aria-label={`Fondo ${f.label}`}
                                                    style={{ background: cssFondo(f.colores) }}
                                                    className="h-11 sm:h-9 rounded-lg border border-white/15 hover:border-[#c5a059] disabled:opacity-50 transition-all" />
                                            ))}
                                        </div>
                                    </div>
                                </Seccion>

                                <Seccion titulo="Tamaño" ayuda={CROP_FORMATS.find(f => f.id === cropFormat)?.hint}>
                                    <Opciones valor={cropFormat} opciones={CROP_FORMATS.map(f => [f.id, f.label] as const)} onChange={setCropFormat} />
                                    {cropFormat !== 'original' && (
                                        <>
                                            <Barra label="Mover a los lados" value={cropX} min={0} max={100} inicial={50} onChange={setCropX} />
                                            <Barra label="Mover arriba o abajo" value={cropY} min={0} max={100} inicial={50} onChange={setCropY} />
                                        </>
                                    )}
                                    {cropFormat === '9:16' && (
                                        <label className="flex items-center justify-between text-xs text-white/70 cursor-pointer">
                                            <span>Ver qué tapa la app (no sale al bajar)</span>
                                            <input type="checkbox" checked={showSafeZone} onChange={e => setShowSafeZone(e.target.checked)} className="accent-[#c5a059] w-5 h-5" />
                                        </label>
                                    )}
                                </Seccion>

                                <Seccion titulo="Color">
                                    <Opciones valor={FILTROS.find(f => brightness === f.v[0] && contrast === f.v[1] && saturation === f.v[2] && warmth === f.v[3])?.id || null}
                                        opciones={FILTROS.map(f => [f.id, f.label] as const)}
                                        onChange={id => { const f = FILTROS.find(x => x.id === id)!; setBrightness(f.v[0]); setContrast(f.v[1]); setSaturation(f.v[2]); setWarmth(f.v[3]); }} />
                                    <details>
                                        <summary className="cursor-pointer text-xs font-semibold text-white/60 hover:text-white">Ajustar a mano</summary>
                                        <div className="space-y-3 mt-3">
                                            <Barra label="Brillo" value={brightness} min={-100} max={100} inicial={0} onChange={setBrightness} />
                                            <Barra label="Contraste" value={contrast} min={-100} max={100} inicial={0} onChange={setContrast} />
                                            <Barra label="Saturación" value={saturation} min={-100} max={100} inicial={0} onChange={setSaturation} />
                                            <Barra label="Calidez" value={warmth} min={-100} max={100} inicial={0} onChange={setWarmth} />
                                            <p className="text-[11px] text-white/40">Doble clic en una barra para regresarla.</p>
                                        </div>
                                    </details>
                                </Seccion>

                                <Seccion titulo="Marco">
                                    <Opciones columnas={2} valor={frameStyle} onChange={setFrameStyle} opciones={[['none', 'Sin marco'], ['luxury-gold', 'Dorado'], ['minimalist', 'Blanco fino'], ['cinematic', 'Cine']]} />
                                </Seccion>
                                <Seccion titulo="Orillas oscuras" ayuda="Lleva la mirada al centro" activo={vignetteEnabled} onActivo={setVignetteEnabled}>
                                    <Barra label="Fuerza" value={vignetteStrength} min={10} max={90} onChange={setVignetteStrength} />
                                </Seccion>
                            </>
                        )}

                        {/* ── 2. TEXTO ── */}
                        {paso === 'texto' && (
                            <>
                                <Opciones valor={textoTab} onChange={setTextoTab} opciones={[['versiculo', `Versículo${verse.activo && verse.texto.trim() ? ' ✓' : ''}`], ['frase', `Frase${quoteText.trim() ? ' ✓' : ''}`], ['liston', `Listón${ribbonStyle !== 'none' ? ' ✓' : ''}`]]} />
                                {textoTab === 'versiculo' && (
                                    <VersiculoPanel v={verse} onChange={cambiarVersiculo} hayFrase={!!quoteText.trim()} onQuitarFrase={() => setQuoteText('')} />
                                )}
                                {textoTab === 'frase' && (
                            <div className="space-y-5 bg-white/[0.02] border border-white/5 rounded-2xl p-4 md:p-5">
                                <div>
                                    <label className="text-[11px] font-bold text-[#c5a059] block mb-2">Frase en la imagen</label>
                                    <textarea value={quoteText} onChange={e => setQuoteText(e.target.value)} rows={3}
                                        placeholder="Escribe una frase o elige versos de tus letras abajo"
                                        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-[#c5a059]/50 resize-y" />
                                    {quoteText && <button onClick={() => setQuoteText('')} className="text-[11px] text-white/40 hover:text-white underline mt-1">Quitar frase</button>}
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
                                            className={`py-2 text-xs font-semibold rounded-lg border ${quotePosition === id ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/60 border-white/10 hover:border-[#c5a059]/50'}`}>{t}</button>
                                    ))}
                                    {([['white', 'Blanco'], ['gold', 'Dorado'], ['black', 'Negro']] as const).map(([id, t]) => (
                                        <button key={id} onClick={() => setQuoteColor(id)}
                                            className={`py-2 text-xs font-semibold rounded-lg border ${quoteColor === id ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'bg-black/40 text-white/60 border-white/10 hover:border-[#c5a059]/50'}`}>{t}</button>
                                    ))}
                                </div>
                                <div>
                                    <div className="flex justify-between text-[11px] text-white/50 mb-1"><span>Tamaño</span><span className="font-mono">{quoteSize}</span></div>
                                    <input type="range" min={3} max={14} step={0.5} value={quoteSize} onChange={e => setQuoteSize(Number(e.target.value))} className="w-full accent-[#c5a059]" />
                                </div>
                                <div className="pt-4 border-t border-white/5">
                                    <label className="text-[11px] font-bold text-[#c5a059] block mb-2">Frases de tus letras</label>
                                    {letrasError && <p className="text-[11px] text-red-400">{letrasError}</p>}
                                    {!letras && !letrasError && <p className="text-[11px] text-white/40">Cargando letras…</p>}
                                    {letras && !letraActual && (
                                        <>
                                            <input value={buscaLetra} onChange={e => setBuscaLetra(e.target.value)} placeholder="Busca canción o una palabra de la letra"
                                                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#c5a059]/50 mb-2" />
                                            <div className="max-h-56 overflow-y-auto divide-y divide-white/5 rounded-xl border border-white/5">
                                                {letrasFiltradas.length === 0 && <p className="p-3 text-[11px] text-white/40">Sin resultados</p>}
                                                {letrasFiltradas.map(l => (
                                                    <button key={`${l.title}|${l.artist}`} onClick={() => setLetraElegida(`${l.title}|${l.artist}`)}
                                                        className="w-full text-left px-3 py-2 hover:bg-white/5">
                                                        <span className="block text-xs text-white/80 truncate">{l.title}</span>
                                                        <span className="block text-[11px] text-white/40">{l.artist}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                    {letraActual && (
                                        <>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs text-white/80 truncate">{letraActual.title}</span>
                                                <button onClick={() => setLetraElegida('')} className="text-[11px] text-white/40 hover:text-white underline shrink-0 ml-2">Otra canción</button>
                                            </div>
                                            <p className="text-[11px] text-white/30 mb-2">Toca un verso para ponerlo; con «+» lo agregas como otro renglón.</p>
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
                                {textoTab === 'liston' && (
                                    <Seccion titulo="Listón" ayuda="Una franja con tu lema">
                                        <Opciones columnas={2} valor={ribbonStyle} onChange={setRibbonStyle} opciones={[['none', 'Sin listón'], ['bottom', 'Abajo'], ['top', 'Arriba'], ['diagonal-left', 'Esquina izquierda'], ['diagonal-right', 'Esquina derecha']]} />
                                        {ribbonStyle !== 'none' && (
                                            <>
                                                <input value={ribbonText} onChange={e => setRibbonText(e.target.value)} aria-label="Texto del listón" className={CAMPO} />
                                                <div className="flex flex-wrap gap-1.5">
                                                    {ribbonPhrases.map(f => <button key={f} onClick={() => setRibbonText(f)} className={`px-2.5 py-1.5 text-[11px] ${boton(ribbonText === f)}`}>{f}</button>)}
                                                </div>
                                                <Opciones columnas={4} valor={ribbonColor} onChange={setRibbonColor} opciones={[['gold', 'Oro'], ['black', 'Negro'], ['white', 'Blanco'], ['red', 'Rojo']]} />
                                                <Barra label="Opacidad" value={ribbonOpacity} min={30} max={100} onChange={setRibbonOpacity} />
                                            </>
                                        )}
                                    </Seccion>
                                )}
                            </>
                        )}

                        {/* ── 3. MARCA ── */}
                        {paso === 'marca' && (
                            <>
                                <Seccion titulo="Perfiles" ayuda="Un toque acomoda toda la imagen">
                                    <div className="grid grid-cols-2 gap-2">
                                        {PRESETS.map(p => (
                                            <button key={p.id} onClick={() => applySettings(p.settings)} title={p.hint} className={`px-3 py-2.5 text-left text-xs font-semibold ${boton(false)}`}>
                                                <i className={`fas ${p.icon} text-[#c5a059] mr-2`}></i>{p.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="flex items-center justify-between pt-1">
                                        <span className="text-[11px] font-bold text-[#c5a059]">Mis plantillas</span>
                                        <button onClick={guardarComoPlantilla} className="text-xs font-semibold text-white/70 hover:text-white"><i className="fas fa-floppy-disk mr-1.5"></i>Guardar este diseño</button>
                                    </div>
                                    {plantillas.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {plantillas.map(p => (
                                                <span key={p.nombre} className="inline-flex items-center rounded-lg border border-[#c5a059]/30 bg-black/40 overflow-hidden">
                                                    <button onClick={() => applySettings(ponerAlDia(p.settings))} className="px-3 py-2 text-xs font-semibold text-white/80 hover:text-[#e8c77e]">{p.nombre}</button>
                                                    <button onClick={() => borrarPlantilla(p.nombre)} title="Borrar" aria-label={`Borrar plantilla ${p.nombre}`} className="px-2.5 py-2 text-white/40 hover:text-red-400 border-l border-white/10"><i className="fas fa-xmark text-xs"></i></button>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </Seccion>

                                <Seccion titulo="Sello" activo={logoSelection !== 'none'} onActivo={v => setLogoSelection(v ? 'mando' : 'none')}>
                                    <Opciones columnas={2} valor={logoSelection} onChange={setLogoSelection} opciones={[['mando', 'Puro Señor'], ['diosmasgym', 'Diosmasgym'], ['juan614', 'Juan 614'], ['ambos', 'Los dos juntos']]} />
                                    <Opciones columnas={2} valor={logoPosition} onChange={setLogoPosition} opciones={[['top-left', 'Arriba izquierda'], ['top-right', 'Arriba derecha'], ['bottom-left', 'Abajo izquierda'], ['bottom-right', 'Abajo derecha'], ['center', 'Centro']]} />
                                    <Barra label="Tamaño" value={logoSize} min={5} max={50} inicial={19} onChange={setLogoSize} />
                                    <Barra label="Opacidad" value={logoOpacity} min={10} max={100} inicial={100} onChange={setLogoOpacity} />
                                </Seccion>

                                <Seccion titulo="Tu página" ayuda="DIOSMASGYM.COM" activo={showText} onActivo={setShowText}>
                                    <Opciones columnas={2} valor={textStyle} onChange={setTextStyle} opciones={[['classic', 'Clásico'], ['luxury-gold', 'Dorado'], ['minimalist-pill', 'Cápsula'], ['search-bar', 'Buscador']]} />
                                    <Opciones columnas={4} valor={textPosition} onChange={setTextPosition} opciones={[['bottom', 'Abajo'], ['top', 'Arriba'], ['left', 'Izq.'], ['right', 'Der.']]} />
                                </Seccion>

                                <Seccion titulo="Redes" activo={showSocials} onActivo={setShowSocials}>
                                    <input value={socialText} onChange={e => setSocialText(e.target.value)} aria-label="Tu usuario" placeholder="@diosmasgym" className={CAMPO} />
                                    <ListaLogos opciones={REDES} elegidas={redes} onChange={setRedes} />
                                    <label className="flex items-center justify-between text-xs text-white/70 cursor-pointer">
                                        <span>Agregar dónde escuchar tu música</span>
                                        <input type="checkbox" checked={showMusicPlatforms} onChange={e => setShowMusicPlatforms(e.target.checked)} className="accent-[#c5a059] w-5 h-5" />
                                    </label>
                                    {showMusicPlatforms && (
                                        <>
                                            {socialLayout === 'renglones' && <input value={musicPlatformsText} onChange={e => setMusicPlatformsText(e.target.value)} aria-label="Texto antes de las plataformas" className={CAMPO} />}
                                            <ListaLogos opciones={PLATAFORMAS} elegidas={plataformas} onChange={setPlataformas} />
                                        </>
                                    )}
                                    <Opciones columnas={2} valor={socialPosition} onChange={setSocialPosition} opciones={[['top-left', 'Arriba izquierda'], ['top-right', 'Arriba derecha'], ['bottom-left', 'Abajo izquierda'], ['bottom-right', 'Abajo derecha']]} />
                                    <Opciones columnas={4} valor={socialBlockStyle} onChange={setSocialBlockStyle} opciones={[['capsula', 'Cápsula'], ['tarjeta', 'Tarjeta'], ['vidrio', 'Vidrio'], ['sin-fondo', 'Sin fondo']]} />
                                    <Opciones valor={socialLayout} onChange={setSocialLayout} opciones={[['renglones', 'Renglones'], ['linea', 'Una línea'], ['iconos', 'Solo logos']]} />
                                    <Opciones valor={socialColor} onChange={setSocialColor} opciones={[['white', 'Blanco'], ['gold', 'Dorado'], ['black', 'Negro']]} />
                                    <Barra label="Tamaño" value={socialFontSizeVal} min={1} max={4} step={0.1} inicial={2.2} onChange={setSocialFontSizeVal} />
                                </Seccion>

                                <Seccion titulo="Marca de fondo" ayuda="Tu lema transparente sobre toda la foto" activo={watermarkEnabled} onActivo={setWatermarkEnabled}>
                                    <input value={watermarkText} onChange={e => setWatermarkText(e.target.value)} aria-label="Texto de la marca de fondo" className={CAMPO} />
                                    <Opciones valor={watermarkStyle} onChange={setWatermarkStyle} opciones={[['diagonal', 'Diagonal'], ['tiled', 'Repetida'], ['center', 'Recta']]} />
                                    <Barra label="Opacidad" value={watermarkOpacity} min={2} max={80} onChange={setWatermarkOpacity} />
                                    <Barra label="Tamaño" value={watermarkSize} min={15} max={80} onChange={setWatermarkSize} />
                                </Seccion>

                                <button onClick={handleResetSettings} className="w-full py-2 text-xs text-white/50 hover:text-white underline underline-offset-4">Empezar de cero</button>
                            </>
                        )}

                        {/* ── 4. BAJAR ── */}
                        {paso === 'bajar' && (
                            <>
                                <Seccion titulo="Tipo de archivo" ayuda={exportFormat === 'png' ? 'La mejor calidad; pesa más' : 'Pesa menos y lleva tu nombre como autor'}>
                                    <Opciones columnas={2} valor={exportFormat} onChange={setExportFormat} opciones={[['png', 'PNG'], ['jpg', 'JPG']]} />
                                </Seccion>
                                {!imageSrc && <p className="text-sm text-white/50 text-center py-4">Primero sube una foto o elige un fondo.</p>}
                                <button onClick={handleDownload} disabled={!imageSrc || isDownloading} className="w-full py-4 bg-[#c5a059] text-black text-sm font-bold rounded-xl hover:bg-[#e8c77e] disabled:opacity-30">
                                    <i className={`fas ${isDownloading ? 'fa-circle-notch fa-spin' : 'fa-download'} mr-2`}></i>{isDownloading && !batchProgress ? 'Preparando…' : 'Bajar esta imagen'}
                                </button>
                                {queue.length > 1 && (
                                    <button onClick={handleDownloadAll} disabled={isDownloading} className={`w-full py-3.5 text-sm font-semibold ${boton(false)} disabled:opacity-40`}>
                                        <i className="fas fa-file-zipper mr-2"></i>{batchProgress ? `Preparando ${batchProgress}` : `Bajar las ${queue.length} en ZIP`}
                                    </button>
                                )}
                                <button onClick={handleShare} disabled={!imageSrc || isDownloading} className={`w-full py-3.5 text-sm font-semibold ${boton(false)} disabled:opacity-40`}>
                                    <i className="fas fa-share-nodes mr-2"></i>Compartir
                                </button>
                                <button onClick={handleDownloadCover} disabled={!imageSrc || isDownloading} className={`w-full py-3.5 text-sm font-semibold ${boton(false)} disabled:opacity-40`}>
                                    <i className="fas fa-compact-disc mr-2"></i>Portada para DistroKid (3000×3000)
                                </button>
                            </>
                        )}

                        {siguiente && (
                            <button onClick={() => irA(siguiente.id)} className="w-full py-3 rounded-xl border border-[#c5a059]/40 text-[#e8c77e] text-sm font-semibold hover:bg-[#c5a059] hover:text-black transition-all">
                                Siguiente: {siguiente.label}
                            </button>
                        )}
                    </div>
                </div>

                {/* Preview Area */}
                <div className={`lg:flex-1 bg-black rounded-3xl border border-white/5 flex flex-col overflow-hidden shadow-2xl lg:relative ${imageSrc ? 'order-first lg:order-none sticky top-2 z-30 lg:top-auto lg:z-auto h-[40vh] lg:h-auto' : 'h-56 lg:h-auto'}`}>
                    <div className="px-3 py-2 lg:p-4 border-b border-white/5 flex flex-wrap gap-2 justify-between items-center bg-[#0a0c14]">
                        <span className="hidden lg:inline text-xs font-semibold text-white/60">Vista previa</span>
                        {imageSrc && (
                            <button
                                onMouseDown={() => setShowOriginal(true)}
                                onMouseUp={() => setShowOriginal(false)}
                                onMouseLeave={() => setShowOriginal(false)}
                                onTouchStart={() => setShowOriginal(true)}
                                onTouchEnd={() => setShowOriginal(false)}
                                title="Mantén pulsado para ver la foto original sin marca"
                                className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-all select-none ${showOriginal ? 'bg-[#c5a059] text-black border-[#c5a059]' : 'border-white/15 text-white/60 hover:text-white'}`}
                            >
                                <i className="fas fa-eye mr-1.5"></i>Ver original
                            </button>
                        )}
                        {imageSrc && (
                            <div className="flex gap-2">
                                <button onClick={handleShare} disabled={isDownloading} title="Mandar por WhatsApp, Instagram… o copiar la imagen"
                                    className="text-xs font-semibold px-3.5 py-1.5 rounded-full border border-white/15 text-white/80 hover:text-white disabled:opacity-40">
                                    <i className="fas fa-share-nodes mr-1.5"></i>Compartir
                                </button>
                                <button onClick={handleDownload} disabled={isDownloading} className="text-xs font-semibold px-3.5 py-1.5 rounded-full bg-[#c5a059] text-black disabled:opacity-40">
                                    <i className={`fas ${isDownloading ? 'fa-circle-notch fa-spin' : 'fa-download'} mr-1.5`}></i>Bajar
                                </button>
                            </div>
                        )}
                        {notice && <span className="text-[9px] text-amber-300 max-w-[260px] leading-snug">{notice}</span>}
                        {originalSize && (
                            <span className="hidden lg:inline text-[9px] font-mono text-white/40 bg-white/5 px-3 py-1 rounded-full">
                                {originalSize.width} × {originalSize.height} px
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
