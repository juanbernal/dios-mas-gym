// Biblia en español (Reina Valera 1909, dominio público) desde getBible.
// bible-api.deno.dev (la API anterior) ya no existe, por eso se cambió.
const BASE = 'https://api.getbible.net/v2/valera';

// Número de libro (1-66) de cada libro de la Biblia
export const BOOK_NR: Record<string, number> = {
  genesis: 1, exodo: 2, levitico: 3, numeros: 4, deuteronomio: 5, josue: 6, jueces: 7,
  rut: 8, '1-samuel': 9, '2-samuel': 10, '1-reyes': 11, '2-reyes': 12, '1-cronicas': 13,
  '2-cronicas': 14, esdras: 15, nehemias: 16, ester: 17, job: 18, salmos: 19,
  proverbios: 20, eclesiastes: 21, cantares: 22, isaias: 23, jeremias: 24,
  lamentaciones: 25, ezequiel: 26, daniel: 27, oseas: 28, joel: 29, amos: 30, abdias: 31,
  jonas: 32, miqueas: 33, nahum: 34, habacuc: 35, sofonias: 36, hageo: 37, zacarias: 38,
  malaquias: 39, mateo: 40, marcos: 41, lucas: 42, juan: 43, hechos: 44, romanos: 45,
  '1-corintios': 46, '2-corintios': 47, galatas: 48, efesios: 49, filipenses: 50,
  colosenses: 51, '1-tesalonicenses': 52, '2-tesalonicenses': 53, '1-timoteo': 54,
  '2-timoteo': 55, tito: 56, filemon: 57, hebreos: 58, santiago: 59, '1-pedro': 60,
  '2-pedro': 61, '1-juan': 62, '2-juan': 63, '3-juan': 64, judas: 65, apocalipsis: 66,
};

const BOOK_ALIASES: Record<string, string> = {
  salmo: 'salmos', proverbio: 'proverbios', 'cantar-de-los-cantares': 'cantares',
};

// "1 Corintios", "Josué", "salmo" -> número de libro (o undefined si no existe)
export function bookNumber(name: string): number | undefined {
  const key = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, '-');
  return BOOK_NR[BOOK_ALIASES[key] || key];
}

// Nombre bonito de cada libro, en el mismo orden que BOOK_NR (1-66)
const BOOK_LABELS = [
  'Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio', 'Josué', 'Jueces', 'Rut', '1 Samuel', '2 Samuel',
  '1 Reyes', '2 Reyes', '1 Crónicas', '2 Crónicas', 'Esdras', 'Nehemías', 'Ester', 'Job', 'Salmo', 'Proverbios',
  'Eclesiastés', 'Cantares', 'Isaías', 'Jeremías', 'Lamentaciones', 'Ezequiel', 'Daniel', 'Oseas', 'Joel', 'Amós',
  'Abdías', 'Jonás', 'Miqueas', 'Nahúm', 'Habacuc', 'Sofonías', 'Hageo', 'Zacarías', 'Malaquías', 'Mateo',
  'Marcos', 'Lucas', 'Juan', 'Hechos', 'Romanos', '1 Corintios', '2 Corintios', 'Gálatas', 'Efesios', 'Filipenses',
  'Colosenses', '1 Tesalonicenses', '2 Tesalonicenses', '1 Timoteo', '2 Timoteo', 'Tito', 'Filemón', 'Hebreos',
  'Santiago', '1 Pedro', '2 Pedro', '1 Juan', '2 Juan', '3 Juan', 'Judas', 'Apocalipsis',
];

export interface BibleVerse {
  number: number;
  text: string;
  raw: string; // con su puntuación final original, para unir versículos seguidos
}

// La RV 1909 usa "é", "á", "ó" sueltas donde hoy va sin acento, a veces empieza en mayúsculas, y muchos versículos terminan en , o ;
function tidy(text: string): string {
  return modernE(text).replace(/[,;:]$/, '.');
}

function modernE(text: string): string {
  return text.trim()
    .replace(/(^|\s)([éáóú])(?=\s)/g, (_m, s, v) => s + ({ é: 'e', á: 'a', ó: 'o', ú: 'u' } as Record<string, string>)[v])
    .replace(/^([A-ZÁÉÍÓÚÑ])([A-ZÁÉÍÓÚÑ]+)(?=[\s,])/, (_m, a, b) => a + b.toLowerCase());
}

const chapterCache = new Map<string, Promise<BibleVerse[]>>();

export function fetchChapter(bookNr: number, chapter: number): Promise<BibleVerse[]> {
  const key = `${bookNr}:${chapter}`;
  const cached = chapterCache.get(key);
  if (cached) return cached;

  const request = (async () => {
    const res = await fetch(`${BASE}/${bookNr}/${chapter}.json`);
    if (!res.ok) throw new Error(`getBible ${res.status}`);
    const data = await res.json();
    const verses = Array.isArray(data?.verses) ? data.verses : [];
    return verses
      .map((v: any) => ({ number: Number(v.verse), text: tidy(String(v.text || '')), raw: modernE(String(v.text || '')) }))
      .filter((v: BibleVerse) => v.number > 0 && v.text);
  })();

  // Si falla no dejamos la promesa rota en caché
  request.catch(() => chapterCache.delete(key));
  chapterCache.set(key, request);
  return request;
}

export async function fetchVerse(bookNr: number, chapter: number, verse: number): Promise<string | null> {
  const verses = await fetchChapter(bookNr, chapter);
  return verses.find(v => v.number === verse)?.text ?? null;
}

// "Juan 3:16", "salmo 23:1-3" o "1 corintios 9.27" -> texto y cita bien escrita.
// Lanza un Error con un mensaje para mostrar si la cita no se entiende o no existe.
export async function fetchPassage(ref: string): Promise<{ text: string; ref: string }> {
  const m = ref.trim().match(/^((?:[123]\s*)?[^\d:.]+?)\s*(\d+)\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if (!m) throw new Error('Escribe la cita así: Juan 3:16 o Salmos 23:1-3');
  const bookNr = bookNumber(m[1].replace(/^([123])\s*/, '$1 '));
  if (!bookNr) throw new Error(`No reconozco el libro "${m[1].trim()}"`);
  const chapter = Number(m[2]);
  const from = Number(m[3]);
  const to = m[4] ? Number(m[4]) : from;
  if (to < from) throw new Error('El segundo versículo debe ser mayor que el primero');
  let verses: BibleVerse[];
  try {
    verses = await fetchChapter(bookNr, chapter);
  } catch {
    throw new Error('No se pudo abrir ese capítulo. Revisa la cita o tu conexión; también puedes escribir el texto a mano.');
  }
  const found = verses.filter(v => v.number >= from && v.number <= to);
  if (found.length === 0) throw new Error(`Ese capítulo no tiene versículo ${from}`);
  const last = found[found.length - 1];
  return {
    text: [...found.slice(0, -1).map(v => v.raw), last.text].join(' '),
    ref: `${BOOK_LABELS[bookNr - 1]} ${chapter}:${from}${last.number > from ? `-${last.number}` : ''}`,
  };
}
