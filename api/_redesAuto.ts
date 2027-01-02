import { dbActiva, dbApartarDoc, dbGuardarDoc, dbLeerDoc, dbLeerLanzamientos, dbLeerLetras, dbListarDocs } from './_db.js';
import { avisarAdmin } from './_avisos.js';
import { parseCatalogCSV } from './_catalogo.js';
import { VERSICULOS_PREDEFINIDOS } from './_municionFe.js';
import { citaNormal } from './_citas.js';
import { consultarPost, ErrorRedes, estadoCuenta, hayClave, NOMBRE_RED, publicarEnRedes, REDES, redesConectadas, type Red, type Resultados } from './_buffer.js';

// ── Publicacion automatica en Instagram, Facebook y TikTok ──
// Sale por Buffer (api/_buffer.ts). Los dos artistas salen en la misma cuenta. Cada estreno se publica una vez; los dias sin estreno
// sale un dia una cancion del catalogo (se turnan los artistas) y al siguiente un versiculo de Munición de Fe.
// Antes de publicar se aparta la clave en la base de datos: si el cron corre dos veces o la funcion
// se corta a medias, no se repite. Sin base de datos no se publica nada, por lo mismo.
const BASE = 'https://www.diosmasgym.com';
const CONFIG = 'redes/config';
const PREFIJO = 'redes/pub/';
// Igual que el asistente del panel: lo anterior a la migracion a TooLost ya no esta en las plataformas
const MIGRACION_INICIO = '2026-10-13';
const DIAS_ESTRENO = 3; // un estreno que aparece tarde en YouTube todavia cuenta
const DIA_MS = 86400000;

type Artista = 'diosmasgym' | 'juan614';
interface Config { activo: boolean; desde: string }
interface Propuesta { clave: string; tipo: 'estreno' | 'dia' | 'versiculo'; id: string; titulo: string; artista: string; caption: string; album?: boolean; imagen: string }
export interface Publicacion extends Propuesta { dia: string; en: number; estado: 'publicando' | 'listo' | 'parcial' | 'fallo'; resultados: Resultados }

// Chihuahua: UTC-6 todo el año
export const diaLocal = (ms = Date.now()): string => new Date(ms - 6 * 3600000).toISOString().slice(0, 10);
const artistaDe = (artista: string): Artista => (/juan/i.test(artista) ? 'juan614' : 'diosmasgym');
const nombreDe = (quien: Artista): string => (quien === 'juan614' ? 'Juan 614' : 'Diosmasgym');
const llano = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/^album:\s*/, '').replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const videoDe = (url: string): string => url.match(/(?:v=|youtu\.be\/|\/link\/)([\w-]{11})(?![\w-])/)?.[1] || '';

// Los titulos de YouTube traen emojis y el "?" final convertido en "_"
export function limpiarTitulo(s: string): string {
  const t = s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
  return /^¿[^?]*_$/.test(t) ? `${t.slice(0, -1)}?` : t;
}

const numeroDia = (dia: string): number => Math.round(Date.parse(dia) / DIA_MS);
// Un dia cancion y otro versiculo: cada uno lleva su propia cuenta
export const tocaVersiculo = (dia: string): boolean => numeroDia(dia) % 2 === 1;
const vuelta = (dia: string): number => Math.floor(numeroDia(dia) / 2);

// Diseños del panel (api/_postEstilos.ts) por turnos: portada, Studio PRO y SmartLink. Studio PRO cambia de look
// cada vez; el brinco de cada vuelta evita que a cada artista le toquen siempre los mismos
const LOOKS = ['gold', 'crimson', 'cyber', 'platinum', 'toxic', 'limpio'];
export function estiloDelDia(dia: string, extra = 0): string {
  const n = vuelta(dia) + extra;
  const k = Math.floor(n / 3);
  return ['oro', LOOKS[(k + Math.floor(k / LOOKS.length)) % LOOKS.length], 'smartlink'][n % 3];
}
const urlImagen = (k: string, titulo: string, artista: string, portada: string, estilo: string): string =>
  `${BASE}/api/og-image?${new URLSearchParams({ type: 'post', estilo, k, title: titulo, artist: artista, cover: portada })}`;

