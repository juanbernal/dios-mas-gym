import React from 'react';
import { ImageResponse } from '@vercel/og';
import { Buffer } from 'node:buffer';
import { decode as decodePng } from 'fast-png';
// @ts-ignore - jpeg-js no trae tipos
import encodeJpeg from 'jpeg-js/lib/encoder.js';
import { ESTILOS, versiculoImage } from './_postEstilos.js';

export const config = {
  runtime: 'edge',
};

// El PNG pesaba 400-500 KB y WhatsApp no muestra la vista previa si la imagen
// pasa de ~300 KB; en JPEG queda alrededor de 50 KB. Se convierte con librerias
// de JavaScript puro porque sharp (nativo) hacia fallar la funcion en Vercel.
(globalThis as any).Buffer ??= Buffer;

const BASE = 'https://www.diosmasgym.com';
const FALLBACK_COVER = `${BASE}/icon-512.png`;

// Si maxresdefault de YouTube no existe (pasa en videos viejos) prueba
// hqdefault; si todo falla usa el icono.
async function pickCover(raw: string): Promise<string> {
  const candidates: string[] = [];
  if (/^https?:\/\//.test(raw)) {
    candidates.push(raw);
    if (raw.includes('maxresdefault')) candidates.push(raw.replace('maxresdefault', 'hqdefault'));
  }
  for (const url of candidates) {
    try {
      const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(4000) });
      if (r.ok) return url;
    } catch { /* probar la siguiente */ }
  }
  return FALLBACK_COVER;
}

async function pngToJpeg(png: ArrayBuffer, quality = 85): Promise<Uint8Array> {
  const img = decodePng(new Uint8Array(png));
  const { width, height, channels } = img;
  const src = img.data as Uint8Array;
  // jpeg-js espera RGBA de 8 bits
  let rgba: Uint8Array;
  if (channels === 4) rgba = src;
  else {
    rgba = new Uint8Array(width * height * 4);
    for (let i = 0, j = 0; i < width * height; i++, j += channels) {
      rgba[i * 4] = src[j];
      rgba[i * 4 + 1] = src[j + (channels >= 3 ? 1 : 0)];
      rgba[i * 4 + 2] = src[j + (channels >= 3 ? 2 : 0)];
      rgba[i * 4 + 3] = 255;
    }
  }
  const out = encodeJpeg({ data: rgba, width, height }, quality);
  return new Uint8Array(out.data);
}

// ── Vista previa de /tienda: fotos de los productos activos ──────────────────
interface ProductoOg { nombre: string; precio: number; imagen: string }

