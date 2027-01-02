import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import crypto from 'crypto';
import { requestHasAdminSession, verifyGoogleIdToken, startAdminSession, endAdminSession, googleClientId, PASSWORD_SESSION, adminSessionWho } from './_adminSession.js';
import { get as blobGet, put as blobPut, list as blobList, del as blobDel } from '@vercel/blob';
import { waitUntil } from '@vercel/functions';
import { avisarAdmin } from './_avisos.js';
import { desvincular, elegirCuenta, ErrorRedes, estadoCuenta, guardarClave, hayClave, publicarEnRedes, type Red, type Resultados } from './_buffer.js';
import { cambiarActivo, estadoPanel, muestra, proximaDelDia, publicarAhora, reintentar } from './_redesAuto.js';
import { describirCambio, registrarAlResponder } from './_registro.js';
import {
  dbActiva, dbLeerDoc, dbGuardarDoc, dbEstado,
  dbContarOraciones, dbLeerOraciones, dbAgregarOraciones, dbOrar, dbAprobarOracion, dbBorrarOracion,
  dbLeerLanzamientos, dbGuardarLanzamiento, dbBorrarLanzamiento, dbImportarLanzamientosSiFalta, limpiarLanzamiento,
  dbLeerLetras, dbGuardarLetra, dbBorrarLetra, dbImportarLetrasSiFalta,
  dbLeerTestimonios, dbAgregarTestimonio, dbAprobarTestimonio, dbBorrarTestimonio, dbImportarTestimoniosSiFalta,
  dbLeerCambios, type LanzamientoFila,
} from './_db.js';
import {
  anotarLanzamientoPendiente, borrarLanzamientoPendiente, conLanzamientosPendientes, esIdPendiente, subirLanzamientosPendientes,
} from './_lanzamientosPendientes.js';

// ── In-memory rate limiter (per IP, resets per serverless instance lifecycle) ──
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 60;       // max requests
const RATE_LIMIT_WINDOW = 60000; // per 60 seconds

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true; // OK
  }
  entry.count++;
  if (entry.count > RATE_LIMIT_MAX) return false; // blocked
  return true; // OK
}

// Límite estricto para envíos de testimonios: 3 por hora por IP
const testimonioMap = new Map<string, { count: number; resetAt: number }>();
function checkTestimonioLimit(ip: string): boolean {
  const now = Date.now();
  const e = testimonioMap.get(ip);
  if (!e || now > e.resetAt) {
    testimonioMap.set(ip, { count: 1, resetAt: now + 3600000 });
    return true;
  }
  e.count++;
  return e.count <= 3;
}

// Limite de intentos fallidos de login del panel (por instancia; frena la fuerza bruta basica)
const loginFailMap = new Map<string, { count: number; resetAt: number }>();
const LOGIN_MAX_FAILS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function loginBlocked(ip: string): boolean {
  const e = loginFailMap.get(ip);
  if (!e) return false;
  if (Date.now() > e.resetAt) { loginFailMap.delete(ip); return false; }
  return e.count >= LOGIN_MAX_FAILS;
}

function registerLoginFail(ip: string): void {
  const now = Date.now();
  const e = loginFailMap.get(ip);
  if (!e || now > e.resetAt) loginFailMap.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  else e.count++;
}

function getClientIp(req: any): string {
  return (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    || req.headers?.['x-real-ip'] as string
    || req.socket?.remoteAddress
    || 'unknown';
}

// ── Muro de oracion ──
// Se guarda como JSON en Vercel Blob (la hoja de Google guarda una fila por "Artista" y las
// peticiones se pisarian). Las peticiones llegan pendientes y el admin las aprueba.
// Los "Estoy orando" se juntan en memoria y se guardan como mucho cada 2 min (el plan
// gratis de Blob limita las escrituras).
interface Oracion { id: string; name: string; text: string; createdAt: number; status: 'pendiente' | 'aprobada'; count: number }
let oracionesCache: { list: Oracion[]; at: number } | null = null;
const oracionDeltas = new Map<string, number>();
let oracionLastFlush = 0;
const oracionPostMap = new Map<string, { count: number; resetAt: number }>();
const oracionPrayMap = new Map<string, { count: number; resetAt: number }>();

function rateLimit(map: Map<string, { count: number; resetAt: number }>, ip: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const e = map.get(ip);
  if (!e || now > e.resetAt) { map.set(ip, { count: 1, resetAt: now + windowMs }); return true; }
  e.count++;
  return e.count <= max;
}

// Con Neon: la primera vez se copian a la tabla las peticiones que habia en Blob
let oracionesImportadas = false;
async function importarOracionesDeBlob(): Promise<void> {
  if (oracionesImportadas) return;
  // Una marca evita volver a copiarlas si despues el admin las borra todas
  if (!(await dbLeerDoc('migrado/oraciones'))) {
    if ((await dbContarOraciones()) === 0) {
      const snap = await readBlobSnapshotRaw('oraciones');
      let viejas: Oracion[] = [];
      try { viejas = snap ? JSON.parse(snap.body) : []; } catch { viejas = []; }
      if (Array.isArray(viejas) && viejas.length) await dbAgregarOraciones(viejas);
    }
    await dbGuardarDoc('migrado/oraciones', { en: Date.now() });
  }
  oracionesImportadas = true;
}

// ── Peticiones guardadas en Blob mientras la base no responde ──
// Si Neon falla (p. ej. se agoto el limite gratis), la peticion nueva se guarda en Blob y,
// cuando la base vuelve, se copia a la tabla y la lista de Blob se vacia.
const ORACIONES_PENDIENTES = 'oraciones-pendientes';
const REVISAR_PENDIENTES_MS = 10 * 60 * 1000;
let pendientesRevisadas = 0;
let hayPendientes = false;

async function leerOracionesPendientes(): Promise<Oracion[]> {
  const snap = await readBlobSnapshotRaw(ORACIONES_PENDIENTES);
  try { const l = snap ? JSON.parse(snap.body) : []; return Array.isArray(l) ? l : []; } catch { return []; }
}

async function guardarOracionPendiente(item: Oracion): Promise<void> {
  const lista = await leerOracionesPendientes();
  await writeBlobSnapshot(ORACIONES_PENDIENTES, { savedAt: Date.now(), body: JSON.stringify([item, ...lista].slice(0, 500)) });
  hayPendientes = true;
}

// Se revisa a lo mas cada 10 minutos por instancia (cada lectura de Blob cuenta en el plan gratis)
async function pasarOracionesPendientes(): Promise<void> {
  if (!hayPendientes && Date.now() - pendientesRevisadas < REVISAR_PENDIENTES_MS) return;
  pendientesRevisadas = Date.now();
  const lista = await leerOracionesPendientes();
  hayPendientes = false;
  if (!lista.length) return;
  await dbAgregarOraciones(lista);
  // Si mientras tanto llego otra, se conserva para la siguiente vuelta
  const resto = (await leerOracionesPendientes()).filter(o => !lista.some(x => x.id === o.id));
  await writeBlobSnapshot(ORACIONES_PENDIENTES, { savedAt: Date.now(), body: JSON.stringify(resto) });
  if (resto.length) hayPendientes = true;
  console.log(`[db] ${lista.length} peticion(es) de oracion copiadas a la base`);
}

async function readOraciones(fresh = false): Promise<Oracion[]> {
  if (!fresh && oracionesCache && Date.now() - oracionesCache.at < 30000) return oracionesCache.list;
  if (dbActiva()) {
    try {
      await importarOracionesDeBlob();
      await pasarOracionesPendientes();
      const list = await dbLeerOraciones(300);
      oracionesCache = { list, at: Date.now() };
      return list;
    } catch (e: any) {
      // Si la base de datos falla se muestra lo ultimo que habia (memoria o Blob)
      console.error('[db] oraciones:', e?.message);
      if (oracionesCache) return oracionesCache.list;
      // Sin la base: la ultima copia de Blob mas las peticiones nuevas que esperan
      const snap = await readBlobSnapshot('oraciones');
      let viejas: Oracion[] = [];
      try { viejas = snap ? JSON.parse(snap.body) : []; } catch { viejas = []; }
      const pendientes = await leerOracionesPendientes();
      const list = [...pendientes, ...(Array.isArray(viejas) ? viejas : []).filter(o => !pendientes.some(p => p.id === o.id))];
      oracionesCache = { list, at: Date.now() };
      return list;
    }
  }
  const snap = await readBlobSnapshot('oraciones');
  let list: Oracion[] = [];
  try { list = snap ? JSON.parse(snap.body) : []; } catch { list = []; }
  if (!Array.isArray(list)) list = [];
  oracionesCache = { list, at: Date.now() };
  return list;
}

async function saveOraciones(list: Oracion[]): Promise<void> {
  // Solo las ultimas 300 para que el archivo no crezca sin limite
  const trimmed = list.slice(0, 300);
  await writeBlobSnapshot('oraciones', { savedAt: Date.now(), body: JSON.stringify(trimmed) });
  oracionesCache = { list: trimmed, at: Date.now() };
}

// Aplica los "Estoy orando" acumulados sobre la copia mas reciente y la guarda
async function flushOracionDeltas(force = false): Promise<void> {
  if (oracionDeltas.size === 0) return;
  if (!force && Date.now() - oracionLastFlush < 120000) return;
  oracionLastFlush = Date.now();
  const deltas = new Map(oracionDeltas);
  oracionDeltas.clear();
  const list = await readOraciones(true);
  for (const o of list) { const d = deltas.get(o.id); if (d) o.count = (o.count || 0) + d; }
  await saveOraciones(list);
}


// ── Rutinas Fe + Gym ──
// El admin las edita desde /admin/rutinas y se guardan completas como JSON en Vercel Blob.
// Si no hay nada guardado se responde data: null y la pagina usa la plantilla del codigo.
let rutinasCache: { data: any; at: number } | null = null;

async function readRutinas(fresh = false): Promise<any | null> {
  if (!fresh && rutinasCache && Date.now() - rutinasCache.at < 60000) return rutinasCache.data;
  const snap = await readBlobSnapshot('rutinas');
  let data: any = null;
  try { data = snap ? JSON.parse(snap.body) : null; } catch { data = null; }
  if (!data || !Array.isArray(data.partes) || !Array.isArray(data.rutinas)) data = null;
  rutinasCache = { data, at: Date.now() };
  return data;
}

// Limpia lo que manda el panel: solo campos conocidos, textos acotados y URLs http(s)
function sanitizeRutinas(input: any): { partes: any[]; rutinas: any[]; updatedAt: number; plantilla: number } | null {
  if (!input || !Array.isArray(input.partes) || !Array.isArray(input.rutinas)) return null;
  const str = (v: any, max: number) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);
  const num = (v: any, min: number, max: number, def: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
  const url = (v: any) => { const s = String(v ?? '').trim(); return /^https?:\/\/\S+$/i.test(s) && s.length <= 1000 ? s : undefined; };
  const id = (v: any) => String(v ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60);
  const opt = <T,>(o: T) => Object.fromEntries(Object.entries(o as any).filter(([, v]) => v !== undefined && v !== '' && v !== false)) as T;
  const niveles = ['Principiante', 'Intermedio', 'Avanzado'];

  const partes = input.partes.slice(0, 40).map((p: any) => opt({
    id: id(p?.id),
    nombre: str(p?.nombre, 40),
    icono: /^fa-[a-z0-9-]+$/.test(String(p?.icono)) ? String(p.icono) : 'fa-dumbbell',
    frase: str(p?.frase, 160),
    versiculo: { texto: str(p?.versiculo?.texto, 400), cita: str(p?.versiculo?.cita, 60) },
    imagen: url(p?.imagen),
    zonas: Array.isArray(p?.zonas) ? p.zonas.map((z: any) => String(z)).filter((z: string) => /^[a-z-]{2,20}$/.test(z)).slice(0, 20) : undefined,
  })).filter((p: any) => p.id && p.nombre);
  const parteIds = new Set(partes.map((p: any) => p.id));

  const seen = new Set<string>();
  const rutinas = input.rutinas.slice(0, 400).map((r: any) => opt({
    id: id(r?.id),
    parte: id(r?.parte),
    lugar: r?.lugar === 'gym' ? 'gym' : 'casa',
    nivel: niveles.includes(r?.nivel) ? r.nivel : 'Intermedio',
    titulo: str(r?.titulo, 80),
    minutos: num(r?.minutos, 1, 240, 30),
    objetivo: str(r?.objetivo, 30),
    descripcion: str(r?.descripcion, 600),
    imagen: url(r?.imagen),
    calentamiento: Array.isArray(r?.calentamiento) ? r.calentamiento.map((c: any) => str(c, 160)).filter(Boolean).slice(0, 12) : undefined,
    ejercicios: (Array.isArray(r?.ejercicios) ? r.ejercicios : []).slice(0, 30).map((e: any) => opt({
      nombre: str(e?.nombre, 100),
      series: num(e?.series, 1, 20, 3),
      reps: str(e?.reps, 30) || '10',
      descanso: num(e?.descanso, 0, 600, 60),
      tip: str(e?.tip, 400),
      musculo: str(e?.musculo, 40),
      imagen: url(e?.imagen),
      video: url(e?.video),
    })).filter((e: any) => e.nombre),
    destacada: r?.destacada === true,
    oculta: r?.oculta === true,
  })).filter((r: any) => {
    if (!r.id || !r.titulo || !parteIds.has(r.parte) || seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });
  if (partes.length === 0) return null;
  return { partes, rutinas, updatedAt: Date.now(), plantilla: num(input.plantilla, 1, 1000, 1) };
}

// El index.html trae contenido de relleno para la home (rastreable); los handlers SSR
// necesitan el <div id="root"></div> vacio para inyectar el contenido propio de cada pagina.
function stripHomeFallback(html: string): string {
  return html.replace(/<div id="root">\s*<!-- Contenido rastreable[\s\S]*?<\/main>\s*<\/div>/, '<div id="root"></div>');
}

let cachedIndexHtml = '';
// Ultima lista buena de testimonios (por instancia) para cuando Apps Script falla
let lastTestimonios: any[] | null = null;
let cachedIndexHtmlTime = 0;

async function getBaseIndexHtml(): Promise<string> {
  const now = Date.now();
  if (cachedIndexHtml && (now - cachedIndexHtmlTime) < 10 * 60 * 1000) {
    return cachedIndexHtml;
  }

  // Strategy 1: Read directly from the filesystem (fastest, no cold-start loop)
  const candidates = [
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'index.html'),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        let html = fs.readFileSync(candidate, 'utf-8');
        if (html && html.includes('<div id="root">')) {
          html = stripHomeFallback(html);
          cachedIndexHtml = html;
          cachedIndexHtmlTime = now;
          return html;
        }
      }
    } catch (_) { /* continue */ }
  }

  // Strategy 2: Fetch from the production URL (fallback for non-Vercel envs)
  try {
    const htmlRes = await fetch('https://www.diosmasgym.com/index.html', { signal: AbortSignal.timeout(8000) });
    let html = await htmlRes.text();
    if (html && html.includes('<div id="root">')) {
      html = stripHomeFallback(html);
      cachedIndexHtml = html;
      cachedIndexHtmlTime = now;
      return html;
    }
  } catch (err) {
    console.error("Failed to fetch base index.html:", err);
  }

  if (cachedIndexHtml) return cachedIndexHtml;
  throw new Error("Unable to fetch index.html");
}

function timingSafeCompare(a: string, b: string): boolean {
  const strA = String(a).trim();
  const strB = String(b).trim();
  try {
    const hashA = crypto.createHash('sha256').update(strA).digest();
    const hashB = crypto.createHash('sha256').update(strB).digest();
    return crypto.timingSafeEqual(hashA, hashB);
  } catch (e) {
    return false;
  }
}

// Secreto del Apps Script de letras: solo en el servidor (variable GS_SYNC_SECRET en Vercel).
// Mientras la variable no exista se usa el valor anterior para no romper la sincronizacion.
function GS_SYNC_SECRET(): string {
  return (process.env.GS_SYNC_SECRET || 'DMG_SYNC_2026').trim();
}

// Clave que exige el Apps Script de la hoja principal para escribir (Propiedad del script SECRET).
// Sin valor por defecto: el repo es publico, asi que solo puede vivir en las variables de Vercel.
function addMainSheetSecret(params: URLSearchParams): URLSearchParams {
  params.delete('secret');
  const secret = (process.env.GS_MAIN_SECRET || '').trim();
  if (secret) params.append('secret', secret);
  return params;
}