// ── Mensaje sacado de la letra ──
export function limpiarLetra(s: string): string {
  return s.replace(/\r\n?/g, '\n').replace(/<br\s*\/?>\n?|<\/(p|div)>\n?/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&')
    .split('\n').map(r => r.trim()).filter(r => !/^\[[^\]]*\]$/.test(r)).join('\n') // sin marcas como [Coro]
    .replace(/\n{3,}/g, '\n\n').trim();
}

// Por titulo: muchas letras de Juan 614 estan guardadas a nombre de Diosmasgym. Si hay varias, la del mismo artista
export function buscarLetra(p: { titulo: string; artista: string }, letras: any[]): any {
  const k = llano(p.titulo);
  const suyas = k ? letras.filter(l => llano(limpiarTitulo(String(l?.title || ''))) === k) : [];
  return suyas.find(l => nombreDe(artistaDe(String(l.artist || ''))) === p.artista) || suyas[0];
}

interface Mensaje { mensaje: string; verso: string }

const INSTRUCCIONES = (p: Propuesta, letra: string) => `Escribe el texto de una publicación de Facebook e Instagram para la canción "${p.titulo}" de ${p.artista}, música cristiana en español de México.

Devuelve:
- "mensaje": un resumen de la canción en 2 o 3 frases cortas, máximo 280 caracteres en total. La primera frase retrata la situación de la que habla la letra, para que quien la lea diga "así estoy yo". La segunda dice qué responde la canción, con la fe que trae la letra. Usa imágenes y palabras de la propia letra. Habla de tú, como platicando con un amigo. No inventes nada que no esté en la letra.
- "verso": el renglón más fuerte de la letra, copiado completo e igual, de 20 a 120 caracteres.

Ejemplo del tono que se busca, de otra canción: "Le cuentas todo a todos, menos a Dios. Esta es para cuando el alma ya no puede más y te acuerdas de que Él escucha a cualquier hora, sin juzgarte y gratis."

No uses frases de folleto como "te ayuda a", "es una forma de", "te invita a", "en el día a día", "conexión" o "valorar". No repitas el título ni el nombre del artista. No pidas escuchar ni compartir. Sin hashtags, sin enlaces, sin comillas y sin emojis.

LETRA:
${letra.slice(0, 6000)}`;

const soloLetras = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();

// El verso se usa solo si de verdad esta en la letra. null si el mensaje no sirve
export function revisarMensaje(m: any, letra: string): Mensaje | null {
  const mensaje = String(m?.mensaje || '').replace(/[*_#]+/g, '').replace(/\s+/g, ' ').trim();
  if (mensaje.length < 40 || mensaje.length > 450 || /https?:|www\./i.test(mensaje)) return null;
  const verso = String(m?.verso || '').replace(/\s+/g, ' ').replace(/^["“”'\s]+|["“”'\s,;]+$/g, '');
  // Se toma el renglon completo de la letra: la IA a veces corta el final o cambia un signo
  const renglon = soloLetras(verso).length >= 12 && letra.split('\n').find(r => soloLetras(r).includes(soloLetras(verso)));
  return { mensaje, verso: renglon && renglon.length <= 160 ? renglon.replace(/^["“”'\s]+|["“”'\s,;]+$/g, '') : '' };
}

async function pedirMensaje(p: Propuesta, letra: string): Promise<Mensaje | null> {
  const clave = (process.env.GEMINI_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  if (!clave) return null;
  for (const modelo of ['gemini-2.5-flash', 'gemini-3.5-flash-lite']) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave }, signal: AbortSignal.timeout(40000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: INSTRUCCIONES(p, letra) }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: { type: 'OBJECT', properties: { mensaje: { type: 'STRING' }, verso: { type: 'STRING' } }, required: ['mensaje', 'verso'] },
          },
        }),
      });
      const j: any = await r.json();
      if (!r.ok) throw new Error(j?.error?.message || `respondio ${r.status}`);
      const m = revisarMensaje(JSON.parse((j.candidates?.[0]?.content?.parts || []).map((x: any) => x.text || '').join('')), letra);
      if (m) return m;
    } catch (e: any) { console.warn('[redes] mensaje', modelo, e?.message); }
  }
  return null;
}

