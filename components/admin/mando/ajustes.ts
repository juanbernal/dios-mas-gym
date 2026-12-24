import { VERSICULO_INICIAL } from './versiculo';

// Ajustes iniciales: imagen limpia, solo sello y página. Lo demás se prende si hace falta.
export const DEFAULT_SETTINGS: Record<string, any> = {
    logoSelection: 'mando', logoSize: 19, logoOpacity: 100, logoPosition: 'bottom-right',
    showText: true, textPosition: 'bottom', textStyle: 'classic',
    ribbonStyle: 'none', ribbonText: '#PuroSeñorJesucristoCompa', ribbonColor: 'gold', ribbonOpacity: 100,
    showSocials: false, socialText: '@diosmasgym', redes: ['instagram', 'tiktok', 'youtube', 'facebook'],
    socialPosition: 'bottom-left', socialColor: 'white', socialBlockStyle: 'capsula', socialLayout: 'renglones', socialFontSizeVal: 2.2,
    showMusicPlatforms: false, musicPlatformsText: 'Escúchanos en:', plataformas: ['spotify', 'applemusic', 'youtubemusic', 'amazonmusic'],
    frameStyle: 'none', vignetteEnabled: false, vignetteStrength: 50,
    watermarkEnabled: false, watermarkStyle: 'diagonal', watermarkText: '#PuroSeñorJesucristoCompa', watermarkOpacity: 8, watermarkSize: 35,
    exportFormat: 'png',
    // Foto: recorte por formato y ajustes de color
    cropFormat: 'original', cropX: 50, cropY: 50, brightness: 0, contrast: 0, saturation: 0, warmth: 0,
    // Frase sobre la imagen (por ejemplo, de una letra)
    quoteText: '', quoteFont: 'serif', quotePosition: 'center', quoteSize: 6, quoteColor: 'white',
    // Versículo opcional (texto, cita y diseño)
    verse: VERSICULO_INICIAL,
};

const VALIDOS: Record<string, string[]> = {
    textStyle: ['classic', 'luxury-gold', 'minimalist-pill', 'search-bar'],
    ribbonColor: ['gold', 'black', 'white', 'red'],
    socialColor: ['white', 'gold', 'black'],
    socialBlockStyle: ['capsula', 'tarjeta', 'vidrio', 'sin-fondo'],
    socialLayout: ['renglones', 'linea', 'iconos'],
    frameStyle: ['none', 'luxury-gold', 'minimalist', 'cinematic'],
};

const EQUIVALENTES: Record<string, string> = {
    'luxury-gold': 'tarjeta', 'crimson-velvet': 'tarjeta', 'obsidian-edge': 'tarjeta',
    'glassmorphism-dark': 'vidrio', 'glassmorphism-light': 'vidrio', 'quartz-crystal': 'vidrio',
    'minimalist-strip': 'linea', 'split-inline': 'linea', 'dual-column': 'linea', 'icons-only-pill': 'iconos',
};

const RED_VIEJA: [string, string][] = [
    ['socialInstagram', 'instagram'], ['socialTikTok', 'tiktok'], ['socialYouTube', 'youtube'],
    ['socialFacebook', 'facebook'], ['socialSpotify', 'spotify'], ['socialX', 'x'],
];
const MUSICA_VIEJA: [string, string][] = [
    ['musicSpotify', 'spotify'], ['musicApple', 'applemusic'], ['musicYouTube', 'youtubemusic'],
    ['musicAmazon', 'amazonmusic'], ['musicTidal', 'tidal'], ['musicDeezer', 'deezer'], ['musicAudiomack', 'audiomack'],
];

/** Pasa ajustes o plantillas de la versión anterior a los nombres y estilos de ahora. */
export const ponerAlDia = (viejo: Record<string, any>): Record<string, any> => {
    const s = { ...viejo };
    if ('socialInstagram' in s) s.redes = RED_VIEJA.filter(([k]) => s[k]).map(([, id]) => id);
    if ('musicSpotify' in s) s.plataformas = MUSICA_VIEJA.filter(([k]) => s[k]).map(([, id]) => id);
    if (s.socialBackground === false) s.socialBlockStyle = 'sin-fondo';
    Object.entries(VALIDOS).forEach(([k, validos]) => {
        if (!(k in s) || validos.includes(s[k])) return;
        const eq = k.startsWith('social') ? EQUIVALENTES[s[k]] : undefined;
        s[k] = eq && validos.includes(eq) ? eq : DEFAULT_SETTINGS[k];
    });
    return Object.fromEntries(Object.entries(s).filter(([k]) => k in DEFAULT_SETTINGS));
};

const CLAVE = 'mando_ejecutivo_settings_v2';
const CLAVE_ANTERIOR = 'mando_ejecutivo_settings_v1';

