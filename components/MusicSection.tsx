import React, { useState } from 'react';
import { MusicItem } from '../types';

interface MusicSectionProps {
  artist: string;
  catalog: MusicItem[];
  onPlay: (song: MusicItem) => void;
  randomSong?: MusicItem | null;
  /** Canciones iniciales que se omiten porque ya se muestran en otras secciones */
  skip?: number;
}

const MusicSection: React.FC<MusicSectionProps> = ({ artist, catalog, onPlay, randomSong, skip = 0 }) => {
  const isDios = artist === 'diosmasgym';
  const description = isDios
    ? "Urbano cristiano, disciplina y fe en movimiento"
    : "Corridos, banda sinaloense y calle con propósito";
  const artistLogo = isDios ? '/logo-diosmasgym-md.webp' : '/logo-juan614-v2-md.webp';
  // Diosmasgym ya no tiene sitio aparte: su boton lleva al perfil de Spotify para ganar seguidores
  const artistUrl = isDios ? 'https://open.spotify.com/intl-es/artist/2mEoedcjDJ7x6SCVLMI4Do' : 'https://www.diosmasgym.com/bio/juan614';
  const accentBlue = isDios ? '#c98a1e' : '#3a2a12';

  const [visibleCount, setVisibleCount] = useState(12);

  const listed = catalog.slice(skip);
  const displayedSongs = listed.slice(0, visibleCount);
  const hasMore = listed.length > visibleCount;

  return (
    <section className="relative overflow-hidden py-12 md:py-20"
      style={{ background: isDios ? 'linear-gradient(160deg,#0b0a08,#12100c)' : 'linear-gradient(160deg,#0d0b09,#17130d)' }}>

      {/* Top border line */}
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg,transparent,${accentBlue},transparent)` }}></div>

      {/* BG glow */}
      <div className="absolute pointer-events-none"
        style={{
          [isDios ? 'right' : 'left']: '-100px',
          top: '50%', transform: 'translateY(-50%)',
          width: '500px', height: '500px',
          background: `radial-gradient(circle, ${accentBlue}22 0%, transparent 70%)`,
          filter: 'blur(60px)'
        }}>
      </div>

      <div className="section-container relative z-10">

        {/* === HEADER === */}
        <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-8 mb-10 pb-8"
          style={{ borderBottom: '1px solid rgba(201,138,30,0.12)' }}>

          {/* Artist info */}
          <div className="flex items-center gap-6">
            {/* Logo */}
            <div className="relative flex-shrink-0 group cursor-pointer">
              <img src={artistLogo} alt={artist}
                className="w-20 h-20 md:w-28 md:h-28 object-cover transition-transform duration-500 group-hover:scale-105"
                style={{ borderRadius: '4px', border: `2px solid ${accentBlue}55` }} />
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{ background: `radial-gradient(circle, ${accentBlue}30, transparent)`, borderRadius: '4px' }}>
              </div>
            </div>

            {/* Text */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-5 h-px" style={{ background: accentBlue }}></div>
                <span className="label-tag" style={{ color: '#f2b33d' }}>Catálogo Oficial &bull; {catalog.length} Temas</span>
              </div>
              <h2 className="h2-display text-white capitalize" style={{ marginBottom: '0.5rem' }}>
                {artist === 'diosmasgym' ? 'Diosmasgym' : 'Juan 614'}
              </h2>
              <p className="label-tag" style={{ color: 'rgba(232,224,210,0.4)', letterSpacing: '0.2em' }}>
                {description}
              </p>
            </div>
          </div>

          {/* Right: Random + Link */}
          <div className="flex flex-col gap-3 min-w-[220px]">
            {randomSong && (
              <div className="p-4"
                style={{
                  background: 'rgba(201,138,30,0.07)',
                  border: '1px solid rgba(201,138,30,0.2)',
                  borderLeft: `3px solid ${accentBlue}`,
                  borderRadius: '2px'
                }}>
                <p className="label-tag mb-1" style={{ color: 'rgba(232,224,210,0.4)', fontSize: '0.5rem' }}>Sugerencia del día</p>
                <p className="text-white font-bold truncate mb-3" style={{ fontFamily: 'var(--font-gothic)', fontSize: '1rem' }}>
                  {randomSong.name}
                </p>
                <button onClick={() => onPlay(randomSong)} className="btn-primary w-full" style={{ clipPath: 'none', borderRadius: '2px', padding: '0.6rem 1rem', fontSize: '0.55rem' }}>
                  <i className="fas fa-play mr-2"></i>Reproducir
                </button>
              </div>
            )}
            <a href={artistUrl} target="_blank" rel="noreferrer"
              className="btn-secondary text-center"
              style={{ clipPath: 'none', borderRadius: '2px', textDecoration: 'none', display: 'block', padding: '0.7rem 1.5rem', fontSize: '0.6rem' }}>
              {isDios ? 'Seguir en Spotify →' : 'Ver Página del Artista →'}
            </a>
          </div>
        </div>

        {/* === CUADRICULA DE PORTADAS (clic = escuchar) === */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3 md:gap-5">
          {displayedSongs.map((item, idx) => (
            <div key={item.id} className="group animate-fade-in-up" style={{ animationDelay: `${(idx % 12) * 50}ms` }}>
              <button
                type="button"
                onClick={() => onPlay(item)}
                className="relative block w-full aspect-square rounded-xl overflow-hidden border border-white/10 group-hover:border-[#f2b33d]/60 transition-colors shadow-[0_15px_35px_rgba(0,0,0,0.45)]"
                aria-label={`Escuchar ${item.name}`}
              >
                <img
                  loading="lazy"
                  src={item.cover || artistLogo}
                  alt=""
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  onError={(e) => { e.currentTarget.src = artistLogo; }}
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-60 group-hover:opacity-100 transition-opacity"></span>
                <span className="absolute right-2.5 bottom-2.5 w-10 h-10 rounded-full bg-[#f2b33d] text-black flex items-center justify-center shadow-[0_0_20px_rgba(242,179,61,0.7)] md:opacity-0 md:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                  <i className="fas fa-play text-xs ml-0.5"></i>
                </span>
              </button>
              <div className="mt-2.5 flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white leading-snug line-clamp-2 group-hover:text-[#ffd27a] transition-colors">{item.name}</p>
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/35 mt-0.5">{item.date && !isNaN(new Date(item.date).getTime()) ? new Date(item.date).getFullYear() : item.artist}</p>
                </div>
                {item.id && (
                  <a href={`/link/${item.id}`} className="flex-shrink-0 w-8 h-8 rounded-full text-white/40 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors" aria-label={`Escuchar ${item.name} en otras plataformas`} title="Todas las plataformas">
                    <i className="fas fa-share-nodes text-xs"></i>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Load more / explore controls */}
        {listed.length > 12 && (
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            {hasMore ? (
              <button
                onClick={() => setVisibleCount(prev => Math.min(prev + 12, listed.length))}
                className="px-8 py-3.5 rounded-full bg-white/10 hover:bg-[#f2b33d] text-white hover:text-black border border-white/15 hover:border-transparent text-[10px] font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 shadow-lg"
              >
                <i className="fas fa-plus text-xs" />
                Explorar Más Canciones ({listed.length - visibleCount} restantes)
              </button>
            ) : (
              <button
                onClick={() => setVisibleCount(12)}
                className="px-6 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white border border-white/10 text-[9px] font-black uppercase tracking-widest transition-all"
              >
                <i className="fas fa-arrow-up text-xs mr-2" />
                Mostrar Menos
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default MusicSection;
