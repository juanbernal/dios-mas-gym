// Puente con Musixmatch para el panel de Letras.
// - Guarda en la base de datos qué letras ya están en Musixmatch, cuáles se enviaron y cuáles faltan.
// - "Enviar a Musixmatch" limpia la letra, la copia y se la pasa al script de Tampermonkey
//   (public/musixmatch-puente.user.js), que la mete en el editor de Musixmatch Pro.
//   El envío final siempre lo hace Bernal a mano: el script nunca pulsa "Enviar".
import { syncFetch } from './adminSync';
import { limpiarLetra } from './limpiadorLetras';

export type EstadoMxm = {
    estado?: 'falta' | 'enviada' | 'publicada';
    enMusixmatch?: boolean;
    url?: string;
    commontrackId?: number;
    revisado?: number;
    fecha?: number;
};

export const URL_SCRIPT_PUENTE = '/musixmatch-puente.user.js';
const API = '/api/common?action=musixmatch';

export type FaltantesMxm = { titulos: string[]; ts: number };

// Título de la canción en Musixmatch → commontrack_id (lo lee el script en Distribute o al abrir el editor)
export type IdsMxm = Record<string, number>;

export async function leerEstadosMxm(): Promise<{ estados: Record<string, EstadoMxm>; apiConfigurada: boolean; faltantes: FaltantesMxm | null; ids: IdsMxm }> {
    const r = await syncFetch(`${API}&_=${Date.now()}`, { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return { estados: j.estados || {}, apiConfigurada: !!j.apiConfigurada, faltantes: j.faltantes || null, ids: j.ids || {} };
}

export async function guardarFaltantesMxm(f: FaltantesMxm): Promise<FaltantesMxm> {
    const r = await syncFetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'faltantes', ...f }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return j.faltantes;
}

export async function guardarIdsMxm(ids: IdsMxm): Promise<IdsMxm> {
    const r = await syncFetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'ids', ids }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return j.ids || ids;
}

// Título comparable: sin acentos, signos ni lo que va entre paréntesis
export const normTitulo = (t: string) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/[^a-z0-9]/g, '');

// ¿Este título está en la lista de faltantes? (igual, o uno recortado que coincide casi completo)
// Posición del título en la lista de faltantes (la lista viene de la más nueva a la más vieja); -1 si no está
export const posicionEnFaltantes = (titulo: string, normFaltantes: string[]) => {
    const n = normTitulo(titulo);
    if (!n) return -1;
    return normFaltantes.findIndex(f => {
        if (f === n) return true;
        const corto = Math.min(f.length, n.length), largo = Math.max(f.length, n.length);
        return corto >= 8 && corto / largo >= 0.7 && (f.startsWith(n) || n.startsWith(f));
    });
};
// commontrack_id de una letra según su título (mismo criterio que la lista de faltantes)
export const idPorTitulo = (titulo: string, ids: IdsMxm): number | undefined => {
    const claves = Object.keys(ids);
    const i = posicionEnFaltantes(titulo, claves.map(normTitulo));
    return i >= 0 ? ids[claves[i]] : undefined;
};
export const enListaFaltantes = (titulo: string, normFaltantes: string[]) => posicionEnFaltantes(titulo, normFaltantes) >= 0;

export async function guardarEstadoMxm(id: string, estado: NonNullable<EstadoMxm['estado']>): Promise<EstadoMxm> {
    const r = await syncFetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'estado', id, estado }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return j.estado;
}

// Pregunta a Musixmatch por las letras de 20 en 20; avisa del avance y devuelve todos los estados
export async function revisarEnMxm(
    letras: { id: string; title: string; artist: string }[],
    alAvanzar: (hechas: number, estados: Record<string, EstadoMxm>) => void,
): Promise<Record<string, EstadoMxm>> {
    let estados: Record<string, EstadoMxm> = {};
    for (let i = 0; i < letras.length; i += 20) {
        const lote = letras.slice(i, i + 20).map(({ id, title, artist }) => ({ id, title, artist }));
        const r = await syncFetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'revisar', letras: lote }) });
        const j = await r.json().catch(() => ({}));
        if (j.estados) estados = j.estados;
        if (!r.ok) throw Object.assign(new Error(j.error || `Error ${r.status}`), { estados });
        alAvanzar(Math.min(i + 20, letras.length), estados);
    }
    return estados;
}

// El script de Tampermonkey marca la página al cargar (data-dmg-mxm-puente="versión")
export const versionPuente = (): string => document.documentElement.dataset.dmgMxmPuente || '';

// Editor de Musixmatch Pro de esa canción si ya se conoce (lo da "Revisar cuáles ya están");
// si no, el inicio de Musixmatch Pro, donde salen las canciones sin letra
export const urlMusixmatch = (commontrackId?: number) =>
    commontrackId
        ? `https://pro.musixmatch.com/studio/tool?mode=edit&theme=dark&commontrack_id=${commontrackId}`
        : 'https://pro.musixmatch.com/';

// Deja la letra lista para Musixmatch: limpia, copiada y entregada al script del navegador
export async function prepararParaMusixmatch(l: { id: string; title: string; artist: string; content: string }): Promise<{ letra: string; copiada: boolean }> {
    const letra = limpiarLetra(l.content).trim();
    window.postMessage({ fuente: 'dmg-admin', tipo: 'musixmatch-letra', id: l.id, titulo: l.title, artista: l.artist, letra, ts: Date.now() }, window.location.origin);
    let copiada = false;
    try { await navigator.clipboard.writeText(letra); copiada = true; } catch { /* sin permiso de portapapeles */ }
    return { letra, copiada };
}
