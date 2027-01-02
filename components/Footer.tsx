import React from 'react';

const Footer: React.FC = () => {
  const redes = [
    { label: 'Instagram', icon: 'fa-instagram', href: 'https://www.instagram.com/diosmasgym' },
    { label: 'TikTok', icon: 'fa-tiktok', href: 'https://www.tiktok.com/@diosmasgym' },
    { label: 'YouTube', icon: 'fa-youtube', href: 'https://www.youtube.com/@diosmasgym' },
    { label: 'Spotify', icon: 'fa-spotify', href: 'https://open.spotify.com/artist/2mEoedcjDJ7x6SCVLMI4Do' },
    { label: 'Facebook', icon: 'fa-facebook-f', href: 'https://www.facebook.com/diosmasgym' },
  ];
  const columnas = [
    { titulo: 'Explora', links: [
      { label: 'Rutinas', href: '/rutinas' },
      { label: 'Reto de 30 días', href: '/reto' },
      { label: 'Muro de oración', href: '/oracion' },
      { label: 'Testimonios', href: '/testimonios' },
      { label: 'Tienda', href: '/tienda' },
    ] },
    { titulo: 'Música', links: [
      { label: 'Catálogo', href: '/buscar' },
      { label: 'Buscar letras', href: '/buscar' },
      { label: 'Bio Diosmasgym', href: '/bio/diosmasgym' },
      { label: 'Bio Juan 614', href: '/bio/juan614' },
    ] },
  ];

  return (
    <footer className="relative overflow-hidden pt-20 md:pt-28 pb-28 md:pb-12 bg-[#070605] border-t border-[#ffecc8]/[0.08]">
      {/* Lema gigante de fondo */}
      <div className="absolute left-0 right-0 bottom-6 md:bottom-0 flex justify-center pointer-events-none select-none overflow-hidden" aria-hidden="true">
        <span className="font-serif uppercase leading-[0.8] text-[#ffecc8]/[0.035] whitespace-nowrap" style={{ fontSize: '19vw' }}>Diosmasgym</span>
      </div>

      <div className="max-w-[1400px] mx-auto px-5 md:px-8 relative z-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          {/* Marca */}
          <div>
            <div className="flex items-center gap-4">
              <img src="/logo-diosmasgym-md.webp" alt="Diosmasgym" loading="lazy" className="w-14 h-16 object-cover" />
              <img src="/logo-juan614-v2-sm.webp" alt="Juan 614" loading="lazy" className="w-14 h-14 rounded-full object-cover bg-black" />
            </div>
            <p className="mt-6 font-serif uppercase text-4xl md:text-5xl text-white leading-[0.95]">
              Fe · Músculo ·<br /><span className="text-blue-gradient">Corrido</span>
            </p>
            <p className="mt-5 text-sm text-[#e8e0d2]/50 max-w-sm leading-relaxed">
              Fortaleciendo el cuerpo y el espíritu a través de la fe, la música y la disciplina diaria.
            </p>
            <div className="flex flex-wrap gap-2.5 mt-7">
              {redes.map(r => (
                <a
                  key={r.label}
                  href={r.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={r.label}
                  className="w-11 h-11 rounded-full border border-[#ffecc8]/12 bg-white/[0.03] text-white/70 flex items-center justify-center hover:bg-[#f2b33d] hover:text-[#120d05] hover:border-transparent transition-colors"
                >
                  <i className={`fab ${r.icon}`} />
                </a>
              ))}
            </div>
          </div>

          {columnas.map(c => (
            <div key={c.titulo}>
              <span className="kicker">{c.titulo}</span>
              <ul className="mt-5 space-y-3">
                {c.links.map(l => (
                  <li key={l.href}>
                    <a href={l.href} className="text-[15px] text-white/60 hover:text-[#ffd27a] transition-colors">{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-7 border-t border-[#ffecc8]/[0.08] flex flex-col md:flex-row items-center justify-between gap-3 text-[11px] uppercase tracking-[0.2em] text-white/35" style={{ fontFamily: 'var(--font-bold)' }}>
          <p>© {new Date().getFullYear()} Diosmasgym · Todos los derechos reservados · <a href="/privacidad" className="underline hover:text-white">Privacidad</a></p>
          <p className="text-[#f2b33d]/60">✝ Puro Señor Jesucristo compa ✝</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