export const leerAjustes = (): Record<string, any> | null => {
    try {
        const raw = localStorage.getItem(CLAVE);
        if (raw) return ponerAlDia(JSON.parse(raw));
        const previo = localStorage.getItem(CLAVE_ANTERIOR);
        // Primera vez con la versión limpia: se conservan sus textos y gustos, pero empieza sin adornos prendidos
        if (previo) return { ...ponerAlDia(JSON.parse(previo)), showSocials: false, showMusicPlatforms: false, watermarkEnabled: false, ribbonStyle: 'none' };
    } catch (e) { console.warn('No se pudieron leer los ajustes guardados:', e); }
    return null;
};
export const guardarAjustes = (json: string) => { try { localStorage.setItem(CLAVE, json); } catch { /* cuota o modo privado */ } };

// Perfiles de un clic (los ajustes que no se mencionan se conservan)
const LIMPIO = { showSocials: false, showMusicPlatforms: false, ribbonStyle: 'none', watermarkEnabled: false, showText: true, textPosition: 'bottom', textStyle: 'classic', frameStyle: 'none', vignetteEnabled: false };
const COLOR_NATURAL = { brightness: 0, contrast: 0, saturation: 0, warmth: 0 };
export const PRESETS: { id: string; label: string; icon: string; hint: string; settings: Record<string, any> }[] = [
    { id: 'limpio', label: 'Limpio', icon: 'fa-shield-halved', hint: 'Solo el sello y tu página',
      settings: { ...LIMPIO, ...COLOR_NATURAL, logoSelection: 'mando', logoSize: 19, logoPosition: 'bottom-right' } },
    { id: 'versiculo', label: 'Versículo', icon: 'fa-book-bible', hint: 'Oscuro y con el versículo al centro',
      settings: { ...LIMPIO, logoSelection: 'diosmasgym', logoSize: 12, logoPosition: 'top-left', vignetteEnabled: true, vignetteStrength: 60, brightness: -15, contrast: 5, saturation: -25, warmth: 0, verse: { activo: true, diseno: 'limpio', fuente: 'elegante', color: 'white', alinear: 'center', tamano: 6.5, ancho: 80, x: 50, y: 50, oscurecer: 25 } } },
    { id: 'lanzamiento', label: 'Lanzamiento', icon: 'fa-compact-disc', hint: 'Marco dorado y plataformas, para anunciar una canción',
      settings: { ...LIMPIO, logoSelection: 'diosmasgym', logoSize: 16, logoPosition: 'top-right', showSocials: true, showMusicPlatforms: true, socialPosition: 'bottom-left', textPosition: 'bottom', textStyle: 'luxury-gold', frameStyle: 'luxury-gold', vignetteEnabled: true, vignetteStrength: 40, brightness: 0, contrast: 10, saturation: 10, warmth: 15 } },
    { id: 'gym', label: 'Gym', icon: 'fa-dumbbell', hint: 'Oscuro, con mucho contraste y fuerza',
      settings: { ...LIMPIO, logoSelection: 'mando', logoSize: 19, logoPosition: 'bottom-right', vignetteEnabled: true, vignetteStrength: 70, brightness: -5, contrast: 30, saturation: -35, warmth: 0, quoteFont: 'poster', quoteColor: 'white' } },
    { id: 'juan614', label: 'Juan 614', icon: 'fa-star', hint: 'Cálido, con listón Puro Chihuahua',
      settings: { ...LIMPIO, logoSelection: 'juan614', logoSize: 16, logoPosition: 'top-right', showText: false, ribbonStyle: 'bottom', ribbonColor: 'black', ribbonText: 'Puro Chihuahua', vignetteEnabled: true, vignetteStrength: 45, brightness: 0, contrast: 10, saturation: 5, warmth: 25 } },
    { id: 'redes', label: 'Con redes', icon: 'fa-share-nodes', hint: 'Sello, página y tus redes',
      settings: { ...LIMPIO, logoSelection: 'mando', logoSize: 19, logoPosition: 'bottom-right', showSocials: true, socialPosition: 'bottom-left' } },
    { id: 'discreto', label: 'Solo sello', icon: 'fa-crown', hint: 'Únicamente el logo en la esquina',
      settings: { ...LIMPIO, logoSelection: 'mando', logoSize: 16, logoPosition: 'bottom-right', showText: false } },
    { id: 'proteccion', label: 'Protección', icon: 'fa-lock', hint: 'Tu marca repetida sobre toda la foto, para que no la usen sin crédito',
      settings: { ...LIMPIO, logoSelection: 'mando', watermarkEnabled: true, watermarkStyle: 'tiled', watermarkOpacity: 14 } },
];
