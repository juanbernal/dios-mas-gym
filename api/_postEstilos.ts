import React from 'react';

// ── Diseños de las publicaciones automáticas (1080x1350) ──
// Toman los estilos de Studio HD y de Promo de Canción del panel. Esos se dibujan en el navegador;
// aqui se arman en el servidor porque nadie tiene el panel abierto a la hora de publicar.
// La portada siempre sale entera y cuadrada: casi todas ya traen el titulo escrito.
export interface DatosPost { titulo: string; artista: string; portada: string; etiqueta: string }

const h = React.createElement;
const ANTON = "'Anton', sans-serif";
const W = 1080;
const H = 1350;
type Estilo = React.CSSProperties;

const caja = (style: Estilo, ...hijos: React.ReactNode[]) => h('div', { style: { display: 'flex', ...style } }, ...hijos);
const lienzo = (fondo: string, ...hijos: React.ReactNode[]) =>
  caja({ width: `${W}px`, height: `${H}px`, flexDirection: 'column', alignItems: 'center', background: fondo, fontFamily: "'Inter', sans-serif", position: 'relative', overflow: 'hidden' }, ...hijos);
const foto = (src: string, lado: number, extra: Estilo = {}) =>
  caja({ width: `${lado}px`, height: `${lado}px`, overflow: 'hidden', flexShrink: 0, background: '#151210', ...extra },
    h('img', { src, width: lado, height: lado, style: { objectFit: 'cover', width: '100%', height: '100%' } }));

// Cuanto mide la letra para que el titulo quepa en dos renglones
function tam(txt: string, max: number): number {
  const n = txt.length;
  return Math.round(max * (n <= 10 ? 1 : n <= 16 ? 0.84 : n <= 26 ? 0.7 : n <= 40 ? 0.6 : 0.5));
}
const titular = (txt: string, max: number, extra: Estilo = {}) =>
  caja({ fontFamily: ANTON, fontSize: `${tam(txt, max)}px`, lineHeight: 1.12, textTransform: 'uppercase', ...extra }, txt);
const SITIO = 'diosmasgym.com';