async function productosTienda(): Promise<ProductoOg[]> {
  try {
    const r = await fetch(`${BASE}/api/tienda?op=productos`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return [];
    const j: any = await r.json();
    return (Array.isArray(j?.productos) ? j.productos : [])
      .map((p: any) => ({ nombre: String(p.nombre || ''), precio: Number(p.precio) || 0, imagen: String(p.imagenes?.[0] || '') }))
      .filter((p: ProductoOg) => /^https:\/\//.test(p.imagen));
  } catch { return []; }
}

// Una gorra y una sudadera de cada lado en vez de 4 gorras seguidas
function elegirProductos(lista: ProductoOg[], n: number): ProductoOg[] {
  const esGorra = (p: ProductoOg) => /hat|gorr|cap|beanie/i.test(p.nombre);
  const gorras = lista.filter(esGorra);
  const ropa = lista.filter(p => !esGorra(p));
  const out: ProductoOg[] = [];
  while (out.length < n && (gorras.length || ropa.length)) {
    const sig = (out.length % 2 === 0 ? gorras.shift() || ropa.shift() : ropa.shift() || gorras.shift());
    if (sig) out.push(sig);
  }
  return out;
}

// El CDN de Printful no responde a las funciones edge de Vercel (salian los cuadros
// en blanco), asi que las fotos se bajan por /api/image-proxy (funcion Node) y van
// incrustadas. Si la grande falla se usa la miniatura (_thumb, 165px).
async function fotoIncrustada(url: string): Promise<string> {
  const proxy = (u: string) => `${BASE}/api/image-proxy?url=${encodeURIComponent(u)}`;
  const candidatos = [proxy(url)];
  if (url.includes('_preview.png')) candidatos.push(proxy(url.replace('_preview.png', '_thumb.png')));
  candidatos.push(url);
  for (const u of candidatos) {
    try {
      const r = await fetch(u, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DiosmasgymOG/1.0)', Accept: 'image/png,image/*' },
        signal: AbortSignal.timeout(6000),
      });
      if (!r.ok) continue;
      const tipo = r.headers.get('content-type') || 'image/png';
      return `data:${tipo};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`;
    } catch { /* probar la miniatura */ }
  }
  return '';
}

const precioMx = (n: number) => `$${n.toLocaleString('es-MX')}`;

// ── Estilo del rediseño 2026: noche del desierto, dorado y letra Anton ──────
const C = {
  fondo: '#0a0908',
  oro: '#f2b33d',
  oroClaro: '#ffd27a',
  oroHondo: '#c98a1e',
  brasa: '#e5562b',
  texto: '#f5efe4',
  gris: '#a89f91',
};
const LOGO = `${BASE}/logo-diosmasgym.png`; // 1024x571
const FONDO = `${BASE}/img/og-fondo.jpg`;
const ANTON = "'Anton', sans-serif";

// Las fuentes se bajan de /fonts del mismo sitio (archivos estaticos, no cuentan en
// el tamano de la funcion) y quedan guardadas mientras la funcion siga viva. Si el
// sitio no responde se prueba Google Fonts; sin fuente la imagen igual sale.
const GSTATIC = 'https://fonts.gstatic.com/s';
const FUENTES = [
  { name: 'Anton', weight: 400, archivo: 'Anton-Regular.ttf', respaldo: `${GSTATIC}/anton/v27/1Ptgg87LROyAm0K0.ttf` },
  { name: 'Inter', weight: 600, archivo: 'Inter-SemiBold.ttf', respaldo: `${GSTATIC}/inter/v21/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuGKYMZg.ttf` },
  { name: 'Inter', weight: 800, archivo: 'Inter-ExtraBold.ttf', respaldo: `${GSTATIC}/inter/v21/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuDyYMZg.ttf` },
];
// Solo para las publicaciones automáticas (type=post y type=versiculo)
const FUENTES_POST = [
  { name: 'Anton Inclinada', weight: 400, archivo: 'Anton-Inclinada.ttf', respaldo: '' },
  { name: 'Bebas Neue', weight: 400, archivo: 'BebasNeue-Regular.ttf', respaldo: '' },
  { name: 'DM Serif', weight: 400, archivo: 'DMSerifDisplay-Regular.ttf', respaldo: '' },
  { name: 'DM Serif Italic', weight: 400, archivo: 'DMSerifDisplay-Italic.ttf', respaldo: '' },
  { name: 'Space Grotesk', weight: 800, archivo: 'SpaceGrotesk-Bold.ttf', respaldo: '' },
];

type Fuente = { name: string; data: ArrayBuffer; weight: 400 | 600 | 800; style: 'normal' };
const fuentesPromesas = new Map<typeof FUENTES, Promise<Fuente[]>>();

async function bajarFuente(urls: string[]): Promise<ArrayBuffer | null> {
  for (const u of urls) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(5000) });
      if (r.ok) return await r.arrayBuffer();
    } catch { /* probar la siguiente */ }
  }
  return null;
}

function cargarFuentes(lista: typeof FUENTES): Promise<Fuente[]> {
  let promesa = fuentesPromesas.get(lista);
  if (!promesa) {
    promesa = (async () => {
      const datos = await Promise.all(lista.map(f => bajarFuente([`${BASE}/fonts/${f.archivo}`, f.respaldo].filter(Boolean))));
      const listas = lista.flatMap((f, i) => datos[i] ? [{ name: f.name, data: datos[i]!, weight: f.weight as Fuente['weight'], style: 'normal' as const }] : []);
      if (listas.length < lista.length) fuentesPromesas.delete(lista); // reintentar en la siguiente peticion
      return listas;
    })();
    fuentesPromesas.set(lista, promesa);
  }
  return promesa;
}

async function render(el: React.ReactElement, width = 1200, height = 630, extra?: typeof FUENTES): Promise<Uint8Array> {
  const fonts = (await Promise.all([FUENTES, ...(extra ? [extra] : [])].map(cargarFuentes))).flat();
  const png = new ImageResponse(el, { width, height, fonts: fonts.length ? fonts : undefined });
  return pngToJpeg(await png.arrayBuffer());
}

const h = React.createElement;