// El mensaje se guarda: lo que se ve en la vista previa es lo que se publica.
// Sin letra, o si la IA falla, sale el texto de siempre
export async function conMensaje(p: Propuesta): Promise<Propuesta> {
  if (p.album) return p;
  try {
    // Primero el mensaje guardado: leer todas las letras (mas de 1 MB) solo hace falta la primera vez
    const doc = `redes/mensaje2/${artistaDe(p.artista)}/${llano(p.titulo)}`;
    let m = await dbLeerDoc<Mensaje>(doc);
    if (!m?.mensaje) {
      const letra = limpiarLetra(String(buscarLetra(p, await dbLeerLetras())?.content || ''));
      if (letra.length < 200) return p;
      m = await pedirMensaje(p, letra);
      if (!m) return p;
      await dbGuardarDoc(doc, m);
    }
    const [titular, ...resto] = p.caption.split('\n\n');
    return { ...p, caption: [titular, m.mensaje, ...(m.verso ? [`🎶 “${m.verso}”`] : []), ...resto].join('\n\n') };
  } catch (e: any) { console.warn('[redes] mensaje:', e?.message); return p; }
}

const TEXTOS_DIA = [
  (t: string, a: string) => `🎧 La canción de hoy: “${t}” de ${a}.`,
  (t: string, a: string) => `💪 Para entrenar con fe hoy: “${t}” de ${a}.`,
  (t: string, a: string) => `🙏 Dale play a “${t}” de ${a} y empieza el día con fe.`,
  (t: string, a: string) => `🔥 ¿Ya escuchaste “${t}” de ${a}?`,
];

function semilla(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
}

// Instagram acepta 5 etiquetas como maximo
const etiquetas = (quien: Artista, estreno: boolean): string =>
  [estreno ? '#estreno' : '#musica', '#musicacristiana #fe', quien === 'juan614' ? '#juan614 #corridoscristianos' : '#diosmasgym #gymmotivation'].join(' ');

function propuestaEstreno(l: any): Propuesta {
  const quien = artistaDe(String(l.Artista || ''));
  const artista = nombreDe(quien);
  const esAlbum = /^[áa]lbum:/i.test(String(l.name).trim());
  const titulo = limpiarTitulo(String(l.name).replace(/^[áa]lbum:\s*/i, ''));
  const id = videoDe(String(l.preSaveLink || '')) || videoDe(String(l.audioUrl || ''));
  const enlace = id ? `${BASE}/link/${id}` : /^https:\/\//.test(l.preSaveLink || '') ? String(l.preSaveLink) : BASE;
  return {
    clave: `${PREFIJO}e/${quien}/${llano(titulo) || id}`, tipo: 'estreno', id, titulo, artista, album: esAlbum || undefined,
    caption: `🔥 ¡Ya salió! ${esAlbum ? `El nuevo álbum “${titulo}”` : `“${titulo}”`} de ${artista}.\n\nEscúchal${esAlbum ? 'o' : 'a'} aquí:\n👉 ${enlace}\n\n${etiquetas(quien, true)}`,
    imagen: urlImagen(esAlbum ? 'Álbum nuevo' : 'Estreno', titulo, artista, String(l.coverImageUrl || ''), estiloDelDia(String(l.releaseDate), semilla(titulo) % 3)),
  };
}

// Estrenos de los ultimos dias que aun no se publican, del mas viejo al mas nuevo
export function estrenosPendientes(lanzamientos: any[], historial: Publicacion[], hoy: string, desde: string): Propuesta[] {
  const minimo = new Date(Date.parse(hoy) - (DIAS_ESTRENO - 1) * DIA_MS).toISOString().slice(0, 10);
  const hechos = new Set(historial.filter(h => h.tipo === 'estreno').map(h => h.clave));
  const vistos = new Set<string>();
  return lanzamientos
    .filter(l => l?.name && l.releaseDate <= hoy && l.releaseDate >= minimo && l.releaseDate >= desde)
    .sort((a, b) => String(a.releaseDate).localeCompare(String(b.releaseDate)))
    .map(propuestaEstreno)
    .filter(p => !hechos.has(p.clave) && !vistos.has(p.clave) && !!vistos.add(p.clave));
}

