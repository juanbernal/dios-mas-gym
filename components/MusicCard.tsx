import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { MusicItem } from '../types';

interface MusicCardProps {
  item: MusicItem;
  onPlay: () => void;
}

const generateSlug = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

const MusicCard: React.FC<MusicCardProps> = ({ item, onPlay }) => {
  const isJuan = item.artist.toLowerCase().includes('juan');
  const accentColor = isJuan ? '#3a2a12' : '#c98a1e';
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();

  const hasLyrics = item.lyrics && item.lyrics.trim().length > 0;
  const lyricsSlug = item.id || generateSlug(`${item.artist}-${item.name}`);

  const handleShare = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareData = {
      title: `${item.name} - ${item.artist}`,
      text: `Escucha "${item.name}" de ${item.artist} 🙏`,
      url: `${window.location.origin}/link/${item.id}`,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (_) {}
  }, [item]);

  const handleLyrics = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/letra/${lyricsSlug}`);
  }, [lyricsSlug, navigate]);

  return (
    <div className="group relative overflow-hidden transition-all duration-400 hover:-translate-y-1"
      style={{
        background: 'linear-gradient(135deg, rgba(22,19,15,0.9) 0%, rgba(12,10,8,0.95) 100%)',
        border: '1px solid rgba(201,138,30,0.15)',
        borderRadius: '3px',
        borderLeft: `3px solid ${accentColor}`,
      }}
    >
      {/* Hover top glow line */}
      <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: 'linear-gradient(90deg, transparent, #f2b33d, transparent)' }} />

      <div className="flex gap-4 p-4">
        {/* Cover art */}
        <div className="relative w-24 h-24 flex-shrink-0 overflow-hidden cursor-pointer" style={{ borderRadius: '2px' }} onClick={onPlay}>
          <img src={item.cover} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" loading="lazy" />
          <div className="absolute inset-0 transition-all duration-300" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)' }} />
          {/* Play overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            style={{ background: 'rgba(0,0,0,0.4)' }}>
            <div className="w-10 h-10 flex items-center justify-center"
              style={{ background: '#c98a1e', borderRadius: '2px', boxShadow: '0 0 20px rgba(201,138,30,0.6)' }}>
              <i className="fas fa-play text-white text-xs ml-0.5" />
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
          <div>
            {/* Type badge + year */}
            <div className="flex items-center gap-2 mb-1.5">
              <span className="label-tag px-2 py-0.5" style={{
                background: 'rgba(201,138,30,0.12)',
                border: '1px solid rgba(201,138,30,0.2)',
                color: '#f2b33d',
                borderRadius: '2px',
                fontSize: '0.5rem'
              }}>
                {item.type || 'Single'}
              </span>
              {item.date && (
                <span className="label-tag" style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.5rem' }}>
                  {new Date(item.date).getFullYear()}
                </span>
              )}
              {hasLyrics && (
                <span className="label-tag px-2 py-0.5" style={{
                  background: 'rgba(22,101,52,0.12)',
                  border: '1px solid rgba(22,101,52,0.25)',
                  color: '#4ade80',
                  borderRadius: '2px',
                  fontSize: '0.45rem',
                }}>
                  <i className="fas fa-file-lines mr-1" />
                  Letra
                </span>
              )}
            </div>

            {/* Title */}
            <h4 className="text-white font-bold truncate mb-1 transition-colors group-hover:text-amber-300"
              style={{ fontFamily: 'var(--font-gothic)', fontSize: '1.15rem', lineHeight: 1.2 }}>
              {item.name}
            </h4>

            {/* Artist */}
            <p className="label-tag" style={{ color: 'rgba(232,224,210,0.35)', fontSize: '0.5rem' }}>{item.artist}</p>
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            {item.url.includes('youtube.com') || item.url.includes('youtu.be') ? (
              <button onClick={onPlay} className="btn-primary" style={{ padding: '0.45rem 0.8rem', fontSize: '0.5rem', clipPath: 'none', borderRadius: '2px' }}>
                <i className="fas fa-play mr-1.5" />Reproducir
              </button>
            ) : (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn-primary"
                style={{ background: '#c5a059', padding: '0.45rem 0.8rem', fontSize: '0.5rem', clipPath: 'none', borderRadius: '2px', textDecoration: 'none' }}>
                <i className="fab fa-apple mr-1.5" />Escuchar
              </a>
            )}

            {/* Share button */}
            <button
              onClick={handleShare}
              title="Compartir"
              className="transition-all hover:opacity-80"
              style={{
                padding: '0.45rem 0.7rem',
                background: 'rgba(201,138,30,0.1)',
                border: '1px solid rgba(201,138,30,0.2)',
                borderRadius: '2px',
                cursor: 'pointer',
                color: copied ? '#4ade80' : '#f2b33d',
                fontSize: '0.7rem',
              }}
            >
              <i className={`fas ${copied ? 'fa-check' : 'fa-share-nodes'}`} />
            </button>

            {/* Lyrics button */}
            {hasLyrics && (
              <button
                onClick={handleLyrics}
                title="Ver letra"
                className="transition-all hover:opacity-80"
                style={{
                  padding: '0.45rem 0.7rem',
                  background: 'rgba(22,101,52,0.08)',
                  border: '1px solid rgba(22,101,52,0.2)',
                  borderRadius: '2px',
                  cursor: 'pointer',
                  color: '#4ade80',
                  fontSize: '0.7rem',
                }}
              >
                <i className="fas fa-file-lines" />
              </button>
            )}

            <a href={`/link/${item.id}`} target="_blank" rel="noopener noreferrer"
              className="btn-secondary" style={{ padding: '0.45rem 0.8rem', fontSize: '0.5rem', clipPath: 'none', borderRadius: '2px', textDecoration: 'none' }}>
              <i className="fas fa-link mr-1.5" />Link
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MusicCard;

// Fila compacta para listas largas (Buscar / Letras): portada, nombre y acciones en una sola linea
export const CancionFila: React.FC<MusicCardProps & { numero?: number }> = ({ item, onPlay, numero }) => {
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const hasLyrics = !!(item.lyrics && item.lyrics.trim().length > 0);
  const lyricsSlug = item.id || generateSlug(`${item.artist}-${item.name}`);
  const year = item.date ? String(item.date).slice(0, 4) : '';

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/link/${item.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `${item.name} - ${item.artist}`, text: `Escucha "${item.name}" de ${item.artist} 🙏`, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch (_) {}
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onPlay}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlay(); } }}
      className="group flex items-center gap-3 md:gap-4 p-2 md:p-2.5 pr-2 md:pr-4 rounded-2xl hover:bg-white/[0.05] transition-colors cursor-pointer"
      aria-label={`Escuchar ${item.name} de ${item.artist}`}
    >
      {numero !== undefined && (
        <span className="hidden sm:block w-6 text-right text-sm tabular-nums text-white/35 group-hover:text-[#f2b33d]" style={{ fontFamily: 'var(--font-bold)' }}>{numero}</span>
      )}
      <span className="relative shrink-0 w-14 h-14 md:w-16 md:h-16 rounded-xl overflow-hidden bg-white/5">
        {item.cover && <img src={item.cover} alt="" loading="lazy" className="w-full h-full object-cover" />}
        <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity">
          <i className="fas fa-play text-white text-sm ml-0.5"></i>
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] md:text-base font-semibold text-white truncate group-hover:text-[#ffd27a] transition-colors">{item.name}</span>
        <span className="block mt-0.5 text-xs text-white/50 truncate">
          {item.artist}{item.type ? ` · ${item.type}` : ''}{year ? ` · ${year}` : ''}
        </span>
      </span>
      {hasLyrics && (
        <button
          type="button"
          onClick={e => { e.stopPropagation(); navigate(`/letra/${lyricsSlug}`); }}
          className="tap-compact shrink-0 hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#f2b33d]/35 text-[#ffd27a] text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-[#f2b33d] hover:text-[#120d05] transition-colors"
          style={{ fontFamily: 'var(--font-bold)' }}
        >
          <i className="fas fa-file-lines text-[10px]"></i>Letra
        </button>
      )}
      <button
        type="button"
        onClick={handleShare}
        aria-label={`Compartir ${item.name}`}
        className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 transition-colors"
      >
        <i className={`fas ${copied ? 'fa-check text-[#4ade80]' : 'fa-share-nodes'} text-sm`}></i>
      </button>
      <span className="shrink-0 w-10 h-10 rounded-full bg-[#f2b33d] text-[#120d05] flex items-center justify-center shadow-[0_6px_20px_rgba(242,179,61,0.25)] group-hover:scale-105 transition-transform">
        <i className="fas fa-play text-xs ml-0.5"></i>
      </span>
    </div>
  );
};