// Fondo negro con resplandor dorado y una franja de brasa abajo
function lienzo(...hijos: React.ReactNode[]) {
  return h('div', {
    style: {
      width: '1200px', height: '630px', display: 'flex', flexDirection: 'row', alignItems: 'center',
      background: C.fondo, fontFamily: "'Inter', sans-serif", position: 'relative', overflow: 'hidden',
    },
  },
    // Fondo con el resplandor ya pintado (los degradados radiales salen mal en la imagen)
    h('img', { src: FONDO, width: 1200, height: 630, style: { position: 'absolute', top: 0, left: 0 } }),
    // Marco fino dorado
    h('div', {
      style: {
        position: 'absolute', top: '22px', left: '22px', right: '22px', bottom: '22px',
        border: '1px solid rgba(242,179,61,0.28)', borderRadius: '18px',
      },
    }),
    // Franja inferior dorado -> brasa
    h('div', {
      style: {
        position: 'absolute', left: 0, right: 0, bottom: 0, height: '8px',
        background: `linear-gradient(90deg, ${C.oroHondo} 0%, ${C.oro} 45%, ${C.brasa} 100%)`,
      },
    }),
    ...hijos,
  );
}

function marca() {
  return h('div', { style: { display: 'flex', alignItems: 'center', marginBottom: '26px' } },
    h('img', { src: LOGO, width: 115, height: 64, style: { marginRight: '6px', marginLeft: '-14px' } }),
    h('span', { style: { color: C.oro, fontFamily: ANTON, fontSize: '30px', letterSpacing: '0.08em' } }, 'DIOSMASGYM'),
  );
}

function etiqueta(texto: string, color: string = C.oro, tam = 19) {
  return h('div', { style: { display: 'flex', marginBottom: '18px' } },
    h('span', {
      style: {
        padding: '6px 18px', borderRadius: '999px', background: color, color: C.fondo,
        fontSize: `${tam}px`, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase',
      },
    }, texto),
  );
}

function pie(texto: string) {
  return h('div', { style: { display: 'flex', alignItems: 'center', marginTop: '30px' } },
    h('div', { style: { width: '34px', height: '3px', background: C.oro, marginRight: '14px' } }),
    h('span', { style: { color: C.gris, fontSize: '21px', fontWeight: 600, letterSpacing: '0.04em' } }, texto),
  );
}

// Tamaño de letra del titular segun lo largo, para que quepa en 2-3 renglones
function tamTitular(txt: string, max: number) {
  const n = txt.length;
  if (n <= 10) return max;
  if (n <= 16) return Math.round(max * 0.8);
  if (n <= 26) return Math.round(max * 0.64);
  if (n <= 40) return Math.round(max * 0.52);
  return Math.round(max * 0.44);
}