// Cancion del dia: fija por fecha y artista. Primero las que nunca han salido; cuando se acaban,
// las que llevan mas tiempo sin salir.
export function cancionDelDia(quien: Artista, catalogo: any[], historial: Publicacion[], usadas: string[], dia: string): Propuesta | null {
  const ultima = new Map<string, number>();
  for (const h of historial) if (h.artista === nombreDe(quien)) ultima.set(llano(h.titulo), Math.max(h.en, ultima.get(llano(h.titulo)) || 0));
  const aMano = new Set(usadas);
  const canciones = new Map<string, any>();
  for (const c of catalogo) {
    const id = videoDe(String(c.url || ''));
    const titulo = limpiarTitulo(String(c.name || ''));
    const dia10 = String(c.date || '').slice(0, 10);
    if (id && titulo && dia10 >= MIGRACION_INICIO && dia10 <= dia && artistaDe(String(c.artist || '')) === quien) {
      const k = llano(titulo);
      if (!canciones.has(k)) canciones.set(k, { id, titulo, portada: c.cover, en: ultima.get(k) || (aMano.has(id) ? 1 : 0) });
    }
  }
  const lista = [...canciones.values()].sort((a, b) => a.en - b.en || (a.id < b.id ? -1 : 1));
  if (!lista.length) return null;
  const nuevas = lista.filter(c => !c.en);
  const opciones = nuevas.length ? nuevas : lista.slice(0, Math.max(1, Math.floor(lista.length / 3)));
  const n = semilla(`${dia}|${quien}`);
  const c = opciones[n % opciones.length];
  const artista = nombreDe(quien);
  return {
    clave: `${PREFIJO}d/${dia}`, tipo: 'dia', id: c.id, titulo: c.titulo, artista,
    caption: `${TEXTOS_DIA[(n >>> 8) % TEXTOS_DIA.length](c.titulo, artista)}\n\nEscúchala aquí:\n👉 ${BASE}/link/${c.id}\n\n${etiquetas(quien, false)}`,
    imagen: urlImagen('Escúchala hoy', c.titulo, artista, String(c.portada || ''), estiloDelDia(dia)),
  };
}

// ── Versiculo del dia ──
const FONDOS = ['diosmasgym', 'sangre', 'juan614', 'abismo', 'dual', 'oro_imperial', 'bosque', 'neon_cyber', 'metal'];
const TEXTOS_VERSICULO = [
  'Guárdalo para cuando te falten fuerzas.',
  'Mándaselo a quien lo necesite hoy.',
  'Léelo otra vez, despacio, antes de empezar tu día.',
  'Escribe “Amén” si lo crees.',
];
// Se recorren todos antes de repetir alguno
export function versiculoDelDia(dia: string): Propuesta {
  const n = vuelta(dia);
  const v = VERSICULOS_PREDEFINIDOS[(n * 7) % VERSICULOS_PREDEFINIDOS.length];
  const cita = citaNormal(v.cita);
  return {
    clave: `${PREFIJO}d/${dia}`, tipo: 'versiculo', id: `v-${llano(cita)}`, titulo: cita, artista: 'Munición de Fe',
    caption: `📖 “${v.versiculo}”\n${cita}\n\n🙏 ${TEXTOS_VERSICULO[n % TEXTOS_VERSICULO.length]}\n\n👉 ${BASE}\n\n#versiculodeldia #palabradedios #fe #diosmasgym #juan614`,
    imagen: `${BASE}/api/og-image?${new URLSearchParams({ type: 'versiculo', fondo: FONDOS[n % FONDOS.length], cita: v.cita, texto: v.versiculo })}`,
  };
}

// Se turnan en cada dia de cancion
export const artistaDelDia = (dia: string): Artista => (vuelta(dia) % 2 ? 'juan614' : 'diosmasgym');

const leerConfig = async (): Promise<Config> => ({ activo: false, desde: '', ...((await dbLeerDoc<Config>(CONFIG)) || {}) });
const leerHistorial = (): Promise<Publicacion[]> => dbListarDocs<Publicacion>(PREFIJO);
const leerUsadas = async (): Promise<string[]> => {
  const e = await dbLeerDoc<any>('state/daily-post.json');
  return Array.isArray(e?.promoted) ? e.promoted : [];
};
// El firewall de Vercel a veces responde 403 a una peticion suelta: se intenta 3 veces
async function pedirAlSitio(url: string, sirve: (r: Response) => boolean): Promise<Response | null> {
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise(r => setTimeout(r, i * 5000));
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (sirve(r)) return r;
      console.warn('[redes] el sitio respondio', r.status, url.slice(0, 80));
    } catch (e: any) { console.warn('[redes]', e?.message); }
  }
  return null;
}

