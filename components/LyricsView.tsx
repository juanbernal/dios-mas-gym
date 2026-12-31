import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MusicItem } from '../types';
import { fetchSavedLyrics } from '../services/musicService';
import KaraokePanel from './KaraokePanel';

interface LyricsViewProps {
  catalog: MusicItem[];
  onPlaySong: (song: MusicItem) => void;
}

const generateSlug = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

// Algunas letras se guardaron como el HTML de un post del blog: se muestran como texto
const lyricHtmlToText = (text: string) => {
  if (!/<\/?(div|p|br|h[1-6]|span|img|a|li|ul|ol|strong|em|b|i)\b/i.test(text || '')) return text || '';
  const doc = new DOMParser().parseFromString(
    text.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|h[1-6]|li|ul|ol)>/gi, '\n\n$&'),
    'text/html'
  );
  doc.querySelectorAll('script,style').forEach(el => el.remove());
  return (doc.body.textContent || '')
    .split('\n').map(l => l.trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const LyricsView: React.FC<LyricsViewProps> = ({ catalog, onPlaySong }) => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [copiedVerse, setCopiedVerse] = useState<number | null>(null);
  const [savedLyrics, setSavedLyrics] = useState<any[]>([]);
  const [loadingLyrics, setLoadingLyrics] = useState(true);

  useEffect(() => {
    let isMounted = true;
    fetchSavedLyrics()
      .then(data => {
        if (isMounted) {
          if (Array.isArray(data) && data.length > 0) {
            setSavedLyrics(data);
          }
          setLoadingLyrics(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoadingLyrics(false);
      });
    return () => { isMounted = false; };
  }, []);

  const normalize = (text: string) =>
    (text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

  const song = useMemo(() => {
    if (!slug) return null;
    const slugNorm = normalize(slug);

    // 1. Match from catalog (by exact ID, slug, artist-name, or normalized title)
    let matched = catalog.find(s =>
      s.id === slug ||
      generateSlug(s.name) === slug ||
      generateSlug(`${s.artist}-${s.name}`) === slug ||
      normalize(s.name) === slugNorm ||
      (s.id && normalize(s.id) === slugNorm)
    );
    // La version nueva puede cambiar un poco el titulo ("Anacronica" -> "Anacronica (Corrido Tumbado)"):
    // se compara tambien sin lo que va entre parentesis para tomar su portada y artista
    if (!matched) {
      const base = (t: string) => generateSlug(t.replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/\s*\|.*$/, ''));
      const saved = savedLyrics.find(l => generateSlug(l.title || '') === slug || l.id === slug);
      const claves = new Set([slug, generateSlug(saved?.title || ''), base(saved?.title || '')].filter(Boolean));
      matched = catalog.find(s => claves.has(generateSlug(s.name)) || claves.has(base(s.name)));
    }

    // 2. Match from savedLyrics (by exact ID, catalog match ID, slug, or normalized title)
    const matchedSaved = savedLyrics.find(l => {
      const lTitleNorm = normalize(l.title || '');
      const mNameNorm = matched ? normalize(matched.name || '') : '';
      return (
        l.id === slug ||
        (matched && l.id === matched.id) ||
        generateSlug(l.title || '') === slug ||
        generateSlug(`${l.artist || ''}-${l.title || ''}`) === slug ||
        (lTitleNorm && slugNorm && lTitleNorm === slugNorm) ||
        (matched && (
          generateSlug(l.title || '') === generateSlug(matched.name) ||
          (lTitleNorm && mNameNorm && lTitleNorm === mNameNorm)
        ))
      );
    });

    if (matched) {
      if (matchedSaved?.content && matchedSaved.content.trim().length > 0) {
        return { ...matched, lyrics: lyricHtmlToText(matchedSaved.content) };
      }
      return matched;
    }

    if (matchedSaved) {
      return {
        id: matchedSaved.id || slug,
        name: matchedSaved.title,
        artist: matchedSaved.artist || 'Diosmasgym',
        cover: '/logo-diosmasgym-sm.webp',
        url: '',
        type: 'Single',
        lyrics: lyricHtmlToText(matchedSaved.content),
        date: matchedSaved.date || new Date().toISOString(),
        enActualizacion: !!matchedSaved.enActualizacion,
      } as MusicItem;
    }

    return null;
  }, [catalog, slug, savedLyrics]);

  // Otras letras del mismo artista, para invitar a seguir explorando el catálogo
  const relatedSongs = useMemo(() => {
    if (!song) return [];
    return catalog
      .filter(s => s.id !== song.id && s.artist === song.artist && s.lyrics && s.lyrics.trim().length > 0)
      .slice(0, 4);
  }, [catalog, song]);

  const handleShare = async () => {
    const shareData = {
      title: song ? `${song.name} - ${song.artist}` : 'Diosmasgym',
      text: song ? `Letra de "${song.name}" por ${song.artist}` : 'Diosmasgym',
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (_) {}
  };

  // Si está cargando y aún no encontramos letra, mostrar loader temporal para no parpadear
  if (loadingLyrics && (!song || !song.lyrics)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center relative bg-[#090807] overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-[#f2b33d]/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="text-center px-6 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-[#f2b33d]/10 border border-[#f2b33d]/25 flex items-center justify-center mx-auto mb-5 animate-pulse shadow-[0_0_30px_rgba(242,179,61,0.25)]">
            <i className="fas fa-music text-[#f2b33d] text-xl" />
          </div>
          <p className="text-sm font-bold text-white mb-1">Cargando letra oficial...</p>
          <p className="text-xs text-white/40">Sincronizando con el catálogo web</p>
        </div>
      </div>
    );
  }

  if (!song) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center relative bg-[#090807] overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-[#f2b33d]/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="text-center px-6 relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f2b33d]/10 border border-[#f2b33d]/25 text-[#f2b33d] text-[9px] font-black uppercase tracking-[0.25em] mb-6">
            <i className="fas fa-triangle-exclamation text-xs" />
            Letra no encontrada
          </div>
          <h1 className="font-serif text-white mb-4" style={{ fontSize: 'clamp(2rem, 6vw, 4rem)' }}>
            Esta canción no está disponible
          </h1>
          <p className="text-white/40 text-sm mb-10 leading-relaxed">
            La letra que buscas no existe o aún no fue agregada al templo lírico.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <button onClick={() => navigate('/buscar')} className="btn-primary">
              <i className="fas fa-search mr-2" />
              Buscar Canciones
            </button>
            <button onClick={() => navigate('/')} className="btn-secondary">
              <i className="fas fa-house mr-2" />
              Inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasLyrics = song.lyrics && song.lyrics.trim().length > 0;
  const lyricsLines = hasLyrics ? song.lyrics!.split('\n') : [];

  const isJuanArtist = (song.artist || '').toLowerCase().includes('juan') || (song.artist || '').includes('614');
  const officialSite = isJuanArtist ? 'https://www.diosmasgym.com/bio/juan614' : null;
  // Busqueda por titulo + artista en cada plataforma (el catalogo solo guarda el link de YouTube)
  const streamQuery = encodeURIComponent(`${song.name} ${song.artist}`);
  const streamingLinks = [
    { name: 'Spotify', icon: 'fab fa-spotify', color: '#1DB954', url: `https://open.spotify.com/search/${streamQuery}` },
    { name: 'Apple Music', icon: 'fab fa-apple', color: '#FA243C', url: `https://music.apple.com/us/search?term=${streamQuery}` },
    { name: 'YouTube Music', icon: 'fab fa-youtube', color: '#FF0000', url: `https://music.youtube.com/search?q=${streamQuery}` },
    { name: 'Amazon Music', icon: 'fab fa-amazon', color: '#00A8E1', url: `https://music.amazon.com/search/${streamQuery}` },
    { name: 'Deezer', icon: 'fab fa-deezer', color: '#FEAA2D', url: `https://www.deezer.com/search/${streamQuery}` },
    { name: 'Tidal', icon: 'fas fa-water', color: '#ffffff', url: `https://tidal.com/search?q=${streamQuery}` },
  ];
  const isJuan = song.artist.toLowerCase().includes('juan');

  // Update page title for SEO
  if (typeof document !== 'undefined') {
    document.title = `${song.name} - Letra | ${song.artist} | Diosmasgym`;
  }

  return (
    <div className="min-h-screen relative bg-[#090807] overflow-hidden">
      {/* Dynamic background glows (mismo lenguaje visual que la seccion de letras del home) */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-[#c98a1e]/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-10 w-[500px] h-[500px] bg-[#f2b33d]/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Decorative lateral bar */}
      <div className="absolute left-0 top-0 w-2 h-full bg-gradient-to-b from-amber-500 via-[#f2b33d]/40 to-transparent" />

      {/* Top accent */}
      <div className="absolute top-0 left-0 right-0 h-[2px]"
        style={{ background: 'linear-gradient(90deg, transparent, #c98a1e 30%, #f2b33d 50%, #c98a1e 70%, transparent)' }} />

      <div className="section-container relative z-10 py-16 md:py-20">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-10 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#f2b33d]/40 text-white/50 hover:text-white text-[10px] font-black uppercase tracking-widest transition-all"
        >
          <i className="fas fa-arrow-left" />
          Volver
        </button>

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          {/* === LEFT: SONG INFO CARD === */}
          <div className="lg:w-80 flex-shrink-0">
            <div
              className="sticky top-24 rounded-3xl p-5 relative overflow-hidden"
              style={{
                background: 'linear-gradient(145deg, rgba(20,17,13,0.85) 0%, rgba(10,9,8,0.95) 100%)',
                border: '1px solid rgba(242,179,61,0.18)',
                boxShadow: '0 10px 40px rgba(0,0,0,0.45)',
              }}
            >
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#f2b33d] to-transparent" />

              {/* Cover art */}
              <div className="relative mb-6 overflow-hidden rounded-2xl border border-white/10" style={{ aspectRatio: '1' }}>
                <img
                  src={song.cover}
                  alt={song.name}
                  className="w-full h-full object-cover"
                  style={{ filter: 'brightness(0.85)' }}
                  onError={(e) => { e.currentTarget.src = isJuan ? '/logo-juan614-v2.png' : '/logo-diosmasgym.png'; }}
                />
                <div className="absolute inset-0"
                  style={{ background: 'linear-gradient(to top, rgba(11,10,8,0.85) 0%, transparent 55%)' }} />
                {/* Play button overlay */}
                {song.url && <button
                  onClick={() => onPlaySong(song)}
                  className="absolute bottom-4 right-4 w-14 h-14 rounded-2xl flex items-center justify-center transition-all hover:scale-110"
                  style={{
                    background: 'linear-gradient(135deg, #c98a1e, #f2b33d)',
                    boxShadow: '0 8px 30px rgba(201,138,30,0.6)',
                  }}
                >
                  <i className="fas fa-play text-white text-lg ml-1" />
                </button>}
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm border border-white/10 text-[8px] font-black uppercase tracking-widest text-[#f2b33d] flex items-center gap-1.5">
                  <i className="fas fa-music text-[8px]" />
                  {song.type || 'Single'}
                </div>
              </div>

              {/* Song metadata */}
              <h1 className="font-serif text-white font-bold mb-2 leading-tight" style={{ fontSize: 'clamp(1.5rem, 4vw, 2.1rem)' }}>
                {song.name}
              </h1>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1.5 h-1.5 rounded-full bg-[#f2b33d] shadow-[0_0_8px_#f2b33d]" />
                <p className="text-[10px] font-black uppercase tracking-widest text-[#f2b33d]">
                  {song.artist}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {song.album && (
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/50 text-[9px] font-bold flex items-center gap-1.5">
                    <i className="fas fa-compact-disc text-[8px]" />
                    {song.album}
                  </span>
                )}
                {song.date && (
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/40 text-[9px] font-bold flex items-center gap-1.5">
                    <i className="fas fa-calendar text-[8px]" />
                    {new Date(song.date).getFullYear()}
                  </span>
                )}
                {hasLyrics && (
                  <span className="px-2.5 py-1 rounded-full bg-[#f2b33d]/10 border border-[#f2b33d]/25 text-[#f2b33d] text-[9px] font-bold flex items-center gap-1.5">
                    <i className="fas fa-lines-leaning text-[8px]" />
                    {lyricsLines.filter(Boolean).length} versos
                  </span>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2.5">
                {song.url && <button
                  onClick={() => onPlaySong(song)}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#f2b33d] text-black text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_4px_15px_rgba(242,179,61,0.3)]"
                >
                  <i className="fas fa-play text-xs" />
                  Reproducir
                </button>}
                <button
                  onClick={handleShare}
                  className="w-full py-3.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#f2b33d]/40 text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                >
                  <i className={`fas ${copied ? 'fa-check' : 'fa-share-nodes'} text-xs`} style={copied ? { color: '#4ade80' } : undefined} />
                  {copied ? '¡Enlace copiado!' : 'Compartir letra'}
                </button>
                {(song.url.includes('youtube') || song.url.includes('youtu.be')) && (
                  <a
                    href={song.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-4 rounded-xl bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/40 text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all no-underline"
                  >
                    <i className="fab fa-youtube text-sm" style={{ color: '#ef4444' }} />
                    Ver en YouTube
                  </a>
                )}
              </div>

              {song.enActualizacion && (
                <p className="mt-5 pt-5 border-t border-white/5 text-xs text-[#f2b33d] leading-relaxed">
                  Esta canción regresa pronto a las plataformas. Mientras tanto, aquí tienes la letra.
                </p>
              )}

              {/* Donde escucharla completa: sitio oficial + plataformas de streaming */}
              {!song.enActualizacion && <div className="mt-5 pt-5 border-t border-white/5">
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/40 mb-3">Escúchala completa en</p>
                {/* Diosmasgym se escucha completa aqui mismo; solo Juan 614 conserva su sitio aparte */}
                {officialSite && (
                  <a
                    href={officialSite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full mb-2 py-3 px-4 rounded-xl bg-[#f2b33d]/10 hover:bg-[#f2b33d]/20 border border-[#f2b33d]/30 text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all no-underline"
                  >
                    <i className="fas fa-globe text-xs text-[#f2b33d]" />
                    diosmasgym.com
                  </a>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {streamingLinks.map(p => (
                    <a
                      key={p.name}
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/25 text-white/80 hover:text-white text-[9px] font-bold uppercase tracking-wider flex items-center gap-2 transition-all no-underline"
                    >
                      <i className={`${p.icon} text-sm`} style={{ color: p.color }} />
                      <span className="truncate">{p.name}</span>
                    </a>
                  ))}
                </div>
                {song.url && (
                  <a
                    href={`/link/${song.id}`}
                    className="mt-2 block text-center text-[9px] font-bold uppercase tracking-widest text-white/40 hover:text-[#f2b33d] transition-colors no-underline"
                  >
                    Ver todas las plataformas →
                  </a>
                )}
              </div>}
            </div>
          </div>

          {/* === RIGHT: LYRICS CARD === */}
          <div className="flex-1 min-w-0">
            <div
              className="rounded-3xl p-6 md:p-10 relative overflow-hidden"
              style={{
                background: 'linear-gradient(145deg, rgba(20,17,13,0.7) 0%, rgba(10,9,8,0.85) 100%)',
                border: '1px solid rgba(242,179,61,0.15)',
                boxShadow: '0 10px 40px rgba(0,0,0,0.35)',
              }}
            >
              <i className="fas fa-quote-left absolute top-6 right-8 text-[#f2b33d]/10 text-6xl pointer-events-none" />

              {/* Header */}
              <div className="flex items-center justify-between gap-3 mb-8 pb-6 border-b border-white/5 relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f2b33d]/10 border border-[#f2b33d]/25 text-[#f2b33d] text-[9px] font-black uppercase tracking-[0.25em]">
                  <i className="fas fa-file-lines text-xs" />
                  Letra Oficial
                </div>
                {hasLyrics && (
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(song.lyrics || '');
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="px-3.5 py-2 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all"
                    style={{
                      background: copied ? 'rgba(74,222,128,0.12)' : 'rgba(242,179,61,0.12)',
                      border: `1px solid ${copied ? 'rgba(74,222,128,0.35)' : 'rgba(242,179,61,0.25)'}`,
                      color: copied ? '#4ade80' : '#f2b33d',
                    }}
                  >
                    <i className={`fas ${copied ? 'fa-check' : 'fa-copy'}`} />
                    {copied ? '¡Letra Copiada!' : 'Copiar Toda la Letra'}
                  </button>
                )}
              </div>

              {hasLyrics && <KaraokePanel song={song} onPlay={() => onPlaySong(song)} />}
              {hasLyrics ? (
                <div
                  className="space-y-1 relative z-10"
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 'clamp(0.95rem, 1.5vw, 1.1rem)',
                    lineHeight: 1.9,
                    color: 'rgba(241,245,249,0.85)',
                  }}
                >
                  {lyricsLines.map((line, i) => {
                    const isEmpty = !line.trim();
                    const isChorus = line.trim().toLowerCase().startsWith('[') && line.includes(']');
                    return isEmpty ? (
                      <div key={i} style={{ height: '1.2rem' }} />
                    ) : isChorus ? (
                      <p key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f2b33d]/10 border border-[#f2b33d]/20 text-[#f2b33d] text-[10px] font-black uppercase tracking-widest mt-6 mb-3">
                        <i className="fas fa-star text-[8px]" />
                        {line.replace(/[\[\]]/g, '')}
                      </p>
                    ) : (
                      <p
                        key={i}
                        onClick={async () => {
                          await navigator.clipboard.writeText(`"${line}" - ${song.name} (${song.artist})`);
                          setCopiedVerse(i);
                          setTimeout(() => setCopiedVerse(null), 1500);
                        }}
                        title="Haz clic para copiar este verso"
                        className="transition-colors hover:text-amber-300 cursor-pointer select-text relative -mx-3 px-3 rounded-lg hover:bg-white/[0.03]"
                      >
                        {line}
                        {copiedVerse === i && (
                          <span className="ml-3 text-xs text-green-400 font-mono">✓ copiado</span>
                        )}
                      </p>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center py-20 text-center relative z-10">
                  <div className="w-16 h-16 flex items-center justify-center mb-6 rounded-2xl bg-[#f2b33d]/8 border border-[#f2b33d]/20">
                    <i className="fas fa-file-lines text-2xl" style={{ color: 'rgba(242,179,61,0.4)' }} />
                  </div>
                  <h3 className="font-serif text-white font-bold mb-2 text-2xl">
                    Letra no disponible
                  </h3>
                  <p className="text-white/35 text-sm max-w-[300px]">
                    La letra de esta canción aún no ha sido agregada al sistema.
                  </p>
                </div>
              )}

              {/* Aviso de autoria: deja constancia visible de quien escribio/compuso la obra */}
              {hasLyrics && (
                <div className="mt-10 pt-5 border-t border-white/5 relative z-10 flex items-start gap-2.5">
                  <i className="fas fa-copyright text-white/25 text-xs mt-0.5 flex-shrink-0" />
                  <p className="text-[10.5px] text-white/35 leading-relaxed">
                    Autor: <span className="text-white/60 font-bold">Juan Bernal</span> · Sello: <span className="text-white/60 font-bold">Diosmasgym Records</span>. Letra y composición registradas — prohibida su copia, distribución o uso comercial sin autorización del autor.
                  </p>
                </div>
              )}
            </div>

            {/* === RELATED SONGS === */}
            {relatedSongs.length > 0 && (
              <div className="mt-10">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-6 h-[2px]" style={{ background: '#c98a1e' }} />
                  <span className="label-tag" style={{ color: '#f2b33d' }}>
                    Más letras de {song.artist}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {relatedSongs.map(rs => (
                    <button
                      key={rs.id}
                      onClick={() => navigate(`/letra/${generateSlug(rs.name)}`)}
                      className="group flex items-center gap-3 p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-[#f2b33d]/30 transition-all text-left"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 border border-white/10">
                        <img
                          src={rs.cover}
                          alt={rs.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white truncate group-hover:text-amber-300 transition-colors">{rs.name}</p>
                        <p className="text-[9px] font-black uppercase tracking-widest text-white/30">Ver letra completa</p>
                      </div>
                      <i className="fas fa-arrow-right text-white/20 group-hover:text-[#f2b33d] group-hover:translate-x-1 transition-all text-xs" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom accent */}
      <div className="absolute bottom-0 left-0 right-0 h-[1px]"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(201,138,30,0.3), transparent)' }} />
    </div>
  );
};

export default LyricsView;