function verifyAdminPassword(req: any): boolean {
  if (requestHasAdminSession(req)) return true; // sesión iniciada con Google
  const ENV_KEY_NAME = process.env.ADMIN_PASSWORD ? 'ADMIN_PASSWORD' : (Object.keys(process.env).find(k => k.toUpperCase().includes('ADMIN')) || 'ADMIN_PASSWORD');
  const MASTER_KEY = (process.env[ENV_KEY_NAME] || "").trim().replace(/^["']|["']$/g, '');

  let providedPassword = '';
  let authHeader = '';

  if (typeof req.headers?.get === 'function') {
    providedPassword = req.headers.get('x-admin-password') || '';
    authHeader = req.headers.get('authorization') || '';
  } else if (req.headers) {
    providedPassword = (req.headers['x-admin-password'] as string) || '';
    authHeader = (req.headers['authorization'] as string) || '';
  }

  if (MASTER_KEY && timingSafeCompare(providedPassword, MASTER_KEY)) {
    return true;
  }

  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    if (MASTER_KEY && timingSafeCompare(token, MASTER_KEY)) {
      return true;
    }
  }

  // Si no está configurada la variable en entorno de desarrollo local, permitir guardado
  if (!MASTER_KEY && !process.env.VERCEL) {
    return true;
  }

  return false;
}

async function robustFetchText(urlStr: string): Promise<string> {
  // 1. Try global fetch first if available
  if (typeof fetch === 'function') {
    try {
      const response = await fetch(urlStr, { signal: AbortSignal.timeout(10000) });
      if (response.ok) {
        return await response.text();
      }
      console.warn(`[api/common] Global fetch returned status ${response.status}, falling back to native https.`);
    } catch (fetchErr: any) {
      console.warn(`[api/common] Global fetch failed: ${fetchErr.message}, falling back to native https.`);
    }
  }

  // 2. Fallback to standard Node.js https/http with redirect support
  return new Promise((resolve, reject) => {
    function get(url: string, depth: number) {
      if (depth > 5) {
        return reject(new Error("Too many redirects"));
      }

      const client = url.startsWith('https') ? https : http;
      client.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/csv,text/plain,*/*'
        }
      }, (res) => {
        const statusCode = res.statusCode || 0;

        // Redirects: 301, 302, 303, 307, 308
        if (statusCode >= 300 && statusCode < 400 && res.headers.location) {
          const redirectUrl = new URL(res.headers.location, url).toString();
          return get(redirectUrl, depth + 1);
        }

        if (statusCode < 200 || statusCode >= 300) {
          return reject(new Error(`HTTP Error status ${statusCode}`));
        }

        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve(data);
        });
      }).on('error', (err) => {
        reject(err);
      });
    }

    get(urlStr, 0);
  });
}



interface MusicItem {
  id: string;
  name: string;
  artist: string;
  url: string;
  cover: string;
  type: string;
  date: string;
  album?: string;
  lyrics?: string;
}

function generateSlug(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
}

const isNonMusicOrForeign = (title: string): boolean => {
  if (!title) return true;
  const t = title.toLowerCase();

  // Tagalog words & non-Spanish auto-sync markers
  const tagalogRegex = /\b(ano|kung|ang|mga|hindi|ng|saulo|ebanghelyo|kasalanan|sinasabi|ligtas|kamatayan|dugo|sino|paano|katawan|lupang|bakit|tagalog|pinoy|na|ka|mo|ko|salamat|totoo|paalala|pagsubok|taong|impyerno|impiyerno|kailangan|pananampalataya|kaligtasan|handa|pumanaw|makilala|siyang|ating|tunay|kawikaan|biyaya|s'yang|bangkay|labanan|namatay|apostol|himala|langit|glorified|kinuha|bagong|orihinal|muling|ginawa|digmaang|salitang|pagibig|alalahanin|manalangin|panalangin|katangian|tagausig|pala|dito|nakapunta|ikaw|matapos|makagawa|sadyain|kulam|kasiguraduhan|hudas|iskariote|lord|pakinggan|ngayon|tupa|tsismis|nagkokontrahan|paul|james|nawawala|nagsasabing|pangalan|aklat|lahat|may|ilalaban|payo|hesus|biyaya|posible|sikreto)\b/;
  if (tagalogRegex.test(t)) return true;

  // English YouTube devotionals / trivia / sermon titles
  const englishDevotionals = [
    'sunset', 'ocean waves', 'billy graham', 'bible facts', 'miracles performed',
    'prophecies fulfilled', 'prophecy of', 'tribulation', 'armageddon', 'rapture',
    'how jesus', 'how moses', 'how sodom', 'how rapture', 'how to',
    'talk to jesus', 'he has good news', 'receive god', 'fear not', 'real love 💯',
    'pursue love', 'patiently waiting', 'guard your heart', 'god is my strength',
    'humble yourself', 'surrendered 💯', 'all things', "god's love",
    'worry no more', 'grace is sufficient', 'trusting god', 'remember this bible',
    'spreadlove', 'jesus is calling', 'top 5 biggest religion', 'prayer for',
    'morning prayer', 'fathers discipline', 'psalm chapter', 'happy hearts day',
    'how david', 'god is with us', 'god is love', 'god loves you',
    'god is our refuge', 'be strong and courageous', 'we are eternal', 'god knows your pain',
    'hope in the lord', 'receive god', 'the nine choirs', 'result of trust', 'trust in jesus',
    'jesus conquered', 'tired? come to jesus', 'love is..', 'do not fear', 'not that we loved',
    'jesus warning', 'marrying the right person', 'happiness is not a goal', 'put god first',
    'feeling unloved', 'miracles of jesus', 'miracle performed', 'how jesus turned', 'anxious? talk to jesus',
    'broken-hearted', 'need healing', 'need peace', 'feeling alone', 'are you tired',
    'prophecies fulfilled', 'biblical names', 'we belong to jesus', 'jesus chose you',
    'god is saying today', 'jesus the light', 'love message from god', 'the only way',
    'jesus the bread', 'message of the cross', 'jesus love will not', 'let me fight this',
    'first ten fallen angels', 'jesus reminder', 'scientific death', 'test your bible',
    'best gift ever!', 'king david', 'king solomon', "a father's discipline",
    'only reason i know', 'jesus is life', 'receive the good news', 'always remember',
    'why do i love', 'love your enemies'
  ];

  if (englishDevotionals.some(phrase => t.includes(phrase))) return true;

  return false;
};

// ── Ahorro de CPU (plan gratis de Vercel: 4 h de CPU al mes) ──
// Leer el CSV completo del catalogo (trae las letras) y el JSON de letras cuesta CPU en cada
// visita. Si el texto no cambio desde la ultima vez, se reusa lo que ya se habia leido.
const csvLeidos = new Map<string, MusicItem[]>();
function parseCSV(csvText: string): MusicItem[] {
  const previo = csvLeidos.get(csvText);
  if (previo) return previo;
  const items = parseCSVSinCache(csvText);
  if (csvLeidos.size >= 6) csvLeidos.delete(csvLeidos.keys().next().value as string);
  csvLeidos.set(csvText, items);
  return items;
}

let ultimoJson: { texto: string; datos: any } | null = null;
function parseJsonLetras(texto: string): any {
  if (ultimoJson && ultimoJson.texto === texto) return ultimoJson.datos;
  const datos = JSON.parse(texto);
  ultimoJson = { texto, datos };
  return datos;
}

function parseCSVSinCache(csvText: string): MusicItem[] {
  const lines = csvText.split(/\r?\n/);
  if (lines.length < 2) return [];

  let startIndex = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('Nombre') && lines[i].includes('Artista')) {
      startIndex = i;
      break;
    }
  }

  const headerLine = lines[startIndex];
  const headers = headerLine.split(',').map(h => h.trim().toLowerCase());
  const music: MusicItem[] = [];

  for (let i = startIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line === '---') continue;

    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    for (const char of line) {
      if (char === '"') inQuotes = !inQuotes;
      else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else current += char;
    }
    values.push(current.trim());

    if (values.length < 3) continue;

    const clean = (v: string) => (v || '').replace(/^"|"$/g, '').trim();
    const entry: any = {};

    headers.forEach((header, index) => {
      const val = clean(values[index]);
      if (header === 'nombre') entry.name = val;
      if (header === 'artista') entry.artist = val;
      if (header === 'url spotify' || header === 'url youtube' || (header === 'url' && !entry.url)) entry.url = val;
      if (header.includes('portada')) entry.cover = val;
      if (header === 'tipo') entry.type = val;
      if (header === 'fecha') entry.date = val;
      if (header.normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes('album')) entry.album = val;
      if (header === 'letra' || header === 'lyrics') entry.lyrics = val.replace(/\\n/g, '\n');
    });

    if (!entry.name) entry.name = clean(values[0]);
    if (!entry.artist) entry.artist = clean(values[1]);
    if (!entry.url) entry.url = clean(values[2]);
    if (!entry.cover) entry.cover = clean(values[3]);
    if (!entry.type) entry.type = clean(values[4]);
    if (!entry.date) entry.date = clean(values[5]);
    if (!entry.lyrics && values[6]) entry.lyrics = clean(values[6]).replace(/\\n/g, '\n');

    // Auto-fix if cover was shifted to type column
    if (entry.type && (entry.type.startsWith('http') || entry.type.includes('.jpg') || entry.type.includes('.png') || entry.type.includes('.webp'))) {
      if (!entry.cover) entry.cover = entry.type;
      entry.type = 'Video Musical';
    }

    if (!entry.url) continue;
    if (entry.url.includes('spotify.com/intl') || entry.url.includes('spotify.com/artist')) continue;
    if (!entry.name || entry.name.toLowerCase().includes('spotify artist')) continue;
    if (isNonMusicOrForeign(entry.name)) continue;

    let videoId = '';
    try {
      const match = entry.url.match(/(?:v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{11})/);
      if (match) {
        videoId = match[1];
      } else if (entry.url.includes('v=')) {
        videoId = entry.url.split('v=')[1].split('&')[0];
      } else if (entry.url.includes('youtu.be/')) {
        videoId = entry.url.split('youtu.be/')[1].split('?')[0];
      }
    } catch (e) {}

    // Fallback thumbnail if missing
    if (!entry.cover && videoId) {
      entry.cover = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    }

    if (!entry.type || entry.type === 'YouTube Auto-Sync' || entry.type === 'YouTube Auto HD') {
      entry.type = 'Video Musical';
    }

    entry.id = videoId || generateSlug(`${entry.artist}-${entry.name}`);
    music.push(entry as MusicItem);
  }
  return music;
}

// ── Copia rapida de Google Sheets ──────────────────────────────────────────
// Google Sheets sigue siendo la fuente de verdad (ahi se edita todo), pero leerlo es lento:
// el Apps Script de letras tarda 3-4 s por peticion. Guardamos la ultima copia buena en
// Vercel Blob (y en memoria de la instancia) y la servimos al instante; si tiene mas de
// SNAPSHOT_FRESH_MS se vuelve a leer Sheets EN SEGUNDO PLANO y se actualiza la copia.
// Solo se escribe en Blob cuando el contenido cambia (el plan gratis limita las escrituras).
type Snapshot = { savedAt: number; body: string };
const SNAPSHOT_FRESH_MS = 10 * 60 * 1000;
const memSnapshots = new Map<string, Snapshot>();
const snapshotRefreshes = new Map<string, Promise<string>>();
let snapshotBlobAccess: 'private' | 'public' | null = null;

const snapshotPath = (name: string) => `snapshots/${name}.json`;

// Estos datos los escribe el sitio o el panel (no vienen de Sheets): con Neon conectado se
// guardan en la base de datos. Si aun no estan ahi, se copian solos desde Blob al leerlos.
const SNAPSHOTS_EN_DB = new Set(['migracion', 'canales-yt']);
const claveDoc = (name: string) => `snapshot/${name}`;

async function readBlobSnapshot(name: string): Promise<Snapshot | null> {
  if (dbActiva() && SNAPSHOTS_EN_DB.has(name)) {
    try {
      const enDb = await dbLeerDoc<Snapshot>(claveDoc(name));
      if (enDb && typeof enDb.body === 'string') return enDb;
      const deBlob = await readBlobSnapshotRaw(name);
      if (deBlob) await dbGuardarDoc(claveDoc(name), deBlob);
      return deBlob;
    } catch (e) {
      // Si la base de datos falla se sirve la ultima copia que quedo en Blob
      console.error(`[db] no se pudo leer ${name}:`, (e as any)?.message);
      return readBlobSnapshotRaw(name);
    }
  }
  return readBlobSnapshotRaw(name);
}

async function readBlobSnapshotRaw(name: string): Promise<Snapshot | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  // La tienda de Blob puede ser publica o privada: probamos ambas y recordamos la que sirvio.
  const modes: Array<'private' | 'public'> = snapshotBlobAccess ? [snapshotBlobAccess] : ['private', 'public'];
  for (const access of modes) {
    try {
      const r: any = await blobGet(snapshotPath(name), { access, useCache: false });
      if (r === null) return null;
      if (r && r.statusCode === 200 && r.stream) {
        snapshotBlobAccess = access;
        const snap = JSON.parse(await new Response(r.stream).text());
        return typeof snap?.body === 'string' ? snap : null;
      }
    } catch (_) { /* probar el otro modo */ }
  }
  return null;
}

async function writeBlobSnapshot(name: string, snap: Snapshot): Promise<void> {
  if (dbActiva() && SNAPSHOTS_EN_DB.has(name)) {
    try { await dbGuardarDoc(claveDoc(name), snap); }
    catch (e) { console.error(`[db] no se pudo guardar ${name}:`, (e as any)?.message); throw e; }
    return;
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  const modes: Array<'private' | 'public'> = snapshotBlobAccess ? [snapshotBlobAccess] : ['private', 'public'];
  for (const access of modes) {
    try {
      await blobPut(snapshotPath(name), JSON.stringify(snap), {
        access, contentType: 'application/json', allowOverwrite: true, addRandomSuffix: false
      });
      snapshotBlobAccess = access;
      return;
    } catch (e) { console.error(`[snapshot] no se pudo guardar ${name} (${access}):`, (e as any)?.message); }
  }
}

// Guarda una copia nueva (p. ej. justo despues de que el admin guarda una letra).
async function saveSnapshot(name: string, body: string): Promise<void> {
  const prev = memSnapshots.get(name);
  const snap = { savedAt: Date.now(), body };
  memSnapshots.set(name, snap);
  // Los discos de YouTube se releen cada 6 h: se guarda tambien la hora para que cada instancia nueva
  // no los vuelva a pedir aunque no haya cambios
  const renovarHora = !!prev && name.startsWith('lanzamientos-yt-') && snap.savedAt - prev.savedAt > LANZAMIENTOS_YT_FRESH_MS;
  if (!prev || prev.body !== body || renovarHora) await writeBlobSnapshot(name, snap);
}

// Lee Google Sheets y actualiza la copia. Varias peticiones a la vez comparten la misma lectura.
function refreshSnapshot(name: string, fetchFresh: () => Promise<string>, isValid: (body: string) => boolean): Promise<string> {
  const inFlight = snapshotRefreshes.get(name);
  if (inFlight) return inFlight;
  const p = (async () => {
    const body = await fetchFresh();
    // Nunca pisar una copia buena con una respuesta vacia o rota de Sheets
    if (!isValid(body)) throw new Error(`Google Sheets devolvio datos invalidos para ${name}`);
    await saveSnapshot(name, body);
    return body;
  })().finally(() => snapshotRefreshes.delete(name));
  snapshotRefreshes.set(name, p);
  return p;
}

async function getSnapshotted(
  name: string,
  fetchFresh: () => Promise<string>,
  isValid: (body: string) => boolean,
  force = false,
  freshMs = SNAPSHOT_FRESH_MS
): Promise<string> {
  let snap = memSnapshots.get(name) || null;
  if (!force) {
    if (!snap) {
      snap = await readBlobSnapshot(name);
      if (snap) memSnapshots.set(name, snap);
    }
    if (snap) {
      if (Date.now() - snap.savedAt > freshMs) {
        // Se responde ya con la copia y Sheets se consulta despues de responder
        waitUntil(refreshSnapshot(name, fetchFresh, isValid).catch(e => console.error(`[snapshot] refresh ${name}:`, e?.message)));
      }
      return snap.body;
    }
  }
  try {
    return await refreshSnapshot(name, fetchFresh, isValid);
  } catch (e) {
    // Sheets fallo: mejor la ultima copia buena (aunque sea vieja) que nada
    const fallback = snap || memSnapshots.get(name) || await readBlobSnapshot(name);
    if (fallback) return fallback.body;
    throw e;
  }
}

const DEFAULT_CSV_URLS: Record<'diosmasgym' | 'juan614', string> = {
  diosmasgym: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSMXE3y3pJ4CSxpzSC-BGZBfy2tQQ8aY2wNetwNRxqOJc262rXjOIXcRkh3ZnAkJod0WRccUmxm59iv/pub?output=csv',
  juan614: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vT5kDxneZsHJTMUhcSkKeZM842GrmN1LJLfoqxMC-NY_fcVrB3MokMvy6E385Hemt2KM5evC6_gCAQL/pub?output=csv'
};

async function fetchMusicCsvFromSheets(artist: 'diosmasgym' | 'juan614'): Promise<string> {
  const defaultUrl = DEFAULT_CSV_URLS[artist];
  const rawUrl = artist === 'diosmasgym' ? process.env.CSV_URL_DIOSMASGYM : process.env.CSV_URL_JUAN614;
  let csvUrl = rawUrl ? rawUrl.trim().replace(/^["']|["']$/g, '') : defaultUrl;
  if (!csvUrl || !csvUrl.startsWith('http')) csvUrl = defaultUrl;
  const bust = (u: string) => `${u}${u.includes('?') ? '&' : '?'}t=${Date.now()}`;
  try {
    return await robustFetchText(bust(csvUrl));
  } catch (e) {
    if (csvUrl === defaultUrl) throw e;
    console.warn(`[music] fallo la hoja configurada de ${artist}, probando la hoja por defecto`);
    return robustFetchText(bust(defaultUrl));
  }
}

async function getMusicCsv(artist: 'diosmasgym' | 'juan614', force = false): Promise<string> {
  const csv = await getSnapshotted(`music-${artist}`, () => fetchMusicCsvFromSheets(artist), c => parseCSV(c).length > 0, force);
  try {
    return agregarLanzamientosYT(csv, artist, await getLanzamientosYT(artist, force));
  } catch (e: any) {
    // Si YouTube falla se queda solo lo de la hoja
    console.error(`[lanzamientos-yt] ${artist}:`, e?.message);
    return csv;
  }
}

// ── Lanzamientos de YouTube Music ──────────────────────────────────────────
// La hoja la llena un Apps Script que a veces deja de agregar canciones (paso en noviembre 2026).
// Para no depender de el, se leen tambien los discos del canal automatico ("- Topic") de cada
// artista con la API de YouTube y se agrega lo que falte en la hoja.
// Se guarda en Blob y se renueva en segundo plano cada 6 h, asi casi no gasta CPU.
const CANAL_TOPIC: Record<'diosmasgym' | 'juan614', { id: string; artista: string }> = {
  diosmasgym: { id: 'UCaXTzIwNoZqhHw6WpHSdnow', artista: 'Diosmasgym' },
  juan614: { id: 'UCfg9RBFZhUhtwGuDOdD0SWQ', artista: 'Juan 614' },
};
interface LanzamientoYT { id: string; titulo: string; fecha: string; album?: string }
const LANZAMIENTOS_YT_FRESH_MS = 6 * 60 * 60 * 1000;
const decodeXml = (s: string) => s
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

async function ytApi(recurso: string, params: Record<string, string>): Promise<any> {
  const key = (process.env.BLOGGER_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  if (!key) throw new Error('falta la clave de la API de YouTube');
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${recurso}?${new URLSearchParams({ ...params, key })}`, {
    // La clave solo acepta peticiones del dominio del sitio
    headers: { Referer: 'https://www.diosmasgym.com/', Origin: 'https://www.diosmasgym.com', Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`API de YouTube respondio ${r.status}`);
  return r.json();
}

// Canciones de un disco con la API oficial (1 unidad de las 10,000 gratis al dia)
async function cancionesDeDiscoApi(lista: string): Promise<LanzamientoYT[]> {
  const data = await ytApi('playlistItems', { part: 'snippet,contentDetails', maxResults: '50', playlistId: lista });
  return (data.items || []).map((v: any) => ({
    id: String(v.contentDetails?.videoId || ''),
    titulo: String(v.snippet?.title || '').trim(),
    fecha: String(v.contentDetails?.videoPublishedAt || ''), // vacia si el video es privado o se borro
  }));
}

// Respaldo sin clave. Los feeds RSS dejaron de responder (error 503) en diciembre de 2026.
async function cancionesDeDiscoRss(lista: string): Promise<LanzamientoYT[]> {
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${lista}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`feed de YouTube respondio ${r.status}`);
  return (await r.text()).split('<entry>').slice(1).map(entry => ({
    id: entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1] || '',
    titulo: decodeXml(entry.match(/<title>([^<]*)<\/title>/)?.[1] || '').trim(),
    fecha: entry.match(/<published>([^<]*)<\/published>/)?.[1] || '',
  }));
}

async function fetchLanzamientosYT(artist: 'diosmasgym' | 'juan614'): Promise<string> {
  const html = await robustFetchText(`https://www.youtube.com/channel/${CANAL_TOPIC[artist].id}/releases?hl=es`);
  const listas = Array.from(new Set(html.match(/OLAK5uy_[\w-]{33}/g) || [])).slice(0, 50);
  if (!listas.length) throw new Error('YouTube no mostro discos');
  const albumes = new Map<string, string>();
  try {
    const data = await ytApi('playlists', { part: 'snippet', maxResults: '50', id: listas.join(',') });
    // La API antepone "Album - " al nombre de los discos
    for (const p of data.items || []) albumes.set(p.id, String(p.snippet?.title || '').replace(/^[áa]lbum\s*[-–:]\s*/i, '').trim());
  } catch (e: any) { console.error('[lanzamientos-yt] nombres de los discos:', e?.message); }

  const vistos = new Map<string, LanzamientoYT>();
  let fallidas = 0;
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < listas.length) {
      const lista = listas[i++];
      try {
        const canciones = await cancionesDeDiscoApi(lista).catch(e => {
          console.error(`[lanzamientos-yt] ${lista}: ${e?.message}, se prueba el feed`);
          return cancionesDeDiscoRss(lista);
        });
        for (const c of canciones) {
          if (c.id && c.titulo && c.fecha && !vistos.has(c.id)) vistos.set(c.id, { ...c, album: albumes.get(lista) || '' });
        }
      } catch (e: any) {
        // Un disco que falle no detiene a los demas
        fallidas++;
        console.error(`[lanzamientos-yt] ${lista}:`, e?.message);
      }
    }
  }));
  if (!vistos.size) throw new Error('YouTube no devolvio canciones');
  if (fallidas) {
    // Con discos sin leer se conserva lo que ya se conocia, para que no desaparezcan canciones
    const previo = await readBlobSnapshot(`lanzamientos-yt-${artist}`);
    for (const c of (previo ? JSON.parse(previo.body) : []) as LanzamientoYT[]) if (!vistos.has(c.id)) vistos.set(c.id, c);
  }
  return JSON.stringify([...vistos.values()].sort((a, b) => b.fecha.localeCompare(a.fecha) || a.id.localeCompare(b.id)));
}

// force: la revision automatica de estrenos espera la lista al dia (si la copia tiene mas de 1 h)
async function getLanzamientosYT(artist: 'diosmasgym' | 'juan614', force = false): Promise<LanzamientoYT[]> {
  const nombre = `lanzamientos-yt-${artist}`;
  const copia = memSnapshots.get(nombre);
  const body = await getSnapshotted(nombre, () => fetchLanzamientosYT(artist), b => {
    try { return JSON.parse(b).length > 0; } catch { return false; }
  }, force && !(copia && Date.now() - copia.savedAt < 60 * 60 * 1000), LANZAMIENTOS_YT_FRESH_MS);
  return JSON.parse(body);
}

// Agrega al CSV de la hoja las canciones publicadas desde la migracion que la hoja aun no tiene
function agregarLanzamientosYT(csv: string, artist: 'diosmasgym' | 'juan614', lanzamientos: LanzamientoYT[]): string {
  const enHoja = parseCSV(csv);
  const ids = new Set(enHoja.map(s => s.id));
  const titulos = new Set(enHoja.filter(s => (s.date || '').slice(0, 10) >= MIGRACION_INICIO).flatMap(s => clavesTitulo(s.name)));
  const campo = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const filas = lanzamientos
    .filter(l => l.fecha.slice(0, 10) >= MIGRACION_INICIO && !ids.has(l.id) && !clavesTitulo(l.titulo).some(k => titulos.has(k)))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .map(l => [
      l.titulo, CANAL_TOPIC[artist].artista, `https://music.youtube.com/watch?v=${l.id}`,
      `https://i.ytimg.com/vi/${l.id}/maxresdefault.jpg`, 'Sencillo', l.fecha.slice(0, 19) + 'Z', '',
      l.album || '', // columna sin encabezado: la usa check-releases para nombrar el disco
    ].map(campo).join(','));
  return filas.length ? `${csv.replace(/\s+$/, '')}\n${filas.join('\n')}` : csv;
}

// Canciones ya migradas a TooLost (marcadas en Admin > Migracion): el link viejo de la
// distribuidora anterior se quita del catalogo publico. El panel de migracion pide todo con ?todas=1
let migradasCache: { at: number; ids: Set<string> } | null = null;
async function getMigradas(): Promise<Set<string>> {
  if (migradasCache && Date.now() - migradasCache.at < 60 * 1000) return migradasCache.ids;
  try {
    const snap = await readBlobSnapshot('migracion');
    const pistas = snap ? JSON.parse(snap.body)?.pistas || {} : {};
    migradasCache = { at: Date.now(), ids: new Set(Object.keys(pistas).filter(k => pistas[k] === true)) };
  } catch (e: any) {
    // Si Blob falla se conserva la lista anterior
    console.error('[migradas]', e?.message);
    migradasCache = { at: Date.now(), ids: migradasCache?.ids || new Set() };
  }
  return migradasCache.ids;
}

// Canal de YouTube de cada video del catalogo. La sincronizacion de la hoja busca "Juan 614" y se
// trae videos de otros canales (Juan 14:6, Cesareo Gabarain...): solo se aceptan los canales propios.
// El canal se pide al oEmbed de YouTube (sin cuota) y se guarda en Blob: un video no cambia de canal.
// '?' = YouTube no lo dijo (video borrado o privado): esos se dejan.
const esCanalPropio = (canal: string) => {
  const c = canal.toLowerCase().replace(/\s*-\s*topic$/, '').normalize('NFD').replace(/[^a-z0-9]/g, '');
  return c === 'juan614' || c.includes('diosmasgym');
};
let canalesCache: { at: number; data: Record<string, string> } | null = null;
let canalesLlenando = false;

async function getCanales(): Promise<Record<string, string>> {
  if (canalesCache && Date.now() - canalesCache.at < 5 * 60 * 1000) return canalesCache.data;
  try {
    const snap = await readBlobSnapshot('canales-yt');
    canalesCache = { at: Date.now(), data: snap ? JSON.parse(snap.body) || {} : {} };
  } catch (e: any) {
    console.error('[canales]', e?.message);
    canalesCache = { at: Date.now(), data: canalesCache?.data || {} };
  }
  return canalesCache.data;
}

async function completarCanales(ids: string[]): Promise<void> {
  if (canalesLlenando || !ids.length) return;
  canalesLlenando = true;
  try {
    const nuevos: Record<string, string> = {};
    const lote = ids.slice(0, 300);
    let i = 0;
    await Promise.all(Array.from({ length: 10 }, async () => {
      while (i < lote.length) {
        const id = lote[i++];
        try {
          const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`, { signal: AbortSignal.timeout(5000) });
          if (r.ok) nuevos[id] = String((await r.json())?.author_name || '?');
          else if ([401, 403, 404].includes(r.status)) nuevos[id] = '?';
        } catch { /* se reintenta en la siguiente visita */ }
      }
    }));
    if (!Object.keys(nuevos).length) return;
    canalesCache = null;
    const data = { ...(await getCanales()), ...nuevos };
    canalesCache = { at: Date.now(), data };
    await writeBlobSnapshot('canales-yt', { savedAt: Date.now(), body: JSON.stringify(data) });
  } finally {
    canalesLlenando = false;
  }
}

const YT_ID_RE = /(?:v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{11})/;

// Filas del CSV respetando las comillas: la letra ocupa varias lineas dentro de una sola fila
function filasCsv(csv: string): string[] {
  const filas: string[] = [];
  let fila = '';
  let enComillas = false;
  for (const ch of csv) {
    if (ch === '"') enComillas = !enComillas;
    if (ch === '\n' && !enComillas) { filas.push(fila.replace(/\r$/, '')); fila = ''; } else fila += ch;
  }
  if (fila) filas.push(fila.replace(/\r$/, ''));
  return filas;
}

// Campos de una fila tal cual (con sus comillas), para poder volver a unirla igual
function camposFila(fila: string): string[] {
  const campos: string[] = [];
  let campo = '';
  let enComillas = false;
  for (const ch of fila) {
    if (ch === '"') enComillas = !enComillas;
    if (ch === ',' && !enComillas) { campos.push(campo); campo = ''; } else campo += ch;
  }
  campos.push(campo);
  return campos;
}

const sinComillas = (v = '') => v.trim().replace(/^"|"$/g, '').replace(/""/g, '"').trim();

// Migracion a TooLost (empezo el 13 oct 2026): las canciones de la distribuidora anterior ya no estan
// en las plataformas y su letra lleva un aviso hasta volver a publicarlas (algunas cambian de cantante).
// Una cancion cuenta como publicada otra vez si se marco subida en Admin > Migracion o si su video
// nuevo (con fecha desde el inicio de la migracion) ya entro al catalogo. Las letras de canciones que
// no estaban en el catalogo viejo no se tocan.
const MIGRACION_INICIO = '2026-10-13';

// "Anacronica (Corrido Tumbado)" tambien cuenta como "Anacronica"
const clavesTitulo = (titulo: string): string[] => {
  const completo = generateSlug(titulo);
  // Sin lo que va entre parentesis ni lo que sigue a una barra: "Anacronica | version extendida"
  const base = generateSlug(titulo.replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/\s*\|.*$/, ''));
  return [completo, base].filter((k, i, a) => k && a.indexOf(k) === i);
};

interface Vigencia { viejas: Set<string>; vigentes: Set<string> }
let vigenciaCache: { at: number; data: Vigencia } | null = null;

async function getVigencia(): Promise<Vigencia> {
  if (vigenciaCache && Date.now() - vigenciaCache.at < 60 * 1000) return vigenciaCache.data;
  const viejas = new Set<string>();
  const vigentes = new Set<string>();
  try {
    const [dCsv, jCsv, migradas, canales] = await Promise.all([getMusicCsv('diosmasgym'), getMusicCsv('juan614'), getMigradas(), getCanales()]);
    for (const fila of [...filasCsv(dCsv), ...filasCsv(jCsv)]) {
      const id = fila.match(YT_ID_RE)?.[1];
      if (!id) continue;
      const canal = canales[id];
      if (canal && canal !== '?' && !esCanalPropio(canal)) continue;
      const campos = camposFila(fila);
      const nombre = sinComillas(campos[0]);
      if (!nombre) continue;
      const destino = migradas.has(id) || sinComillas(campos[5]) >= MIGRACION_INICIO ? vigentes : viejas;
      clavesTitulo(nombre).forEach(k => destino.add(k));
    }
  } catch (e: any) {
    // Sin catalogo no se oculta nada: mejor una letra de mas que esconderlas todas
    console.error('[vigencia]', e?.message);
    if (vigenciaCache) return vigenciaCache.data;
  }
  vigenciaCache = { at: Date.now(), data: { viejas, vigentes } };
  return vigenciaCache.data;
}

function letraOculta(titulo: string, v: Vigencia): boolean {
  const claves = clavesTitulo(titulo || '');
  return claves.some(k => v.viejas.has(k)) && !claves.some(k => v.vigentes.has(k));
}

// soloNuevas: el catalogo publico solo lleva lo publicado desde el inicio de la migracion; lo de la
// distribuidora anterior (todos sus videos son "- Topic") ya no esta en las plataformas
function filtrarCatalogo(csv: string, migradas: Set<string>, canales: Record<string, string>, soloNuevas = false): { csv: string; sinCanal: string[] } {
  const sinCanal: string[] = [];
  const filas = filasCsv(csv).flatMap(fila => {
    // Tambien las filas con link de Apple Music; el encabezado y la fila del artista no tienen fecha
    const fecha = sinComillas(camposFila(fila)[5]);
    if (soloNuevas && /^\d{4}-\d{2}-\d{2}/.test(fecha) && fecha < MIGRACION_INICIO) return [];
    const id = fila.match(YT_ID_RE)?.[1];
    if (!id) return [fila];
    // Solo se quita el link viejo: lo publicado desde el inicio de la migracion ya es la version de TooLost
    if (migradas.has(id) && !(/^\d{4}-\d{2}-\d{2}/.test(fecha) && fecha >= MIGRACION_INICIO)) return [];
    const canal = canales[id];
    if (canal === undefined) sinCanal.push(id);
    else if (canal !== '?' && !esCanalPropio(canal)) return [];
    return [fila];
  });
  return { csv: filas.join('\n'), sinCanal };
}

// incluirMigradas: el panel de migracion necesita ver todo el catalogo, tambien lo viejo y lo ya migrado
// El catalogo ya filtrado se guarda 1 minuto en memoria: las paginas de letra, el sitemap y los
// smart links lo piden en cada visita (refresh desde el panel lo vuelve a armar al momento).
const catalogosListos = new Map<string, { at: number; csv: string }>();
async function getCatalogCsv(artist: 'diosmasgym' | 'juan614', force = false, incluirMigradas = false): Promise<string> {
  const claveCat = `${artist}|${incluirMigradas ? 'todas' : 'publicas'}`;
  const listo = catalogosListos.get(claveCat);
  if (!force && listo && Date.now() - listo.at < 60 * 1000) return listo.csv;
  const csv = await armarCatalogoCsv(artist, force, incluirMigradas);
  catalogosListos.set(claveCat, { at: Date.now(), csv });
  return csv;
}

async function armarCatalogoCsv(artist: 'diosmasgym' | 'juan614', force: boolean, incluirMigradas: boolean): Promise<string> {
  const [csv, migradas, canales] = await Promise.all([
    getMusicCsv(artist, force), incluirMigradas ? new Set<string>() : getMigradas(), getCanales(),
  ]);
  const r = filtrarCatalogo(csv, migradas, canales, !incluirMigradas);
  if (r.sinCanal.length) waitUntil(completarCanales(r.sinCanal).catch(e => console.error('[canales] llenar:', e?.message)));
  return r.csv;
}

async function fetchLyricsFromSheets(): Promise<any[]> {
  // 1. Pestana publicada como CSV (si esta configurada)
  const CSV_URL_LYRICS = process.env.CSV_URL_LYRICS;
  if (CSV_URL_LYRICS) {
    try {
      const csvData = await robustFetchText(`${CSV_URL_LYRICS}${CSV_URL_LYRICS.includes('?') ? '&' : '?'}t=${Date.now()}`);
      const lyricsFromCsv = parseCSV(csvData)
        .filter(item => item.lyrics && item.lyrics.trim().length > 0)
        .map(item => ({
          id: item.id,
          title: item.name,
          artist: item.artist,
          content: item.lyrics,
          date: item.date || new Date().toISOString(),
          status: 'LIVE'
        }));
      if (lyricsFromCsv.length > 0) return lyricsFromCsv;
    } catch (csvErr) {
      console.error('[lyrics] CSV fetch error:', csvErr);
    }
  }
  // 2. Apps Script de letras
  const gsRes = await fetch(`${GS_LYRICS_URL_VALUE()}?action=list&secret=${GS_SYNC_SECRET()}&t=${Date.now()}`, { signal: AbortSignal.timeout(15000) });
  if (!gsRes.ok) throw new Error(`Apps Script de letras respondio ${gsRes.status}`);
  const gsData = await gsRes.json();
  return Array.isArray(gsData) ? gsData : (gsData?.lyrics || gsData?.data || []);
}

const GS_LYRICS_URL_VALUE = () => process.env.GS_LYRICS_URL || 'https://script.google.com/macros/s/AKfycbz6lGyxzBH1rW_1E48LUf35EAKobx5mQ7mY-CgbwHAqVxYUt3J2X6B1drql4MamRhMqkw/exec';
const TMP_LYRICS_FILE = '/tmp/lyrics.json';
const SEED_LYRICS_FILE = path.join(process.cwd(), 'data', 'lyrics.json');

function readLyricsFromDisk(): any[] {
  // /tmp (cache de esta instancia) y luego la semilla del repo (data/lyrics.json)
  for (const file of [TMP_LYRICS_FILE, SEED_LYRICS_FILE]) {
    try {
      if (fs.existsSync(file)) {
        const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
        return Array.isArray(raw) ? raw : (raw.lyrics || []);
      }
    } catch {}
  }
  return [];
}

// Google Sheets devuelve como numero las celdas tipo "614": el sitio espera texto
function normalizeLyrics(list: any[]): any[] {
  if (!Array.isArray(list)) return [];
  return list.filter(l => l && typeof l === 'object').map(l => {
    const out: any = { ...l };
    for (const k of ['id', 'title', 'artist', 'content', 'status', 'date']) {
      if (out[k] != null && typeof out[k] !== 'string') out[k] = String(out[k]);
    }
    // El artista se escribe "Diosmasgym"; muchas letras viejas dicen "Dios Mas Gym"
    if (typeof out.artist === 'string' && /^\s*dios ?m[aá]s ?gym\s*$/i.test(out.artist)) out.artist = 'Diosmasgym';
    return out;
  });
}

// Misma lista de entrada (copia en memoria de la base o de la hoja) = mismo resultado
const letrasNormalizadas = new WeakMap<any[], any[]>();
const letrasPublicasListas = new WeakMap<any[], { vigencia: Vigencia; lista: any[] }>();

async function getLyricsList(force = false): Promise<any[]> {
  const raw = await getLyricsListRaw(force);
  if (!Array.isArray(raw)) return [];
  let lista = letrasNormalizadas.get(raw);
  if (!lista) { lista = normalizeLyrics(raw); letrasNormalizadas.set(raw, lista); }
  return lista;
}

// Letras en la base de datos: la primera vez se copian de la hoja (o de su copia rapida)
async function importarLetrasDeSheets(): Promise<void> {
  await dbImportarLetrasSiFalta(async () => {
    // Lo mas nuevo es la hoja; si no responde, su copia rapida
    try {
      const frescas = await fetchLyricsFromSheets();
      if (Array.isArray(frescas) && frescas.length) return frescas;
    } catch (e) { console.error('[lyrics] importar de la hoja:', (e as any)?.message); }
    const body = await getSnapshotted(
      'lyrics',
      async () => JSON.stringify(await fetchLyricsFromSheets()),
      b => { try { return JSON.parse(b).length > 0; } catch { return false; } },
      false
    );
    return JSON.parse(body);
  });
}

async function leerLetrasDeDb(): Promise<any[]> {
  await importarLetrasDeSheets();
  return dbLeerLetras();
}

async function getLyricsListRaw(force = false): Promise<any[]> {
  if (dbActiva()) {
    try { return await leerLetrasDeDb(); }
    catch (e) { console.error('[lyrics] base de datos, se usa la hoja:', (e as any)?.message); }
  }
  try {
    const body = await getSnapshotted(
      'lyrics',
      async () => JSON.stringify(await fetchLyricsFromSheets()),
      b => { try { return JSON.parse(b).length > 0; } catch { return false; } },
      force
    );
    return parseJsonLetras(body);
  } catch (e) {
    console.error('[lyrics] sin Sheets ni copia rapida, usando copia local:', (e as any)?.message);
    return readLyricsFromDisk();
  }
}

// Letras que se muestran en el sitio. Las de canciones que aun no se vuelven a publicar tambien salen, marcadas
// con enActualizacion: ocultarlas devolvia 404 en paginas que Google ya mostraba y se perdian esas visitas.
async function getLetrasPublicas(force = false): Promise<any[]> {
  const [lista, vigencia] = await Promise.all([getLyricsList(force), getVigencia()]);
  const lista0 = letrasPublicasListas.get(lista);
  if (lista0 && lista0.vigencia === vigencia) return lista0.lista;
  const publicas = lista.map(l => letraOculta(String(l.title || ''), vigencia) ? { ...l, enActualizacion: true } : l);
  letrasPublicasListas.set(lista, { vigencia, lista: publicas });
  return publicas;
}

async function getStoredLyrics(): Promise<any[]> {
  return getLetrasPublicas();
}

// Copia de una letra en la hoja de Google (con la base de datos ya no es el almacen principal,
// pero se sigue llenando como respaldo y para el Gestor de Letras de Blogger)
// ── Letras guardadas mientras la base de datos falla ──
// Si Neon no responde (p. ej. se acabo la transferencia gratis del mes y suspendio la base), la
// letra se guarda en la hoja como antes de la base de datos y queda anotada aqui (en Blob).
// Cuando la base vuelve, el siguiente guardado o actualizacion desde el panel las pasa a la base.
const LETRAS_PENDIENTES = 'letras-pendientes';
type LetraPendiente = { op: 'save' | 'delete'; letra: any; porDefecto?: Record<string, any>; en?: number };

async function anotarLetraPendiente(p: LetraPendiente): Promise<void> {
  try {
    const snap = await readBlobSnapshotRaw(LETRAS_PENDIENTES);
    let lista: LetraPendiente[] = [];
    try { lista = snap ? JSON.parse(snap.body) : []; } catch { lista = []; }
    if (!Array.isArray(lista)) lista = [];
    lista.push({ ...p, en: Date.now() });
    await writeBlobSnapshot(LETRAS_PENDIENTES, { savedAt: Date.now(), body: JSON.stringify(lista) });
  } catch (e) {
    console.error('[lyrics] no se pudo anotar la letra pendiente:', (e as any)?.message);
  }
}

// Pasa a la base las letras que se guardaron en la hoja mientras la base estaba caida.
// Si la base vuelve a fallar a medias, la lista no se vacia y se reintenta la proxima vez.
async function subirLetrasPendientes(): Promise<void> {
  const snap = await readBlobSnapshotRaw(LETRAS_PENDIENTES);
  if (!snap) return;
  let lista: LetraPendiente[] = [];
  try { lista = JSON.parse(snap.body); } catch { lista = []; }
  if (!Array.isArray(lista) || !lista.length) return;
  for (const p of lista) {
    const titulo = String(p?.letra?.title || '').trim();
    if (!titulo) continue;
    if (p.op === 'delete') await dbBorrarLetra(titulo, String(p.letra.artist || 'Diosmasgym'));
    else await dbGuardarLetra(p.letra, p.porDefecto || {});
  }
  await writeBlobSnapshot(LETRAS_PENDIENTES, { savedAt: Date.now(), body: '[]' });
  console.log(`[lyrics] ${lista.length} letra(s) guardadas sin base de datos ya se pasaron a la base`);
}

async function copiarLetraAHoja(l: { title: string; artist: string; content: string; date?: string; album?: string; track?: any }): Promise<{ ok: boolean; error?: string }> {
  if (!l.title || !l.content) return { ok: true };
  const url = GS_LYRICS_URL_VALUE();
  try {
    const qs = new URLSearchParams({ action: 'save', secret: GS_SYNC_SECRET(), title: l.title, artist: l.artist }).toString();
    const r = await fetch(`${url}${url.includes('?') ? '&' : '?'}${qs}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save', secret: GS_SYNC_SECRET(), title: l.title, artist: l.artist, content: l.content,
        date: l.date || new Date().toISOString(),
        ...(l.album ? { album: String(l.album), track: Number(l.track) || '' } : {})
      }),
      signal: AbortSignal.timeout(20000)
    });
    const raw = await r.text();
    let b: any = null;
    try { b = JSON.parse(raw); } catch { /* texto plano */ }
    if (!r.ok || (b && (b.error || b.success === false || b.status === 'error'))) {
      return { ok: false, error: b?.error || b?.message || `Google Sheets respondio ${r.status}` };
    }
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e) };
  }
}

async function borrarLetraDeHoja(title: string, artist: string): Promise<void> {
  const url = GS_LYRICS_URL_VALUE();
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ action: 'delete', title, artist, secret: GS_SYNC_SECRET() }),
      signal: AbortSignal.timeout(20000)
    });
  } catch (e) { console.error('[lyrics] borrar de la hoja:', (e as any)?.message); }
}

