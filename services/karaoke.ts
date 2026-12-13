// Letra que avanza con la canción (modo karaoke).
// Los tiempos de cada línea se guardan aparte de la letra, por canción, en la base de datos:
// así la letra publicada (y las páginas que lee Google) nunca muestran marcas de tiempo.

export interface LineaKaraoke { t: number; texto: string }
export interface TiemposKaraoke { lineas: LineaKaraoke[]; desfase?: number; actualizado?: number }

// Misma canción aunque cambien acentos, mayúsculas o signos en el título
export const claveKaraoke = (titulo: string) =>
  String(titulo || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '').slice(0, 80);

// Acepta LRC ("[01:23.45] verso", varias marcas por línea) y el formato del sincronizador
// de Lyric Studio ("83.45 | verso"). Las líneas vacías o [SILENCIO] dejan la pantalla en blanco.
export function leerTiempos(texto: string): LineaKaraoke[] {
  const out: LineaKaraoke[] = [];
  for (const raw of String(texto || '').replace(/\r/g, '').split('\n')) {
    const linea = raw.trim();
    if (!linea) continue;
    const marcas = [...linea.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    if (marcas.length) {
      const verso = linea.replace(/\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]/g, '').trim();
      for (const m of marcas) {
        const t = Number(m[1]) * 60 + Number(m[2].replace(':', '.'));
        if (isFinite(t)) out.push({ t: Math.round(t * 100) / 100, texto: verso });
      }
      continue;
    }
    const ls = linea.match(/^(\d+(?:\.\d+)?)\s*\|\s*(.*)$/);
    if (ls) {
      const verso = ls[2].trim();
      out.push({ t: Number(ls[1]), texto: /^\[silencio\]$/i.test(verso) ? '' : verso });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

// Vuelve a LRC para mostrar y editar en el panel
export function aLrc(lineas: LineaKaraoke[]): string {
  return lineas.map(l => {
    const m = Math.floor(l.t / 60);
    const s = (l.t - m * 60).toFixed(2).padStart(5, '0');
    return `[${String(m).padStart(2, '0')}:${s}] ${l.texto}`;
  }).join('\n');
}

// Índice de la línea que suena en el segundo dado (-1 antes de la primera)
export function lineaActual(lineas: LineaKaraoke[], segundo: number): number {
  let lo = 0, hi = lineas.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineas[mid].t <= segundo) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

const cache = new Map<string, Promise<TiemposKaraoke | null>>();
export function fetchTiempos(titulo: string): Promise<TiemposKaraoke | null> {
  const clave = claveKaraoke(titulo);
  if (!clave) return Promise.resolve(null);
  if (!cache.has(clave)) {
    cache.set(clave, fetch(`/api/common?action=karaoke&clave=${encodeURIComponent(clave)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => (d && Array.isArray(d.lineas) && d.lineas.length ? d as TiemposKaraoke : null))
      .catch(() => null));
  }
  return cache.get(clave)!;
}

// El reproductor avisa cada medio segundo en qué segundo va la canción que suena
export const EVENTO_TIEMPO = 'dmg:tiempo-cancion';
export interface DetalleTiempo { id: string; nombre: string; segundo: number; sonando: boolean }
