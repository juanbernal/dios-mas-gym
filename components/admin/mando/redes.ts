import { LOGOS } from './logos';

export const REDES: { id: string; label: string }[] = [
    { id: 'instagram', label: 'Instagram' },
    { id: 'tiktok', label: 'TikTok' },
    { id: 'youtube', label: 'YouTube' },
    { id: 'facebook', label: 'Facebook' },
    { id: 'spotify', label: 'Spotify' },
    { id: 'x', label: 'X' },
];

export const PLATAFORMAS: { id: string; label: string }[] = [
    { id: 'spotify', label: 'Spotify' },
    { id: 'applemusic', label: 'Apple Music' },
    { id: 'youtubemusic', label: 'YouTube Music' },
    { id: 'amazonmusic', label: 'Amazon Music' },
    { id: 'tidal', label: 'Tidal' },
    { id: 'deezer', label: 'Deezer' },
    { id: 'audiomack', label: 'Audiomack' },
];

export type EstiloRedes = 'capsula' | 'tarjeta' | 'vidrio' | 'sin-fondo';
export type OrdenRedes = 'renglones' | 'linea' | 'iconos';
export type Esquina = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';

export interface BloqueRedes {
    texto: string;
    redes: string[];
    plataformas: string[]; // vacío = sin renglón de música
    textoMusica: string;
    posicion: Esquina;
    color: 'white' | 'gold' | 'black';
    estilo: EstiloRedes;
    orden: OrdenRedes;
    tamano: number;        // letra, en % del ancho
}

const trazos = new Map<string, Path2D>();
const trazo = (id: string) => {
    if (!trazos.has(id)) trazos.set(id, new Path2D(LOGOS[id] || ''));
    return trazos.get(id)!;
};

type Pieza = { texto: string; peso: string } | { logo: string } | { raya: true };

/** Dibuja usuario, redes y plataformas en una esquina. `anchoMax` evita que choque con el sello. */
export const dibujarRedes = (
    ctx: CanvasRenderingContext2D, width: number, height: number, b: BloqueRedes,
    margen: { x: number; arriba: number; abajo: number }, anchoMax: number,
) => {
    const logos = (ids: string[]): Pieza[] => ids.filter(id => LOGOS[id]).map(id => ({ logo: id }));
    const usuario: Pieza[] = b.texto.trim() ? [{ texto: b.texto.trim(), peso: '700' }] : [];
    const musica: Pieza[] = b.textoMusica.trim() ? [{ texto: b.textoMusica.trim(), peso: '600' }] : [];
    let renglones: Pieza[][];
    if (b.orden === 'renglones') {
        renglones = [[...logos(b.redes), ...usuario], b.plataformas.length ? [...musica, ...logos(b.plataformas)] : []];
    } else if (b.orden === 'iconos') {
        renglones = [logos(b.redes), logos(b.plataformas)];
    } else {
        const raya: Pieza[] = b.plataformas.length ? [{ raya: true }] : [];
        renglones = [[...logos(b.redes), ...usuario, ...raya, ...logos(b.plataformas)]];
    }
    renglones = renglones.filter(r => r.length);
    if (!renglones.length) return;

    ctx.save();
    const medir = (fs: number) => {
        const icono = fs * 1.3, hueco = fs * 0.55;
        const anchoPieza = (p: Pieza) => {
            if ('logo' in p) return icono;
            if ('raya' in p) return fs * 0.1;
            ctx.font = `${p.peso} ${fs}px Montserrat, Inter, sans-serif`;
            return ctx.measureText(p.texto).width;
        };
        const anchos = renglones.map(r => r.reduce((s, p) => s + anchoPieza(p), 0) + hueco * (r.length - 1));
        const padX = b.estilo === 'sin-fondo' ? 0 : fs * 1.15;
        const padY = b.estilo === 'sin-fondo' ? 0 : fs * 0.8;
        const alto = renglones.length * icono + (renglones.length - 1) * fs * 0.6 + padY * 2;
        return { fs, icono, hueco, anchoPieza, padX, padY, w: Math.max(...anchos) + padX * 2, h: alto };
    };
    let m = medir(width * b.tamano / 100);
    if (m.w > anchoMax) m = medir(m.fs * anchoMax / m.w);

    const x = b.posicion.endsWith('left') ? margen.x : width - margen.x - m.w;
    const y = b.posicion.startsWith('top') ? margen.arriba : height - margen.abajo - m.h;
    const tinta = b.color === 'gold' ? '#e8c77e' : b.color === 'black' ? '#14110c' : '#ffffff';
    const claro = b.color === 'black'; // letra negra: el fondo se vuelve claro para que se lea

    if (b.estilo !== 'sin-fondo') {
        const radio = b.estilo === 'capsula' ? Math.min(m.h / 2, m.fs * 1.9) : m.fs * 0.55;
        ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = m.fs * 0.8; ctx.shadowOffsetY = m.fs * 0.2;
        ctx.fillStyle = b.estilo === 'vidrio'
            ? (claro ? 'rgba(255,255,255,0.72)' : 'rgba(12,10,8,0.55)')
            : (claro ? '#f8f1e1' : '#0c0a08');
        ctx.beginPath(); ctx.roundRect(x, y, m.w, m.h, radio); ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = b.estilo === 'vidrio' ? 'rgba(255,255,255,0.18)' : '#c5a059';
        ctx.lineWidth = Math.max(1, m.fs * 0.07);
        if (b.estilo === 'tarjeta') {
            ctx.save(); ctx.clip(); ctx.fillStyle = '#c5a059'; ctx.fillRect(x, y, m.fs * 0.28, m.h); ctx.restore();
        } else ctx.stroke();
    } else {
        ctx.shadowColor = claro ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.85)'; ctx.shadowBlur = m.fs * 0.6;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    renglones.forEach((r, i) => {
        const cy = y + m.padY + m.icono / 2 + i * (m.icono + m.fs * 0.6);
        const ancho = r.reduce((s, p) => s + m.anchoPieza(p), 0) + m.hueco * (r.length - 1);
        let px = b.posicion.endsWith('left') || b.estilo !== 'sin-fondo' ? x + m.padX : x + m.w - ancho;
        r.forEach(p => {
            const w = m.anchoPieza(p);
            ctx.fillStyle = tinta;
            if ('logo' in p) {
                ctx.save();
                ctx.translate(px, cy - m.icono / 2);
                ctx.scale(m.icono / 24, m.icono / 24);
                ctx.fill(trazo(p.logo));
                if (b.estilo === 'sin-fondo') ctx.fill(trazo(p.logo)); // refuerza la sombra sobre fotos claras
                ctx.restore();
            } else if ('raya' in p) {
                ctx.globalAlpha = 0.5; ctx.fillRect(px, cy - m.icono * 0.45, w, m.icono * 0.9); ctx.globalAlpha = 1;
            } else {
                ctx.font = `${p.peso} ${m.fs}px Montserrat, Inter, sans-serif`;
                ctx.fillText(p.texto, px, cy + m.fs * 0.04);
                if (b.estilo === 'sin-fondo') ctx.fillText(p.texto, px, cy + m.fs * 0.04);
            }
            px += w + m.hueco;
        });
    });
    ctx.restore();
};
