import { FUENTES } from './fuentes';

export type DisenoVersiculo = 'limpio' | 'linea' | 'tarjeta' | 'esquinas' | 'franja' | 'papel' | 'comillas';

export interface Versiculo {
    activo: boolean;
    texto: string;
    cita: string;
    diseno: DisenoVersiculo;
    fuente: string;
    color: 'white' | 'gold' | 'cream' | 'black';
    alinear: 'left' | 'center' | 'right';
    tamano: number;      // % del lado corto de la foto
    ancho: number;       // % del ancho de la foto
    x: number;           // centro del bloque, en % de la foto
    y: number;
    oscurecer: number;   // 0-80: oscurece solo la foto, no los sellos
    resaltadas: number[]; // palabras en dorado (por su lugar en el texto)
}

export const VERSICULO_INICIAL: Versiculo = {
    activo: false, texto: '', cita: '', diseno: 'limpio', fuente: 'elegante', color: 'white', alinear: 'center',
    tamano: 6, ancho: 80, x: 50, y: 50, oscurecer: 25, resaltadas: [],
};

export const DISENOS: { id: DisenoVersiculo; label: string }[] = [
    { id: 'limpio', label: 'Limpio' },
    { id: 'comillas', label: 'Comillas' },
    { id: 'linea', label: 'Línea dorada' },
    { id: 'tarjeta', label: 'Tarjeta' },
    { id: 'esquinas', label: 'Esquinas' },
    { id: 'franja', label: 'Franja' },
    { id: 'papel', label: 'Papel' },
];

// Combinaciones ya probadas: un toque y queda listo
export const ESTILOS_LISTOS: { id: string; label: string; v: Partial<Versiculo> }[] = [
    { id: 'cine', label: 'Cine', v: { diseno: 'limpio', fuente: 'elegante', color: 'white', alinear: 'center', tamano: 6.5, ancho: 80, x: 50, y: 50, oscurecer: 45 } },
    { id: 'poster', label: 'Póster', v: { diseno: 'linea', fuente: 'cartel', color: 'white', alinear: 'left', tamano: 9, ancho: 82, x: 50, y: 50, oscurecer: 35 } },
    { id: 'imperial', label: 'Imperial', v: { diseno: 'esquinas', fuente: 'clasica', color: 'gold', alinear: 'center', tamano: 5.5, ancho: 76, x: 50, y: 50, oscurecer: 50 } },
    { id: 'tarjeta', label: 'Tarjeta', v: { diseno: 'tarjeta', fuente: 'limpia', color: 'white', alinear: 'left', tamano: 4.5, ancho: 74, x: 50, y: 58, oscurecer: 0 } },
    { id: 'carta', label: 'Carta', v: { diseno: 'papel', fuente: 'elegante', color: 'black', alinear: 'center', tamano: 5, ancho: 72, x: 50, y: 55, oscurecer: 10 } },
    { id: 'devocional', label: 'Devocional', v: { diseno: 'comillas', fuente: 'manuscrita', color: 'cream', alinear: 'center', tamano: 8, ancho: 80, x: 50, y: 48, oscurecer: 45 } },
];

export const TEMAS: { id: string; label: string; citas: string[] }[] = [
    { id: 'fuerza', label: 'Fuerza', citas: ['Filipenses 4:13', 'Isaías 40:29', 'Isaías 40:31', 'Isaías 41:10', 'Salmos 18:32', 'Salmos 28:7', 'Efesios 6:10', 'Habacuc 3:19'] },
    { id: 'disciplina', label: 'Disciplina', citas: ['1 Corintios 9:27', '1 Corintios 9:24', 'Proverbios 27:17', 'Hebreos 12:11', '2 Timoteo 4:7', 'Gálatas 6:9', 'Colosenses 3:23'] },
    { id: 'valor', label: 'Valor', citas: ['Josué 1:9', '2 Timoteo 1:7', 'Salmos 27:1', 'Deuteronomio 31:6', 'Romanos 8:31', 'Salmos 56:3'] },
    { id: 'paz', label: 'Paz', citas: ['Filipenses 4:6-7', '1 Pedro 5:7', 'Juan 14:27', 'Mateo 11:28', 'Salmos 23:1', 'Salmos 4:8'] },
    { id: 'victoria', label: 'Victoria', citas: ['Romanos 8:37', '1 Corintios 15:57', 'Juan 16:33', '1 Juan 5:4', 'Apocalipsis 3:21'] },
    { id: 'alabanza', label: 'Alabanza', citas: ['Salmos 150:6', 'Salmos 96:1', 'Salmos 33:3', 'Salmos 40:3', 'Colosenses 3:16'] },
    { id: 'gracia', label: 'Gracia', citas: ['Juan 3:16', 'Efesios 2:8', 'Romanos 5:8', '2 Corintios 5:17', 'Lamentaciones 3:22-23'] },
];

export const palabrasDe = (texto: string): string[] => texto.split(/\s+/).filter(Boolean);

