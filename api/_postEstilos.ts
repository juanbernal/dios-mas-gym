import React from 'react';
import { ICONOS } from './_iconos.js';
import { citaNormal } from './_citas.js';
import { FONDO_ESTILOS, VERSICULOS_PREDEFINIDOS } from './_municionFe.js';

// ── Diseños de las publicaciones automáticas (1080x1350) ──
// Son los del panel: los looks de Studio PRO (PromoImageApp), la imagen de SmartLink (SmartLinkVideoGenerator)
// y las tarjetas de Munición de Fe. Esos se dibujan en el navegador; aqui se arman en el servidor porque nadie
// tiene el panel abierto a la hora de publicar. Si cambia el diseño alla, hay que cambiarlo tambien aqui.
export interface DatosPost { titulo: string; artista: string; portada: string; etiqueta: string }

const h = React.createElement;
const SITIO = 'diosmasgym.com';
const BASE = `https://www.${SITIO}`;
const W = 1080;
const H = 1350;
type Estilo = React.CSSProperties;

const caja = (style: Estilo, ...hijos: React.ReactNode[]) => h('div', { style: { display: 'flex', ...style } }, ...hijos);
const capa = (style: Estilo, ...hijos: React.ReactNode[]) =>
  caja({ position: 'absolute', top: 0, left: 0, width: `${W}px`, height: `${H}px`, ...style }, ...hijos);
const lienzo = (fondo: string, ...hijos: React.ReactNode[]) =>
  caja({ width: `${W}px`, height: `${H}px`, flexDirection: 'column', alignItems: 'center', background: fondo, fontFamily: "'Inter', sans-serif", position: 'relative', overflow: 'hidden' }, ...hijos);
const foto = (src: string, lado: number, extra: Estilo = {}) =>
  caja({ width: `${lado}px`, height: `${lado}px`, overflow: 'hidden', flexShrink: 0, background: '#151210', ...extra },
    h('img', { src, width: lado, height: lado, style: { objectFit: 'cover', width: '100%', height: '100%' } }));
const fondoPortada = (src: string, opacity = 1) =>
  h('img', { src, width: W, height: H, style: { position: 'absolute', top: 0, left: 0, objectFit: 'cover', opacity } });
const icono = (nombre: string, alto: number, color: string) => {
  const [w, a, d] = ICONOS[nombre];
  return h('svg', { width: Math.round(alto * w / a), height: alto, viewBox: `0 0 ${w} ${a}` }, h('path', { d, fill: color }));
};
const chico = (txt: string, px: number, color: string, extra: Estilo = {}) =>
  caja({ fontSize: `${px}px`, fontWeight: 800, letterSpacing: '0.2em', textTransform: 'uppercase', color, ...extra }, txt);
const esJuan = (d: DatosPost): boolean => /juan/i.test(d.artista);
const semilla = (s: string): number => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

function versiculoCorto(titulo: string, max: number): { texto: string; cita: string } {
  const cortos = VERSICULOS_PREDEFINIDOS.filter(v => v.versiculo.length <= max);
  const v = cortos[semilla(titulo) % cortos.length];
  return { texto: v.versiculo, cita: citaNormal(v.cita) };
}