async function leerCatalogo(quien: Artista): Promise<any[]> {
  const r = await pedirAlSitio(`${BASE}/api/music?artist=${quien}`, x => x.ok);
  if (!r) throw new Error('No se pudo leer el catálogo');
  return parseCatalogCSV(await r.text());
}

// Si al artista del dia no le quedan canciones se usa el otro
async function elegirDelDia(historial: Publicacion[], dia: string): Promise<Propuesta | null> {
  if (tocaVersiculo(dia)) return versiculoDelDia(dia);
  const usadas = await leerUsadas();
  const primero = artistaDelDia(dia);
  for (const quien of [primero, primero === 'juan614' ? 'diosmasgym' : 'juan614'] as Artista[]) {
    const p = cancionDelDia(quien, await leerCatalogo(quien), historial, usadas, dia);
    if (p) return conMensaje(p);
  }
  return null;
}

async function enviar(p: Propuesta, targets: Red[]): Promise<Resultados> {
  const fallo = (error: string): Resultados => Object.fromEntries(targets.map(t => [t, { ok: false, error }]));
  try {
    // Si falla, og-image manda al icono del sitio (PNG): eso no se publica
    const r = await pedirAlSitio(p.imagen, x => x.ok && (x.headers.get('content-type') || '').includes('jpeg'));
    if (!r) return fallo('No se pudo crear la imagen');
    return await publicarEnRedes({ jpg: Buffer.from(await r.arrayBuffer()), caption: p.caption, titulo: `${p.titulo} - ${p.artista}`, targets });
  } catch (e: any) {
    return fallo(e?.message || 'Error');
  }
}

// Cuentan las redes donde se intento: si solo hay una conectada, con esa queda lista
const estadoDe = (r: Resultados): Publicacion['estado'] => {
  const todas = Object.values(r);
  const buenas = todas.filter(x => x.ok).length;
  return !buenas ? 'fallo' : buenas === todas.length ? 'listo' : 'parcial';
};

// Buffer a veces confirma despues: se vuelve a preguntar por lo que quedo pendiente. Devuelve lo que fallo
async function revisarPendientes(historial: Publicacion[]): Promise<string[]> {
  const fallas: string[] = [];
  await Promise.all(historial.filter(h => h.en > Date.now() - 3 * DIA_MS && h.estado !== 'publicando').map(async h => {
    let cambio = false;
    for (const t of REDES) {
      const antes = h.resultados[t];
      const ahora = antes?.ok && antes.pendiente && antes.id ? await consultarPost(antes.id) : null;
      if (!ahora || (ahora.ok && ahora.pendiente)) continue;
      h.resultados[t] = ahora;
      cambio = true;
      if (!ahora.ok) fallas.push(`“${h.titulo}” en ${NOMBRE_RED[t]}: ${ahora.error}`);
    }
    if (cambio) { h.estado = estadoDe(h.resultados); await dbGuardarDoc(h.clave, h); }
  }));
  return fallas;
}

// null si otra corrida ya la habia apartado
async function publicar(p: Propuesta, targets: Red[]): Promise<Publicacion | null> {
  const pub: Publicacion = { ...p, dia: diaLocal(), en: Date.now(), estado: 'publicando', resultados: {} };
  if (!(await dbApartarDoc(p.clave, pub))) return null;
  pub.resultados = await enviar(p, targets);
  pub.estado = estadoDe(pub.resultados);
  await dbGuardarDoc(p.clave, pub);
  return pub;
}