// Dark Cinematic: la portada llena lo ancho y se funde con el fondo
const cine = (d: DatosPost) => lienzo('#050709',
  foto(d.portada, W),
  caja({ position: 'absolute', top: '760px', left: 0, width: `${W}px`, height: '325px', background: 'linear-gradient(180deg, rgba(5,7,9,0) 0%, rgba(5,7,9,0.75) 65%, #050709 100%)' }),
  caja({ position: 'absolute', left: '64px', right: '64px', bottom: '56px', flexDirection: 'column' },
    caja({ alignItems: 'center', marginBottom: '14px' },
      caja({ width: '54px', height: '5px', background: '#e5562b', marginRight: '18px' }),
      caja({ color: '#f2b33d', fontSize: '28px', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase' }, d.etiqueta)),
    titular(d.titulo, 118, { color: '#f5efe4' }),
    caja({ justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '18px' },
      caja({ color: '#f2b33d', fontSize: '40px', fontWeight: 800 }, d.artista),
      caja({ color: '#a89f91', fontSize: '26px', fontWeight: 600 }, SITIO))));

// Neon Noir: cian y magenta sobre azul casi negro
const neon = (d: DatosPost) => lienzo('linear-gradient(160deg, #020810 0%, #07162b 55%, #1a0524 100%)',
  caja({ position: 'absolute', top: '36px', left: '36px', right: '36px', bottom: '36px', border: '3px solid rgba(0,242,255,0.55)', borderRadius: '30px' }),
  caja({ marginTop: '84px', padding: '10px 30px', border: '3px solid #ff3df0', borderRadius: '999px', color: '#ffb8fa', fontSize: '30px', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase' }, d.etiqueta),
  foto(d.portada, 760, { marginTop: '38px', borderRadius: '24px', border: '5px solid #00f2ff', boxShadow: '0 0 70px rgba(0,242,255,0.55)' }),
  titular(d.titulo, 116, { color: '#ffffff', marginTop: '36px', width: '900px', justifyContent: 'center', textAlign: 'center' }),
  caja({ color: '#00f2ff', fontSize: '40px', fontWeight: 800, marginTop: '12px' }, d.artista),
  caja({ position: 'absolute', bottom: '64px', color: '#9fb6c9', fontSize: '25px', fontWeight: 600 }, `Escúchala en ${SITIO}`));

// Editorial White: fondo claro, como pagina de revista
const revista = (d: DatosPost) => lienzo('#f5f5f0',
  caja({ width: '952px', marginTop: '58px', paddingBottom: '20px', borderBottom: '5px solid #111111', justifyContent: 'space-between', alignItems: 'flex-end' },
    caja({ fontFamily: ANTON, fontSize: '50px', color: '#111111', textTransform: 'uppercase' }, d.artista),
    caja({ fontSize: '28px', fontWeight: 800, color: '#c0391b', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '8px' }, d.etiqueta)),
  foto(d.portada, 860, { marginTop: '30px' }),
  caja({ width: '952px', flexDirection: 'column', marginTop: '28px' },
    titular(d.titulo, 128, { color: '#111111' }),
    caja({ color: '#55524b', fontSize: '28px', fontWeight: 600, marginTop: '12px' }, `Escúchala en ${SITIO}`)));

// Vinilo: la portada es la funda y el disco se asoma
const SURCOS = [690, 620, 550, 480, 410];
const vinilo = (d: DatosPost) => lienzo('linear-gradient(180deg, #3a1d0c 0%, #1a0d06 60%, #0a0503 100%)',
  caja({ position: 'absolute', top: '150px', left: '300px', width: '740px', height: '740px', borderRadius: '370px', background: '#0c0c0d', border: '3px solid #2f2c29', alignItems: 'center', justifyContent: 'center' },
    ...SURCOS.map(n => caja({ position: 'absolute', top: `${(734 - n) / 2}px`, left: `${(734 - n) / 2}px`, width: `${n}px`, height: `${n}px`, borderRadius: `${n / 2}px`, border: '2px solid #262422' })),
    caja({ width: '250px', height: '250px', borderRadius: '125px', background: '#f2b33d' })),
  foto(d.portada, 740, { position: 'absolute', top: '150px', left: '64px', boxShadow: '18px 0 50px rgba(0,0,0,0.75)' }),
  caja({ position: 'absolute', top: '66px', left: '64px', color: '#f2b33d', fontSize: '32px', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase' }, d.etiqueta),
  caja({ position: 'absolute', top: '66px', right: '64px', color: '#c9b6a2', fontSize: '28px', fontWeight: 600 }, SITIO),
  caja({ position: 'absolute', top: '944px', left: '64px', right: '64px', flexDirection: 'column' },
    titular(d.titulo, 138, { color: '#f5efe4' }),
    caja({ color: '#f2b33d', fontSize: '44px', fontWeight: 800, marginTop: '16px' }, d.artista)));

// Grunge Press / Blood Red: cartel rojo con la portada inclinada
const cartel = (d: DatosPost) => lienzo('#b3160f',
  caja({ position: 'absolute', top: 0, left: 0, width: `${W}px`, height: '470px', background: '#120404' }),
  caja({ position: 'absolute', top: '430px', left: '-60px', width: '1200px', height: '90px', background: '#120404', transform: 'rotate(-4deg)' }),
  titular(d.titulo, 142, { color: '#ffffff', marginTop: '64px', width: '960px', height: '250px', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }),
  foto(d.portada, 720, { marginTop: '28px', border: '16px solid #ffffff', transform: 'rotate(-3deg)', boxShadow: '0 24px 60px rgba(0,0,0,0.6)' }),
  caja({ position: 'absolute', left: '64px', right: '64px', bottom: '58px', justifyContent: 'space-between', alignItems: 'center' },
    caja({ flexDirection: 'column' },
      caja({ fontFamily: ANTON, fontSize: '66px', color: '#ffffff', textTransform: 'uppercase', lineHeight: 1.1 }, d.artista),
      caja({ fontSize: '27px', fontWeight: 600, color: '#ffd9d2', marginTop: '4px' }, SITIO)),
    caja({ background: '#ffffff', color: '#b3160f', fontSize: '30px', fontWeight: 800, padding: '16px 28px', textTransform: 'uppercase' }, d.etiqueta)));

export const ESTILOS: Record<string, (d: DatosPost) => React.ReactElement> = { cine, neon, revista, vinilo, cartel };
