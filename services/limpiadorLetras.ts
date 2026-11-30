// Limpiador de letras compartido (Administrar Letras y Audio Studio Pro).
// Reglas de Musixmatch / streaming: sin etiquetas, sin coma o punto al final,
// ¡ ¿ cerrados, mayúscula inicial, nombres divinos, líneas cortas y estrofas.

// Etiquetas de sección sueltas: "Intro", "Coro", "Verso 1 - Corrido Tumbado", "(Puente)", "Chorus:"
const ETIQUETA = /^[\[(]?\s*(intro|outro|coro|pre[- ]?coro|precoro|estribillo|verso|estrofa|puente|bridge|chorus|pre[- ]?chorus|hook|verse|final|interludio|instrumental|solo|requinto|break|refr[aá]n|cierre)\b[^a-z0-9áéíóúñ]*(\d+)?\s*([-–—:].{0,40})?[\])]?\s*:?\s*$/i;

const MAX_LINEA = 65;

export const quitarTimestamps = (text: string) => text.replace(/\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]\s*/g, '');

export const corregirLinea = (line: string): string => {
    let t = line.replace(/[​-‍﻿ ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    t = t.replace(/[‘’´`]/g, "'").replace(/[“”]/g, '"');
    t = t.replace(/([A-Za-zÁÉÍÓÚÑáéíóúñü!?.,])"(?=[¡¿A-Za-zÁÉÍÓÚÑáéíóúñ])/g, '$1 "');
    // Sin coma/punto al inicio ni al final (se respetan ! ? ... porque quitarlos deja ¡ ¿ abiertos)
    t = t.replace(/^[.,;:\-]+\s*/, '');
    if (!/\.\.\.$|…$/.test(t)) t = t.replace(/[,;:\-]+$|(?<!\.)\.$/, '');
    // Cerrar ¡ y ¿ abiertos
    const n = (re: RegExp) => (t.match(re) || []).length;
    const q = n(/¿/g) > n(/\?/g), e = n(/¡/g) > n(/!/g);
    if (q || e) t = t.replace(/[\s,;:]+$/, '') + (q ? '?' : '') + (e ? '!' : '');
    // Gritos en mayúsculas → minúsculas
    const letras = t.replace(/[^a-zA-ZáéíóúñÁÉÍÓÚÑ]/g, '');
    if (letras.length > 3 && letras.split('').filter(c => c === c.toUpperCase()).length / letras.length > 0.6) t = t.toLowerCase();
    t = t.trim();
    // Mayúscula inicial (también después de ¡ ¿ " o ( iniciales)
    t = t.replace(/^([¡¿"'(]*)(\p{L})/u, (_, a, b) => a + b.toLocaleUpperCase('es'));
    // Nombres divinos y del artista
    t = t.replace(/\bdios\b/gi, 'Dios').replace(/\bjesucristo\b/gi, 'Jesucristo').replace(/\bjes[uú]s\b/gi, 'Jesús')
        .replace(/\bseñor\b/gi, 'Señor').replace(/\besp[ií]ritu\s+santo\b/gi, 'Espíritu Santo')
        .replace(/dios ?m[aá]s ?gym/gi, 'Diosmasgym');
    return t;
};

// Corta líneas kilométricas por el último espacio antes de 65 caracteres
const partirLinea = (l: string): string[] => {
    const out: string[] = [];
    let resto = l.trim();
    while (resto.length > MAX_LINEA) {
        let i = resto.lastIndexOf(' ', MAX_LINEA);
        if (i <= 0) i = MAX_LINEA;
        out.push(resto.slice(0, i));
        resto = resto.slice(i).trim();
    }
    if (resto) out.push(resto);
    return out;
};

export const limpiarLetra = (raw: string): string => {
    if (!raw || !raw.trim()) return '';
    let t = quitarTimestamps(raw.replace(/\r/g, ''));
    // [Intro], [Coro]... aunque estén a media línea
    let prev = '';
    while (t !== prev) { prev = t; t = t.replace(/\[[^[\]]*\]/g, ''); }

    const limpiarBloque = (bloque: string) => bloque.split('\n')
        .filter(l => !ETIQUETA.test(l.trim()))
        .flatMap(partirLinea)
        .map(corregirLinea)
        .filter(Boolean);

    let estrofas: string[][];
    if (/\n\s*\n/.test(t)) {
        // Respeta las estrofas que ya trae
        estrofas = t.split(/\n\s*\n/).map(limpiarBloque).filter(b => b.length);
    } else {
        // Sin estrofas: agrupa de 4 en 4
        const lineas = limpiarBloque(t);
        estrofas = [];
        for (let i = 0; i < lineas.length; i += 4) estrofas.push(lineas.slice(i, i + 4));
    }
    return estrofas.map(b => b.join('\n')).join('\n\n').trim();
};