// ── Portada y secciones (/, /rutinas, /oracion...) ───────────────────────────
// Parametros opcionales: k (etiqueta), t (titular blanco), t2 (titular dorado), s (texto)
function paginaImage(p: { k: string; t: string; t2: string; s: string }) {
  const largo = Math.max(p.t.length, p.t2.length);
  const tam = largo <= 9 ? 118 : largo <= 13 ? 96 : largo <= 18 ? 80 : 64;
  return lienzo(
    h('div', { style: { display: 'flex', flexDirection: 'column', width: '700px', paddingLeft: '76px', paddingRight: '10px' } },
      marca(),
      etiqueta(p.k),
      h('div', {
        style: {
          display: 'flex', flexDirection: 'column', fontFamily: ANTON, fontSize: `${tam}px`,
          lineHeight: 1.02, textTransform: 'uppercase', letterSpacing: '0.01em',
        },
      },
        p.t ? h('span', { style: { color: C.texto } }, p.t) : null,
        p.t2 ? h('span', { style: { color: C.oro } }, p.t2) : null,
      ),
      p.s ? h('div', { style: { color: '#d9d0c1', fontSize: '27px', fontWeight: 600, lineHeight: 1.3, marginTop: '22px', maxWidth: '600px' } }, p.s) : null,
      pie('diosmasgym.com'),
    ),
    h('div', { style: { display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', paddingRight: '30px' } },
      h('img', { src: LOGO, width: 460, height: 257 }),
    ),
  );
}

// ── Canciones y letras ──────────────────────────────────────────────────────
function cancionImage(title: string, artist: string, cover: string, type: string) {
  const esLetra = type === 'lyrics';
  return lienzo(
    h('div', {
      style: {
        width: '400px', height: '400px', margin: '0 56px 0 76px', flexShrink: 0, display: 'flex',
        borderRadius: '20px', overflow: 'hidden', background: '#151210',
        border: `3px solid ${C.oro}`, boxShadow: '0 0 60px rgba(242,179,61,0.35)',
      },
    },
      h('img', { src: cover, width: 400, height: 400, style: { objectFit: 'cover', width: '100%', height: '100%' } }),
    ),
    h('div', { style: { display: 'flex', flexDirection: 'column', flex: 1, paddingRight: '70px' } },
      marca(),
      etiqueta(esLetra ? 'Letra oficial' : 'Escúchala ya', esLetra ? C.oro : C.brasa),
      h('div', {
        style: {
          color: C.texto, fontFamily: ANTON, fontSize: `${tamTitular(title, 92)}px`, lineHeight: 1.08,
          textTransform: 'uppercase', marginBottom: '14px',
        },
      }, title),
      h('div', { style: { color: C.oro, fontSize: '30px', fontWeight: 800 } }, artist),
      pie(esLetra ? 'diosmasgym.com · Letras' : 'Spotify · YouTube · Apple Music'),
    ),
  );
}

// ── Publicacion para Instagram y Facebook (4:5) ─────────────────────────────
function postImage(title: string, artist: string, cover: string, k: string) {
  const esJuan = /juan/i.test(artist);
  return h('div', {
    style: {
      width: '1080px', height: '1350px', display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', background: C.fondo, fontFamily: "'Inter', sans-serif", position: 'relative', overflow: 'hidden',
    },
  },
    // El fondo es apaisado: se agranda para llenar lo alto y se recorta a los lados
    h('img', { src: FONDO, width: 2572, height: 1350, style: { position: 'absolute', top: 0, left: '-746px' } }),
    h('div', {
      style: {
        position: 'absolute', top: '30px', left: '30px', right: '30px', bottom: '30px',
        border: '1px solid rgba(242,179,61,0.28)', borderRadius: '22px',
      },
    }),
    h('div', {
      style: {
        position: 'absolute', left: 0, right: 0, bottom: 0, height: '12px',
        background: `linear-gradient(90deg, ${C.oroHondo} 0%, ${C.oro} 45%, ${C.brasa} 100%)`,
      },
    }),
    etiqueta(k, C.brasa, 32),
    h('div', {
      style: {
        width: '800px', height: '800px', marginTop: '14px', display: 'flex', borderRadius: '28px', overflow: 'hidden',
        background: '#151210', border: `4px solid ${C.oro}`, boxShadow: '0 0 80px rgba(242,179,61,0.35)',
      },
    },
      h('img', { src: cover, width: 800, height: 800, style: { objectFit: 'cover', width: '100%', height: '100%' } }),
    ),
    h('div', {
      style: {
        display: 'flex', justifyContent: 'center', textAlign: 'center', width: '900px', marginTop: '34px', color: C.texto,
        fontFamily: ANTON, fontSize: `${tamTitular(title, 120)}px`, lineHeight: 1.12, textTransform: 'uppercase',
      },
    }, title),
    h('div', { style: { color: C.oro, fontSize: '40px', fontWeight: 800, marginTop: '14px' } }, esJuan ? 'Juan 614' : artist),
    h('div', { style: { color: C.gris, fontSize: '26px', fontWeight: 600, marginTop: '26px' } }, 'Escúchala en diosmasgym.com'),
  );
}

// ── Tienda ──────────────────────────────────────────────────────────────────
async function tiendaImage(productos: ProductoOg[]) {
  const elegidos = (await Promise.all(elegirProductos(productos, 4)
    .map(async p => ({ ...p, imagen: await fotoIncrustada(p.imagen) }))))
    .filter(p => p.imagen);
  const desde = productos.length ? Math.min(...productos.map(p => p.precio).filter(n => n > 0)) : 0;

  const card = (p: ProductoOg) => h('div', {
    key: p.nombre,
    style: {
      width: '250px', height: '250px', borderRadius: '20px', background: '#f5efe4', display: 'flex',
      alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden',
      border: `2px solid ${C.oro}`, boxShadow: '0 12px 40px rgba(0,0,0,0.55)',
    },
  },
    h('img', { src: p.imagen, width: 228, height: 228, style: { objectFit: 'contain' } }),
    h('div', {
      style: {
        position: 'absolute', bottom: '10px', right: '10px', padding: '5px 12px', borderRadius: '999px',
        background: C.fondo, color: C.oro, fontSize: '20px', fontWeight: 800,
      },
    }, precioMx(p.precio)),
  );

  return lienzo(
    h('div', { style: { display: 'flex', flexDirection: 'column', width: '600px', paddingLeft: '76px', paddingRight: '20px' } },
      marca(),
      etiqueta('Tienda oficial'),
      h('div', { style: { display: 'flex', flexDirection: 'column', fontFamily: ANTON, fontSize: '96px', lineHeight: 1.02, textTransform: 'uppercase' } },
        h('span', { style: { color: C.texto } }, 'Vístete con'),
        h('span', { style: { color: C.oro } }, 'propósito'),
      ),
      h('div', { style: { color: '#d9d0c1', fontSize: '28px', fontWeight: 600, marginTop: '20px' } },
        desde ? `Gorras y sudaderas desde ${precioMx(desde)}` : 'Gorras y sudaderas oficiales'),
      pie('Envío a todo México'),
    ),
    elegidos.length
      ? h('div', { style: { display: 'flex', flexWrap: 'wrap', width: '540px', gap: '18px', justifyContent: 'center' } }, ...elegidos.map(card))
      : h('div', { style: { display: 'flex', flex: 1, justifyContent: 'center' } }, h('img', { src: LOGO, width: 460, height: 257 })),
  );
}

const PORTADA = {
  k: 'Fe · Gym · Música',
  t: 'El Arsenal',
  t2: 'de Fe',
  s: 'Música cristiana, rap y corridos para entrenar el cuerpo y el espíritu.',
};

function jpegResp(jpeg: Uint8Array, cache: string) {
  return new Response(jpeg, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': cache } });
}

export default async function handler(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (k: string, max: number) => (searchParams.get(k) || '').slice(0, max);
    const type = searchParams.get('type') || '';

    if (type === 'tienda') {
      // Un dia: si cambian los productos la vista previa se actualiza sola
      return jpegResp(await render(await tiendaImage(await productosTienda())),
        'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
    }

    if (type === 'versiculo') {
      return jpegResp(await render(versiculoImage(q('texto', 400), q('cita', 40), q('fondo', 20)), 1080, 1350, FUENTES_POST),
        'public, max-age=86400, s-maxage=604800');
    }

    const title = q('title', 80);
    // La tarjeta general del sitio ya es un archivo fijo: los enlaces viejos no la vuelven a dibujar
    if (!type && !title && !searchParams.get('cover') && !searchParams.has('t') && !searchParams.has('t2')) {
      return Response.redirect(`${BASE}/img/og/portada.jpg`, 301);
    }
    // Sin cancion (portada del sitio y secciones): tarjeta de marca
    if (type === 'pagina' || (!title && !searchParams.get('cover'))) {
      const conTextos = searchParams.has('t') || searchParams.has('t2');
      const p = conTextos
        ? { k: q('k', 40) || PORTADA.k, t: q('t', 30), t2: q('t2', 30), s: q('s', 110) }
        : PORTADA;
      return jpegResp(await render(paginaImage(p)),
        'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400');
    }

    const artist = q('artist', 60) || 'El Arsenal de Fe';
    const cover = await pickCover(searchParams.get('cover') || '');
    if (type === 'post') {
      const d = { titulo: title || 'Diosmasgym', artista: /juan/i.test(artist) ? 'Juan 614' : artist, portada: cover, etiqueta: q('k', 30) || 'Escúchala hoy' };
      const estilo = ESTILOS[q('estilo', 20)];
      return jpegResp(await render(estilo ? estilo(d) : postImage(d.titulo, d.artista, cover, d.etiqueta), 1080, 1350, estilo && FUENTES_POST),
        'public, max-age=86400, s-maxage=604800');
    }
    return jpegResp(await render(cancionImage(title || 'Diosmasgym', artist, cover, type || 'song')),
      'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400');
  } catch (err: any) {
    console.error('[og-image] Error:', err);
    // Mejor una imagen generica que un 500: asi WhatsApp/Facebook siguen mostrando algo
    return Response.redirect(`${BASE}/icon-512.png`, 302);
  }
}