const ORO = '#e8c77e';
const COLORES: Record<Versiculo['color'], string> = { white: '#ffffff', gold: ORO, cream: '#f6ead2', black: '#17120b' };

type Palabra = { t: string; oro: boolean };

// Parte el texto en renglones parejos: mismo número de renglones que lo normal, sin dejar una palabra sola al final
const partir = (ctx: CanvasRenderingContext2D, parrafos: Palabra[][], maxW: number): Palabra[][] => {
    const llenar = (parrafo: Palabra[], w: number) => {
        const out: Palabra[][] = [];
        let linea: Palabra[] = [];
        parrafo.forEach(p => {
            const prueba = [...linea, p];
            if (linea.length && ctx.measureText(prueba.map(q => q.t).join(' ')).width > w) { out.push(linea); linea = [p]; }
            else linea = prueba;
        });
        if (linea.length) out.push(linea);
        return out;
    };
    return parrafos.flatMap(parrafo => {
        const base = llenar(parrafo, maxW);
        if (base.length < 2) return base;
        let lo = maxW * 0.5, hi = maxW;
        for (let i = 0; i < 7; i++) {
            const mid = (lo + hi) / 2;
            if (llenar(parrafo, mid).length <= base.length) hi = mid; else lo = mid;
        }
        return llenar(parrafo, hi);
    });
};

/**
 * Dibuja el versículo y devuelve el rectángulo que ocupa (para poder arrastrarlo en la vista previa).
 * Si el texto es largo baja la letra hasta que quepa. `zonaSegura` son los márgenes que tapan las apps en historias.
 */