export async function correrRedesAuto({ conCancionDelDia }: { conCancionDelDia: boolean }): Promise<any> {
  if (!dbActiva()) return { activo: false };
  const config = await leerConfig();
  if (!config.activo || !(await hayClave())) return { activo: config.activo, vinculada: false };
  const hoy = diaLocal();
  const [historial, lanzamientos] = await Promise.all([leerHistorial(), dbLeerLanzamientos()]);
  const hechas: Publicacion[] = [];
  let targets: Red[] = [];
  try {
    targets = await redesConectadas();
    if (!targets.length) throw new Error('No hay ninguna red elegida para publicar');
  } catch (e: any) {
    await avisarAdmin('⚠️ No se publicó en redes', e?.message || 'Buffer no respondió', '/admin/redes');
    return { activo: true, publicadas: [], errores: [e?.message] };
  }
  const errores = await revisarPendientes(historial);

  for (const p of estrenosPendientes(lanzamientos, historial, hoy, config.desde)) {
    const pub = await publicar(await conMensaje(p), targets);
    if (pub) hechas.push(pub);
  }

  if (conCancionDelDia) {
    try {
      // Se vuelve a leer: otra corrida pudo apartar un estreno de hoy mientras tanto
      const actual = await leerHistorial();
      const p = actual.some(h => h.dia === hoy) ? null : await elegirDelDia(actual, hoy);
      const pub = p && await publicar(p, targets);
      if (pub) hechas.push(pub);
    } catch (e: any) { errores.push(`Publicación del día: ${e?.message}`); }
  }

  for (const h of hechas) {
    for (const t of targets) {
      if (!h.resultados[t]?.ok) errores.push(`“${h.titulo}” en ${NOMBRE_RED[t]}: ${h.resultados[t]?.error}`);
    }
  }
  if (errores.length) await avisarAdmin('⚠️ No se publicó en redes', errores.join('\n'), '/admin/redes');
  return { activo: true, publicadas: hechas.map(h => `${h.artista}: ${h.titulo} (${h.estado})`), errores };
}

// ── Panel ──
export async function estadoPanel(): Promise<any> {
  const [config, historial, cuenta] = await Promise.all([leerConfig(), leerHistorial(), estadoCuenta()]);
  if (cuenta.connected) await revisarPendientes(historial);
  return { activo: config.activo, cuenta, historial: historial.sort((a, b) => b.en - a.en).slice(0, 30) };
}

// Va aparte porque lee el catalogo: si tarda o falla, el panel se ve igual
export async function proximaDelDia(): Promise<Propuesta | null> {
  const historial = await leerHistorial();
  const hoy = diaLocal();
  return elegirDelDia(historial, historial.some(h => h.dia === hoy) ? diaLocal(Date.now() + DIA_MS) : hoy);
}

export async function cambiarActivo(activo: boolean): Promise<void> {
  if (activo && !(await redesConectadas()).length) throw new ErrorRedes('Primero conecta tus redes');
  const antes = await leerConfig();
  // Al encender, los estrenos anteriores a hoy no se publican
  await dbGuardarDoc(CONFIG, { activo, desde: activo && !antes.activo ? diaLocal() : antes.desde });
}

// Publica ya lo que se ve en la vista previa
export async function publicarAhora(id: string): Promise<Publicacion> {
  const targets = await redesConectadas();
  if (!targets.length) throw new ErrorRedes('Primero conecta tus redes');
  const p = await proximaDelDia();
  if (!p || p.id !== id) throw new ErrorRedes('La publicación cambió: recarga la página');
  const pub = await publicar(p, targets);
  if (!pub) throw new ErrorRedes('Esa publicación ya se hizo');
  return pub;
}

// Vuelve a mandar solo a las redes que fallaron
export async function reintentar(clave: string): Promise<Publicacion> {
  const pub = clave.startsWith(PREFIJO) ? await dbLeerDoc<Publicacion>(clave) : null;
  if (!pub) throw new ErrorRedes('No se encontró esa publicación');
  if (pub.estado === 'publicando') throw new ErrorRedes('Se está publicando o se cortó a medias: revisa tus redes antes de repetirla');
  const faltan = REDES.filter(t => pub.resultados[t] && !pub.resultados[t]!.ok);
  if (!faltan.length) throw new ErrorRedes('Esa publicación ya salió');
  await dbGuardarDoc(clave, { ...pub, estado: 'publicando' });
  pub.resultados = { ...pub.resultados, ...(await enviar(pub, faltan)) };
  pub.estado = estadoDe(pub.resultados);
  await dbGuardarDoc(clave, pub);
  return pub;
}

// Como se veria la publicacion de otro dia. No se publica ni se aparta
export async function muestra(dias: number): Promise<Propuesta | null> {
  return elegirDelDia(await leerHistorial(), diaLocal(Date.now() + Math.min(Math.max(1, dias), 30) * DIA_MS));
}