// ── Studio PRO ──
interface Look { acento: string; letra: string; ancho: number; titulo: string; tinte?: string; portada: 'disco' | 'plana' | 'marco'; sello?: 'estreno' | 'biblico' | 'chihuahua' }
const PLATA = 'linear-gradient(180deg, #ffffff 20%, #b9b5ae 100%)';
// "ancho" es lo que mide cada letra respecto a su tamaño, para que el titulo quepa
const LOOKS: Record<string, Look> = {
  gold: { acento: '#e0a050', letra: 'Bebas Neue', ancho: 0.42, titulo: 'linear-gradient(180deg, #fff3c4 15%, #e2b04a 60%, #a8741c 100%)', tinte: 'rgba(190,110,20,0.22)', portada: 'disco', sello: 'estreno' },
  crimson: { acento: '#ff4444', letra: 'Anton', ancho: 0.48, titulo: PLATA, portada: 'plana', sello: 'biblico' },
  cyber: { acento: '#00f2ff', letra: 'Space Grotesk', ancho: 0.64, titulo: PLATA, tinte: 'rgba(2,90,150,0.24)', portada: 'plana' },
  platinum: { acento: '#e5e4e2', letra: 'DM Serif', ancho: 0.6, titulo: 'linear-gradient(180deg, #ffffff 15%, #9aa3ae 55%, #e8ebef 100%)', portada: 'marco' },
  toxic: { acento: '#39ff14', letra: 'Bebas Neue', ancho: 0.42, titulo: PLATA, tinte: 'rgba(40,60,40,0.3)', portada: 'disco', sello: 'chihuahua' },
  limpio: { acento: '#e0a878', letra: 'Bebas Neue', ancho: 0.42, titulo: PLATA, portada: 'plana' },
};

function sello(l: Look, estreno: boolean): React.ReactNode {
  const base: Estilo = { position: 'absolute', top: '54px', right: '54px' };
  if (l.sello === 'estreno' && estreno) return chico('Estreno exclusivo', 23, '#ffffff', { ...base, padding: '14px 30px', borderRadius: '99px', border: `2px solid ${l.acento}`, background: `linear-gradient(135deg, ${l.acento} 0%, #1a0f04 100%)`, transform: 'rotate(2deg)' });
  if (l.sello === 'biblico') return caja({ ...base, flexDirection: 'column', alignItems: 'center', padding: '10px 24px', background: '#000000', border: '4px solid #ffffff', transform: 'rotate(-2deg)' },
    caja({ fontFamily: "'Bebas Neue'", fontSize: '30px', letterSpacing: '0.16em', color: '#ffffff' }, 'PARENTAL ADVISORY'),
    chico('100% mensaje bíblico', 20, l.acento, { letterSpacing: '0.1em' }),
    chico('Edificación pura', 17, '#c4c4c4', { letterSpacing: '0.12em', marginTop: '3px' }));
  if (l.sello === 'chihuahua') return chico('100% puro Chihuahua', 22, l.acento, { ...base, padding: '14px 26px', borderRadius: '12px', border: `3px solid ${l.acento}`, background: '#000000' });
  return null;
}

const SURCOS = [392, 340, 288, 236];
const disco = (acento: string, portada: string) =>
  caja({ position: 'absolute', top: '24px', left: '200px', width: '440px', height: '440px', borderRadius: '220px', background: '#0b0b0c', border: '2px solid #2a2a2c', alignItems: 'center', justifyContent: 'center' },
    ...SURCOS.map(n => caja({ position: 'absolute', top: `${218 - n / 2}px`, left: `${218 - n / 2}px`, width: `${n}px`, height: `${n}px`, borderRadius: `${n / 2}px`, border: '2px solid #1f1f22' })),
    foto(portada, 150, { borderRadius: '75px', border: `4px solid ${acento}` }));