export const dibujarVersiculo = (
    ctx: CanvasRenderingContext2D, width: number, height: number, v: Versiculo,
    zonaSegura = { arriba: 0.03, abajo: 0.03, lado: 0.03 },
): { x: number; y: number; w: number; h: number } | null => {
    if (!v.activo || !v.texto.trim()) return null;
    const fuente = FUENTES[v.fuente] || FUENTES.elegante;
    let n = 0;
    const parrafos = v.texto.trim().split(/\r?\n/).map(par => palabrasDe(par).map(t => ({
        t: fuente.mayus ? t.toUpperCase() : t,
        oro: v.resaltadas.includes(n++),
    }))).filter(p => p.length);
    const cita = v.cita.trim().toUpperCase();
    const franja = v.diseno === 'franja';
    const papel = v.diseno === 'papel';
    const conCaja = papel || v.diseno === 'tarjeta';
    const maxBloque = width * Math.min(v.ancho / 100, 1 - zonaSegura.lado * 2);
    const topeY = height * zonaSegura.arriba;
    const pisoY = height * (1 - zonaSegura.abajo);

    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    const medir = (size: number) => {
        const padX = conCaja ? size * 1.3 : v.diseno === 'esquinas' ? size * 1.2 : v.diseno === 'linea' ? size * 0.9 : 0;
        const padY = conCaja || v.diseno === 'esquinas' ? size * 1.2 : franja ? size * 0.9 : 0;
        const maxTexto = maxBloque - padX * 2;
        ctx.font = `${fuente.weight} ${size}px ${fuente.css}`;
        const lineas = partir(ctx, parrafos, maxTexto);
        const espacio = ctx.measureText(' ').width;
        const anchos = lineas.map(l => l.reduce((s, p) => s + ctx.measureText(p.t).width, 0) + espacio * (l.length - 1));
        const lh = size * (fuente.mayus ? 1.16 : 1.3);
        const citaSize = Math.max(size * 0.42, Math.min(width, height) * 0.018);
        const altoMarca = v.diseno === 'comillas' ? size * 1.5 : 0;
        const altoCita = cita ? size * 0.9 + citaSize : 0;
        return {
            size, padX, padY, lineas, anchos, espacio, lh, citaSize, altoMarca, maxTexto,
            alto: altoMarca + lineas.length * lh + altoCita + padY * 2,
            cabe: Math.max(...anchos) <= maxTexto * 1.001,
        };
    };

    let size = Math.max(6, Math.min(width, height) * v.tamano / 100);
    let m = medir(size);
    const maxAlto = (pisoY - topeY) * 0.92;
    for (let i = 0; i < 40 && (m.alto > maxAlto || !m.cabe); i++) { size *= 0.94; m = medir(size); }

    // La cita también puede ser más ancha que el texto
    ctx.font = `700 ${m.citaSize}px Montserrat, Inter, sans-serif`;
    const tracking = m.citaSize * 0.18;
    const anchoCita = cita ? [...cita].reduce((s, c) => s + ctx.measureText(c).width + tracking, -tracking) : 0;

    const anchoTexto = Math.max(...m.anchos, anchoCita);
    const w = franja ? width : anchoTexto + m.padX * 2;
    const h = m.alto;
    const cx = franja ? width / 2 : Math.min(Math.max(width * v.x / 100, w / 2 + width * 0.03), width - w / 2 - width * zonaSegura.lado);
    const cy = Math.min(Math.max(height * v.y / 100, topeY + h / 2), pisoY - h / 2);
    const x = cx - w / 2;
    const y = cy - h / 2;
    const s = m.size;

    // ── Fondo de cada diseño ──
    if (v.diseno === 'tarjeta') {
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = s * 1.2; ctx.shadowOffsetY = s * 0.3;
        ctx.fillStyle = v.color === 'black' ? 'rgba(255,255,255,0.86)' : 'rgba(10,9,8,0.74)';
        ctx.beginPath(); ctx.roundRect(x, y, w, h, s * 0.5); ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(232,199,126,0.45)'; ctx.lineWidth = Math.max(1, s * 0.035); ctx.stroke();
    } else if (papel) {
        ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = s * 1.4; ctx.shadowOffsetY = s * 0.4;
        const g = ctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, '#fbf4e4'); g.addColorStop(1, '#eadbbd');
        ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(138,106,43,0.55)'; ctx.lineWidth = Math.max(1, s * 0.035);
        ctx.strokeRect(x + s * 0.4, y + s * 0.4, w - s * 0.8, h - s * 0.8);
    } else if (franja) {
        const g = ctx.createLinearGradient(0, 0, width, 0);
        const c = v.color === 'black' ? '255,255,255' : '8,7,6';
        g.addColorStop(0, `rgba(${c},0.6)`); g.addColorStop(0.5, `rgba(${c},0.86)`); g.addColorStop(1, `rgba(${c},0.6)`);
        ctx.fillStyle = g; ctx.fillRect(0, y, width, h);
        ctx.fillStyle = '#c5a059';
        const t = Math.max(1, s * 0.06);
        ctx.fillRect(0, y, width, t); ctx.fillRect(0, y + h - t, width, t);
    } else if (v.diseno === 'esquinas') {
        const e = Math.min(s * 1.6, h * 0.3);
        ctx.strokeStyle = ORO; ctx.lineWidth = Math.max(1, s * 0.07);
        ctx.beginPath();
        ctx.moveTo(x, y + e); ctx.lineTo(x, y); ctx.lineTo(x + e, y);
        ctx.moveTo(x + w - e, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + e);
        ctx.moveTo(x + w, y + h - e); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - e, y + h);
        ctx.moveTo(x + e, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - e);
        ctx.stroke();
    } else if (v.diseno === 'linea') {
        ctx.fillStyle = ORO;
        ctx.fillRect(v.alinear === 'right' ? x + w - s * 0.12 : x, y, Math.max(2, s * 0.12), h);
    }

    // ── Texto ──
    const claro = v.color !== 'black';
    const colorTexto = papel ? '#2a2118' : COLORES[v.color];
    const colorResalte = papel || !claro ? '#9a6b12' : v.color === 'gold' ? '#ffffff' : ORO;
    const colorCita = papel || !claro ? '#8a6414' : v.color === 'gold' ? '#ffffff' : ORO;
    const sombra = !papel && !conCaja && !franja;
    if (sombra) {
        ctx.shadowColor = claro ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.6)';
        ctx.shadowBlur = s * 0.35; ctx.shadowOffsetY = s * 0.05;
    } else { ctx.shadowColor = 'transparent'; }
    const inicio = (ancho: number) => v.alinear === 'left' ? cx - anchoTexto / 2
        : v.alinear === 'right' ? cx + anchoTexto / 2 - ancho : cx - ancho / 2;

    let ty = y + m.padY;
    if (m.altoMarca) {
        ctx.font = `400 ${s * 3}px Georgia, serif`;
        ctx.fillStyle = colorCita;
        ctx.fillText('“', inicio(ctx.measureText('“').width), ty + s * 2.15);
        ty += m.altoMarca;
    }
    ctx.font = `${fuente.weight} ${s}px ${fuente.css}`;
    m.lineas.forEach((linea, i) => {
        let px = inicio(m.anchos[i]);
        const py = ty + m.lh * i + m.lh / 2 + s * 0.34;
        linea.forEach(p => {
            ctx.fillStyle = p.oro ? colorResalte : colorTexto;
            ctx.fillText(p.t, px, py);
            px += ctx.measureText(p.t).width + m.espacio;
        });
    });
    if (cita) {
        const baseCita = ty + m.lineas.length * m.lh + s * 0.75 + m.citaSize * 0.85;
        if (v.diseno === 'limpio' || v.diseno === 'comillas') {
            const raya = Math.max(anchoCita * 0.4, s);
            ctx.fillStyle = colorCita;
            ctx.fillRect(inicio(raya), ty + m.lineas.length * m.lh + s * 0.3, raya, Math.max(1, s * 0.045));
        }
        ctx.font = `700 ${m.citaSize}px Montserrat, Inter, sans-serif`;
        ctx.fillStyle = colorCita;
        let px = inicio(anchoCita);
        for (const c of cita) { ctx.fillText(c, px, baseCita); px += ctx.measureText(c).width + tracking; }
    }
    ctx.restore();
    return { x, y, w, h };
};