// Hoja principal (proximos lanzamientos + filas CONFIG_ de mantenimiento y testimonios).
// La leen la portada, el mantenimiento y los testimonios: una sola copia rapida para las tres.
// Se relee cada 30 s (no 5 min): el modo mantenimiento debe aplicarse casi al momento
const MAIN_SHEET_FRESH_MS = 2 * 60 * 1000;
const GS_MAIN_URL = 'https://script.google.com/macros/s/AKfycbwg6vqZAc7VYmj3pRu85wnS7fsBWw1801ymY_XdcMBn3uShOK0k9T0rZC7SfbYxgr8R4g/exec';

async function getMainSheetRows(force = false): Promise<any[]> {
  const body = await getSnapshotted(
    'main-sheet',
    async () => {
      const r = await fetch(`${GS_MAIN_URL}?read=true&t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`Apps Script principal respondio ${r.status}`);
      return r.text();
    },
    b => { try { return Array.isArray(JSON.parse(b)); } catch { return false; } },
    force,
    MAIN_SHEET_FRESH_MS
  );
  return JSON.parse(body);
}

// ── Proximos lanzamientos en Neon ──
// Con la base de datos conectada, los lanzamientos ya no se leen ni se escriben en la hoja
// principal (ahi solo quedan las filas CONFIG_ de testimonios y mantenimiento). La primera vez
// se copian solos los lanzamientos que habia en la hoja.
const esFilaConfig = (r: any) => String(r?.Artista || '').trim().toUpperCase().startsWith('CONFIG_');

let lanzamientosImportados = false;
async function importarLanzamientosDeSheets(): Promise<void> {
  if (lanzamientosImportados) return;
  await dbImportarLanzamientosSiFalta(async () => (await getMainSheetRows(true)).filter((f: any) => !esFilaConfig(f)));
  lanzamientosImportados = true;
}

async function leerLanzamientos(): Promise<any[]> {
  if (dbActiva()) {
    try {
      await importarLanzamientosDeSheets();
      await subirLanzamientosPendientes();
      return await dbLeerLanzamientos();
    } catch (e: any) {
      console.error('[db] lanzamientos:', e?.message);
    }
  }
  return conLanzamientosPendientes((await getMainSheetRows()).filter((r: any) => !esFilaConfig(r)));
}

// Si la base falla (p. ej. cuota gratis agotada) el lanzamiento queda en la lista de pendientes:
// se muestra igual en el sitio y pasa a la base cuando vuelve.
async function guardarLanzamiento(l: Omit<LanzamientoFila, 'id'>, id?: string): Promise<LanzamientoFila> {
  try {
    await importarLanzamientosDeSheets();
    await subirLanzamientosPendientes();
    return await dbGuardarLanzamiento({ ...l, id: esIdPendiente(id) ? undefined : id });
  } catch (e: any) {
    console.error('[db] lanzamiento a pendientes:', e?.message);
    return anotarLanzamientoPendiente(l, id);
  }
}

// Tras escribir en la hoja principal, releerla para que el cambio se vea sin esperar
const refreshMainSheetSoon = () => waitUntil(getMainSheetRows(true).catch(e => console.error('[main-sheet] refresh:', e?.message)));

async function fetchAllMusic(): Promise<MusicItem[]> {
  try {
    const [dCsv, jCsv] = await Promise.all([getCatalogCsv('diosmasgym'), getCatalogCsv('juan614')]);
    return [...parseCSV(dCsv), ...parseCSV(jCsv)];
  } catch (e) {
    console.error("Error fetching/parsing CSVs in SSR:", e);
    return [];
  }
}

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

// ── Metadatos de pagina para SSR ─────────────────────────────────────────────
// Sustituye la etiqueta si ya existe (en cualquier orden de atributos) y la anade
// si no. Antes cada ruta hacia sus propios replace y quedaban duplicados (og:type
// y twitter:* del index.html seguian apareciendo antes que los de la cancion).
function upsertMeta(src: string, attr: 'name' | 'property', key: string, value: string): string {
  const esc = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = new RegExp(`<meta[^>]*\\s${attr}=["']${esc}["'][^>]*>`, 'i');
  const tag = `<meta ${attr}="${key}" content="${escapeXml(value)}">`;
  return rx.test(src) ? src.replace(rx, tag) : src.replace('</head>', `${tag}\n</head>`);
}

// Firma y direccion de la vista previa de una cancion del catalogo (ver action=vista-previa)
const firmaVistaPrevia = (titulo: string, artista: string, portada: string) => crypto
  .createHmac('sha256', `${process.env.BLOB_READ_WRITE_TOKEN || ''}|vista4`)
  .update(JSON.stringify([titulo, artista, portada])).digest('hex').slice(0, 24);
const urlVistaPrevia = (titulo: string, artista: string, portada: string) =>
  `https://www.diosmasgym.com/vista/${firmaVistaPrevia(titulo, artista, portada)}.jpg?${new URLSearchParams({ title: titulo, artist: artista, cover: portada })}`;

interface PageMeta {
  title: string;
  description: string;
  canonical: string | null;   // null = sin canonical (paginas noindex)
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt?: string;
  ogType?: string;
  robots?: string;
}

function applyPageMeta(html: string, m: PageMeta): string {
  // v= cambia la URL para que WhatsApp/Facebook no reusen la imagen vieja guardada
  const image = m.image || 'https://www.diosmasgym.com/img/og/portada.jpg';
  const isGenerated = /\/(api\/og-image|img\/og\/|vista\/)/.test(image);
  const imageType = isGenerated || /\.jpe?g(\?|$)/i.test(image) ? 'image/jpeg'
    : /\.webp(\?|$)/i.test(image) ? 'image/webp' : 'image/png';
  const width = m.imageWidth ?? (isGenerated ? 1200 : undefined);
  const height = m.imageHeight ?? (isGenerated ? 630 : undefined);

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeXml(m.title)}</title>`);
  html = upsertMeta(html, 'name', 'description', m.description);
  html = upsertMeta(html, 'name', 'robots', m.robots || 'index, follow');

  html = html.replace(/<link[^>]*rel=["']canonical["'][^>]*>\s*/gi, '');
  if (m.canonical) {
    html = html.replace('</head>', `<link rel="canonical" href="${escapeXml(m.canonical)}" />\n</head>`);
    html = upsertMeta(html, 'property', 'og:url', m.canonical);
  } else {
    html = html.replace(/<meta[^>]*property=["']og:url["'][^>]*>\s*/gi, '');
  }

  html = upsertMeta(html, 'property', 'og:title', m.title);
  html = upsertMeta(html, 'property', 'og:description', m.description);
  html = upsertMeta(html, 'property', 'og:type', m.ogType || 'website');
  html = upsertMeta(html, 'property', 'og:image', image);
  html = upsertMeta(html, 'property', 'og:image:secure_url', image);
  html = upsertMeta(html, 'property', 'og:image:type', imageType);
  if (width && height) {
    html = upsertMeta(html, 'property', 'og:image:width', String(width));
    html = upsertMeta(html, 'property', 'og:image:height', String(height));
  } else {
    // Sin medidas conocidas es mejor no anunciar las 1200x630 heredadas del index
    html = html.replace(/<meta[^>]*property=["']og:image:(width|height)["'][^>]*>\s*/gi, '');
  }
  html = upsertMeta(html, 'property', 'og:image:alt', m.imageAlt || m.title);

  // Imagen cuadrada -> tarjeta pequena; si no, se recortaria en la grande
  html = upsertMeta(html, 'name', 'twitter:card', width && width === height ? 'summary' : 'summary_large_image');
  html = upsertMeta(html, 'name', 'twitter:title', m.title);
  html = upsertMeta(html, 'name', 'twitter:description', m.description);
  html = upsertMeta(html, 'name', 'twitter:image', image);
  return html;
}

// Algunas "letras" se guardaron como el HTML de un post del blog (<div style=...>).
// Sin convertirlas, la pagina y la descripcion de Google mostraban el codigo tal cual.
function lyricHtmlToText(text: string): string {
  if (!/<\/?(div|p|br|h[1-6]|span|img|a|li|ul|ol|strong|em|b|i)\b/i.test(text || '')) return text || '';
  return text
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|ul|ol)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ').replace(/&copy;/gi, '©').replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/gi, '&')
    .split('\n').map(l => l.trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Descripcion limpia para meta description: sin saltos ni espacios dobles y
// cortada en una palabra completa.
function toMetaDescription(text: string, max = 158): string {
  const clean = (text || '').replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[,;:.\s]+$/, '')}…`;
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Determine action from query or route
  const action = (req.query.action as string) || req.url?.split('?')[0].split('/').pop();

  // Registro de cambios: lo que el admin guarda o borra queda anotado (quién, qué y cuándo)
  const cambio = describirCambio(action || '', req);
  if (cambio && verifyAdminPassword(req)) registrarAlResponder(req, res, cambio);

  // Lista del registro de cambios para el panel (/admin/registro)
  if (action === 'registro') {
    if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
    res.setHeader('Cache-Control', 'no-store');
    if (!dbActiva()) return res.status(200).json({ activa: false, cambios: [] });
    try {
      const limite = Math.min(Math.max(parseInt(String(req.query.limite || '200'), 10) || 200, 1), 500);
      return res.status(200).json({ activa: true, cambios: await dbLeerCambios(limite, String(req.query.area || '')) });
    } catch (e: any) {
      return res.status(500).json({ error: e?.message || 'No se pudo leer el registro' });
    }
  }

  // ── Letra que avanza con la canción: tiempos de cada línea, por canción ──
  // GET ?clave=  → { lineas: [{t, texto}], desfase }   (público)
  // POST { clave, lineas, desfase } / DELETE ?clave=     (solo panel)
  if (action === 'karaoke') {
    const clave = String((req.query.clave as string) || (req.body && (req.body as any).clave) || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
    if (!clave) return res.status(400).json({ error: 'Falta la canción' });
    if (!dbActiva()) {
      if (req.method === 'GET') return res.status(404).json({ error: 'Sin tiempos' });
      return res.status(503).json({ error: 'La base de datos no está configurada' });
    }
    const doc = `karaoke/${clave}`;
    try {
      if (req.method === 'GET') {
        const t = await dbLeerDoc<any>(doc);
        res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
        if (!t || !Array.isArray(t.lineas) || !t.lineas.length) return res.status(404).json({ error: 'Sin tiempos' });
        return res.status(200).json(t);
      }
      if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
      res.setHeader('Cache-Control', 'no-store');
      if (req.method === 'DELETE') {
        await dbGuardarDoc(doc, { lineas: [], actualizado: Date.now() });
        return res.status(200).json({ ok: true });
      }
      if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
      let body: any = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
      const lineas = (Array.isArray(body?.lineas) ? body.lineas : [])
        .map((l: any) => ({ t: Math.round(Number(l?.t) * 100) / 100, texto: String(l?.texto ?? '').slice(0, 300) }))
        .filter((l: any) => isFinite(l.t) && l.t >= 0 && l.t < 3600)
        .sort((a: any, b: any) => a.t - b.t)
        .slice(0, 400);
      if (!lineas.length) return res.status(400).json({ error: 'No se encontraron tiempos' });
      const desfase = Math.max(-60, Math.min(60, Number(body?.desfase) || 0));
      await dbGuardarDoc(doc, { lineas, desfase, actualizado: Date.now() });
      return res.status(200).json({ ok: true, lineas: lineas.length });
    } catch (e: any) {
      return res.status(500).json({ error: e?.message || 'No se pudo guardar' });
    }
  }

  // ── Musixmatch: qué letras ya están allá y cuáles se enviaron (solo panel) ──
  // GET                          → { estados: { [id]: EstadoMxm }, apiConfigurada }
  // POST { op:'estado', id, estado }            → cambia el estado de una letra
  // POST { op:'revisar', letras:[{id,title,artist}] } → pregunta a la API de Musixmatch (máx. 20 por llamada)
  if (action === 'musixmatch') {
    if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
    res.setHeader('Cache-Control', 'no-store');
    if (!dbActiva()) return res.status(503).json({ error: 'La base de datos no está configurada' });
    const DOC = 'musixmatch/estados';
    const apiKey = (process.env.MUSIXMATCH_API_KEY || '').trim();
    try {
      const estados: Record<string, any> = (await dbLeerDoc<Record<string, any>>(DOC)) || {};
      const DOC_FALTANTES = 'musixmatch/faltantes';
      const DOC_IDS = 'musixmatch/ids'; // título de la canción → commontrack_id (para abrir su editor directo)
      if (req.method === 'GET') return res.status(200).json({ estados, apiConfigurada: !!apiKey, faltantes: (await dbLeerDoc<any>(DOC_FALTANTES)) || null, ids: (await dbLeerDoc<Record<string, number>>(DOC_IDS)) || {} });
      if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
      let body: any = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
      const limpiarId = (v: any) => String(v ?? '').slice(0, 160);

      if (body?.op === 'estado') {
        const id = limpiarId(body.id);
        const estado = String(body.estado || '');
        if (!id || !['falta', 'enviada', 'publicada'].includes(estado)) return res.status(400).json({ error: 'Estado no válido' });
        estados[id] = { ...(estados[id] || {}), estado, fecha: Date.now() };
        await dbGuardarDoc(DOC, estados);
        return res.status(200).json({ ok: true, estado: estados[id] });
      }

      // Lista "Missing lyrics or sync" que el script de Tampermonkey lee en Musixmatch Pro
      if (body?.op === 'faltantes') {
        const titulos = (Array.isArray(body.titulos) ? body.titulos : []).map((t: any) => String(t ?? '').trim().slice(0, 200)).filter(Boolean).slice(0, 3000);
        if (!titulos.length) return res.status(400).json({ error: 'Lista vacía' });
        const faltantes = { titulos, ts: Number(body.ts) || Date.now() };
        await dbGuardarDoc(DOC_FALTANTES, faltantes);
        return res.status(200).json({ ok: true, faltantes });
      }

      // Enlaces de cada canción en Musixmatch Pro que el script va conociendo: se suman a los que ya había
      if (body?.op === 'ids') {
        const ids: Record<string, number> = (await dbLeerDoc<Record<string, number>>(DOC_IDS)) || {};
        for (const [t, v] of Object.entries(body.ids && typeof body.ids === 'object' ? body.ids : {}).slice(0, 3000)) {
          const titulo = String(t).trim().slice(0, 200), n = Number(v);
          if (titulo && Number.isInteger(n) && n > 0) ids[titulo] = n;
        }
        await dbGuardarDoc(DOC_IDS, ids);
        return res.status(200).json({ ok: true, ids });
      }

      if (body?.op === 'revisar') {
        if (!apiKey) return res.status(400).json({ error: 'Falta la clave MUSIXMATCH_API_KEY en Vercel' });
        const lista = (Array.isArray(body.letras) ? body.letras : []).slice(0, 20);
        const resultado: Record<string, any> = {};
        for (const l of lista) {
          const id = limpiarId(l?.id);
          const titulo = String(l?.title || '').replace(/\s*[([][^)\]]*[)\]]/g, '').trim();
          if (!id || !titulo) continue;
          const qs = new URLSearchParams({ q_track: titulo, q_artist: String(l?.artist || ''), apikey: apiKey });
          try {
            const r = await fetch(`https://api.musixmatch.com/ws/1.1/matcher.track.get?${qs}`);
            const j: any = await r.json().catch(() => null);
            const cod = j?.message?.header?.status_code;
            if (cod === 401 || cod === 402) return res.status(502).json({ error: cod === 402 ? 'Se acabaron las consultas gratis de Musixmatch por hoy' : 'La clave de Musixmatch no es válida', estados });
            const track = cod === 200 ? j?.message?.body?.track : null;
            const previo = estados[id] || {};
            const tieneLetra = !!(track && track.has_lyrics);
            estados[id] = {
              ...previo,
              revisado: Date.now(),
              enMusixmatch: tieneLetra,
              url: track?.track_share_url ? String(track.track_share_url).split('?')[0] : (previo.url || ''),
              commontrackId: track?.commontrack_id ? Number(track.commontrack_id) : (previo.commontrackId || undefined),
              // Si ya aparece con letra queda como publicada; si no, se conserva lo que hubiera (enviada) o "falta"
              estado: tieneLetra ? 'publicada' : (previo.estado === 'enviada' ? 'enviada' : 'falta'),
            };
            resultado[id] = estados[id];
          } catch { /* sin respuesta para esta, sigue con las demás */ }
        }
        await dbGuardarDoc(DOC, estados);
        return res.status(200).json({ ok: true, resultado, estados });
      }
      return res.status(400).json({ error: 'Operación no válida' });
    } catch (e: any) {
      return res.status(500).json({ error: e?.message || 'Error con Musixmatch' });
    }
  }

  // ── Rate limiting for expensive endpoints ──────────────────────────────────
  const costlyActions = ['youtube-top', 'youtube-descriptions', 'sheet-proxy', 'image-proxy', 'smartlink-ssr', 'smartlink', 'post-ssr', 'post'];
  if (costlyActions.includes(action || '')) {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
    }
  }

  // -------------------------------------------------------------
  // ACTION: IMAGE PROXY (Bypasses CORS for cover images & generator)
  // -------------------------------------------------------------
  // Smartlink: enlaces DIRECTOS de la cancion en cada plataforma (Spotify, Apple Music, Deezer...).
  // Se piden a Odesli (song.link, gratis, sin clave) a partir del enlace de YouTube/Spotify/Apple
  // y Vercel los guarda una semana en cache para no gastar el limite de Odesli (10 por minuto).
  if (action === 'plataformas') {
    const songUrl = String(req.query.url || '');
    let host = '';
    try { host = new URL(songUrl).hostname; } catch { /* url invalida */ }
    const PERMITIDOS = ['youtube.com', 'youtu.be', 'spotify.com', 'apple.com', 'deezer.com', 'tidal.com', 'amazon.com'];
    if (!host || !PERMITIDOS.some(d => host === d || host.endsWith('.' + d))) {
      return res.status(400).json({ error: 'url no permitida' });
    }
    try {
      const r = await fetch(`https://api.song.link/v1-alpha.1/links?userCountry=MX&url=${encodeURIComponent(songUrl)}`);
      if (!r.ok) {
        res.setHeader('Cache-Control', 'public, s-maxage=600');
        return res.status(200).json({ links: {} });
      }
      const data: any = await r.json();
      const lp = data?.linksByPlatform || {};
      const links: Record<string, string> = {};
      const mapa: Record<string, string> = {
        spotify: 'Spotify', appleMusic: 'Apple Music', youtube: 'YouTube', youtubeMusic: 'YouTube Music',
        deezer: 'Deezer', amazonMusic: 'Amazon Music', tidal: 'Tidal', audiomack: 'Audiomack', pandora: 'Pandora',
      };
      for (const [clave, nombre] of Object.entries(mapa)) {
        if (lp[clave]?.url) links[nombre] = lp[clave].url;
      }
      res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=86400');
      return res.status(200).json({ links, pagina: data?.pageUrl || '' });
    } catch (e: any) {
      res.setHeader('Cache-Control', 'public, s-maxage=600');
      return res.status(200).json({ links: {} });
    }
  }

  if (action === 'image-proxy') {
    const imageUrl = req.query.url as string;
    if (!imageUrl) {
      return res.status(400).json({ error: 'URL parameter is required' });
    }

    // Security: only allow known image CDN domains to prevent SSRF
    const ALLOWED_IMAGE_DOMAINS = [
      'i.ytimg.com', 'img.youtube.com', 'i1.sndcdn.com', 'i2.sndcdn.com', 'i3.sndcdn.com',
      'lh3.googleusercontent.com', 'lh4.googleusercontent.com', 'lh5.googleusercontent.com',
      'blogger.googleusercontent.com', 'storage.googleapis.com', 'i.scdn.co',
      'mosaic.scdn.co', 'seeded-session-images.scdn.co', 'lineup-images.scdn.co',
      'is1-ssl.mzstatic.com', 'is2-ssl.mzstatic.com', 'is3-ssl.mzstatic.com',
      'resources.tidal.com', 'cdns-images.dzcdn.net', 'files.cdn.printful.com'
    ];
    try {
      const parsedUrl = new URL(imageUrl);
      if (!ALLOWED_IMAGE_DOMAINS.some(d => parsedUrl.hostname.endsWith(d))) {
        return res.status(403).json({ error: 'Domain not allowed for proxy' });
      }

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');

      const response = await fetch(imageUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
        }
      });

      if (!response.ok) {
        return res.status(response.status).send(`Failed to fetch image: HTTP ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      return res.status(200).send(buffer);
    } catch (error: any) {
      console.error('[image-proxy] Fetch error:', error);
      return res.status(500).json({ error: 'Failed to proxy image', details: error.message });
    }
  }

  // debug-ssr endpoint removed from production for security

  // -------------------------------------------------------------
  // ACTION: YOUTUBE DESCRIPTIONS (para traer letras que el artista ya pego en la
  // descripcion de sus videos al subirlos, y no tener que copiarlas una por una)
  // -------------------------------------------------------------
  if (action === 'youtube-descriptions') {
    if (!verifyAdminPassword(req)) {
      return res.status(401).json({ success: false, message: 'No autorizado', descriptions: {} });
    }
    const apiKey = (process.env.BLOGGER_API_KEY || '').trim().replace(/^[\"']|[\"']$/g, '');
    if (!apiKey) {
      return res.status(200).json({ success: false, message: 'Falta configurar la API key de YouTube en el servidor', descriptions: {} });
    }
    const idsParam = String(req.query.ids || '');
    const ids = [...new Set(idsParam.split(',').map(s => s.trim()).filter(s => /^[\w-]{11}$/.test(s)))].slice(0, 200);
    if (ids.length === 0) {
      return res.status(200).json({ success: false, message: 'No se recibieron IDs de video validos', descriptions: {} });
    }
    try {
      const YT_HEADERS = {
        'Referer': 'https://www.diosmasgym.com/',
        'Origin': 'https://www.diosmasgym.com',
        'Accept': 'application/json',
      };
      const descriptions: Record<string, { title: string; description: string }> = {};
      const chunkSize = 50;
      for (let i = 0; i < ids.length; i += chunkSize) {
        const chunk = ids.slice(i, i + chunkSize).join(',');
        const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${chunk}&key=${apiKey}`;
        const vResp = await fetch(vUrl, { headers: YT_HEADERS });
        if (!vResp.ok) continue;
        const vData = await vResp.json();
        (vData.items || []).forEach((v: any) => {
          if (v.id) descriptions[v.id] = { title: v.snippet?.title || '', description: v.snippet?.description || '' };
        });
      }
      return res.status(200).json({ success: true, descriptions });
    } catch (err: any) {
      console.error('[youtube-descriptions] Error:', err);
      return res.status(200).json({ success: false, message: err.message, descriptions: {} });
    }
  }

  // -------------------------------------------------------------
  // ACTION: YOUTUBE TOP VIDEOS (server-side — bypasses API key referrer restriction)
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // ACTION: YOUTUBE TOP & HIDDEN GEMS VIDEOS (Official Music Songs Only)
  // -------------------------------------------------------------
  if (action === 'youtube-top') {
    const apiKey = (process.env.BLOGGER_API_KEY || '').trim().replace(/^[\"']|[\"']$/g, '');
    const YT_HEADERS = {
      'Referer': 'https://www.diosmasgym.com/',
      'Origin': 'https://www.diosmasgym.com',
      'Accept': 'application/json',
    };

    const CHANNELS = [
      { id: 'UCUgy7ZKVVaxAnrAXCnLG7EA', uploads: 'UUUgy7ZKVVaxAnrAXCnLG7EA', name: 'Diosmasgym', handle: '@diosmasgym' },
      { id: 'UC3PCx5tqomYtP_5Hrf7cXDQ', uploads: 'UU3PCx5tqomYtP_5Hrf7cXDQ', name: 'Juan 614', handle: '@juan614oficial' },
    ];

    const formatViewsEs = (views: number): string => {
      if (views >= 1_000_000) {
        return `${(views / 1_000_000).toFixed(1).replace('.', ',')} M reproducciones`;
      }
      if (views >= 1_000) {
        const k = (views / 1_000).toFixed(1).replace('.0', '').replace('.', ',');
        return `${k} K reproducciones`;
      }
      return `${views} reproducciones`;
    };

    const parseDuration = (d: string): string => {
      if (!d) return '3:15';
      const match = d.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      if (!match) return '3:15';
      const h = parseInt(match[1] || '0', 10);
      const m = parseInt(match[2] || '0', 10);
      const s = parseInt(match[3] || '0', 10);
      const sStr = s < 10 ? `0${s}` : `${s}`;
      if (h > 0) {
        const mStr = m < 10 ? `0${m}` : `${m}`;
        return `${h}:${mStr}:${sStr}`;
      }
      return `${m}:${sStr}`;
    };

    // Non-music phrase detector for channel devotionals, sermons, talk videos, shorts
    const isDevotionalOrTalk = (title: string, desc: string): boolean => {
      const t = (title || '').toLowerCase();
      const d = (desc || '').toLowerCase();

      // If it has YouTube Music distributor signature, it's definitely a music release
      if (d.includes('provided to youtube by') || d.includes('auto-generated by youtube') || d.includes('℗')) {
        return false;
      }

      // Explicit non-music talk / devotional keywords
      const talkKeywords = [
        'semana santa', 'dia de la mujer', 'día de la mujer', 'compa, escucha',
        'consulta es gratis', 'terapeuta atiende', 'ayer llorando', 'no comes carne',
        'si le escribes', 'el dijo que estaría', 'identidad (therian)', 'reflexion',
        'reflexión', 'predica', 'prédica', 'mensaje de hoy', 'devocional', 'podcast',
        'consejo del dia', 'consejo del día', 'estudio biblico', 'oracion de la mañana',
        'oración de la noche', 'testimonio cristiano', 'habla con dios'
      ];

      if (talkKeywords.some(kw => t.includes(kw) || d.includes(kw))) {
        return true;
      }

      // If title is unusually long and contains pipe separators typical of YouTube SEO talk videos
      if (t.includes(' | ') && (t.includes('...') || t.length > 50)) {
        return true;
      }

      return false;
    };

    try {
      // 1. Fetch official music catalogs of Diosmasgym and Juan 614
      const [csvDios, csvJuan] = await Promise.allSettled([
        getCatalogCsv('diosmasgym'),
        getCatalogCsv('juan614'),
      ]);

      const musicDios = csvDios.status === 'fulfilled' ? parseCSV(csvDios.value) : [];
      const musicJuan = csvJuan.status === 'fulfilled' ? parseCSV(csvJuan.value) : [];
      const allMusicSongs = [...musicDios, ...musicJuan].filter(s => s && s.name && s.url && !isDevotionalOrTalk(s.name, ''));

      const knownAlbumMap: Record<string, string> = {
        'modo santo, modo pecado': 'Creyente o conveniente',
        'esa chulada': 'Estados Ocultos',
        'mira lo que hizo dios': '¡Ey menso !',
        'algún día te dije que no tendría alguien más que a ti': 'Me mueve el tapete',
        'algun dia te dije que no tendria alguien mas que a ti': 'Me mueve el tapete',
        '¿cómo se que me gusta ?': '¡Queria ser pastor!',
        '¿como se que me gusta?': '¡Queria ser pastor!',
        'donde han lastimado': 'Por fin LLEGUÉ',
        'funciona o no': 'Por fin LLEGUÉ',
        'esta es la voluntad de dios': 'Por fin LLEGUÉ',
        'me aceptó tal y como soy': 'Lo que no DIGO',
        'me acepto tal y como soy': 'Lo que no DIGO',
        'por fin llegué': 'Por fin LLEGUÉ',
        'por fin llegue': 'Por fin LLEGUÉ',
        'perdoname por no ser lo que esperabas': 'COMO EN LOS DIAS DE NOE',
        'perdóname por no ser lo que esperabas': 'COMO EN LOS DIAS DE NOE',
        'eres mía todavía': 'Alma en Frecuencia',
        'eres mia todavia': 'Alma en Frecuencia',
        'las mentiras': 'Ayer llorando por alguien y ho...',
        'borracho': 'Borracho',
        'de ateo a servirte': 'Alma en Frecuencia',
        'se fuerte y valiente': 'Quítame a esa mujer',
        'sé fuerte y valiente': 'Quítame a esa mujer',
      };

      const songMap: Record<string, any> = {};
      const videoIds: string[] = [];

      allMusicSongs.forEach((song, idx) => {
        let vid = '';
        try {
          const match = song.url.match(/(?:v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{11})/);
          if (match) vid = match[1];
          else if (song.url.includes('v=')) vid = song.url.split('v=')[1].split('&')[0];
          else if (song.url.includes('youtu.be/')) vid = song.url.split('youtu.be/')[1].split('?')[0];
        } catch {}

        if (vid && !songMap[vid]) {
          videoIds.push(vid);
          const isJuan = song.artist?.toLowerCase().includes('juan');
          const normTitle = song.name.toLowerCase().trim();
          const album = knownAlbumMap[normTitle] || song.album || 'Single';
          const estViews = Math.max(100, Math.floor(18000 / (idx + 1) + (idx % 9) * 320));

          songMap[vid] = {
            id: vid,
            title: song.name.replace(/\s*\(Video Oficial\)|\s*\(Audio Oficial\)|\s*\[Video Oficial\]|\s*\(Oficial\)/gi, '').trim(),
            rawTitle: song.name,
            artist: song.artist || (isJuan ? 'Juan 614' : 'Diosmasgym'),
            channel: song.artist || (isJuan ? 'Juan 614' : 'Diosmasgym'),
            thumb: song.cover || `https://img.youtube.com/vi/${vid}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${vid}`,
            album,
            views: estViews,
            viewsFormatted: formatViewsEs(estViews),
            duration: idx % 3 === 0 ? '3:25' : idx % 2 === 0 ? '3:04' : '2:58',
            likes: Math.floor(estViews * 0.08)
          };
        }
      });

      // 2. Fetch live YouTube stats for the user's exact catalog songs
      if (apiKey && videoIds.length > 0) {
        const chunkSize = 50;
        for (let i = 0; i < videoIds.length; i += chunkSize) {
          const chunk = videoIds.slice(i, i + chunkSize).join(',');
          const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${chunk}&key=${apiKey}`;
          const vResp = await fetch(vUrl, { headers: YT_HEADERS });
          if (!vResp.ok) continue;

          const vData = await vResp.json();
          (vData.items || []).forEach((v: any) => {
            const vid = v.id;
            if (!vid || !songMap[vid]) return;

            const views = parseInt(v.statistics?.viewCount || '0', 10);
            const likes = parseInt(v.statistics?.likeCount || '0', 10);
            const duration = parseDuration(v.contentDetails?.duration || '');

            songMap[vid].views = views;
            songMap[vid].viewsFormatted = formatViewsEs(views);
            songMap[vid].duration = duration;
            songMap[vid].likes = likes;
            if (v.snippet?.thumbnails?.high?.url) {
              songMap[vid].thumb = v.snippet.thumbnails.high.url;
            }
          });
        }
      }

      const allVideos = Object.values(songMap);

      // Top 50: Sorted descending by viewCount
      const top50 = [...allVideos].sort((a: any, b: any) => b.views - a.views).slice(0, 50);

      // Joyas Ocultas: Filtered for music tracks with lower views, sorted ascending
      const hiddenGems = [...allVideos]
        .sort((a: any, b: any) => a.views - b.views)
        .slice(0, 25);

      res.setHeader('Cache-Control', 'public, s-maxage=14400, stale-while-revalidate=86400');
      return res.status(200).json({
        success: true,
        total: allVideos.length,
        items: top50,
        top: top50,
        // Top de cada artista: en el top general Diosmasgym ocupa los 50 lugares y el filtro
        // "Juan 614" se quedaba vacio
        topByArtist: {
          diosmasgym: [...allVideos].filter((v: any) => !/juan/i.test(v.channel)).sort((a: any, b: any) => b.views - a.views).slice(0, 50),
          juan614: [...allVideos].filter((v: any) => /juan/i.test(v.channel)).sort((a: any, b: any) => b.views - a.views).slice(0, 50),
        },
        hiddenGems: hiddenGems
      });
    } catch (err: any) {
      console.error('[youtube-top] Error:', err);
      return res.status(200).json({ success: false, items: [], top: [], hiddenGems: [] });
    }
  }

  // -------------------------------------------------------------
  // ACTION: LINKS
  // -------------------------------------------------------------
  if (action === 'links') {
    const artist = req.query.artist as string;
    const isJuan = artist === 'juan614';
    const fileName = isJuan ? 'links_juan614.json' : 'links.json';
    const TMP_LINKS_FILE = path.join('/tmp', fileName);
    const SEED_LINKS_FILE = path.join(process.cwd(), 'data', fileName);
    // Utilizamos un GS_LINKS_URL separado o reutilizamos el de lyrics si el usuario configura su Apps Script para manejar "action=save-links"
    const GS_LINKS_URL = process.env.GS_LINKS_URL || process.env.GS_LYRICS_URL || 'https://script.google.com/macros/s/AKfycbz6lGyxzBH1rW_1E48LUf35EAKobx5mQ7mY-CgbwHAqVxYUt3J2X6B1drql4MamRhMqkw/exec';

    const defaultProfile = isJuan ? {
      name: "Juan 614",
      bio: "Corridos, banda sinaloense y calle con propósito",
      avatar: "/logo-juan614-v2.png"
    } : { 
      name: "Diosmasgym", 
      bio: "El Arsenal de Fe | Música, Disciplina y Transformación", 
      avatar: "/logo-diosmasgym.png" 
    };

    const readLinksFromDisk = () => {
      try {
        if (fs.existsSync(TMP_LINKS_FILE)) {
          return JSON.parse(fs.readFileSync(TMP_LINKS_FILE, 'utf-8'));
        }
      } catch {}
      try {
        if (fs.existsSync(SEED_LINKS_FILE)) {
          return JSON.parse(fs.readFileSync(SEED_LINKS_FILE, 'utf-8'));
        }
      } catch {}
      return { links: [], profile: defaultProfile };
    };

    if (req.method === 'GET') {
      const isRefresh = req.query.refresh === 'true' || req.query.refresh === '1';
      const cacheHeader = isRefresh ? 'no-store, max-age=0' : 'public, s-maxage=300, stale-while-revalidate=3600';
      const claveBio = `bio/${isJuan ? 'juan614' : 'diosmasgym'}`;
      // Con la base de datos: los links se leen de ahi (la primera vez se copian de la hoja)
      if (dbActiva()) {
        try {
          const guardados = await dbLeerDoc<any>(claveBio);
          if (guardados && Array.isArray(guardados.links)) {
            res.setHeader('Cache-Control', cacheHeader);
            return res.status(200).json(guardados);
          }
        } catch (e) {
          console.error('[links GET] base de datos:', (e as any)?.message);
        }
      }
      try {
        // 1. Try fetching from Google Sheets (most up-to-date)
        if (GS_LINKS_URL) {
          try {
            // Sin limite, Apps Script llego a tardar 71 s y la bio se quedaba cargando
            const gsRes = await fetch(`${GS_LINKS_URL}?action=list-links&artist=${isJuan ? 'juan614' : 'diosmasgym'}&t=${Date.now()}`, { signal: AbortSignal.timeout(6000) });
            if (gsRes.ok) {
              const gsData = await gsRes.json();
              if (gsData && gsData.links) {
                if (dbActiva()) {
                  try { if (!(await dbLeerDoc(claveBio))) await dbGuardarDoc(claveBio, gsData); }
                  catch (e) { console.error('[links GET] copiar a la base de datos:', (e as any)?.message); }
                }
                // Cache in /tmp
                try { fs.writeFileSync(TMP_LINKS_FILE, JSON.stringify(gsData, null, 2)); } catch {}
                res.setHeader('Cache-Control', cacheHeader);
                return res.status(200).json(gsData);
              }
            }
          } catch (e) {
            console.error('[links GET] Google Sheets fetch error:', e);
          }
        }
        
        // 2. Fallback to /tmp or seed
        const localData = readLinksFromDisk();
        res.setHeader('Cache-Control', cacheHeader);
        return res.status(200).json(localData);
      } catch (error) {
        return res.status(500).json({ error: 'Error reading links' });
      }
    }

    if (req.method === 'POST') {
      if (!verifyAdminPassword(req)) {
        return res.status(401).json({ error: 'Unauthorized: Admin password required' });
      }
      try {
        let data = req.body;
        if (typeof data === 'string') { try { data = JSON.parse(data); } catch {} }

        // Con la base de datos: ahi queda guardado; la hoja se actualiza despues como copia
        if (dbActiva()) {
          if (!data || typeof data !== 'object' || !Array.isArray(data.links)) {
            return res.status(400).json({ error: 'Faltan los links' });
          }
          await dbGuardarDoc(`bio/${isJuan ? 'juan614' : 'diosmasgym'}`, data);
          if (GS_LINKS_URL) {
            waitUntil(fetch(GS_LINKS_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain' },
              body: JSON.stringify({ action: 'save-links', artist: isJuan ? 'juan614' : 'diosmasgym', data }),
              signal: AbortSignal.timeout(20000)
            }).then(() => undefined).catch(e => console.error('[links POST] copia en la hoja:', e?.message)));
          }
          return res.status(200).json({ success: true, message: 'Guardado en la base de datos' });
        }

        // 1. Save to /tmp
        try {
          fs.writeFileSync(TMP_LINKS_FILE, JSON.stringify(data, null, 2));
        } catch (e) {
          console.error('[links POST] /tmp write error:', e);
        }

        // 2. Sync to Google Sheets
        if (GS_LINKS_URL) {
          try {
            await fetch(GS_LINKS_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain' },
              body: JSON.stringify({ 
                action: 'save-links', 
                artist: isJuan ? 'juan614' : 'diosmasgym',
                data: data 
              })
            });
          } catch (e) {
            console.error('[links POST] Google Sheets sync error:', e);
          }
        }

        return res.status(200).json({ success: true, message: "Saved locally and synced to GS" });
      } catch (error) {
        return res.status(500).json({ error: 'Error saving links' });
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  }

  // -------------------------------------------------------------
  // ACTION: LYRICS (Gestión nativa y almacenamiento directo de letras)
  // -------------------------------------------------------------
  if (action === 'lyrics') {
    // Google Sheets es el almacen persistente; la copia rapida (Blob) es lo que se sirve.
    // On Vercel, process.cwd() is read-only. /tmp is only a per-instance cache.
    const GS_LYRICS_URL = GS_LYRICS_URL_VALUE();

    const writeLyricsToDisk = (lyrics: any[]) => {
      try {
        // Save to /tmp (needed for Vercel functions compatibility)
        fs.writeFileSync(TMP_LYRICS_FILE, JSON.stringify({ lyrics }, null, 2));
        
        // If we are running locally (not on Vercel), save permanently to data/lyrics.json
        if (!process.env.VERCEL) {
          const localPath = path.join(process.cwd(), 'data', 'lyrics.json');
          fs.writeFileSync(localPath, JSON.stringify({ lyrics }, null, 2));
          console.log('[lyrics] Letra guardada permanentemente en local:', localPath);
        }
      } catch (e) {
        console.error('[lyrics] write error:', e);
      }
    };

    if (req.method === 'GET') {
      const isRefresh = req.query.refresh === 'true' || req.query.refresh === '1';
      // Cache corta: con 1h (+24h stale) una letra recien guardada no aparecia en /letra/:id
      // hasta horas despues (el HTML del servidor la mostraba y al hidratar desaparecia).
      // ?todas=1 (solo admin) incluye las letras ocultas por la migracion, para las herramientas del panel
      const todas = req.query.todas === '1' && verifyAdminPassword(req);
      const cacheHeader = isRefresh || todas ? 'no-store, max-age=0' : 'public, s-maxage=300, stale-while-revalidate=86400';
      try {
        // Copia rapida al instante; refresh=1 (admin) fuerza leer Google Sheets en el momento
        const lyricsList = todas ? await getLyricsList(isRefresh) : await getLetrasPublicas(isRefresh);
        res.setHeader('Cache-Control', cacheHeader);
        return res.status(200).json({ lyrics: lyricsList });
      } catch (error: any) {
        return res.status(500).json({ error: 'Error reading lyrics', details: error.message });
      }
    }

    if (req.method === 'POST') {
      if (!verifyAdminPassword(req)) {
        return res.status(401).json({ error: 'Unauthorized: Admin password required' });
      }
      try {
        let bodyData = req.body;
        if (typeof bodyData === 'string') {
          try { bodyData = JSON.parse(bodyData); } catch {}
        }

        // Con la base de datos: la letra se guarda ahi y la hoja queda como copia
        if (dbActiva()) {
          const esUna = bodyData && !Array.isArray(bodyData) && !Array.isArray(bodyData?.lyrics) && (bodyData.title || bodyData.id);
          if (!esUna) {
            // La lista completa ya no se reemplaza de golpe (los borrados van por sheet-proxy action=delete)
            return res.status(200).json({ success: true, message: 'Sin cambios', lyrics: await getLyricsList() });
          }
          // Si ya existe se respeta su id (los enlaces /letra/:id lo usan)
          const letra = {
            ...(bodyData.id ? { id: String(bodyData.id) } : {}),
            title: bodyData.title || 'Sin título',
            artist: bodyData.artist || 'Diosmasgym',
            content: bodyData.content || bodyData.lyrics || '',
            date: bodyData.date || new Date().toISOString(),
            status: bodyData.status || 'LIVE',
            ...(bodyData.album ? { album: String(bodyData.album), track: Number(bodyData.track) || undefined } : {})
          };
          const porDefecto = { id: generateSlug(`${letra.artist}-${letra.title}`) };
          try {
            await importarLetrasDeSheets();
            await subirLetrasPendientes();
            const guardada = await dbGuardarLetra(letra, porDefecto);
            // La copia en la hoja va despues de responder: ya no hay que esperar al Apps Script
            waitUntil(copiarLetraAHoja(guardada).then(c => { if (!c.ok) console.error('[lyrics POST] copia en la hoja:', c.error); }));
            return res.status(200).json({
              success: true, guardadaEnBaseDeDatos: true,
              message: 'Letra guardada correctamente en el sitio web',
              lyrics: await getLyricsList()
            });
          } catch (e: any) {
            // La base no responde (p. ej. cuota gratis agotada): se guarda en la hoja como antes
            // y se anota para pasarla a la base cuando vuelva.
            console.error('[lyrics POST] base de datos no disponible, se guarda en la hoja:', e?.message);
            await anotarLetraPendiente({ op: 'save', letra, porDefecto });
          }
        }

        // Base: la lista completa (copia rapida). /tmp puede ser de otra instancia y estar incompleto.
        let currentLyrics = await getLyricsList();
        const isSingleLyric = !Array.isArray(bodyData) && !Array.isArray(bodyData?.lyrics);

        if (Array.isArray(bodyData)) {
          currentLyrics = bodyData;
        } else if (bodyData && Array.isArray(bodyData.lyrics)) {
          currentLyrics = bodyData.lyrics;
        } else if (bodyData && (bodyData.title || bodyData.id)) {
          const lyricItem = {
            id: bodyData.id || generateSlug(`${bodyData.artist || 'Diosmasgym'}-${bodyData.title}`),
            title: bodyData.title || 'Sin título',
            artist: bodyData.artist || 'Diosmasgym',
            content: bodyData.content || bodyData.lyrics || '',
            date: bodyData.date || new Date().toISOString(),
            status: bodyData.status || 'LIVE',
            // Canciones hermanas: mismo EP o album
            ...(bodyData.album ? { album: String(bodyData.album), track: Number(bodyData.track) || undefined } : {})
          };
          const existingIdx = currentLyrics.findIndex(l => l.id === lyricItem.id || generateSlug(l.title) === generateSlug(lyricItem.title));
          if (existingIdx >= 0) {
            currentLyrics[existingIdx] = { ...currentLyrics[existingIdx], ...lyricItem };
          } else {
            currentLyrics.unshift(lyricItem);
          }
        }

        // Save to /tmp (fast, for this instance)
        writeLyricsToDisk(currentLyrics);

        // Sync to Google Sheets (primary persistent store — AWAIT to ensure it saves).
        // /tmp es solo cache por instancia de Vercel: si esta sincronizacion falla en silencio,
        // la letra "se guarda" un momento pero desaparece en la siguiente peticion (otra instancia
        // sin ese /tmp) porque nunca quedo en el almacen persistente real.
        if (GS_LYRICS_URL) {
          try {
            const saveTitle = (bodyData && (bodyData.title || bodyData.name)) || '';
            const saveArtist = (bodyData && bodyData.artist) || 'Diosmasgym';
            const saveContent = (bodyData && (bodyData.content || bodyData.lyrics)) || '';

            if (saveTitle && saveContent) {
              const queryString = new URLSearchParams({
                action: 'save',
                secret: GS_SYNC_SECRET(),
                title: saveTitle,
                artist: saveArtist
              }).toString();

              const gsSaveRes = await fetch(`${GS_LYRICS_URL}${GS_LYRICS_URL.includes('?') ? '&' : '?'}${queryString}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'save',
                  secret: GS_SYNC_SECRET(),
                  title: saveTitle,
                  artist: saveArtist,
                  content: saveContent,
                  date: new Date().toISOString(),
                  ...(bodyData?.album ? { album: String(bodyData.album), track: Number(bodyData.track) || '' } : {})
                })
              });
              const gsRawBody = await gsSaveRes.text();
              let gsBody: any = null;
              try { gsBody = JSON.parse(gsRawBody); } catch { /* respuesta de texto plano */ }
              const gsRejected = !gsSaveRes.ok || (gsBody && (gsBody.error || gsBody.success === false || gsBody.status === 'error'));

              if (gsRejected) {
                console.error('[lyrics POST] Google Sheets rechazo la sincronizacion:', gsSaveRes.status, gsRawBody.slice(0, 300));
                return res.status(200).json({
                  success: true,
                  syncedToSheets: false,
                  message: 'Se guardó solo en la caché temporal del servidor: Google Sheets rechazó la sincronización, así que puede no quedar guardada de verdad. Reintenta o revisa el Apps Script de letras.',
                  sheetsError: gsBody?.error || gsBody?.message || `Google Sheets respondió ${gsSaveRes.status}`,
                  lyrics: currentLyrics
                });
              }
            }
          } catch (gsErr: any) {
            console.error('[lyrics POST] Google Sheets sync error:', gsErr);
            return res.status(200).json({
              success: true,
              syncedToSheets: false,
              message: 'Se guardó solo en la caché temporal del servidor: no se pudo contactar Google Sheets, así que puede no quedar guardada de verdad. Reintenta en unos segundos.',
              sheetsError: gsErr?.message || String(gsErr),
              lyrics: currentLyrics
            });
          }
        }

        // Ya quedo en Sheets: actualizar la copia rapida para que la letra se vea de inmediato en todo el sitio
        if (isSingleLyric) {
          try { await saveSnapshot('lyrics', JSON.stringify(currentLyrics)); } catch (e) { console.error('[lyrics POST] copia rapida:', e); }
        }

        return res.status(200).json({ success: true, syncedToSheets: true, message: 'Letra guardada correctamente en el sitio web', lyrics: currentLyrics });
      } catch (error: any) {
        return res.status(500).json({ error: 'Error saving lyrics', details: error.message });
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  }


  // -------------------------------------------------------------
  // ACTION: MUSIC
  // -------------------------------------------------------------
  if (action === 'music') {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const artist = String(req.query.artist || '').toLowerCase();
    const refresh = !!req.query.refresh;

    if (!artist) {
      return res.status(400).json({ error: 'Artist parameter is required' });
    }
    if (artist !== 'diosmasgym' && artist !== 'juan614') {
      return res.status(404).json({ error: 'Artist not found' });
    }

    try {
      // Copia rapida al instante; refresh fuerza leer la hoja de Google en el momento
      // ?todas=1 (solo admin) incluye las canciones ya migradas, para el panel de migracion
      const todas = req.query.todas === '1' && verifyAdminPassword(req);
      const csvData = await getCatalogCsv(artist, refresh, todas);
      res.setHeader('Cache-Control', refresh || todas
        ? 'no-store, no-cache, must-revalidate, proxy-revalidate'
        : 'public, s-maxage=900, stale-while-revalidate=86400');
      res.setHeader('Content-Type', 'text/csv');
      return res.status(200).send(csvData);
    } catch (error: any) {
      console.error(`Error fetching music for ${artist}:`, error);
      return res.status(500).json({ error: 'Internal Server Error', details: error.message });
    }
  }

  // -------------------------------------------------------------
  // ACTION: MAINTENANCE
  // -------------------------------------------------------------
  if (action === 'maintenance') {
    // CDN de 1 min: antes era de 10 s y cada visita casi siempre ejecutaba la funcion (gasta CPU de Vercel)
    const MAINT_CACHE = 'public, s-maxage=60, stale-while-revalidate=60';
    const CONFIG_FILE = path.join(process.cwd(), 'data', 'maintenance.json');
    const CLOUD_URL = 'https://script.google.com/macros/s/AKfycbwg6vqZAc7VYmj3pRu85wnS7fsBWw1801ymY_XdcMBn3uShOK0k9T0rZC7SfbYxgr8R4g/exec';

    if (req.method === 'GET') {
      // Con la base de datos se lee de ahi (rapido); la primera vez se copia de la hoja
      if (dbActiva()) {
        try {
          const guardado = await dbLeerDoc<{ enabled: boolean; videoUrl: string }>('config/mantenimiento');
          if (guardado) {
            res.setHeader('Cache-Control', MAINT_CACHE);
            return res.status(200).json({ enabled: !!guardado.enabled, videoUrl: guardado.videoUrl || '/outros/Robot_performing_dumbbell_curls_202605312331.mp4' });
          }
        } catch (e) {
          console.error('[maintenance] base de datos:', (e as any)?.message);
        }
      }
      try {
        {
          const rows = await getMainSheetRows();
          const configRows = rows.filter((r: any) => r.Artista === 'CONFIG_MAINTENANCE');
          if (configRows.length > 0) {
            const lastConfig = configRows[configRows.length - 1];
            const config = {
              enabled: lastConfig.name === 'true' || lastConfig.name === true,
              videoUrl: lastConfig.audioUrl || '/outros/Robot_performing_dumbbell_curls_202605312331.mp4'
            };
            if (dbActiva()) {
              try { if (!(await dbLeerDoc('config/mantenimiento'))) await dbGuardarDoc('config/mantenimiento', config); }
              catch (e) { console.error('[maintenance] copiar a la base de datos:', (e as any)?.message); }
            }
            // Cache corta en el CDN: la portada consulta esto en cada visita y
            // Apps Script tarda segundos; un cambio tarda como mucho ~30 s en verse
            res.setHeader('Cache-Control', MAINT_CACHE);
            return res.status(200).json(config);
          }
        }
      } catch (err) {
        console.warn("[api/common/maintenance] Google Sheet GET failed, falling back to local file:", err);
      }

      try {
        if (!fs.existsSync(CONFIG_FILE)) {
          return res.status(200).json({
            enabled: false,
            videoUrl: '/outros/Robot_performing_dumbbell_curls_202605312331.mp4'
          });
        }
        const data = fs.readFileSync(CONFIG_FILE, 'utf-8');
        // Tambien en el respaldo: si Apps Script esta lento, no repetir la espera en cada visita
        res.setHeader('Cache-Control', MAINT_CACHE);
        return res.status(200).json(JSON.parse(data));
      } catch (error) {
        return res.status(500).json({ error: 'Error reading maintenance configuration' });
      }
    }

    if (req.method === 'POST') {
      if (!verifyAdminPassword(req)) {
        return res.status(401).json({ error: 'Unauthorized: Admin password required' });
      }
      
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch (e) {}
      }
      const { enabled, videoUrl } = body || {};
      const configData = {
        enabled: !!enabled,
        videoUrl: videoUrl || '/outros/Robot_performing_dumbbell_curls_202605312331.mp4'
      };

      let cloudSuccess = false;
      let cloudErrorMsg = '';
      let guardadoEnDb = false;
      if (dbActiva()) {
        // Si falla no se sigue: el sitio lee de la base de datos y veria el valor viejo
        try { await dbGuardarDoc('config/mantenimiento', configData); guardadoEnDb = true; }
        catch (e: any) { return res.status(500).json({ error: 'No se pudo guardar en la base de datos', details: e?.message }); }
      }

      try {
        const params = new URLSearchParams();
        params.append('Artista', 'CONFIG_MAINTENANCE');
        params.append('name', configData.enabled ? 'true' : 'false');
        params.append('audioUrl', configData.videoUrl);
        params.append('releaseDate', new Date().toISOString().split('T')[0]);

        const response = await fetch(CLOUD_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: addMainSheetSecret(params).toString()
        });
        if (response.ok) {
          cloudSuccess = true;
          refreshMainSheetSoon();
        } else {
          cloudErrorMsg = `Google Sheet response status ${response.status}`;
        }
      } catch (err: any) {
        cloudErrorMsg = err.message || String(err);
      }

      try {
        const dir = path.dirname(CONFIG_FILE);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(configData, null, 2));
      } catch (localErr) {
        if (!cloudSuccess && !guardadoEnDb) {
          console.error("Both cloud (Google Sheets) and local writes failed:", localErr);
          return res.status(500).json({ 
            error: 'Error saving maintenance configuration', 
            details: `Cloud failed: ${cloudErrorMsg}. Local failed: ${(localErr as any).message}` 
          });
        }
      }

      return res.status(200).json({ success: true, message: 'Maintenance configuration saved successfully' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  }

  // -------------------------------------------------------------
  // ACTION: MURO DE ORACION
  // -------------------------------------------------------------
  if (action === 'oraciones') {
    let body: any = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    const isAdmin = verifyAdminPassword(req);
    const view = (o: Oracion) => ({ id: o.id, name: o.name, text: o.text, createdAt: o.createdAt, count: (o.count || 0) + (oracionDeltas.get(o.id) || 0), ...(isAdmin ? { status: o.status } : {}) });

    if (req.method === 'GET') {
      const all = req.query.all === '1' && isAdmin;
      const list = await readOraciones(all);
      res.setHeader('Cache-Control', all ? 'no-store' : 'public, s-maxage=60, stale-while-revalidate=600');
      return res.status(200).json(list.filter(o => all || o.status === 'aprobada').slice(0, all ? 300 : 60).map(view));
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const op = String(body.op || 'nueva');
    const ip = getClientIp(req);

    if (op === 'orar') {
      const id = String(body.id || '');
      if (!rateLimit(oracionPrayMap, ip, 60, 3600000)) return res.status(429).json({ error: 'Demasiados intentos.' });
      if (dbActiva()) {
        // En la base de datos cada "Estoy orando" se suma al momento, sin perder ninguno
        try {
          await importarOracionesDeBlob();
          const count = await dbOrar(id);
          if (count === null) return res.status(404).json({ error: 'No encontrada' });
          oracionesCache = null;
          return res.status(200).json({ count });
        } catch (e: any) {
          console.error('[oraciones] orar:', e?.message);
          return res.status(503).json({ error: 'No pudimos sumar tu oración ahora. Intenta más tarde.' });
        }
      }
      const list = await readOraciones();
      if (!list.some(o => o.id === id && o.status === 'aprobada')) return res.status(404).json({ error: 'No encontrada' });
      oracionDeltas.set(id, (oracionDeltas.get(id) || 0) + 1);
      waitUntil(flushOracionDeltas().catch(e => console.error('[oraciones] flush:', e?.message)));
      const o = list.find(x => x.id === id)!;
      return res.status(200).json({ count: (o.count || 0) + (oracionDeltas.get(id) || 0) });
    }

    if (op === 'aprobar' || op === 'borrar') {
      if (!isAdmin) return res.status(401).json({ error: 'No autorizado' });
      if (dbActiva()) {
        try {
          await importarOracionesDeBlob();
          await pasarOracionesPendientes();
          const id = String(body.id || '');
          if (op === 'borrar') await dbBorrarOracion(id); else await dbAprobarOracion(id);
          oracionesCache = null;
          return res.status(200).json({ success: true });
        } catch (e: any) {
          console.error('[oraciones] aprobar/borrar:', e?.message);
          return res.status(503).json({ error: 'La base de datos no responde por ahora; intenta más tarde.' });
        }
      }
      await flushOracionDeltas(true);
      const list = await readOraciones(true);
      const id = String(body.id || '');
      const next = op === 'borrar' ? list.filter(o => o.id !== id) : list.map(o => o.id === id ? { ...o, status: 'aprobada' as const } : o);
      await saveOraciones(next);
      return res.status(200).json({ success: true });
    }

    // Nueva peticion (queda pendiente hasta que el admin la apruebe)
    if (body.website) return res.status(200).json({ success: true }); // trampa para bots
    if (!rateLimit(oracionPostMap, ip, 3, 3600000)) return res.status(429).json({ error: 'Ya enviaste varias peticiones. Intenta más tarde.' });
    const clean = (v: any, max: number) => String(v ?? '').replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
    const name = clean(body.name, 40) || 'Anónimo';
    const text = clean(body.text, 500);
    if (text.length < 15) return res.status(400).json({ error: 'Escribe tu petición (al menos 15 caracteres).' });
    if (/https?:\/\/|www\.|\.com\b/i.test(text + name)) return res.status(400).json({ error: 'Por favor no incluyas enlaces.' });
    try {
      const item: Oracion = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, text, createdAt: Date.now(), status: 'pendiente', count: 0 };
      if (dbActiva()) {
        try {
          await importarOracionesDeBlob();
          await dbAgregarOraciones([item]);
        } catch (e: any) {
          console.error('[oraciones] base de datos, se guarda en Blob:', e?.message);
          await guardarOracionPendiente(item);
        }
        oracionesCache = null;
      } else {
        await flushOracionDeltas(true);
        const list = await readOraciones(true);
        await saveOraciones([item, ...list]);
      }
      waitUntil(avisarAdmin('🙏 Nueva petición de oración', `${name}: ${text}`, '/admin/oraciones'));
      return res.status(200).json({ success: true });
    } catch (e: any) {
      console.error('[oraciones] save:', e?.message);
      return res.status(500).json({ error: 'No pudimos guardar tu petición. Intenta de nuevo.' });
    }
  }

  // -------------------------------------------------------------
  // ACTION: RUTINAS (lectura publica; edicion e imagenes solo admin)
  // -------------------------------------------------------------
  if (action === 'rutinas') {
    let body: any = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    const isAdmin = verifyAdminPassword(req);

    if (req.method === 'GET') {
      const all = req.query.all === '1';
      if (all && !isAdmin) return res.status(401).json({ error: 'No autorizado' });
      const data = await readRutinas(all);
      res.setHeader('Cache-Control', all ? 'no-store' : 'public, s-maxage=3600, stale-while-revalidate=86400');
      if (!data) return res.status(200).json({ data: null });
      return res.status(200).json({ data: all ? data : { ...data, rutinas: data.rutinas.filter((r: any) => !r.oculta) } });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!isAdmin) return res.status(401).json({ error: 'No autorizado' });
    const op = String(body.op || '');

    if (op === 'guardar') {
      if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(500).json({ error: 'Falta BLOB_READ_WRITE_TOKEN en el servidor' });
      const data = sanitizeRutinas(body.data);
      if (!data) return res.status(400).json({ error: 'Datos inválidos: debe haber al menos una parte del cuerpo' });
      try {
        await writeBlobSnapshot('rutinas', { savedAt: Date.now(), body: JSON.stringify(data) });
        rutinasCache = { data, at: Date.now() };
        return res.status(200).json({ success: true, rutinas: data.rutinas.length });
      } catch (e: any) {
        return res.status(500).json({ error: 'No se pudo guardar', details: e?.message });
      }
    }

    if (op === 'imagen') {
      const m = String(body.imageBase64 || '').match(/^data:image\/(jpeg|png|gif|webp);base64,(.+)$/);
      if (!m) return res.status(400).json({ error: 'Imagen inválida (JPG, PNG, GIF o WEBP)' });
      const buffer = Buffer.from(m[2], 'base64');
      if (!buffer.length || buffer.length > 4 * 1024 * 1024) return res.status(413).json({ error: 'Imagen vacía o demasiado pesada (máx. 4 MB)' });
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
      let imageUrl = '';
      if (process.env.BLOB_READ_WRITE_TOKEN) {
        try {
          const blob = await blobPut(`rutinas/img-${Date.now()}.${ext}`, buffer, { access: 'public', contentType: `image/${m[1]}`, addRandomSuffix: true });
          imageUrl = blob.url;
        } catch (_) { /* tienda privada: probar ImgBB */ }
      }
      if (!imageUrl && process.env.IMGBB_API_KEY) {
        try {
          const params = new URLSearchParams({ key: process.env.IMGBB_API_KEY.trim(), image: m[2] });
          const r = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: params });
          const j: any = await r.json().catch(() => ({}));
          if (j?.success) imageUrl = j.data.url;
        } catch (_) { /* sin alojamiento */ }
      }
      if (!imageUrl) return res.status(500).json({ error: 'No se pudo alojar la imagen (Blob público o IMGBB_API_KEY)' });
      return res.status(200).json({ url: imageUrl });
    }

    return res.status(400).json({ error: 'Operación desconocida' });
  }

  // -------------------------------------------------------------
  // ACTION: MIGRACION (avance de la migracion del catalogo a TooLost; solo admin)
  // -------------------------------------------------------------
  if (action === 'migracion') {
    if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'GET') {
      const snap = await readBlobSnapshot('migracion');
      let data: any = null;
      try { data = snap ? JSON.parse(snap.body) : null; } catch { data = null; }
      return res.status(200).json({ data });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!dbActiva() && !process.env.BLOB_READ_WRITE_TOKEN) return res.status(500).json({ error: 'Falta BLOB_READ_WRITE_TOKEN en el servidor' });
    let body: any = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    const txt = (v: any, max: number) => (typeof v === 'string' ? v.slice(0, max) : undefined);
    const ESTADOS = ['pendiente', 'preparando', 'subido', 'publicado', 'omitir'];
    const discos: Record<string, any> = {};
    Object.entries(body?.data?.discos || {}).slice(0, 2000).forEach(([k, v]: [string, any]) => {
      if (!v || typeof v !== 'object' || k.length > 300) return;
      discos[k.slice(0, 300)] = {
        estado: ESTADOS.includes(v.estado) ? v.estado : 'pendiente',
        genero: txt(v.genero, 60), genero2: txt(v.genero2, 60), nota: txt(v.nota, 500),
        upc: txt(v.upc, 40), fecha: typeof v.fecha === 'number' ? v.fecha : undefined,
      };
    });
    const pistas: Record<string, boolean> = {};
    Object.entries(body?.data?.pistas || {}).slice(0, 5000).forEach(([k, v]) => { if (/^[\w-]{11}$/.test(k) && v === true) pistas[k] = true; });
    // Estado de cada cancion suelta; subido/publicado tambien la cuenta como migrada
    const estadosPista: Record<string, string> = {};
    Object.entries(body?.data?.estadosPista || {}).slice(0, 5000).forEach(([k, v]: [string, any]) => {
      if (!/^[\w-]{11}$/.test(k) || !ESTADOS.includes(v) || v === 'pendiente') return;
      estadosPista[k] = v;
      if (v === 'subido' || v === 'publicado') pistas[k] = true; else delete pistas[k];
    });
    const data = { discos, pistas, estadosPista, updatedAt: Date.now() };
    try {
      await writeBlobSnapshot('migracion', { savedAt: Date.now(), body: JSON.stringify(data) });
      migradasCache = null;
      vigenciaCache = null;
      return res.status(200).json({ success: true, updatedAt: data.updatedAt });
    } catch (e: any) {
      return res.status(500).json({ error: 'No se pudo guardar', details: e?.message });
    }
  }

  // -------------------------------------------------------------
  // ACTION: TESTIMONIOS (envío público moderado)
  // Los envíos se guardan en la hoja como CONFIG_TESTIMONIO_PENDIENTE (el prefijo
  // CONFIG_ hace que los lanzamientos los ignoren). Para publicar uno, cambia esa
  // celda "Artista" a CONFIG_TESTIMONIO en la hoja.
  // -------------------------------------------------------------
  if (action === 'testimonios') {
    const CLOUD_URL = 'https://script.google.com/macros/s/AKfycbwg6vqZAc7VYmj3pRu85wnS7fsBWw1801ymY_XdcMBn3uShOK0k9T0rZC7SfbYxgr8R4g/exec';

    if (req.method === 'GET') {
      // Si Apps Script falla o tarda, se sirve lo ultimo bueno (o vacio) con cache
      // corta, para no hacer esperar ~6 s a cada visitante.
      const serveFallback = () => {
        res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=86400');
        return res.status(200).json(lastTestimonios || []);
      };
      // Con la base de datos: el sitio ve los aprobados; el panel (?all=1) ve todos
      if (dbActiva()) {
        try {
          await dbImportarTestimoniosSiFalta(() => getMainSheetRows());
          const todos = req.query.all === '1' && verifyAdminPassword(req);
          const lista = await dbLeerTestimonios(!todos);
          if (todos) {
            res.setHeader('Cache-Control', 'no-store');
            return res.status(200).json(lista);
          }
          const items = lista.map(t => ({ id: t.id, text: t.text, name: t.name, location: t.location }));
          lastTestimonios = items;
          res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=600');
          return res.status(200).json(items);
        } catch (e) {
          console.error('[testimonios] base de datos, se usa la hoja:', (e as any)?.message);
        }
      }
      try {
        const rows = await getMainSheetRows();
        const items = (Array.isArray(rows) ? rows : [])
          .filter((r: any) => r.Artista === 'CONFIG_TESTIMONIO' && r.name)
          .map((r: any, i: number) => {
            const [author, location] = String(r.audioUrl || '').split('||');
            return {
              id: i + 1,
              text: String(r.name).slice(0, 800),
              name: (author || 'Anónimo').slice(0, 60),
              location: (location || '').slice(0, 80)
            };
          })
          .reverse();
        lastTestimonios = items;
        res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=600');
        return res.status(200).json(items);
      } catch {
        return serveFallback();
      }
    }

    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') {
        try { body = JSON.parse(body); } catch { body = {}; }
      }
      // Panel: publicar o borrar un testimonio
      if (body?.op === 'aprobar' || body?.op === 'borrar') {
        if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
        if (!dbActiva()) return res.status(501).json({ error: 'La base de datos no esta conectada' });
        try {
          await dbImportarTestimoniosSiFalta(() => getMainSheetRows());
          if (body.op === 'aprobar') await dbAprobarTestimonio(String(body.id || ''));
          else await dbBorrarTestimonio(String(body.id || ''));
          return res.status(200).json({ success: true });
        } catch (e: any) {
          return res.status(500).json({ error: e?.message });
        }
      }
      if (!checkTestimonioLimit(getClientIp(req))) {
        return res.status(429).json({ error: 'Demasiados envíos. Intenta más tarde.' });
      }
      const clean = (v: any, max: number) => String(v ?? '').replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
      // Campo trampa para bots: si viene lleno, fingimos éxito sin guardar
      if (body?.website) return res.status(200).json({ success: true });

      const name = clean(body?.name, 60);
      const location = clean(body?.location, 80);
      const text = clean(body?.text, 800);
      if (!name || text.length < 50) {
        return res.status(400).json({ error: 'Escribe tu nombre y un testimonio de al menos 50 caracteres.' });
      }
      if (/https?:\/\/|www\./i.test(text + name + location)) {
        return res.status(400).json({ error: 'Por favor no incluyas enlaces.' });
      }

      if (dbActiva()) {
        try {
          await dbImportarTestimoniosSiFalta(() => getMainSheetRows());
          await dbAgregarTestimonio({ name, location, text, createdAt: Date.now(), status: 'pendiente' });
          waitUntil(avisarAdmin(`⭐ Nuevo testimonio de ${name}${location ? ` (${location})` : ''}`, text, '/admin/testimonios'));
          return res.status(200).json({ success: true });
        } catch (e) {
          console.error('[testimonios] base de datos, se usa la hoja:', (e as any)?.message);
        }
      }

      try {
        const params = new URLSearchParams();
        params.append('Artista', 'CONFIG_TESTIMONIO_PENDIENTE');
        params.append('name', text);
        params.append('audioUrl', `${name}||${location}`);
        params.append('releaseDate', new Date().toISOString().split('T')[0]);
        const response = await fetch(CLOUD_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: addMainSheetSecret(params).toString()
        });
        if (!response.ok) throw new Error(`Sheet status ${response.status}`);
        return res.status(200).json({ success: true });
      } catch (err) {
        console.error('[api/common/testimonios] save failed:', err);
        return res.status(500).json({ error: 'No pudimos guardar tu testimonio. Intenta de nuevo.' });
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  }

  // -------------------------------------------------------------
  // ACTION: SHEET PROXY
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // ACTION: LANZAMIENTOS (editar o borrar desde el panel; solo con Neon conectado)
  // -------------------------------------------------------------
  if (action === 'lanzamientos') {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'GET') {
      // Lo lee el aviso de estrenos de musica.diosmasgym.com en cada visita: copia en la CDN 5 min
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      try { return res.status(200).json({ baseDeDatos: dbActiva(), lanzamientos: await leerLanzamientos() }); }
      catch (e: any) { return res.status(500).json({ error: e?.message }); }
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
    if (!dbActiva()) return res.status(501).json({ error: 'La base de datos no esta conectada' });
    let body: any = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    try {
      const id = body.id ? String(body.id) : undefined;
      if (body.op === 'borrar') {
        // Uno guardado mientras la base estaba caida solo existe en la lista de pendientes
        if (id && await borrarLanzamientoPendiente(id)) return res.status(200).json({ success: true });
        await importarLanzamientosDeSheets();
        await dbBorrarLanzamiento(id || '');
        return res.status(200).json({ success: true });
      }
      const l = limpiarLanzamiento(body);
      if (!l) return res.status(400).json({ error: 'Falta el titulo o la fecha (AAAA-MM-DD)' });
      return res.status(200).json({ success: true, lanzamiento: await guardarLanzamiento(l, id) });
    } catch (e: any) {
      return res.status(500).json({ error: e?.message });
    }
  }

  if (action === 'sheet-proxy') {
    try {
      const script = (req.query.script as string) || 'main';
      const GS_MAIN_URL = 'https://script.google.com/macros/s/AKfycbwg6vqZAc7VYmj3pRu85wnS7fsBWw1801ymY_XdcMBn3uShOK0k9T0rZC7SfbYxgr8R4g/exec';
      const GS_LYRICS_URL = 'https://script.google.com/macros/s/AKfycbz6lGyxzBH1rW_1E48LUf35EAKobx5mQ7mY-CgbwHAqVxYUt3J2X6B1drql4MamRhMqkw/exec';
      const GS_ANALYTICS_URL = 'https://script.google.com/macros/s/AKfycbwNX-T5wawLrYaTnJ0PcN_xA8sp0LIXThDA3jqkDhR3IdjSlnqRif8rUEx_e9e1xSsd3Q/exec';

      let url = GS_MAIN_URL;
      if (script === 'lyrics') url = GS_LYRICS_URL;
      else if (script === 'analytics') url = GS_ANALYTICS_URL;

      // Letras: siempre admin. Hoja principal: escribir solo admin (si no, cualquiera podia
      // meter lanzamientos, publicar testimonios o activar el modo mantenimiento).
      // Analytics: ese Apps Script tambien manda correos, y el sitio ya no lo usa desde el navegador.
      // Abierto queda solo leer los lanzamientos (?read=true).
      const lecturaPublica = script === 'main' && req.method === 'GET' && req.query.read === 'true';
      const needsAdmin = !lecturaPublica;
      if (needsAdmin && !verifyAdminPassword(req)) {
        return res.status(401).json({ error: 'No autorizado' });
      }

      if (req.method === 'POST') {
        // Parse body — same pattern as the working maintenance handler
        let bodyData: Record<string, string> = {};
        if (typeof req.body === 'string') {
          try { bodyData = JSON.parse(req.body); } catch {}
        } else if (req.body && typeof req.body === 'object') {
          bodyData = req.body as Record<string, string>;
        }

        // Letras con la base de datos: listar, guardar y borrar van a Neon; la hoja queda como copia.
        // Lo demas (p. ej. publicar en Blogger) sigue yendo al Apps Script.
        if (script === 'lyrics' && dbActiva()) {
          const datos: Record<string, any> = { ...(req.query as any), ...bodyData };
          const accion = String(datos.action || '');
          let pendiente: LetraPendiente | null = null;
          try {
            if (accion === 'list') return res.status(200).json(await getLyricsList());
            if (accion === 'save' || accion === 'delete') {
              const title = String(datos.title || datos.name || '').trim();
              const artist = String(datos.artist || 'Diosmasgym').trim() || 'Diosmasgym';
              if (!title) return res.status(400).json({ success: false, error: 'Falta el titulo' });
              if (accion === 'delete') pendiente = { op: 'delete', letra: { title, artist } };
              await importarLetrasDeSheets();
              if (accion === 'delete') {
                await subirLetrasPendientes();
                const borradas = await dbBorrarLetra(title, artist);
                waitUntil(borrarLetraDeHoja(title, artist));
                return res.status(200).json({ success: true, status: 'success', borradas });
              }
              const content = String(datos.content || datos.lyrics || '');
              if (!content.trim()) return res.status(400).json({ success: false, error: 'Falta la letra' });
              const letra = {
                title, artist, content,
                ...(datos.date ? { date: String(datos.date) } : {}),
                ...(datos.album ? { album: String(datos.album), track: Number(datos.track) || undefined } : {})
              };
              const porDefecto = { id: generateSlug(`${artist}-${title}`), status: 'LIVE', date: new Date().toISOString() };
              pendiente = { op: 'save', letra, porDefecto };
              await subirLetrasPendientes();
              const guardada = await dbGuardarLetra(letra, porDefecto);
              waitUntil(copiarLetraAHoja(guardada).then(c => { if (!c.ok) console.error('[sheet-proxy] copia en la hoja:', c.error); }));
              return res.status(200).json({ success: true, status: 'success' });
            }
          } catch (e: any) {
            if (!pendiente) return res.status(500).json({ success: false, error: e?.message });
            // La base no responde (p. ej. cuota gratis agotada): la letra va directo a la hoja por el
            // Apps Script (abajo), como antes de la base de datos, y se anota para pasarla despues.
            console.error('[sheet-proxy] base de datos no disponible, la letra va a la hoja:', e?.message);
            await anotarLetraPendiente(pendiente);
            // Los datos pudieron venir en la URL: el Apps Script los necesita en el cuerpo
            const { script: _script, ...paraLaHoja } = datos;
            bodyData = { ...paraLaHoja, action: accion };
          }
        }

        // Un lanzamiento (no una fila CONFIG_) va a la base de datos si esta conectada
        if (script === 'main' && dbActiva() && !esFilaConfig(bodyData)) {
          const l = limpiarLanzamiento(bodyData);
          if (!l) return res.status(400).json({ result: 'error', error: 'Falta el titulo o la fecha (AAAA-MM-DD)' });
          try {
            const guardado = await guardarLanzamiento(l);
            return res.status(200).json({ result: 'success', success: true, lanzamiento: guardado });
          } catch (e: any) {
            return res.status(500).json({ result: 'error', error: e?.message });
          }
        }

        let fetchOptions: RequestInit = {
          method: 'POST',
          redirect: 'follow',
        };

        if (script === 'lyrics') {
          bodyData.secret = GS_SYNC_SECRET();
          fetchOptions.headers = { 'Content-Type': 'text/plain' };
          fetchOptions.body = JSON.stringify(bodyData);
          console.log('[sheet-proxy] POSTing JSON payload to Apps Script (text/plain)');
        } else {
          const params = new URLSearchParams();
          Object.entries(bodyData).forEach(([k, v]) => params.append(k, String(v ?? '')));
          if (script === 'main') addMainSheetSecret(params);
          fetchOptions.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
          fetchOptions.body = params.toString();
          console.log('[sheet-proxy] POSTing to Apps Script, campos:', [...params.keys()].filter(k => k !== 'secret').join(','));
        }

        const resp = await fetch(url, fetchOptions);
        if (script === 'main' && resp.ok) refreshMainSheetSoon();

        console.log('[sheet-proxy] Apps Script response status:', resp.status);
        const respText = await resp.text();
        console.log('[sheet-proxy] Apps Script response body:', respText.substring(0, 200));

        try {
          return res.status(200).json(JSON.parse(respText));
        } catch {
          return res.status(200).send(respText);
        }
      } else {
        // GET read: pass query params as-is
        const q = { ...req.query } as Record<string, string>;
        const hasNoCache = !!q.nocache;
        delete q.script;
        delete q.action;
        if (script === 'lyrics') {
          res.setHeader('Cache-Control', 'no-store');
          // ?action=list choca con action=sheet-proxy de la reescritura: puede llegar como lista
          const acciones = ([] as string[]).concat((req.query.action as any) || []).filter(a => a !== 'sheet-proxy');
          const soloLista = acciones.includes('list') || (!acciones.length && Object.keys(q).every(k => ['t', 'nocache'].includes(k)));
          if (soloLista && dbActiva()) {
            try { return res.status(200).json(await getLyricsList()); }
            catch (e) { console.error('[sheet-proxy] letras de la base de datos:', (e as any)?.message); }
          }
          q.secret = GS_SYNC_SECRET();
        }
        // Lectura publica de la hoja principal: copia rapida (nocache=admin, lee la hoja al momento)
        if (script === 'main' && q.read === 'true' && Object.keys(q).every(k => ['read', 'nocache', 't'].includes(k))) {
          // Las filas CONFIG_ (mantenimiento, testimonios) viven en la misma hoja pero no son lanzamientos
          const rows = dbActiva()
            ? await leerLanzamientos()
            : (await getMainSheetRows(hasNoCache)).filter((r: any) => !esFilaConfig(r));
          res.setHeader('Cache-Control', hasNoCache ? 'no-store, no-cache, must-revalidate' : 's-maxage=300, stale-while-revalidate=3600');
          return res.status(200).json(rows);
        }

        const qs = new URLSearchParams(q).toString();
        if (qs) url += `?${qs}`;

        const resp = await fetch(url, { method: 'GET', redirect: 'follow' });

        if (script === 'lyrics') {
          // sin cache: la respuesta es privada del admin
        } else if (hasNoCache) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        } else {
          res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
        }

        const ct = resp.headers.get('content-type');
        if (ct?.includes('application/json')) {
          return res.status(200).json(await resp.json());
        } else {
          return res.status(200).send(await resp.text());
        }
      }
    } catch (err: any) {
      console.error('[sheet-proxy] Error:', err);
      return res.status(500).json({ error: err.message });
    }
  }

  // -------------------------------------------------------------
  // ACTION: VERIFY PASSWORD
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // ACTION: LOGIN DEL PANEL CON GOOGLE
  // google-config: da el ID de cliente (es público) para pintar el botón.
  // google-login: recibe el token del botón, revisa que sea el correo del dueño y
  // devuelve una sesión firmada de 8 horas que el panel usa como "clave".
  // -------------------------------------------------------------
  if (action === 'google-config') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ clientId: googleClientId() || null });
  }

  if (action === 'admin-logout') {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
    endAdminSession(res);
    return res.status(200).json({ success: true });
  }

  if (action === 'google-login') {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }
    let body: any = req.body || {};
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    const loginIp = getClientIp(req);
    if (loginBlocked(loginIp)) {
      res.setHeader('Retry-After', '900');
      return res.status(429).json({ success: false, message: 'Demasiados intentos. Espera 15 minutos.' });
    }
    const result = await verifyGoogleIdToken(String(body.credential || ''));
    if (!result.ok) {
      registerLoginFail(loginIp);
      return res.status(401).json({ success: false, message: result.error });
    }
    try {
      return res.status(200).json({ success: true, email: result.email, token: startAdminSession(res, result.email!) });
    } catch (e: any) {
      console.error('google-login:', e?.message);
      return res.status(500).json({ success: false, message: 'Server configuration error' });
    }
  }

  if (action === 'verify-password') {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }

    let { password } = req.body || {};
    
    if (!password && typeof req.body === 'string') {
      try {
        password = JSON.parse(req.body).password;
      } catch {}
    }

    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    const loginIp = getClientIp(req);
    if (loginBlocked(loginIp)) {
      res.setHeader('Retry-After', '900');
      return res.status(429).json({ success: false, message: 'Demasiados intentos. Espera 15 minutos.' });
    }

    const ENV_KEY_NAME = process.env.ADMIN_PASSWORD ? 'ADMIN_PASSWORD' : (Object.keys(process.env).find(k => k.toUpperCase().includes('ADMIN')) || 'ADMIN_PASSWORD');
    const MASTER_KEY = (process.env[ENV_KEY_NAME] || "").trim().replace(/^["']|["']$/g, '');
    const INPUT_KEY = String(password).trim();

    if (!MASTER_KEY) {
      console.error("ADMIN_PASSWORD is not defined in environment variables.");
      return res.status(500).json({ success: false, error: 'Server configuration error' });
    }

    if (timingSafeCompare(INPUT_KEY, MASTER_KEY)) {
      // La sesión firmada de 8 horas va en una cookie HttpOnly; al panel solo se le da la marca sin firma.
      let token: string | undefined;
      try { token = startAdminSession(res, PASSWORD_SESSION); } catch { token = undefined; }
      return res.status(200).json({ success: true, message: 'Authenticated successfully', token });
    } else {
      registerLoginFail(loginIp);
      return res.status(401).json({ success: false, message: 'Invalid password' });
    }
  }

  // -------------------------------------------------------------
  // ACTION: HEALTH CHECK
  // -------------------------------------------------------------
  if (action === 'health') {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.status(200).json({
      status: 'healthy',
      version: '5.0.9',
      baseDeDatos: await dbEstado().then(d => (d.activa ? (d.ok ? 'conectada' : 'con error') : 'no configurada')),
      timestamp: new Date().toISOString()
    });
  }

  // -------------------------------------------------------------
  // ACTION: ARSENAL (Blogger Posts)
  // -------------------------------------------------------------
  if (action === 'arsenal') {
    const blogId = (process.env.BLOG_ID || "5031959192789589903").trim().replace(/^["']|["']$/g, '');
    const apiKey = (process.env.BLOGGER_API_KEY || "").trim().replace(/^["']|["']$/g, '');

    if (req.method === 'POST') {
      try {
        const { title, content, labels, isDraft } = req.body || {};
        const auth = req.headers.authorization;
        if (!auth) return res.status(401).json({ error: 'Authentication required for POST' });

        const url = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts/?isDraft=${isDraft ? 'true' : 'false'}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Authorization': auth, 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'blogger#post', blog: { id: blogId }, title, content, labels })
        });
        const data = await response.json();
        return res.status(response.status).json(data);
      } catch (err: any) {
        return res.status(500).json({ error: err.message });
      }
    }

    const maxResults = req.query.maxResults || '10';
    const pageToken = req.query.pageToken ? `&pageToken=${req.query.pageToken}` : '';
    const q = req.query.q ? `&q=${encodeURIComponent(req.query.q as string)}` : '';
    const labels = req.query.labels ? `&labels=${encodeURIComponent(req.query.labels as string)}` : '';
    const url = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts?key=${apiKey}&maxResults=${maxResults}${pageToken}${q}${labels}&fetchBodies=true&fetchImages=true`;
    try {
      const resp = await fetch(url);
      const data = await resp.json();
      return res.status(200).json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  // -------------------------------------------------------------
  // ACTION: UPLOAD PROMO (ImgBB)
  // -------------------------------------------------------------
  if (action === 'upload-promo') {
    if (!verifyAdminPassword(req)) {
      return res.status(401).json({ error: 'Unauthorized: Admin password required' });
    }
    try {
      const { base64Data } = req.body || {};
      if (!base64Data) return res.status(400).json({ error: 'No image data provided' });
      const b64 = String(base64Data).replace(/^data:image\/\w+;base64,/, '');
      const imgbbKey = (process.env.IMGBB_API_KEY || "6d207e02198a847aa98d0a2a901485a5").trim();
      const params = new URLSearchParams();
      params.append('key', imgbbKey);
      params.append('image', b64);
      const imgbbRes = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: params });
      const imgbbJson = await imgbbRes.json() as any;
      if (imgbbJson.success) {
        return res.status(200).json({ url: imgbbJson.data.url });
      }
      return res.status(500).json({ error: 'ImgBB rejected the image', details: imgbbJson });
    } catch (err: any) {
      return res.status(500).json({ error: 'Internal server error', details: err.message });
    }
  }

  // -------------------------------------------------------------
  // ACTION: SEARCH LYRICS (Gemini Grounding)
  // -------------------------------------------------------------
  if (action === 'search-lyrics') {
    if (!verifyAdminPassword(req)) {
      return res.status(401).json({ error: 'Unauthorized: Admin password required' });
    }
    const { name, artist } = req.body || {};
    if (!name) return res.status(400).json({ error: 'Falta el nombre de la canción.' });
    const apiKey = (process.env.GEMINI_API_KEY || '').trim().replace(/^["']|["']$/g, '');
    if (!apiKey) return res.status(500).json({ error: 'Falta la API Key.' });

    const modelName = 'gemini-2.5-flash';
    const promptText = `Busca en internet la letra exacta y oficial de la canción "${name}" del artista "${artist || 'Diosmasgym'}". Devuelve ÚNICAMENTE la letra de la canción organizada en estrofas.`;

    try {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          tools: [{ googleSearch: {} }]
        })
      });
      const data = await resp.json();
      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        return res.status(200).json({ lyrics: data.candidates[0].content.parts[0].text.trim() });
      }
      return res.status(500).json({ error: 'No se pudo recuperar la letra.', details: data });
    } catch (e: any) {
      return res.status(500).json({ error: 'Error al buscar la letra', details: e.message });
    }
  }

  // -------------------------------------------------------------
  // ACTION: SITEMAP
  // -------------------------------------------------------------
  if (action === 'sitemap' || action === 'sitemap.xml') {
    const blogId = (process.env.BLOG_ID || "5031959192789589903").trim().replace(/^["']|["']$/g, '');
    const apiKey = (process.env.BLOGGER_API_KEY || "").trim().replace(/^["']|["']$/g, '');
    const BASE = 'https://www.diosmasgym.com';
    const today = new Date().toISOString().split('T')[0];

    const urlBlock = (loc: string, lastmod: string, changefreq: string, priority: string) =>
      `  <url>\n    <loc>${escapeXml(loc)}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>\n`;

    const sub = req.query.sub as string | undefined;

    // --- SUB-SITEMAP: SONGS ---
    if (sub === 'songs') {
      let songs: MusicItem[] = [];
      try { songs = await fetchAllMusic(); } catch (e) { console.error('songs fetch error', e); }

      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;
      
      // Static pages in the songs sitemap
      // /bio no va: su canonical es /bio/diosmasgym
      xml += urlBlock(`${BASE}/`, today, 'daily', '1.0');
      xml += urlBlock(`${BASE}/bio/diosmasgym`, today, 'weekly', '0.8');
      xml += urlBlock(`${BASE}/bio/juan614`, today, 'weekly', '0.8');
      xml += urlBlock(`${BASE}/testimonios`, today, 'monthly', '0.7');
      xml += urlBlock(`${BASE}/tienda`, today, 'weekly', '0.7');
      xml += urlBlock(`${BASE}/rutinas`, today, 'weekly', '0.8');
      xml += urlBlock(`${BASE}/reto`, today, 'monthly', '0.7');
      xml += urlBlock(`${BASE}/oracion`, today, 'daily', '0.7');
      xml += urlBlock(`${BASE}/catalogo`, today, 'daily', '0.9');
      xml += urlBlock(`${BASE}/buscar`, today, 'weekly', '0.6');

      songs.forEach(song => {
        if (!song.id) return;
        const lastmod = song.date ? song.date.split('T')[0] : today;
        xml += urlBlock(`${BASE}/link/${song.id}`, lastmod, 'weekly', '0.8');
      });
      xml += `</urlset>`;
      res.setHeader('Content-Type', 'application/xml');
      res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=604800');
      return res.status(200).send(xml);
    }

    // --- SUB-SITEMAP: LYRICS (Indexación especializada de letras) ---
    if (sub === 'lyrics') {
      let songs: MusicItem[] = [];
      let storedLyrics: any[] = [];
      try { 
        songs = await fetchAllMusic(); 
        storedLyrics = await getStoredLyrics();
      } catch (e) { 
        console.error('lyrics sitemap fetch error', e); 
      }

      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
      
      const seenSlugs = new Set<string>();

      // Solo publicamos en el sitemap las canciones que REALMENTE tienen letra.
      // Antes se listaba el catálogo entero (~995 URLs) y el 93% eran soft 404.
      const MIN_LYRIC_LENGTH = 50;
      const hasLyricText = (t: any) => typeof t === 'string' && t.trim().length >= MIN_LYRIC_LENGTH;

      const availableLyricSlugs = new Set<string>();
      storedLyrics.forEach(item => {
        if (!item || !hasLyricText(item.content)) return;
        if (item.id) availableLyricSlugs.add(generateSlug(String(item.id)));
        if (item.title) availableLyricSlugs.add(generateSlug(String(item.title)));
      });

      // Canciones del catálogo con letra propia o con letra guardada asociada
      songs.forEach(song => {
        const slug = generateSlug(song.name) || song.id;
        if (!slug || seenSlugs.has(slug)) return;
        const idSlug = song.id ? generateSlug(String(song.id)) : '';
        const hasLyric = hasLyricText(song.lyrics) || availableLyricSlugs.has(slug) || (!!idSlug && availableLyricSlugs.has(idSlug));
        if (!hasLyric) return;
        seenSlugs.add(slug);
        const lastmod = song.date ? song.date.split('T')[0] : today;
        xml += urlBlock(`${BASE}/letra/${slug}`, lastmod, 'weekly', '0.9');
      });

      // Letras guardadas que no están en el catálogo
      storedLyrics.forEach(item => {
        if (!item || !hasLyricText(item.content)) return;
        const slug = item.id ? generateSlug(String(item.id)) : generateSlug(String(item.title || ''));
        if (!slug || seenSlugs.has(slug)) return;
        seenSlugs.add(slug);
        const lastmod = item.date ? item.date.split('T')[0] : today;
        xml += urlBlock(`${BASE}/letra/${slug}`, lastmod, 'weekly', '0.9');
      });

      xml += `</urlset>`;
      res.setHeader('Content-Type', 'application/xml');
      res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=604800');
      return res.status(200).send(xml);
    }

    // --- SUB-SITEMAP: POSTS (paginated through ALL Blogger posts if configured) ---
    if (sub === 'posts') {
      if (!apiKey) {
        res.setHeader('Content-Type', 'application/xml');
        return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`);
      }

      const allItems: any[] = [];
      let pageToken: string | null = null;
      let page = 0;
      const MAX_PAGES = 20;

      do {
        try {
          const pageUrl = new URL(`https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts`);
          pageUrl.searchParams.set('key', apiKey);
          pageUrl.searchParams.set('maxResults', '150');
          pageUrl.searchParams.set('status', 'LIVE');
          pageUrl.searchParams.set('fields', 'items(url,updated,published),nextPageToken');
          if (pageToken) pageUrl.searchParams.set('pageToken', pageToken);

          const resp = await fetch(pageUrl.toString(), {
            headers: { 'Accept': 'application/json', 'User-Agent': 'Vercel-Server-Function' }
          });
          if (!resp.ok) break;
          const data = await resp.json();
          allItems.push(...(data.items || []));
          pageToken = data.nextPageToken || null;
          page++;
        } catch (e) {
          console.error('Blogger pagination error', e);
          break;
        }
      } while (pageToken && page < MAX_PAGES);

      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
      // Static pages
      xml += urlBlock(`${BASE}/`, today, 'daily', '1.0');
      xml += urlBlock(`${BASE}/bio`, today, 'weekly', '0.8');
      xml += urlBlock(`${BASE}/bio/diosmasgym`, today, 'weekly', '0.8');
      xml += urlBlock(`${BASE}/bio/juan614`, today, 'weekly', '0.8');
      // All blog posts
      allItems.forEach((item: any) => {
        const slug = (item.url || '').split('/').pop()?.replace('.html', '') || '';
        if (!slug) return;
        const lastmod = item.updated ? item.updated.split('T')[0] : (item.published ? item.published.split('T')[0] : today);
        xml += urlBlock(`${BASE}/post/${slug}`, lastmod, 'weekly', '0.7');
      });
      xml += `</urlset>`;
      res.setHeader('Content-Type', 'application/xml');
      res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=604800');
      return res.status(200).send(xml);
    }

    // --- SITEMAP INDEX (main /sitemap.xml) ---
    const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${BASE}/sitemap.xml?sub=songs</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${BASE}/sitemap.xml?sub=lyrics</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
</sitemapindex>`;
    // sub=posts ya no se anuncia: sin BLOGGER_API_KEY solo repetia las paginas
    // fijas, y con ella listaria /post/... que el sitio ya no sirve.

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=604800');
    return res.status(200).send(sitemapIndex);
  }

  // -------------------------------------------------------------
  // ACTION: DAILY-POST (estado compartido de "Publicacion Rapida del Dia": saltos y usadas)
  // Se guarda en Vercel Blob para que la PC y el celular vean la misma cancion.
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // ACTION: GENERATED IMAGES (flyers de Studio PRO / SmartLink por cancion, compartidos entre dispositivos)
  // GET ?songId=  -> lista { source, path, createdAt }
  // GET ?path=    -> la imagen (sirve igual si la tienda de Blob es publica o privada)
  // POST { songId, source, imageBase64 } -> guarda/reemplaza la de esa herramienta
  // DELETE ?songId= -> borra las de esa cancion (al terminar de publicarla)
  // Las de mas de 30 dias se borran solas en cada guardado.
  // -------------------------------------------------------------
  // Vista previa de una cancion (/vista/<firma>.jpg). Dibujarla cuesta varios segundos de CPU, asi que
  // se hace una sola vez y queda en Blob: la cache del CDN se borra en cada publicacion, esta no.
  // La firma evita que alguien llene Blob con titulos inventados.
  if (action === 'vista-previa') {
    const q = (k: string) => String(req.query[k] || '');
    const [title, artist, cover] = [q('title'), q('artist'), q('cover')];
    const firma = firmaVistaPrevia(title, artist, cover);
    if (q('firma') !== firma) {
      res.setHeader('Cache-Control', 'public, s-maxage=86400');
      return res.redirect(302, '/img/og/portada.jpg');
    }
    const ruta = `vistas/${firma}.jpg`;
    const enviarJpg = (buf: Buffer) => {
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400');
      return res.status(200).send(buf);
    };
    const modos: Array<'public' | 'private'> = process.env.BLOB_READ_WRITE_TOKEN ? ['public', 'private'] : [];
    for (const access of modos) {
      try {
        const r: any = await blobGet(ruta, { access, useCache: false, abortSignal: AbortSignal.timeout(4000) });
        if (r && r.statusCode === 200 && r.stream) return enviarJpg(Buffer.from(await new Response(r.stream).arrayBuffer()));
      } catch (_) { /* probar el otro modo */ }
    }
    const original = `https://www.diosmasgym.com/api/og-image?${new URLSearchParams({ title, artist, cover, type: 'song', v: '4' })}`;
    try {
      const r = await fetch(original, { signal: AbortSignal.timeout(25000) });
      // Si falla, og-image manda al icono (PNG): eso no se guarda
      if (r.ok && (r.headers.get('content-type') || '').includes('jpeg')) {
        const buf = Buffer.from(await r.arrayBuffer());
        // Se guarda despues de responder: si Blob tarda o falla, la imagen sale igual
        waitUntil((async () => {
          for (const access of modos) {
            try {
              await blobPut(ruta, buf, { access, contentType: 'image/jpeg', allowOverwrite: true, addRandomSuffix: false });
              return;
            } catch (_) { /* probar el otro modo */ }
          }
        })());
        return enviarJpg(buf);
      }
    } catch (e: any) { console.warn('[vista-previa]', e?.message); }
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, original);
  }

  if (action === 'generated-images') {
    if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
    if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(501).json({ error: 'Falta BLOB_READ_WRITE_TOKEN' });
    const safeId = (v: any) => String(v || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 120);
    const SOURCES = ['promo', 'smartlink'];
    const accessModes: Array<'public' | 'private'> = ['public', 'private'];

    if (req.method === 'GET' && req.query.path) {
      const p = String(req.query.path);
      if (!/^generated\/[A-Za-z0-9_-]+\/(promo|smartlink)\.jpg$/.test(p)) return res.status(400).json({ error: 'Ruta inválida' });
      for (const access of accessModes) {
        try {
          const r: any = await blobGet(p, { access, useCache: false });
          if (r && r.statusCode === 200 && r.stream) {
            const buf = Buffer.from(await new Response(r.stream).arrayBuffer());
            res.setHeader('Content-Type', 'image/jpeg');
            res.setHeader('Cache-Control', 'private, max-age=60');
            return res.status(200).send(buf);
          }
        } catch (_) { /* probar el otro modo */ }
      }
      return res.status(404).json({ error: 'No encontrada' });
    }

    if (req.method === 'GET') {
      const songId = safeId(req.query.songId);
      if (!songId) return res.status(400).json({ error: 'Falta songId' });
      res.setHeader('Cache-Control', 'no-store');
      try {
        const { blobs } = await blobList({ prefix: `generated/${songId}/` });
        const items = blobs
          .map(b => ({ source: b.pathname.split('/').pop()!.replace(/\.jpg$/, ''), path: b.pathname, createdAt: new Date(b.uploadedAt).getTime() }))
          .filter(i => SOURCES.includes(i.source));
        return res.status(200).json({ items });
      } catch (e: any) {
        return res.status(500).json({ error: 'No se pudo listar', details: e.message });
      }
    }

    if (req.method === 'POST') {
      let body: any = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
      const songId = safeId(body?.songId);
      const source = String(body?.source || '');
      if (!songId || !SOURCES.includes(source)) return res.status(400).json({ error: 'Datos inválidos' });
      const b64 = String(body?.imageBase64 || '').replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(b64, 'base64');
      if (!buffer.length || buffer.length > 4 * 1024 * 1024) return res.status(413).json({ error: 'Imagen vacía o demasiado pesada' });
      let lastErr: any = null;
      for (const access of accessModes) {
        try {
          await blobPut(`generated/${songId}/${source}.jpg`, buffer, { access, contentType: 'image/jpeg', allowOverwrite: true, addRandomSuffix: false });
          // Limpieza de las de mas de 30 dias: 1 de cada 10 guardados, porque listar
          // gasta del cupo mensual de operaciones de Blob (no bloquea la respuesta)
          if (Math.random() < 0.1) waitUntil((async () => {
            try {
              const { blobs } = await blobList({ prefix: 'generated/', limit: 1000 });
              const old = blobs.filter(b => Date.now() - new Date(b.uploadedAt).getTime() > 30 * 86400000).map(b => b.url);
              if (old.length) await blobDel(old);
            } catch (_) { /* se intenta en el proximo guardado */ }
          })());
          return res.status(200).json({ ok: true });
        } catch (e) { lastErr = e; }
      }
      return res.status(500).json({ error: 'No se pudo guardar', details: lastErr?.message });
    }

    if (req.method === 'DELETE') {
      const songId = safeId(req.query.songId);
      if (!songId) return res.status(400).json({ error: 'Falta songId' });
      try {
        const { blobs } = await blobList({ prefix: `generated/${songId}/` });
        if (blobs.length) await blobDel(blobs.map(b => b.url));
        return res.status(200).json({ ok: true, deleted: blobs.length });
      } catch (e: any) {
        return res.status(500).json({ error: 'No se pudo borrar', details: e.message });
      }
    }
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // -------------------------------------------------------------
  // ACTION: SOCIAL PUBLISH (Instagram + pagina de Facebook por Buffer)
  // -------------------------------------------------------------
  if (action === 'social-publish') {
    if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
    res.setHeader('Cache-Control', 'no-store');
    // GET: si la cuenta esta conectada (para pintar los botones)
    if (req.method === 'GET') {
      return res.status(200).json(dbActiva() ? await estadoCuenta() : { connected: false });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
    let body: any = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    if (!dbActiva() || !(await hayClave())) return res.status(501).json({ error: 'Vincula tu cuenta en Admin > Redes en Automático' });
    const caption = String(body?.caption || '').slice(0, 2200);
    const targets: string[] = Array.isArray(body?.targets) ? body.targets.filter((t: any) => t === 'ig' || t === 'fb') : ['ig', 'fb'];
    if (targets.length === 0) return res.status(400).json({ error: 'Sin redes seleccionadas' });

    const b64 = String(body?.imageBase64 || '').replace(/^data:image\/\w+;base64,/, '');
    if (!b64) return res.status(400).json({ error: 'Falta la imagen' });
    const jpg = Buffer.from(b64, 'base64');
    if (jpg.length > 8 * 1024 * 1024) return res.status(413).json({ error: 'Imagen demasiado pesada (máx. 8 MB)' });

    let results: Resultados;
    try { results = await publicarEnRedes({ jpg, caption, targets: targets as Red[] }); }
    catch (e: any) { return res.status(502).json({ error: e?.message || 'Buffer no respondió' }); }

    const anyOk = Object.values(results).some(r => r.ok);
    return res.status(anyOk ? 200 : 502).json({ results });
  }

  // -------------------------------------------------------------
  // ACTION: REDES AUTO (interruptor, vista previa e historial de la publicacion automatica)
  // La publicacion de cada dia la dispara el cron de check-releases.
  // -------------------------------------------------------------
  if (action === 'redes-auto') {
    if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
    res.setHeader('Cache-Control', 'no-store');
    if (!dbActiva()) return res.status(501).json({ error: 'La base de datos no está conectada' });
    try {
      if (req.method === 'GET' && req.query.ver === 'muestra') return res.status(200).json({ proxima: await muestra(Number(req.query.dias) || 1) });
      if (req.method === 'GET') return res.status(200).json(req.query.ver === 'proximas' ? { proxima: await proximaDelDia() } : await estadoPanel());
      if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
      let body: any = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
      if (body?.op === 'activar' || body?.op === 'desactivar') {
        await cambiarActivo(body.op === 'activar');
        return res.status(200).json(await estadoPanel());
      }
      if (['clave', 'cuenta', 'desvincular'].includes(body?.op)) {
        if (body.op === 'clave') await guardarClave(String(body?.clave || ''));
        else if (body.op === 'cuenta') await elegirCuenta(String(body?.red || ''), String(body?.cuenta || ''));
        else await desvincular();
        return res.status(200).json(await estadoPanel());
      }
      if (body?.op === 'publicar') return res.status(200).json({ publicacion: await publicarAhora(String(body?.id || '')) });
      if (body?.op === 'reintentar') return res.status(200).json({ publicacion: await reintentar(String(body?.clave || '')) });
      return res.status(400).json({ error: 'Operación desconocida' });
    } catch (e: any) {
      return res.status(e instanceof ErrorRedes ? 400 : 500).json({ error: e?.message || 'Error' });
    }
  }

  if (action === 'daily-post') {
    if (!verifyAdminPassword(req)) return res.status(401).json({ error: 'No autorizado' });
    if (!dbActiva() && !process.env.BLOB_READ_WRITE_TOKEN) {
      return res.status(501).json({ error: 'Almacenamiento no configurado (falta BLOB_READ_WRITE_TOKEN)' });
    }
    const STATE_PATH = 'state/daily-post.json';
    const empty = { day: '', skips: 0, promoted: [] as string[] };
    // Con Neon el estado vive en la base de datos (la primera vez se copia desde Blob)
    const leerDeBlob = async (): Promise<any | null> => {
      if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
      for (const access of ['private', 'public'] as const) {
        try {
          const r: any = await blobGet(STATE_PATH, { access, useCache: false });
          if (r && r.statusCode === 200 && r.stream) return JSON.parse(await new Response(r.stream).text());
          if (r === null) return null;
        } catch (_) { /* probar el otro modo */ }
      }
      return null;
    };
    // La tienda de Blob puede ser publica o privada: probamos ambas.
    const accessModes: Array<'private' | 'public'> = ['private', 'public'];
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'GET' && dbActiva()) {
      try {
        let state = await dbLeerDoc(STATE_PATH);
        if (!state) {
          state = await leerDeBlob();
          if (state) await dbGuardarDoc(STATE_PATH, state);
        }
        return res.status(200).json({ ...empty, ...(state || {}) });
      } catch (e: any) {
        console.error('[db] daily-post:', e?.message);
        return res.status(200).json({ ...empty, ...((await leerDeBlob()) || {}) });
      }
    }

    if (req.method === 'GET') {
      for (const access of accessModes) {
        try {
          const r: any = await blobGet(STATE_PATH, { access, useCache: false });
          if (r && r.statusCode === 200 && r.stream) {
            const text = await new Response(r.stream).text();
            return res.status(200).json({ ...empty, ...JSON.parse(text) });
          }
          if (r === null) return res.status(200).json(empty);
        } catch (_) { /* probar el otro modo */ }
      }
      return res.status(200).json(empty);
    }

    if (req.method === 'POST') {
      let body: any = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
      const state = {
        day: String(body?.day || '').slice(0, 40),
        skips: Math.max(0, Math.min(100000, Number(body?.skips) || 0)),
        promoted: Array.isArray(body?.promoted) ? body.promoted.map((x: any) => String(x).slice(0, 80)).slice(-3000) : []
      };
      if (dbActiva()) {
        try {
          await dbGuardarDoc(STATE_PATH, state);
          return res.status(200).json({ ok: true });
        } catch (e: any) {
          return res.status(500).json({ error: 'No se pudo guardar', details: e?.message });
        }
      }
      let lastErr: any = null;
      for (const access of accessModes) {
        try {
          await blobPut(STATE_PATH, JSON.stringify(state), {
            access, contentType: 'application/json', allowOverwrite: true, addRandomSuffix: false
          });
          return res.status(200).json({ ok: true });
        } catch (e) { lastErr = e; }
      }
      return res.status(500).json({ error: 'No se pudo guardar', details: lastErr?.message });
    }
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // -------------------------------------------------------------
  // ACTION: CATALOGO (pagina HTML rastreable con enlaces a TODAS las canciones y letras)
  // -------------------------------------------------------------
  if (action === 'catalogo') {
    const BASE = 'https://www.diosmasgym.com';
    const esc = (t: string) => escapeXml(String(t || ''));
    try {
      const [songs, storedLyrics] = await Promise.all([fetchAllMusic(), getStoredLyrics()]);
      const hasText = (t: any) => typeof t === 'string' && t.trim().length >= 50;
      const lyricSlugs = new Set<string>();
      storedLyrics.forEach((l: any) => {
        if (!l || !hasText(l.content)) return;
        if (l.id) lyricSlugs.add(generateSlug(String(l.id)));
        if (l.title) lyricSlugs.add(generateSlug(String(l.title)));
      });

      const byArtist = new Map<string, MusicItem[]>();
      songs.forEach(s => {
        if (!s.id || !s.name) return;
        const a = s.artist || 'Diosmasgym';
        if (!byArtist.has(a)) byArtist.set(a, []);
        byArtist.get(a)!.push(s);
      });

      let sections = '';
      Array.from(byArtist.entries())
        .sort((a, b) => b[1].length - a[1].length)
        .forEach(([artist, list]) => {
          sections += `<section><h2>${esc(artist)} <small>(${list.length})</small></h2><ul>`;
          list.forEach(s => {
            const slug = generateSlug(s.name);
            const letra = slug && (hasText(s.lyrics) || lyricSlugs.has(slug) || lyricSlugs.has(generateSlug(s.id)))
              ? ` &middot; <a href="/letra/${esc(slug)}">letra</a>` : '';
            sections += `<li><a href="/link/${esc(s.id)}">${esc(s.name)}</a>${letra}</li>`;
          });
          sections += '</ul></section>';
        });

      // Letras guardadas de canciones que no estan en el catalogo: sin estos enlaces Google solo las veria en el sitemap
      const enCatalogo = new Set(songs.map(s => generateSlug(s.name || '')));
      const otras = new Map<string, string>();
      storedLyrics.forEach((l: any) => {
        if (!l || !hasText(l.content) || !l.title || enCatalogo.has(generateSlug(String(l.title)))) return;
        const slug = generateSlug(String(l.id || l.title));
        if (slug && !enCatalogo.has(slug)) otras.set(slug, String(l.title));
      });
      if (otras.size) {
        sections += `<section><h2>M\u00e1s letras <small>(${otras.size})</small></h2><ul>${Array.from(otras).map(([slug, t]) => `<li><a href="/letra/${esc(slug)}">${esc(t)}</a></li>`).join('')}</ul></section>`;
      }

      const title = 'Catálogo completo de canciones y letras | Diosmasgym';
      const desc = `Todas las canciones de Diosmasgym y Juan 614: ${songs.length} temas de música cristiana, rap cristiano y corridos de fe, con enlaces para escucharlos y leer sus letras.`;
      const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${BASE}/catalogo">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${BASE}/catalogo"><meta property="og:type" content="website"><meta property="og:image" content="${BASE}/img/og/portada.jpg">
<style>body{background:#05070a;color:#e5e7eb;font:16px/1.6 system-ui,sans-serif;padding:24px;max-width:900px;margin:auto}a{color:#facc15;text-decoration:none}a:hover{text-decoration:underline}h1{font-size:1.8rem}h2{margin-top:2rem;border-bottom:1px solid #222;padding-bottom:.3rem}small{color:#888}ul{columns:2 280px;padding-left:1.2rem}li{margin:.2rem 0;break-inside:avoid}</style>
</head><body>
<p><a href="/">&larr; Diosmasgym</a> &middot; <a href="/buscar">Buscar</a> &middot; <a href="/bio">Bio</a></p>
<h1>Catálogo completo de Diosmasgym</h1>
<p>${esc(desc)}</p>
${sections}
</body></html>`;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=604800');
      return res.status(200).send(html);
    } catch (e) {
      console.error('catalogo error', e);
      return res.status(500).send('Error');
    }
  }

  // -------------------------------------------------------------
  // ACTION: BIO SSR (Meta injection for /bio and /bio/:artist pages)
  // -------------------------------------------------------------
  if (action === 'bio-ssr') {
    const artist = (req.query.artist as string) || 'diosmasgym';
    const isJuan = artist.toLowerCase() === 'juan614';

    const name = isJuan ? 'Juan 614' : 'Diosmasgym';
    const bio = isJuan
      ? 'Corridos tumbados, banda sinaloense y calle con propósito. Música cristiana con identidad.'
      : 'El Arsenal de Fe — Música cristiana, rap y corridos de motivación. Reflexiones de disciplina, valentía y fe.';
    const image = isJuan
      ? 'https://www.diosmasgym.com/logo-juan614-v2.png'
      : 'https://www.diosmasgym.com/icon-512.png';
    // Solo existen dos bios; cualquier otro /bio/xxx apunta a la de Diosmasgym
    const canonicalUrl = `https://www.diosmasgym.com/bio/${isJuan ? 'juan614' : 'diosmasgym'}`;
    const title = `${name} | Bio — El Arsenal de Fe`;
    const description = bio;

    const jsonLdBlock = `
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "MusicGroup",
  "name": ${JSON.stringify(name)},
  "url": ${JSON.stringify(canonicalUrl)},
  "image": ${JSON.stringify(image)},
  "description": ${JSON.stringify(description)},
  "genre": ["Música Cristiana", "Rap Cristiano", "Corridos"],
  "sameAs": [
    ${isJuan
      ? '"https://www.youtube.com/@juan614oficial"'
      : '"https://www.youtube.com/@diosmasgym", "https://open.spotify.com/artist/2mEoedcjDJ7x6SCVLMI4Do"'
    }
  ]
}
</script>`;

    try {
      let html = await getBaseIndexHtml();
      const safeTitle = escapeXml(title);
      const safeDesc = escapeXml(description);

      // Las medidas deben ser las reales: antes se heredaba 1200x630 del index
      // y la imagen es cuadrada.
      html = applyPageMeta(html, {
        title,
        description,
        canonical: canonicalUrl,
        image,
        imageWidth: isJuan ? 1024 : 512,
        imageHeight: isJuan ? 1024 : 512,
        ogType: 'profile',
      });
      html = html.replace('\u003c/head\u003e', `${jsonLdBlock}\n\u003c/head\u003e`);

      // Hidden SSR content for crawlers
      const hiddenStyle = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0;';
      html = html.replace('\u003cdiv id="root"\u003e\u003c/div\u003e', `\u003cdiv id="root"\u003e\u003csection style="${hiddenStyle}"\u003e\u003ch1\u003e${safeTitle}\u003c/h1\u003e\u003cp\u003e${safeDesc}\u003c/p\u003e\u003c/section\u003e\u003c/div\u003e`);

      res.setHeader('X-Robots-Tag', 'index, follow');
      res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send(html);
    } catch (err) {
      console.error('Error in bio-ssr:', err);
      try {
        const text = await getBaseIndexHtml();
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(text);
      } catch {
        return res.status(500).send('Error loading app');
      }
    }
  }

  // -------------------------------------------------------------
  // ACTION: PAGE SSR (resto de rutas de la SPA)
  // Antes todas se servian con el index.html tal cual: /buscar y /testimonios
  // decian ser la portada (canonical "/") y cualquier URL inventada devolvia 200
  // con el contenido de la portada (soft 404).
  // -------------------------------------------------------------
  if (action === 'page-ssr') {
    const BASE = 'https://www.diosmasgym.com';
    const rawPath = String(req.query.path || '/');
    const pathname = ('/' + rawPath.split('?')[0].replace(/^\/+/, '')).replace(/\/+$/, '') || '/';
    const first = pathname.split('/')[1]?.toLowerCase() || '';

    let html: string;
    try {
      html = await getBaseIndexHtml();
    } catch {
      return res.status(500).send('Error loading app');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');

    const pageBody = (h1: string, text: string) => `<div id="root"><main style="font-family:system-ui,sans-serif;background:#05070a;color:#e5e7eb;padding:24px;min-height:100vh"><h1>${escapeXml(h1)}</h1><p>${escapeXml(text)}</p><nav><a href="/" style="color:#facc15">Inicio</a> · <a href="/catalogo" style="color:#facc15">Catálogo de canciones y letras</a> · <a href="/buscar" style="color:#facc15">Buscar</a> · <a href="/bio/diosmasgym" style="color:#facc15">Diosmasgym</a> · <a href="/bio/juan614" style="color:#facc15">Juan 614</a></nav></main></div>`;

    // Panel admin: la app funciona igual, pero nunca se indexa
    if (first === 'admin') {
      html = applyPageMeta(html, { title: 'Panel | Diosmasgym', description: 'Panel de administración.', canonical: null, robots: 'noindex, nofollow' });
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(html);
    }

    const pages: Record<string, { title: string; description: string; canonical: string; image?: string; imageAlt?: string }> = {
      '/buscar': {
        title: 'Buscar canciones y letras | Diosmasgym',
        description: 'Busca entre todas las canciones y letras de Diosmasgym y Juan 614: música cristiana, rap cristiano y corridos de fe.',
        canonical: `${BASE}/buscar`,
        image: `${BASE}/img/og/buscar.jpg`,
        imageAlt: 'Canciones y letras de Diosmasgym',
      },
      '/rutinas': {
        title: 'Rutinas de ejercicio en casa y en el gym | Fe + Gym | Diosmasgym',
        description: 'Rutinas por parte del cuerpo (pecho, espalda, piernas, hombros, brazos, abdomen y cuerpo completo) para entrenar en casa o en el gym, con versículo y música cristiana para entrenar.',
        canonical: `${BASE}/rutinas`,
        image: `${BASE}/img/og/rutinas.jpg`,
        imageAlt: 'Rutinas de ejercicio Diosmasgym',
      },
      '/reto': {
        title: 'Reto de 30 días Fe + Gym | Diosmasgym',
        description: 'Treinta días para entrenar el cuerpo y el espíritu: cada día una rutina en casa o en el gym, un versículo y una canción para entrenar. Gratis y sin cuenta.',
        canonical: `${BASE}/reto`,
        image: `${BASE}/img/og/reto.jpg`,
        imageAlt: 'Reto de 30 días Fe + Gym',
      },
      '/oracion': {
        title: 'Muro de oración | Diosmasgym',
        description: 'Deja tu petición de oración y ora por otros. Una comunidad de fe que se levanta unida.',
        canonical: `${BASE}/oracion`,
        image: `${BASE}/img/og/oracion.jpg`,
        imageAlt: 'Muro de oración Diosmasgym',
      },
      '/tienda': {
        title: 'Tienda oficial: gorras y ropa | Diosmasgym',
        description: 'Merch oficial de Diosmasgym: gorras y ropa con propósito, hechas bajo pedido y enviadas a todo México. Paga con tarjeta, OXXO o Mercado Pago.',
        canonical: `${BASE}/tienda`,
        // v= cambia la URL para que WhatsApp/Facebook no reusen la imagen vieja guardada
        image: `${BASE}/api/og-image?type=tienda&v=4`,
        imageAlt: 'Tienda oficial Diosmasgym: gorras y sudaderas',
      },
      '/testimonios': {
        title: 'Testimonios | Diosmasgym',
        description: 'Testimonios reales de personas a las que la música de Diosmasgym ha ayudado en su fe, su disciplina y su vida diaria.',
        canonical: `${BASE}/testimonios`,
        image: `${BASE}/img/og/testimonios.jpg`,
        imageAlt: 'Testimonios Diosmasgym',
      },
      '/privacidad': {
        title: 'Privacidad | Diosmasgym',
        description: 'Qué datos usa diosmasgym.com y cómo pedir que los borremos.',
        canonical: `${BASE}/privacidad`,
        image: `${BASE}/img/og/portada.jpg`,
        imageAlt: 'Diosmasgym',
      },
    };
    // /letras, /letra y /lyrics muestran el mismo buscador
    ['/letras', '/letra', '/lyrics'].forEach(p => { pages[p] = pages['/buscar']; });

    const page = pages[pathname.toLowerCase()];
    if (page) {
      html = applyPageMeta(html, { ...page, canonical: page.canonical });
      html = html.replace('<div id="root"></div>', pageBody(page.title.split(' | ')[0], page.description));
      res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
      return res.status(200).send(html);
    }

    // URLs del blog viejo de Blogger que Google sigue visitando: se mandan con 301 a la
    // pagina nueva equivalente para que Search Console deje de reportarlas como 404.
    const lower = pathname.toLowerCase();
    if (first === 'search') {
      const labelMatch = pathname.match(/^\/search\/label\/(.+)$/i);
      let q = String(req.query.q || '').trim();
      if (!q && labelMatch) { try { q = decodeURIComponent(labelMatch[1]); } catch { q = labelMatch[1]; } }
      q = q.replace(/[+_-]+/g, ' ').trim().slice(0, 100);
      res.setHeader('Cache-Control', 'public, s-maxage=86400');
      return res.redirect(301, q ? `${BASE}/buscar?q=${encodeURIComponent(q)}` : `${BASE}/buscar`);
    }
    if (/^\/\d{4}\/\d{2}(\/.*)?$/.test(lower) || /^\/\d{4}$/.test(lower) || /^\/p\/.+\.html$/.test(lower) || lower === '/feeds' || lower.startsWith('/feeds/')) {
      res.setHeader('Cache-Control', 'public, s-maxage=86400');
      return res.redirect(301, lower.startsWith('/feeds') ? `${BASE}/feed.xml` : `${BASE}/`);
    }

    // Cualquier otra ruta: 404 real (la app sigue mostrando su pantalla de "no encontrado")
    html = applyPageMeta(html, {
      title: 'Página no encontrada | Diosmasgym',
      description: 'Esta página no existe. Explora el catálogo de canciones y letras de Diosmasgym.',
      canonical: null,
      robots: 'noindex, follow',
    });
    html = html.replace('<div id="root"></div>', pageBody('Página no encontrada', 'La página que buscas no existe o cambió de dirección.'));
    res.setHeader('X-Robots-Tag', 'noindex, follow');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(404).send(html);
  }

  // -------------------------------------------------------------
  // ACTION: REFLEXIONES SSR — removed, redirect permanently to home
  // -------------------------------------------------------------
  if (action === 'reflexiones-ssr') {
    return res.redirect(301, 'https://www.diosmasgym.com/');
  }

  // -------------------------------------------------------------
  // ACTION: POST SSR (Server-Side Meta Injection)
  // -------------------------------------------------------------
  if (action === 'post-ssr' || action === 'post') {
    const slug = req.query.slug as string;
    if (!slug) {
      try {
        const text = await getBaseIndexHtml();
        res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200');
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(text);
      } catch (err) {
        return res.status(500).send("Error loading app");
      }
    }

    const blogId = (process.env.BLOG_ID || "5031959192789589903").trim().replace(/^["']|["']$/g, '');
    const apiKey = (process.env.BLOGGER_API_KEY || "").trim().replace(/^["']|["']$/g, '');

    try {
      // Helper: extract slug from Blogger URL
      const getSlugFromBloggerUrl = (url: string): string => {
        if (!url) return '';
        return url.split('/').pop()?.replace('.html', '') || '';
      };

      // Search strategy: use Blogger API v3 search first (works for any post, not just recent 50),
      // then fall back to the public feed.
      const targetSlug = slug.toLowerCase();
      const slugWords = targetSlug.split('-').filter((w: string) => w.length > 3);

      let matchedPost: any = null;

      // --- Strategy 1: Use Blogger API v3 with search query derived from slug ---
      if (apiKey && !matchedPost) {
        try {
          const queryTerm = targetSlug.replace(/-/g, ' ');
          const apiSearchUrl = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts/search?key=${apiKey}&q=${encodeURIComponent(queryTerm)}&maxResults=10&fetchImages=true`;
          const apiResp = await fetch(apiSearchUrl, {
            headers: { 'Accept': 'application/json', 'User-Agent': 'Vercel-Server-Function' }
          });
          if (apiResp.ok) {
            const apiData = await apiResp.json();
            const items: any[] = apiData?.items || [];
            for (const item of items) {
              const itemSlug = (item.url || '').split('/').pop()?.replace('.html', '').toLowerCase() || '';
              if (itemSlug === targetSlug || itemSlug.startsWith(targetSlug.slice(0, 30)) || targetSlug.startsWith(itemSlug.slice(0, 30))) {
                // Convert v3 item format to feed entry format for uniform processing below
                matchedPost = {
                  title: { $t: item.title },
                  content: { $t: item.content || '' },
                  summary: { $t: item.content ? item.content.replace(/<[^>]*>/g, '').slice(0, 300) : '' },
                  published: { $t: item.published },
                  updated: { $t: item.updated },
                  'media$thumbnail': item.images?.[0] ? { url: item.images[0].url } : null,
                  link: [{ rel: 'alternate', href: item.url }]
                };
                break;
              }
            }
          }
        } catch (apiErr) {
          console.error('Blogger API v3 search error:', apiErr);
        }
      }

      // --- Strategy 2: Public JSON feed (recent 150 posts) ---
      if (!matchedPost) {
        try {
          const blogDomain = 'www.diosmasgym.com';
          const feedUrl = `https://${blogDomain}/feeds/posts/default?alt=json&max-results=150&orderby=published`;
          const feedResp = await fetch(feedUrl, { headers: { 'Accept': 'application/json' } });
          if (feedResp.ok) {
            const feedData = await feedResp.json();
            const entries: any[] = feedData?.feed?.entry || [];

            for (const entry of entries) {
              const altLink = (entry.link || []).find((l: any) => l.rel === 'alternate');
              if (!altLink) continue;
              const entrySlug = (altLink.href.split('/').pop()?.replace('.html', '') || '').toLowerCase();

              if (entrySlug === targetSlug) { matchedPost = entry; break; }
              if (entrySlug.startsWith(targetSlug.slice(0, 30)) || targetSlug.startsWith(entrySlug.slice(0, 30))) {
                matchedPost = entry; break;
              }
            }

            // Broad word match fallback
            if (!matchedPost && slugWords.length >= 2) {
              for (const entry of entries) {
                const altLink = (entry.link || []).find((l: any) => l.rel === 'alternate');
                if (!altLink) continue;
                const entrySlug = (altLink.href.split('/').pop()?.replace('.html', '') || '').toLowerCase();
                const hits = slugWords.filter((w: string) => entrySlug.includes(w));
                if (hits.length >= Math.ceil(slugWords.length * 0.6)) { matchedPost = entry; break; }
              }
            }
          }
        } catch (feedErr) {
          console.error('Blogger feed fetch error:', feedErr);
        }
      }

      let title = "Diosmasgym - El Arsenal de Fe";
      let description = "Reflexiones de fe, valentía y disciplina en El Arsenal.";
      let image = "/logo-diosmasgym.png";

      if (matchedPost) {
        title = matchedPost.title?.$t || title;
        const rawContent = matchedPost.content?.$t || matchedPost.summary?.$t || '';
        description = rawContent.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 160) + '...';
        // media$thumbnail is reliable in Blogger feed JSON
        if (matchedPost['media$thumbnail']?.url) {
          image = matchedPost['media$thumbnail'].url.replace(/\/s\d+(-[a-z])?\//, '/s1200/');
        } else {
          const imgMatch = rawContent.match(/<img[^>]+src="([^">]+)"/);
          if (imgMatch) image = imgMatch[1];
        }
      }


      // Fetch the compiled production index.html (from cache/network)
      let html = await getBaseIndexHtml();

      // Build JSON-LD structured data if post match was found
      let jsonLdBlock = '';
      let contentHtml = '';
      if (typeof html === 'string') {
        const publishedDate = matchedPost?.published?.$t || matchedPost?.published || new Date().toISOString();
        const modifiedDate = matchedPost?.updated?.$t || matchedPost?.updated || publishedDate;
        contentHtml = matchedPost?.content?.$t || matchedPost?.summary?.$t || '';
        jsonLdBlock = `
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": ${JSON.stringify(title)},
  "image": [${JSON.stringify(image)}],
  "datePublished": ${JSON.stringify(publishedDate)},
  "dateModified": ${JSON.stringify(modifiedDate)},
  "author": {
    "@type": "Person",
    "name": "Juan Bernal"
  },
  "publisher": {
    "@type": "Organization",
    "name": "Diosmasgym",
    "logo": {
      "@type": "ImageObject",
      "url": "https://www.diosmasgym.com/logo-diosmasgym.png"
    }
  },
  "description": ${JSON.stringify(description)}
}
</script>`;
      }

      const safeTitle = escapeXml(title);
      const safeDesc = escapeXml(description);
      const safeImage = escapeXml(image);

      // Helper: inject OG meta tags — uses [\s\S]*? to match across line breaks
      const injectMeta = (h: string, property: string, value: string): string => {
        // property="og:xxx" content="..." pattern (any order, any whitespace/newlines inside)
        h = h.replace(new RegExp(`<meta\\s+property=["']${property}["'][\\s\\S]*?/?>`, 'i'), `<meta property="${property}" content="${value}">`);
        // Also try content first, property second
        h = h.replace(new RegExp(`<meta\\s+content=["'][\\s\\S]*?["']\\s+property=["']${property}["'][\\s\\S]*?/?>`, 'i'), `<meta property="${property}" content="${value}">`);
        return h;
      };

      html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle} | El Arsenal</title>`);
      html = injectMeta(html, 'og:title', safeTitle);
      html = injectMeta(html, 'og:description', safeDesc);
      html = injectMeta(html, 'og:image', safeImage);
      html = injectMeta(html, 'og:url', `https://www.diosmasgym.com/post/${slug}`);
      html = html.replace(/<link[\s\S]*?rel=["']canonical["'][\s\S]*?>/i, `<link rel="canonical" href="https://www.diosmasgym.com/post/${slug}" />`);
      
      // Override robots: allow indexing for this specific post page
      html = html.replace(
        /<meta\s+name=["']robots["']\s+content=["'][^"']*["']\s*\/?>/i,
        `<meta name="robots" content="index, follow">`
      );
      
      if (/<meta\s+name=["']description["']/i.test(html)) {
          html = html.replace(/<meta\s+name=["']description["'][\s\S]*?\/?>/i, `<meta name="description" content="${safeDesc}">`);
      } else {
          html = html.replace('</head>', `<meta name="description" content="${safeDesc}">\n</head>`);
      }
      
      html = html.replace('</head>', `${jsonLdBlock}\n</head>`);

      // Twitter Card meta tags (not in base index.html)
      const postExtraMeta = [
        `<meta property="og:type" content="article">`,
        `<meta name="twitter:card" content="summary_large_image">`,
        `<meta name="twitter:title" content="${safeTitle}">`,
        `<meta name="twitter:description" content="${safeDesc}">`,
        `<meta name="twitter:image" content="${safeImage}">`,
      ].join('\n');
      html = html.replace('</head>', `${postExtraMeta}\n</head>`);

      // Inject SSR content into root for SEO crawlers
      if (contentHtml) {
        const hiddenStyle = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0;';
        html = html.replace('<div id="root"></div>', `<div id="root"><article style="${hiddenStyle}"><h1>${safeTitle}</h1>${contentHtml}</article></div>`);
      }

      // HTTP-level robots signal so Google reads it even before parsing HTML
      res.setHeader('X-Robots-Tag', 'index, follow');
      res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send(html);

    } catch (err: any) {
      console.error("Error in post-ssr:", err);
      try {
        const text = await getBaseIndexHtml();
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(text);
      } catch {
        return res.status(500).send("Error loading app");
      }
    }
  }

  // -------------------------------------------------------------
  // ACTION: SMARTLINK SSR (Server-Side Meta Injection for Smart Links)
  // -------------------------------------------------------------
  if (action === 'smartlink-ssr' || action === 'smartlink') {
    const id = req.query.id as string;
    if (!id) {
      try {
        const text = await getBaseIndexHtml();
        res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200');
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(text);
      } catch (err) {
        return res.status(500).send("Error loading app");
      }
    }

    try {
      const songs = await fetchAllMusic();
      const normalizeId = (str: string) =>
        str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      const song = songs.find(s => {
        if (s.id === id) return true;
        if (s.url && s.url.includes(id)) return true;
        if (s.id && normalizeId(s.id) === normalizeId(id)) return true;
        const slugName = normalizeId(`${s.artist}-${s.name}`);
        const slugOnly = normalizeId(s.name);
        if (normalizeId(id) === slugName || normalizeId(id) === slugOnly) return true;
        return false;
      });

      let title = "Diosmasgym - Smart Link";
      let description = "Escucha los últimos lanzamientos de música cristiana y de motivación.";
      let image = "/logo-diosmasgym.png";
      let jsonLdBlock = '';

      if (song) {
        title = `${song.name} - ${song.artist}`;
        description = `Escucha "${song.name}" de ${song.artist} en Spotify, YouTube, Apple Music, Deezer y más plataformas de streaming.`;
        if (song.cover) {
          image = song.cover;
        }

        // Use branded OG image endpoint for better social sharing
        const ogImageUrl = urlVistaPrevia(song.name, song.artist, song.cover || '');

        jsonLdBlock = `
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "MusicRecording",
  "name": ${JSON.stringify(song.name)},
  "byArtist": {
    "@type": "MusicGroup",
    "name": ${JSON.stringify(song.artist)},
    "url": ${JSON.stringify(`https://www.diosmasgym.com/bio/${song.artist.toLowerCase().includes('juan') ? 'juan614' : 'diosmasgym'}`)}
  },
  "url": ${JSON.stringify(`https://www.diosmasgym.com/link/${song.id}`)},
  "image": ${JSON.stringify(song.cover || ogImageUrl)},
  "description": ${JSON.stringify(description)}
}
</script>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://www.diosmasgym.com/" },
    { "@type": "ListItem", "position": 2, "name": "Música", "item": "https://www.diosmasgym.com/" },
    { "@type": "ListItem", "position": 3, "name": ${JSON.stringify(song.name)}, "item": ${JSON.stringify(`https://www.diosmasgym.com/link/${song.id}`)} }
  ]
}
</script>`;
        // Override image with branded OG image
        image = ogImageUrl;
      } else if (id === 'custom' || (req.query.title && req.query.artist)) {
        const qTitle = req.query.title as string;
        const qArtist = req.query.artist as string;
        const qCover = req.query.cover as string;
        const qUrl = req.query.url as string;

        if (qTitle && qArtist) {
          title = `${qTitle} - ${qArtist}`;
          description = `Escucha "${qTitle}" de ${qArtist} en Spotify, YouTube, Apple Music, Deezer y más plataformas de streaming.`;

          // Use branded OG image endpoint for custom smart links too
          const ogImageUrl = `https://www.diosmasgym.com/api/og-image?title=${encodeURIComponent(qTitle)}&artist=${encodeURIComponent(qArtist)}&cover=${encodeURIComponent(qCover || '')}&type=song&v=4`;
          if (qCover) {
            image = qCover;
          }

          jsonLdBlock = `
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "MusicRecording",
  "name": ${JSON.stringify(qTitle)},
  "byArtist": {
    "@type": "MusicGroup",
    "name": ${JSON.stringify(qArtist)},
    "url": ${JSON.stringify(`https://www.diosmasgym.com/bio/${qArtist.toLowerCase().includes('juan') ? 'juan614' : 'diosmasgym'}`)}
  },
  "url": ${JSON.stringify(`https://www.diosmasgym.com/link/custom?title=${encodeURIComponent(qTitle)}&artist=${encodeURIComponent(qArtist)}&cover=${encodeURIComponent(qCover || '')}&url=${encodeURIComponent(qUrl || '')}`)},
  "image": ${JSON.stringify(ogImageUrl)},
  "description": ${JSON.stringify(description)}
}
</script>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://www.diosmasgym.com/" },
    { "@type": "ListItem", "position": 2, "name": "Música", "item": "https://www.diosmasgym.com/" },
    { "@type": "ListItem", "position": 3, "name": ${JSON.stringify(qTitle)}, "item": ${JSON.stringify(`https://www.diosmasgym.com/link/custom?title=${encodeURIComponent(qTitle)}&artist=${encodeURIComponent(qArtist)}`)} }
  ]
}
</script>`;
          // Override image with branded OG image
          image = ogImageUrl;
        }
      }

      // Fetch compiled index.html (from cache/network)
      let html = await getBaseIndexHtml();

      // If song not found, return real 404 to avoid Soft 404 in GSC
      // Los proximos lanzamientos (prx-*) vienen del sheet y no estan en el catalogo:
      // la pagina existe (cuenta regresiva), asi que no es 404, solo noindex.
      const isUpcoming = id.startsWith('prx-');
      // Enlace de una cancion de la distribuidora anterior (ya no esta en el catalogo publico, pero
      // sigue compartido en redes): se manda a su version nueva o, si aun no se vuelve a publicar, a su letra
      if (!song && !isUpcoming && id !== 'custom' && !(req.query.title && req.query.artist)) {
        try {
          const completo = [
            ...parseCSV(await getCatalogCsv('diosmasgym', false, true)),
            ...parseCSV(await getCatalogCsv('juan614', false, true)),
          ];
          const vieja = completo.find(s => s.url && s.url.includes(id));
          if (vieja?.name) {
            const claves = clavesTitulo(vieja.name);
            const nueva = songs.find(s => clavesTitulo(s.name).some(k => claves.includes(k)));
            res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
            if (nueva) return res.redirect(301, `/link/${encodeURIComponent(nueva.id)}`);
            return res.redirect(302, `/letra/${generateSlug(vieja.name)}`);
          }
        } catch (e: any) {
          console.error('[smartlink] buscar cancion vieja:', e?.message);
        }
      }
      if (!song && !isUpcoming && id !== 'custom' && !(req.query.title && req.query.artist)) {
        html = html.replace(
          /<meta\s+name=["']robots["']\s+content=["'][^"']*["']\s*\/?>/i,
          `<meta name="robots" content="noindex, nofollow">`
        );
        html = html.replace(/<title>[^<]*<\/title>/i, `<title>Canción no encontrada - Diosmasgym</title>`);
        html = html.replace('</head>', `<link rel="canonical" href="https://www.diosmasgym.com/" />\n</head>`);
        // Cache corto: los bots que prueban enlaces que no existen ya no ejecutan la funcion cada vez
        res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        return res.status(404).send(html);
      }

      let shareUrl = `https://www.diosmasgym.com/link/${id}`;
      if (id === 'custom' && req.query.title && req.query.artist) {
        const qTitle = req.query.title as string;
        const qArtist = req.query.artist as string;
        const qCover = req.query.cover as string;
        const qUrl = req.query.url as string;
        shareUrl = `https://www.diosmasgym.com/link/custom?title=${encodeURIComponent(qTitle)}&artist=${encodeURIComponent(qArtist)}&cover=${encodeURIComponent(qCover || '')}&url=${encodeURIComponent(qUrl || '')}`;
      }

      const safeTitle = escapeXml(title);
      const safeDesc = escapeXml(description);
      // Los robots bajan todas las imagenes de la pagina: aqui va la portada tal cual, y la generada
      // (varios segundos de CPU) queda solo para la vista previa al compartir (og:image)
      const portada = song?.cover || String(req.query.cover || '') || '/logo-diosmasgym.png';
      const absoluteImage = image.startsWith('http') ? image : `https://www.diosmasgym.com${image.startsWith('/') ? '' : '/'}${image}`;

      // Los smartlinks "custom" admiten cualquier titulo por query string: se
      // pueden compartir, pero no deben indexarse (serian URLs infinitas).
      const isCustom = !song;
      html = applyPageMeta(html, {
        title,
        description,
        canonical: isCustom ? null : shareUrl,
        image: absoluteImage,
        ogType: 'music.song',
        robots: isCustom ? 'noindex, follow' : 'index, follow',
      });
      if (isCustom) html = upsertMeta(html, 'property', 'og:url', shareUrl);

      html = html.replace('</head>', `${jsonLdBlock}\n</head>`);

      // Inject full SSR content for SmartLinks — visible to crawlers, hidden from users
      const hiddenStyle = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0;';
      html = html.replace('<div id="root"></div>', `<div id="root"><article style="${hiddenStyle}"><h1>${safeTitle}</h1><p>${safeDesc}</p><img src="${escapeXml(portada)}" alt="${safeTitle}"><a href="${shareUrl}">Escuchar ahora en Spotify, YouTube, Apple Music y Deezer</a>${song ? `<nav><a href="/bio/${song.artist.toLowerCase().includes('juan') ? 'juan614' : 'diosmasgym'}">Más de ${escapeXml(song.artist)}</a> <a href="/catalogo">Catálogo completo</a>${song.lyrics && song.lyrics.trim().length >= 50 ? ` <a href="/letra/${generateSlug(song.name)}">Letra de ${escapeXml(song.name)}</a>` : ''}</nav>` : ''}</article></div>`);

      // HTTP-level robots signal so Google reads it even before parsing HTML
      res.setHeader('X-Robots-Tag', isCustom ? 'noindex, follow' : 'index, follow');
      res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send(html);

    } catch (err: any) {
      console.error("Error in smartlink-ssr:", err);
      try {
        const text = await getBaseIndexHtml();
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(text);
      } catch {
        return res.status(500).send("Error loading app");
      }
    }
  }

  // -------------------------------------------------------------
  // ACTION: LETRA SSR (Server-Side Rendering & Schema.org para Letras)
  // -------------------------------------------------------------
  if (action === 'letra-ssr' || action === 'lyrics-ssr') {
    const slug = (req.query.slug as string) || '';
    if (!slug) {
      try {
        const text = await getBaseIndexHtml();
        res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200');
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(text);
      } catch (err) {
        return res.status(500).send("Error loading app");
      }
    }

    try {
      const [songs, storedLyrics] = await Promise.all([
        fetchAllMusic(),
        Promise.resolve(getStoredLyrics())
      ]);

      const normalizeSlug = (str: string) =>
        (str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

      const normSlug = normalizeSlug(slug);

      // Match in songs or storedLyrics
      let song = songs.find(s =>
        s.id === slug ||
        normalizeSlug(s.id) === normSlug ||
        normalizeSlug(s.name) === normSlug ||
        normalizeSlug(`${s.artist}-${s.name}`) === normSlug
      );

      // La version nueva puede cambiar un poco el titulo ("Anacronica" -> "Anacronica (Corrido Tumbado)"):
      // se compara tambien sin lo que va entre parentesis para tomar su portada y artista
      if (!song) {
        const storedTitle = storedLyrics.find(l => normalizeSlug(l.id) === normSlug || normalizeSlug(l.title) === normSlug)?.title;
        const clavesSlug = new Set([...clavesTitulo(storedTitle || slug.replace(/-/g, ' ')), normSlug]);
        song = songs.find(s => clavesTitulo(s.name).some(k => clavesSlug.has(k)));
      }

      const songNormName = song ? normalizeSlug(song.name) : '';

      let matchedStored = storedLyrics.find(l =>
        l.id === slug ||
        normalizeSlug(l.id) === normSlug ||
        normalizeSlug(l.title) === normSlug ||
        normalizeSlug(`${l.artist}-${l.title}`) === normSlug ||
        (songNormName && normalizeSlug(l.title) === songNormName)
      );

      const songTitle = song?.name || matchedStored?.title || slug.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
      const rawArtist = song?.artist || matchedStored?.artist || 'Diosmasgym';
      const songArtist = /^\s*dios ?m[aá]s ?gym\s*$/i.test(rawArtist) ? 'Diosmasgym' : rawArtist;
      const lyricText = lyricHtmlToText((matchedStored?.content || song?.lyrics || '').trim());

      // ---------------------------------------------------------------
      // Sin letra disponible -> 404 real + noindex.
      // Antes devolviamos 200 + "index, follow" para CUALQUIER slug, lo que
      // generaba cientos de soft 404 indexables (p.ej. /letra/loquesea).
      // Si la fuente de letras no respondio, NO marcamos 404 (seria un falso
      // negativo temporal): servimos la app tal cual y Google reintentara.
      // ---------------------------------------------------------------
      const MIN_LYRIC_LENGTH = 50;
      const lyricsSourceAvailable = Array.isArray(storedLyrics) && storedLyrics.length > 0;

      if (lyricText.length < MIN_LYRIC_LENGTH) {
        let fallbackHtml = await getBaseIndexHtml();

        if (lyricsSourceAvailable) {
          const missingTitle = song?.name || matchedStored?.title ||
            slug.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
          // Cancion de la distribuidora anterior que aun no se vuelve a publicar: la letra regresa
          // en esta misma URL cuando se publique otra vez
          const enActualizacion = letraOculta(missingTitle, await getVigencia());

          fallbackHtml = fallbackHtml.replace(
            /<title>[^<]*<\/title>/i,
            `<title>${enActualizacion ? 'Letra en actualizaci\u00f3n' : 'Letra no disponible'} | Diosmasgym</title>`
          );
          fallbackHtml = fallbackHtml.replace(
            /<meta\s+name=["']robots["'][^>]*>/i,
            `<meta name="robots" content="noindex, follow">`
          );
          fallbackHtml = fallbackHtml.replace(/<link\s+rel=["']canonical["'][^>]*>/i, '');

          const notFoundBody = `
<div id="root">
  <div style="min-height:100vh;background:linear-gradient(160deg,#020d1a 0%,#071325 50%,#0b1929 100%);color:#f8fafc;font-family:'Inter',sans-serif;padding:2rem 1rem;">
    <main style="max-width:640px;margin:0 auto;text-align:center;">
      <h1 style="font-size:2rem;font-weight:900;margin:1rem 0;color:#fff;">${enActualizacion ? 'Esta letra se est\u00e1 actualizando' : 'Esta letra todav\u00eda no est\u00e1 disponible'}</h1>
      <p style="color:#94a3b8;line-height:1.7;">${enActualizacion
        ? `Estamos volviendo a publicar &quot;${escapeXml(missingTitle)}&quot;. La letra regresa aqu\u00ed en cuanto la canci\u00f3n est\u00e9 disponible otra vez.`
        : `A\u00fan no hemos publicado la letra de &quot;${escapeXml(missingTitle)}&quot;. Mientras tanto puedes buscar entre el resto del cat\u00e1logo.`}</p>
      <p style="margin-top:2rem;">
        <a href="/buscar" style="display:inline-block;margin:0.4rem;padding:0.7rem 1.3rem;background:#2563a8;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold;">Buscar canciones</a>
        <a href="/" style="display:inline-block;margin:0.4rem;padding:0.7rem 1.3rem;border:1px solid rgba(148,163,184,0.4);color:#e2e8f0;text-decoration:none;border-radius:6px;font-weight:bold;">Inicio</a>
      </p>
    </main>
  </div>
</div>`;
          fallbackHtml = fallbackHtml.replace('<div id="root"></div>', notFoundBody);

          res.setHeader('X-Robots-Tag', 'noindex, follow');
          res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.status(404).send(fallbackHtml);
        }

        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.status(200).send(fallbackHtml);
      }
      const songCover = song?.cover || '/logo-diosmasgym.png';
      // Canonical = el mismo slug que publica el sitemap. Antes se usaba el slug
      // pedido, asi /letra/<id> y /letra/<artista-titulo> eran paginas "distintas".
      const canonicalSlug = song
        ? (generateSlug(song.name) || normSlug)
        : (matchedStored ? (generateSlug(String(matchedStored.id || matchedStored.title || '')) || normSlug) : normSlug);
      const canonicalUrl = `https://www.diosmasgym.com/letra/${canonicalSlug}`;

      const pageTitle = songArtist === 'Diosmasgym'
        ? `${songTitle} - Letra Oficial | Diosmasgym`
        : `${songTitle} - Letra Oficial | ${songArtist} | Diosmasgym`;
      const pageDescription = toMetaDescription(`Letra oficial de "${songTitle}" por ${songArtist}. ${lyricText}`);

      // Calculate absolute cover URL first (needed for ogImageUrl)
      const absoluteSongCover = songCover.startsWith('http') ? songCover : `https://www.diosmasgym.com${songCover.startsWith('/') ? '' : '/'}${songCover}`;

      // Las letras son cientos de paginas que los robots visitan sin parar: generar una imagen por
      // cada una gastaba la mayor parte del CPU del plan de Vercel. Se usa la portada tal cual y
      // la imagen generada solo queda para canciones sin portada.
      // (maxresdefault de YouTube no existe en algunos videos; hqdefault siempre existe)
      const ogImageUrl = song?.cover && /^https?:\/\//.test(song.cover)
        ? song.cover.replace('/maxresdefault.jpg', '/hqdefault.jpg')
        :`https://www.diosmasgym.com/api/og-image?title=${encodeURIComponent(songTitle)}&artist=${encodeURIComponent(songArtist)}&cover=${encodeURIComponent(absoluteSongCover)}&type=lyrics&v=4`;

      const schemaJsonLd = {
        "@context": "https://schema.org",
        "@type": "MusicRecording",
        "name": songTitle,
        "byArtist": {
          "@type": "MusicGroup",
          "name": songArtist,
          "url": `https://www.diosmasgym.com/bio/${songArtist.toLowerCase().includes('juan') ? 'juan614' : 'diosmasgym'}`
        },
        "url": canonicalUrl,
        "image": ogImageUrl,
        "description": pageDescription,
        ...(lyricText ? {
          "recordingOf": {
            "@type": "MusicComposition",
            "name": songTitle,
            "composer": {
              "@type": "Person",
              "name": songArtist
            },
            "lyrics": {
              "@type": "CreativeWork",
              "text": lyricText
            }
          }
        } : {})
      };

      const breadcrumbJsonLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://www.diosmasgym.com/" },
          { "@type": "ListItem", "position": 2, "name": "Letras", "item": "https://www.diosmasgym.com/catalogo" },
          { "@type": "ListItem", "position": 3, "name": songTitle, "item": canonicalUrl }
        ]
      };

      const jsonLdBlock = `
<script type="application/ld+json">
${JSON.stringify(schemaJsonLd, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(breadcrumbJsonLd, null, 2)}
</script>`;

      let html = await getBaseIndexHtml();

      html = applyPageMeta(html, {
        title: pageTitle,
        description: pageDescription,
        canonical: canonicalUrl,
        image: ogImageUrl,
        imageAlt: `Letra de ${songTitle} - ${songArtist}`,
        ogType: 'music.song',
      });

      html = html.replace('</head>', `${jsonLdBlock}\n</head>`);

      // Inject semantic HTML structure inside #root for crawlers
      const versesHtml = lyricText
        ? lyricText.split('\n\n').map((verse: string) => `<p style="margin-bottom: 1.5rem; line-height: 1.8; color: #e2e8f0; font-size: 1.1rem;">${verse.split('\n').map((l: string) => escapeXml(l)).join('<br/>')}</p>`).join('\n')
        : `<p style="color: #94a3b8; font-style: italic;">Letra oficial de "${escapeXml(songTitle)}".</p>`;

      const ssrBody = `
<div id="root">
  <div style="min-height: 100vh; background: linear-gradient(160deg, #020d1a 0%, #071325 50%, #0b1929 100%); color: #f8fafc; font-family: 'Inter', sans-serif; padding: 2rem 1rem;">
    <main style="max-width: 768px; margin: 0 auto; text-align: center;">
      <header style="margin-bottom: 2.5rem;">
        <span style="display: inline-block; padding: 0.25rem 0.75rem; background: rgba(37,99,168,0.2); border: 1px solid rgba(37,99,168,0.4); border-radius: 4px; color: #60a5fa; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 1rem;">✝ Letra Oficial ✝</span>
        <h1 style="font-size: 2.5rem; font-weight: 900; margin: 0.5rem 0; color: #ffffff;">${escapeXml(songTitle)}</h1>
        <h2 style="font-size: 1.25rem; color: #94a3b8; font-weight: 600; margin: 0;">${escapeXml(songArtist)}</h2>
      </header>
      <article style="background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(59, 130, 246, 0.2); border-radius: 12px; padding: 2rem; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);">
        ${matchedStored?.enActualizacion && !song ? '<p style="margin-bottom: 1.5rem; color: #facc15; font-size: 0.9rem;">Esta canci\u00f3n regresa pronto a las plataformas. Mientras tanto, aqu\u00ed tienes la letra.</p>' : ''}
        ${versesHtml}
      </article>
      <footer style="margin-top: 2rem;">
        ${song?.id ? `<a href="/link/${escapeXml(song.id)}" style="display: inline-block; margin: 0.5rem; padding: 0.6rem 1.2rem; background: #2563a8; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 0.85rem;">Escuchar ${escapeXml(songTitle)}</a>` : ''}
        <a href="/bio/${songArtist.toLowerCase().includes('juan') ? 'juan614' : 'diosmasgym'}" style="display: inline-block; margin: 0.5rem; padding: 0.6rem 1.2rem; border: 1px solid rgba(148,163,184,0.4); color: #e2e8f0; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 0.85rem;">Más de ${escapeXml(songArtist)}</a>
        <a href="/catalogo" style="display: inline-block; margin: 0.5rem; padding: 0.6rem 1.2rem; border: 1px solid rgba(148,163,184,0.4); color: #e2e8f0; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 0.85rem;">Todas las letras</a>
        <a href="/" style="display: inline-block; margin: 0.5rem; padding: 0.6rem 1.2rem; border: 1px solid rgba(148,163,184,0.4); color: #e2e8f0; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 0.85rem;">Inicio</a>
      </footer>
    </main>
  </div>
</div>`;

      html = html.replace('<div id="root"></div>', ssrBody);

      res.setHeader('X-Robots-Tag', 'index, follow');
      res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(html);

    } catch (err: any) {
      console.error("[letra-ssr] Error:", err);
      const text = await getBaseIndexHtml();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(text);
    }
  }

  // -------------------------------------------------------------
  // ACTION: RSS FEED (Dynamic feed.xml generation)
  // -------------------------------------------------------------
  if (action === 'rss' || action === 'feed' || action === 'feed.xml') {
    const blogId = (process.env.BLOG_ID || "5031959192789589903").trim().replace(/^["']|["']$/g, '');
    const apiKey = (process.env.BLOGGER_API_KEY || "").trim().replace(/^["']|["']$/g, '');

    let xml = `<?xml version="1.0" encoding="UTF-8" ?>\n`;
    xml += `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">\n`;
    xml += `<channel>\n`;
    xml += `  <title>Diosmasgym - El Arsenal de Fe</title>\n`;
    xml += `  <link>https://www.diosmasgym.com</link>\n`;
    xml += `  <description>Reflexiones de fe, valentía, disciplina y lanzamientos de música cristiana y de motivación.</description>\n`;
    xml += `  <language>es-mx</language>\n`;
    xml += `  <atom:link href="https://www.diosmasgym.com/feed.xml" rel="self" type="application/rss+xml" />\n`;
    xml += `  <image>\n`;
    xml += `    <url>https://www.diosmasgym.com/icon-512.png</url>\n`;
    xml += `    <title>Diosmasgym - El Arsenal de Fe</title>\n`;
    xml += `    <link>https://www.diosmasgym.com</link>\n`;
    xml += `    <width>512</width>\n`;
    xml += `    <height>512</height>\n`;
    xml += `  </image>\n`;

    try {
      // 1. Fetch Blogger posts
      let posts: any[] = [];
      if (apiKey) {
        const url = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts?key=${apiKey}&maxResults=15&status=LIVE`;
        const response = await fetch(url, {
          headers: {
            'Referer': 'https://www.diosmasgym.com',
            'Origin': 'https://www.diosmasgym.com',
            'Accept': 'application/json',
            'User-Agent': 'Vercel-Server-Function'
          }
        });
        if (response.ok) {
          const data = await response.json();
          posts = data.items || [];
        }
      }

      // 2. Fetch music
      const songs = await fetchAllMusic();

      // 3. Add posts to RSS
      posts.forEach((item: any) => {
        const slug = item.url?.split('/').pop()?.replace('.html', '') || '';
        const postUrl = `https://www.diosmasgym.com/post/${slug}`;
        const title = item.title || "Reflexión del Arsenal";
        const description = (item.content || "").replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 250) + '...';
        const pubDate = item.published ? new Date(item.published).toUTCString() : new Date().toUTCString();

        xml += `  <item>\n`;
        xml += `    <title>${escapeXml(title)}</title>\n`;
        xml += `    <link>${postUrl}</link>\n`;
        xml += `    <guid>${postUrl}</guid>\n`;
        xml += `    <pubDate>${pubDate}</pubDate>\n`;
        xml += `    <description>${escapeXml(description)}</description>\n`;
        xml += `  </item>\n`;
      });

      // 4. Add top 10 music tracks to RSS
      songs.slice(0, 15).forEach((song) => {
        const songUrl = `https://www.diosmasgym.com/link/${song.id}`;
        const pubDate = song.date ? new Date(song.date).toUTCString() : new Date().toUTCString();
        const description = `Lanzamiento oficial de la canción "${song.name}" de ${song.artist}. Escúchala en tu plataforma favorita.`;

        const coverUrl = song.cover ? escapeXml(song.cover) : '';
        const audioUrl = song.url ? escapeXml(song.url) : '';

        xml += `  <item>\n`;
        xml += `    <title>Estreno: ${escapeXml(song.name)} - ${escapeXml(song.artist)}</title>\n`;
        xml += `    <link>${songUrl}</link>\n`;
        xml += `    <guid>${songUrl}</guid>\n`;
        xml += `    <pubDate>${pubDate}</pubDate>\n`;
        xml += `    <description>${escapeXml(description)}</description>\n`;
        if (coverUrl) xml += `    <media:thumbnail url="${coverUrl}" />\n`;
        xml += `  </item>\n`;
      });

    } catch (e) {
      console.error("Error gathering RSS content:", e);
    }

    xml += `</channel>\n`;
    xml += `</rss>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).send(xml);
  }

  return res.status(404).json({ error: 'Action not found' });
}