function studioPro(l: Look, d: DatosPost): React.ReactElement {
  const juan = esJuan(d);
  const v = versiculoCorto(d.titulo, 95);
  const borde = l.portada === 'marco' ? 22 : 10;
  // El disco se asoma a la derecha: la funda se recorre para que el conjunto quede centrado
  const extra = l.portada === 'disco' ? 150 : 0;
  const tamano = Math.round(Math.min(168, Math.max(840 / (d.titulo.length * l.ancho), Math.min(92, (840 * 1.75) / (d.titulo.length * l.ancho)))));
  return lienzo('#000000',
    fondoPortada(d.portada),
    capa({ background: 'rgba(0,0,0,0.52)' }),
    ...(l.tinte ? [capa({ background: l.tinte })] : []),
    capa({ background: 'linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.3) 60%, rgba(0,0,0,0.82) 100%)' }),
    // Costado
    caja({ position: 'absolute', left: '-410px', top: '660px', width: '900px', justifyContent: 'center', transform: 'rotate(-90deg)' },
      chico(juan ? 'Juan 614 · Jesucristo · Diosmasgym' : 'Diosmasgym Records · Puro Chihuahua', 20, l.acento, { letterSpacing: '0.3em', opacity: 0.75 })),
    caja({ position: 'absolute', left: '72px', top: '135px', width: '2px', height: '1080px', background: `linear-gradient(180deg, rgba(0,0,0,0) 0%, ${l.acento} 50%, rgba(0,0,0,0) 100%)`, opacity: 0.5 }),
    // Arriba
    caja({ position: 'absolute', top: '58px', left: '116px', flexDirection: 'column', alignItems: 'flex-start' },
      chico(d.artista, 27, l.acento, { letterSpacing: '0.28em' }),
      chico(juan ? 'Puro Señor Jesucristo' : 'Puro Chihuahua', 19, '#d8d4cc', { letterSpacing: '0.3em', marginTop: '10px' }),
      chico(d.etiqueta, 24, l.acento, { marginTop: '22px', padding: '18px 32px', borderRadius: '10px', border: `2px solid ${l.acento}`, background: 'rgba(0,0,0,0.55)' })),
    sello(l, /estreno|nuevo/i.test(d.etiqueta)),
    // Portada
    caja({ position: 'relative', marginTop: '268px', width: `${488 + extra}px`, height: '488px' },
      ...(l.portada === 'disco' ? [disco(l.acento, d.portada)] : []),
      caja({ position: 'absolute', top: 0, left: 0, width: '488px', height: '488px', padding: `${borde}px`, borderRadius: '10px', background: `linear-gradient(135deg, ${l.acento} 0%, ${l.portada === 'marco' ? '#3a3a3c 45%, #ffffff' : `${l.acento} 60%, #ffffff`} 100%)`, boxShadow: '0 26px 70px rgba(0,0,0,0.75)' },
        foto(d.portada, 488 - borde * 2, { borderRadius: '4px' }))),
    // Titulo, centrado en el hueco que deja la portada
    caja({ width: '900px', height: '212px', alignItems: 'center', justifyContent: 'center' },
      caja({ fontFamily: `'${l.letra}'`, fontWeight: l.letra === 'Space Grotesk' ? 800 : 400, fontSize: `${tamano}px`, lineHeight: 1.06, textAlign: 'center', justifyContent: 'center', textTransform: 'uppercase', color: 'transparent', backgroundImage: l.titulo, backgroundClip: 'text' }, d.titulo)),
    chico(d.artista, 26, l.acento, { letterSpacing: '0.24em', padding: '13px 36px', borderRadius: '99px', border: `2px solid ${l.acento}`, background: 'rgba(0,0,0,0.5)' }),
    caja({ width: '760px', height: '92px', marginTop: '20px', alignItems: 'center', justifyContent: 'center', textAlign: 'center', borderTop: `1px solid ${l.acento}`, borderBottom: `1px solid ${l.acento}`, fontFamily: "'DM Serif Italic'", fontSize: '27px', lineHeight: 1.25, color: '#f4eee4' },
      `“${v.texto}” ${v.cita}`),
    chico('Plataformas digitales', 22, l.acento, { letterSpacing: '0.26em', marginTop: '22px' }),
    caja({ marginTop: '16px', alignItems: 'center', justifyContent: 'space-between', width: '400px' },
      ...['spotify', 'apple', 'youtube', 'tiktok', 'amazon'].map(n => icono(n, 42, l.acento))),
    chico(SITIO, 24, '#ffffff', { position: 'absolute', bottom: '40px', letterSpacing: '0.18em' }));
}

// ── SmartLink: las dos columnas de la pagina, una encima de la otra ──
const PLATAFORMAS: [string, string, string][] = [
  ['spotify', 'Spotify', '#1DB954'], ['apple', 'Apple Music', '#FA243C'], ['youtube', 'YouTube', '#FF3B30'],
  ['amazon', 'Amazon Music', '#00A8E1'], ['tiktok', 'TikTok', '#ffffff'], ['deezer', 'Deezer', '#FEAA2D'],
];
function smartlink(d: DatosPost): React.ReactElement {
  const juan = esJuan(d);
  const c = juan
    ? { fondo: '#1a1412', velo: '26,20,18', acento: '#c89d53', texto: '#e8dcc5', tarjeta: 'rgba(42,34,31,0.88)', boton: 'rgba(26,20,18,0.85)', linea: 'rgba(200,157,83,0.35)' }
    : { fondo: '#05070a', velo: '5,7,10', acento: '#c5a059', texto: '#ffffff', tarjeta: 'rgba(22,25,31,0.88)', boton: 'rgba(8,10,14,0.8)', linea: 'rgba(197,160,89,0.3)' };
  const v = versiculoCorto(d.titulo, 78);
  return lienzo(c.fondo,
    fondoPortada(d.portada, 0.34),
    capa({ background: `linear-gradient(180deg, rgba(${c.velo},0.45) 0%, rgba(${c.velo},0.72) 50%, rgba(${c.velo},0.97) 100%)` }),
    caja({ position: 'relative', marginTop: '52px', width: '500px', height: '500px' },
      ...(juan ? [caja({ position: 'absolute', top: '-10px', left: '-10px', width: '520px', height: '520px', borderRadius: '28px', border: `3px solid ${c.acento}`, opacity: 0.55, transform: 'rotate(3deg)' })] : []),
      foto(d.portada, 500, { borderRadius: '24px', boxShadow: juan ? '0 20px 60px rgba(0,0,0,0.6)' : '0 0 90px rgba(197,160,89,0.55)' })),
    caja({ marginTop: '32px', width: '960px', justifyContent: 'center', textAlign: 'center', fontFamily: "'DM Serif Italic'", fontSize: `${Math.round(Math.min(74, 960 / (d.titulo.length * 0.5)))}px`, lineHeight: 1.1, color: c.texto }, d.titulo),
    chico(d.artista, 26, c.acento, { letterSpacing: '0.34em', marginTop: '12px' }),
    caja({ marginTop: '26px', width: '560px', height: '76px', borderRadius: '38px', padding: '0 30px 0 12px', alignItems: 'center', background: c.tarjeta, border: `2px solid ${c.linea}` },
      caja({ width: '54px', height: '54px', borderRadius: '27px', background: c.acento, alignItems: 'center', justifyContent: 'center', paddingLeft: '4px' }, icono('play', 24, c.fondo)),
      caja({ flex: 1, flexDirection: 'column', marginLeft: '20px' },
        chico(d.etiqueta, 19, c.texto, { letterSpacing: '0.12em' }),
        caja({ marginTop: '10px', height: '7px', borderRadius: '4px', background: 'rgba(255,255,255,0.18)' }, caja({ width: '150px', height: '7px', borderRadius: '4px', background: c.acento })))),
    caja({ position: 'absolute', bottom: '82px', left: '80px', width: '920px', flexDirection: 'column', alignItems: 'center', padding: '24px 26px', borderRadius: '34px', background: c.tarjeta, border: `2px solid ${c.linea}` },
      chico('Canción completa aquí', 23, c.fondo, { letterSpacing: '0.12em', padding: '13px 36px', borderRadius: '99px', background: c.acento }),
      caja({ marginTop: '18px', flexWrap: 'wrap', width: '864px', justifyContent: 'space-between' },
        ...PLATAFORMAS.map(([ic, nombre, color]) => caja({ width: '278px', height: '84px', marginBottom: '14px', borderRadius: '18px', alignItems: 'center', justifyContent: 'center', background: c.boton, border: `1px solid ${c.linea}` },
          icono(ic, 32, color), chico(nombre, 18, c.texto, { letterSpacing: '0.06em', marginLeft: '14px' })))),
      caja({ width: '864px', padding: '14px 24px', borderRadius: '14px', borderLeft: `7px solid ${c.acento}`, background: c.boton, flexDirection: 'column' },
        caja({ fontFamily: "'DM Serif Italic'", fontSize: '26px', lineHeight: 1.2, color: c.texto }, `“${v.texto}”`),
        chico(v.cita, 17, c.acento, { letterSpacing: '0.14em', marginTop: '6px' }))),
    chico(SITIO, 22, c.texto, { position: 'absolute', bottom: '34px' }));
}

export const ESTILOS: Record<string, (d: DatosPost) => React.ReactElement> = {
  smartlink, ...Object.fromEntries(Object.entries(LOOKS).map(([k, l]) => [k, (d: DatosPost) => studioPro(l, d)])),
};

// ── Munición de Fe ──
const FONDOS_CSS: Record<string, string> = {
  metal: 'linear-gradient(180deg, #151c29 0%, #05070a 100%)',
  sangre: 'linear-gradient(135deg, #3a0a0a 0%, #0a0000 100%)',
  abismo: 'linear-gradient(45deg, #000a14 0%, #04305c 100%)',
  oro_imperial: 'linear-gradient(135deg, #33290f 0%, #080603 100%)',
  neon_cyber: 'linear-gradient(180deg, #2b0d3a 0%, #08020f 100%)',
  bosque: 'linear-gradient(180deg, #0c2b17 0%, #030805 100%)',
};
// ancho y alto reales de cada logo, para no deformarlo
const LOGOS: Record<string, [number, number]> = { '/logo-diosmasgym.png': [1024, 571], '/logo-juan614-v2.png': [1, 1], '/sello-mando.png': [1, 1] };
const logo = (src: string, ancho: number, style: Estilo = {}) => {
  const [w, a] = LOGOS[src];
  return h('img', { src: BASE + src, width: ancho, height: Math.round(ancho * a / w), style });
};

export function versiculoImage(texto: string, cita: string, fondo: string): React.ReactElement {
  const f: { id: string; watermark?: string; isDual?: boolean } = FONDO_ESTILOS.find(x => x.id === fondo) || FONDO_ESTILOS[0];
  const oro = '#c5a059';
  const marca = f.watermark;
  const n = texto.length;
  const tam = n <= 60 ? 104 : n <= 95 ? 90 : n <= 130 ? 78 : 68;
  return lienzo(FONDOS_CSS[f.id] || '#05070a',
    ...(marca ? [capa({ alignItems: 'center', justifyContent: 'center', opacity: 0.08 }, logo(marca, 940))] : []),
    caja({ height: '230px', marginTop: '60px', alignItems: 'center', justifyContent: 'center' },
      ...(f.isDual ? [logo('/logo-diosmasgym.png', 270), caja({ color: '#8a8a8a', fontSize: '40px', margin: '0 34px' }, '×'), logo('/logo-juan614-v2.png', 200)]
        : marca ? [logo(marca, marca.includes('diosmasgym') ? 330 : 215)]
        : [chico('Palabra para hoy', 28, oro, { letterSpacing: '0.4em' })])),
    caja({ flex: 1, width: '920px', flexDirection: 'column', justifyContent: 'center' },
      caja({ fontFamily: "'Anton'", fontSize: '170px', lineHeight: 1, height: '96px', color: oro, opacity: 0.55 }, '“'),
      caja({ fontFamily: "'Anton Inclinada'", fontSize: `${tam}px`, lineHeight: 1.28, color: '#ffffff', textAlign: 'center', justifyContent: 'center' }, texto)),
    caja({ width: '920px', height: '220px', marginBottom: '46px', paddingTop: '34px', borderTop: '2px solid rgba(197,160,89,0.35)', flexDirection: 'column', alignItems: 'center' },
      chico(cita, 42, oro, { letterSpacing: '0.16em' }),
      chico(SITIO, 24, '#cfcfcf', { letterSpacing: '0.3em', marginTop: '18px' }),
      caja({ marginTop: '22px', alignItems: 'center' },
        ...['instagram', 'youtube', 'tiktok'].map(i => caja({ margin: '0 14px' }, icono(i, 30, '#9a9a9a'))))));
}
