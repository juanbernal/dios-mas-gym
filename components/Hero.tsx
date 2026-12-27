import React, { useState, useEffect } from 'react';
import { fetchVerse } from '../services/bibleService';
import { useNavigate } from 'react-router-dom';
import { shareVerseImage } from '../services/shareVerseImage';

interface HeroProps {
  verse: { t: string; r: string };
  catalog?: any[];
  onPlaySong?: (song: any) => void;
  onEntrenar: () => void;
  onAleatorio: () => void;
}

// Versículo del día: uno por fecha, igual para todos. El texto se pide a la API de la Biblia;
// los 4 primeros llevan respaldo local por si la API no responde.
interface DailyVerse { book: number; ch: number; v: number; r: string; m: string; t?: string }

const DAILY: DailyVerse[] = [
  { book: 6, ch: 1, v: 9, r: 'JOSUÉ 1:9', m: 'Cada repetición, cada gota de sudor, es una prueba de tu valentía.', t: 'MIRA QUE TE MANDO QUE TE ESFUERCES Y SEAS VALIENTE; NO TEMAS NI DESMAYES.' },
  { book: 50, ch: 4, v: 13, r: 'FILIPENSES 4:13', m: "Cuando tu cuerpo diga 'no puedo más', tu fe dirá 'una más'.", t: 'TODO LO PUEDO EN CRISTO QUE ME FORTALECE.' },
  { book: 23, ch: 41, v: 10, r: 'ISAÍAS 41:10', m: 'Tu fuerza no viene solo del músculo, viene del Espíritu.', t: 'NO TEMAS, PORQUE YO ESTOY CONTIGO; NO DESMAYES, PORQUE YO SOY TU DIOS.' },
  { book: 19, ch: 27, v: 1, r: 'SALMOS 27:1', m: 'Ninguna barrera es indestructible cuando caminas en la luz.', t: 'JEHOVÁ ES MI LUZ Y MI SALVACIÓN; ¿DE QUIÉN TEMERÉ?' },
  { book: 23, ch: 40, v: 31, r: 'ISAÍAS 40:31', m: 'El cansancio es temporal; la fuerza que viene de Dios se renueva cada día.' },
  { book: 55, ch: 1, v: 7, r: '2 TIMOTEO 1:7', m: 'No entrenas desde el miedo: entrenas con poder, amor y dominio propio.' },
  { book: 20, ch: 3, v: 5, r: 'PROVERBIOS 3:5', m: 'Confía en el plan, aunque hoy el peso se sienta más pesado.' },
  { book: 45, ch: 8, v: 31, r: 'ROMANOS 8:31', m: 'Si Dios va contigo al frente, ningún día es una batalla perdida.' },
  { book: 49, ch: 6, v: 10, r: 'EFESIOS 6:10', m: 'Fortalécete por dentro: el gimnasio del alma también se entrena.' },
  { book: 46, ch: 16, v: 13, r: '1 CORINTIOS 16:13', m: 'Vela, permanece firme, sé valiente. Ese es el entrenamiento de hoy.' },
  { book: 19, ch: 46, v: 1, r: 'SALMOS 46:1', m: 'Cuando todo tiembla, hay un refugio que no se mueve.' },
  { book: 43, ch: 16, v: 33, r: 'JUAN 16:33', m: 'Habrá aflicción, pero la victoria ya está ganada.' },
  { book: 48, ch: 6, v: 9, r: 'GÁLATAS 6:9', m: 'No te rindas a mitad del camino: la cosecha llega a su tiempo.' },
  { book: 51, ch: 3, v: 23, r: 'COLOSENSES 3:23', m: 'Hazlo todo como para el Señor: en el gym, en casa y en la calle.' },
  { book: 47, ch: 12, v: 9, r: '2 CORINTIOS 12:9', m: 'Tu debilidad no te descalifica: ahí es donde se nota su poder.' },
  { book: 5, ch: 31, v: 6, r: 'DEUTERONOMIO 31:6', m: 'Sé fuerte y valiente: no caminas solo.' },
  { book: 19, ch: 18, v: 32, r: 'SALMOS 18:32', m: 'Dios es quien te arma de fuerza; tú pon el esfuerzo.' },
  { book: 54, ch: 4, v: 8, r: '1 TIMOTEO 4:8', m: 'El ejercicio del cuerpo es bueno, pero la piedad es para todo.' },
  { book: 59, ch: 4, v: 7, r: 'SANTIAGO 4:7', m: 'Someteos a Dios y resistid: la disciplina también es espiritual.' },
  { book: 40, ch: 11, v: 28, r: 'MATEO 11:28', m: 'Descansar en Él también es parte del entrenamiento.' },
];

// Índice estable por día (misma fecha local = mismo versículo para todos)
const dayIndex = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000) % DAILY.length;

const Hero: React.FC<HeroProps> = ({ verse: initialVerse, catalog = [], onPlaySong, onEntrenar, onAleatorio }) => {
  const navigate = useNavigate();
  const today = DAILY[dayIndex()];
  const [apiText, setApiText] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setApiText(null);
    if (today.t) return; // ya tiene su texto guardado
    fetchVerse(today.book, today.ch, today.v)
      .then(text => { if (!cancelled && text) setApiText(text); })
      .catch(() => { /* sin API se usa el respaldo local */ });
    return () => { cancelled = true; };
  }, [today.book, today.ch, today.v]);

  // Respaldo local si la API falla y este versículo no lo trae guardado
  const fallback = DAILY.find(d => d.t) as DailyVerse;
  const verse = {
    t: (apiText ? apiText.toUpperCase() : (today.t || fallback.t)) as string,
    r: apiText || today.t ? today.r : fallback.r,
    m: apiText || today.t ? today.m : fallback.m,
  };
  // Texto para leer en pantalla: los guardados en MAYUSCULAS se pasan a oracion,
  // y siempre se escriben con mayuscula los nombres de Dios (dios -> Dios).
  const NOMBRES_DIVINOS = ['dios', 'señor', 'jehová', 'jesucristo', 'jesús', 'cristo', 'espíritu santo'];
  const verseLeible = (() => {
    let t = apiText ? apiText.trim() : verse.t.toLowerCase();
    t = t.charAt(0).toUpperCase() + t.slice(1);
    for (const n of NOMBRES_DIVINOS) {
      t = t.replace(new RegExp(`(^|[^\\p{L}])(${n})(?=[^\\p{L}]|$)`, 'giu'), (_m, pre, w) => pre + w.split(' ').map((x: string) => x.charAt(0).toUpperCase() + x.slice(1)).join(' '));
    }
    return t;
  })();

  // Ultimo estreno real del catalogo (el mas reciente con portada y enlace)
  const latest = React.useMemo(() => {
    const t = (d: string) => { const n = new Date(d || '').getTime(); return isNaN(n) ? 0 : n; };
    return catalog
      .filter(s => s && s.name && s.cover && s.url && t(s.date) <= Date.now())
      .sort((a, b) => t(b.date) - t(a.date))[0];
  }, [catalog]);
  const songCount = catalog.length;
  const [sharing, setSharing] = useState<'idle' | 'busy' | 'done'>('idle');
  const onShareVerse = async () => {
    if (sharing === 'busy') return;
    setSharing('busy');
    try {
      const r = await shareVerseImage({ ...verse, t: verseLeible });
      setSharing(r === 'cancelled' ? 'idle' : 'done');
      if (r !== 'cancelled') setTimeout(() => setSharing('idle'), 3000);
    } catch {
      setSharing('idle');
    }
  };

  const playLatest = () => { if (latest && onPlaySong) onPlaySong(latest); else onAleatorio(); };

  // Accesos a lo que es el sitio: música, entrenamiento, oración y letras
  const pilares = [
    { titulo: 'Música', texto: 'Canciones, letras, videos y lo más escuchado.', icon: 'fa-headphones', color: '#f2b33d', onClick: () => navigate('/buscar') },
    { titulo: 'Entrena', texto: 'Rutinas para casa o gym, con tu plan semanal.', icon: 'fa-dumbbell', color: '#e5562b', onClick: () => navigate('/rutinas') },
    { titulo: 'Ora', texto: 'Deja tu petición y ora por otros en el muro.', icon: 'fa-hands-praying', color: '#6fa8e6', onClick: () => navigate('/oracion') },
    { titulo: 'Tienda', texto: 'La Armadura: ropa para templar cuerpo y espíritu.', icon: 'fa-shirt', color: '#ffd27a', onClick: () => navigate('/tienda') },
  ];

  const cinta = ['Fe', 'Músculo', 'Corrido', 'Puro Señor Jesucristo compa', 'Diosmasgym', 'Juan 614', 'Todo lo puedo en Cristo'];

  return (
    <>
    <header className="relative overflow-hidden polvo" style={{ background: 'radial-gradient(ellipse 90% 70% at 80% 0%, rgba(229,86,43,0.18), transparent 60%), radial-gradient(ellipse 60% 60% at 0% 100%, rgba(242,179,61,0.10), transparent 60%), #0a0908' }}>
      {/* Sol del desierto detras de la portada */}
      <div className="absolute pointer-events-none rounded-full hidden lg:block" style={{ width: 620, height: 620, right: '4%', top: '8%', background: 'radial-gradient(circle, rgba(242,179,61,0.22), rgba(229,86,43,0.08) 45%, transparent 70%)', filter: 'blur(10px)' }} aria-hidden="true"></div>
      {/* Cruz gigante de fondo */}
      <div className="absolute pointer-events-none select-none hidden md:block" style={{ left: '-3%', top: '-6%', fontFamily: 'var(--font-gothic)', fontSize: '42rem', lineHeight: 1, color: 'rgba(255,236,200,0.025)' }} aria-hidden="true">✝</div>

      <div className="max-w-[1400px] mx-auto px-5 md:px-8 relative z-10">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-16 items-center pt-7 pb-12 md:pt-20 md:pb-24 lg:min-h-[calc(100vh-72px)]">

          {/* IZQUIERDA: mensaje */}
          <div className="flex flex-col items-start animate-fade-in-up">
            <span className="kicker mb-4 md:mb-7">Diosmasgym × Juan 614</span>

            {/* Un solo h1 para buscadores y lectores de pantalla */}
            <h1 className="h1-gothic" aria-label="Puro Señor Jesucristo, compa" style={{ fontSize: 'clamp(3.4rem, 9.5vw, 8.6rem)', lineHeight: 0.88 }}>
              <span aria-hidden="true" className="block text-white">Puro Señor</span>
              <span aria-hidden="true" className="block text-white">Jesucristo,</span>
              <span aria-hidden="true" className="block text-blue-gradient">compa.</span>
            </h1>

            <p className="mt-4 md:mt-8 max-w-xl text-[15px] md:text-lg leading-relaxed text-[#e8e0d2]/70">
              Corridos y rap con fe, rutinas para el cuerpo y palabra para el alma.
              Música nueva cada semana, desde Chihuahua para el mundo.
            </p>

            <div className="flex flex-wrap gap-2.5 sm:gap-3 mt-5 md:mt-9">
              <button onClick={playLatest} className="btn-primary !px-5 sm:!px-[1.9rem]">
                <i className="fas fa-play text-[11px]"></i>
                <span className="sm:hidden">Escuchar</span><span className="hidden sm:inline">Escuchar lo nuevo</span>
              </button>
              <button onClick={() => navigate('/rutinas')} className="btn-secondary !px-5 sm:!px-[1.7rem]">
                <i className="fas fa-dumbbell text-[#f2b33d]"></i>
                <span className="sm:hidden">Entrenar</span><span className="hidden sm:inline">Entrenar hoy</span>
              </button>
              <button onClick={onAleatorio} className="btn-secondary !hidden sm:!inline-flex">
                <i className="fas fa-shuffle text-[#f2b33d]"></i>
                Aleatorio
              </button>
            </div>

            {/* Numeros del sitio */}
            <dl className="hidden sm:flex items-center gap-6 md:gap-10 mt-9 md:mt-12 pt-7 border-t border-[#ffecc8]/10 w-full max-w-xl">
              {[
                { v: songCount > 0 ? songCount.toLocaleString('es-MX') : '—', l: 'Canciones' },
                { v: '2', l: 'Artistas' },
                { v: '360+', l: 'Rutinas' },
              ].map(s => (
                <div key={s.l}>
                  <dt className="sr-only">{s.l}</dt>
                  <dd className="font-serif text-3xl md:text-4xl text-white leading-none">{s.v}</dd>
                  <span className="block mt-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/45" style={{ fontFamily: 'var(--font-bold)' }}>{s.l}</span>
                </div>
              ))}
              <div className="ml-auto hidden sm:flex items-center -space-x-3">
                <img src="/logo-diosmasgym-sm.webp" alt="Diosmasgym" loading="lazy" className="w-12 h-12 rounded-full object-cover bg-[#17130d] ring-2 ring-[#0a0908]" />
                <img src="/logo-juan614-v2-sm.webp" alt="Juan 614" loading="lazy" className="w-12 h-12 rounded-full object-cover bg-black ring-2 ring-[#0a0908]" />
              </div>
            </dl>
          </div>

          {/* DERECHA: ultimo estreno en grande */}
          {latest ? (
            <div className="relative w-full max-w-[460px] mx-auto lg:mr-0 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
              <div className="vinyl-wrap relative">
                <div className="vinyl-disc hidden md:block" style={{ ['--disc-accent' as any]: '#e5562b', transform: 'translateX(22%) rotate(30deg)' }} aria-hidden="true"></div>
                <button type="button" onClick={() => onPlaySong && onPlaySong(latest)} className="relative z-10 block w-full aspect-square rounded-[1.75rem] overflow-hidden group shadow-[0_40px_100px_rgba(0,0,0,0.7)] ring-1 ring-[#ffecc8]/15" aria-label={`Escuchar ${latest.name}`}>
                  <img src={latest.cover} alt={`Portada de ${latest.name}`} className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700" fetchPriority="high" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent"></span>
                  <span className="absolute top-4 left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#e5562b] text-white text-[10px] font-bold uppercase tracking-[0.2em]" style={{ fontFamily: 'var(--font-bold)' }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>Nuevo estreno
                  </span>
                  <span className="absolute left-5 right-5 bottom-5 flex items-end justify-between gap-4 text-left">
                    <span className="min-w-0">
                      <span className="block font-serif text-3xl md:text-[2.4rem] leading-[0.95] text-white uppercase line-clamp-2">{latest.name}</span>
                      <span className="block mt-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-[#ffd27a]" style={{ fontFamily: 'var(--font-bold)' }}>{latest.artist}</span>
                    </span>
                    <span className="shrink-0 w-14 h-14 md:w-16 md:h-16 rounded-full bg-[#f2b33d] text-[#120d05] flex items-center justify-center shadow-[0_10px_40px_rgba(242,179,61,0.5)] group-hover:scale-110 transition-transform">
                      <i className="fas fa-play text-lg ml-1"></i>
                    </span>
                  </span>
                </button>
              </div>
              <div className="relative z-10 flex items-center justify-between gap-3 mt-4 px-1">
                <span className="text-[11px] uppercase tracking-[0.2em] text-white/45" style={{ fontFamily: 'var(--font-bold)' }}>Ya en todas las plataformas</span>
                {latest.id && (
                  <a href={`/link/${latest.id}`} className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f2b33d] hover:text-white transition-colors" style={{ fontFamily: 'var(--font-bold)' }}>
                    <i className="fas fa-share-nodes"></i>Plataformas
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="relative w-full max-w-[460px] mx-auto lg:mr-0 aspect-square rounded-[1.75rem] bg-white/[0.03] ring-1 ring-[#ffecc8]/10 flex items-center justify-center">
              <img src="/logo-diosmasgym-md.webp" alt="" className="w-1/2 opacity-80" />
            </div>
          )}
        </div>
      </div>
    </header>

    {/* CINTA CON EL LEMA */}
    <div className="overflow-hidden py-3 -my-3">
    <div className="cinta relative overflow-hidden bg-[#f2b33d] text-[#120d05] py-3 md:py-4 -rotate-[0.6deg] scale-[1.02] shadow-[0_10px_40px_rgba(242,179,61,0.15)]" aria-hidden="true">
      <div className="cinta-track">
        {[0, 1].map(k => (
          <div key={k} className="flex items-center shrink-0">
            {cinta.concat(cinta).map((t, i) => (
              <span key={i} className="flex items-center font-serif uppercase text-xl md:text-2xl tracking-[0.02em] whitespace-nowrap">
                <span className="px-5 md:px-7">{t}</span><span className="text-[#120d05]/50">✝</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
    </div>

    {/* VERSICULO DEL DIA + ACCESOS */}
    <section className="relative max-w-[1400px] mx-auto px-5 md:px-8 pt-10 md:pt-20 pb-6">
      <div key={verse.r} className="relative overflow-hidden rounded-[1.75rem] border border-[#ffecc8]/10 bg-gradient-to-br from-[#1c1710] via-[#120f0b] to-[#0d0b09] p-7 md:p-12 animate-fade-in-up">
        <i className="fas fa-quote-left absolute right-6 top-6 md:right-10 md:top-8 text-6xl md:text-8xl text-[#f2b33d]/[0.07] select-none pointer-events-none" aria-hidden="true"></i>
        <div className="grid md:grid-cols-[1fr_auto] gap-8 items-end relative">
          <div>
            <span className="kicker"><i className="fas fa-bible"></i> Versículo del día</span>
            <blockquote className="mt-5 text-2xl md:text-[2.4rem] leading-[1.2] text-white font-light" style={{ fontFamily: 'var(--font-bold)' }}>
              “{verseLeible}”
            </blockquote>
            <p className="mt-5 text-sm md:text-base text-[#e8e0d2]/60 max-w-2xl">{verse.m}</p>
          </div>
          <div className="flex md:flex-col items-center md:items-end gap-3">
            <span className="whitespace-nowrap px-4 py-2 rounded-full border border-[#f2b33d]/40 text-[#ffd27a] text-xs font-semibold uppercase tracking-[0.14em]" style={{ fontFamily: 'var(--font-bold)' }}>{verse.r}</span>
            <button
              type="button"
              onClick={onShareVerse}
              disabled={sharing === 'busy'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#25d366]/15 border border-[#25d366]/40 text-[#25d366] text-[11px] font-bold uppercase tracking-[0.15em] hover:bg-[#25d366] hover:text-black transition-colors disabled:opacity-60"
              aria-label="Compartir el versículo del día como imagen"
            >
              <i className={`fas ${sharing === 'busy' ? 'fa-spinner fa-spin' : sharing === 'done' ? 'fa-check' : 'fa-share-nodes'}`}></i>
              {sharing === 'done' ? 'Listo' : 'Compartir'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 mt-5 md:mt-6">
        {pilares.map(p => (
          <button key={p.titulo} type="button" onClick={p.onClick} className="pilar group text-left aspect-[4/5] md:aspect-[4/4.4] ring-1 ring-[#ffecc8]/10 hover:ring-[#ffecc8]/30 transition-all">
            <span className="absolute inset-0 -z-20 bg-[#14110d]"></span>
            <span className="absolute inset-0 -z-10" style={{ background: `radial-gradient(circle at 85% 15%, ${p.color}40, transparent 55%), linear-gradient(160deg, ${p.color}1f, transparent 60%)` }}></span>
            <i className={`fas ${p.icon} absolute -right-4 top-8 md:top-6 text-[7.5rem] md:text-[10rem] -z-10 opacity-[0.09] group-hover:opacity-[0.16] group-hover:-rotate-6 transition-all duration-700`} style={{ color: p.color }} aria-hidden="true"></i>
            <span className="absolute top-4 left-4 md:top-5 md:left-5 w-11 h-11 md:w-12 md:h-12 rounded-2xl flex items-center justify-center text-[#120d05] text-base md:text-lg" style={{ background: p.color }}>
              <i className={`fas ${p.icon}`}></i>
            </span>
            <span className="absolute left-4 right-4 bottom-4 md:left-6 md:right-6 md:bottom-6">
              <span className="flex items-center justify-between">
                <span className="font-serif uppercase text-3xl md:text-5xl text-white leading-none">{p.titulo}</span>
                <i className="fas fa-arrow-right text-white/60 group-hover:text-white group-hover:translate-x-1 transition-all hidden md:block"></i>
              </span>
              <span className="block mt-2 text-xs md:text-sm text-white/65 leading-snug">{p.texto}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
    </>
  );
};

export default Hero;
