import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  changeView: (view: AppView) => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentView, changeView }) => {
  const LOGO_URL = "/logo-diosmasgym-sm.webp";
  const navigate = useNavigate();
  const location = useLocation();
  const [navSearch, setNavSearch] = useState('');

  const isHome = location.pathname === '/';
  const isLyrics = location.pathname.startsWith('/letra') || location.pathname.startsWith('/lyrics');
  const isSearch = location.pathname === '/buscar';
  const isTestimonios = location.pathname === '/testimonios';
  const isRutinas = location.pathname === '/rutinas';
  const isOracion = location.pathname === '/oracion';
  const isTienda = location.pathname === '/tienda';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (navSearch.trim()) {
      navigate(`/buscar?q=${encodeURIComponent(navSearch.trim())}`);
    } else {
      navigate('/buscar');
    }
  };

  return (
    <nav className="fixed top-0 inset-x-0 z-[1000] nav-blur backdrop-blur-2xl border-b border-[#ffecc8]/[0.08]">
      <div className="max-w-[1400px] mx-auto h-16 md:h-[72px] px-4 md:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-10 min-w-0">
          <button
            type="button"
            onClick={() => { changeView('inicio'); navigate('/'); }}
            className="flex items-center gap-2.5 shrink-0 group"
            aria-label="Ir al inicio"
          >
            <img
              src={LOGO_URL}
              className="h-9 w-9 md:h-10 md:w-10 object-contain group-hover:scale-105 transition-transform"
              alt=""
              width="40"
              height="40"
              fetchPriority="high"
            />
            <span className="hidden sm:flex flex-col items-start leading-none">
              <span className="font-serif text-[1.15rem] md:text-[1.3rem] tracking-[0.02em] text-white uppercase">Diosmasgym</span>
              <span className="text-[8.5px] font-semibold uppercase tracking-[0.32em] text-[#f2b33d]/80 mt-1">Fe · Músculo · Corrido</span>
            </span>
          </button>

          <div className="hidden md:flex items-center gap-1 lg:gap-1.5">
            <NavLink active={isHome} onClick={() => { changeView('inicio'); navigate('/'); }} label="Inicio" />
            <NavLink
              active={isLyrics}
              onClick={() => {
                if (location.pathname === '/' || currentView === 'inicio') {
                  const el = document.getElementById('seccion-letras');
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth' });
                    return;
                  }
                }
                navigate('/buscar');
              }}
              label="Letras"
            />
            <NavLink active={isRutinas} onClick={() => navigate('/rutinas')} label="Rutinas" />
            <NavLink active={isOracion} onClick={() => navigate('/oracion')} label="Oración" />
            <NavLink active={isTestimonios} onClick={() => navigate('/testimonios')} label="Testimonios" />
            <NavLink active={isTienda} onClick={() => navigate('/tienda')} label="Tienda" />
          </div>
        </div>

        <div className="flex items-center gap-2.5 md:gap-3">
          {/* Barra de búsqueda rápida */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Buscar canción, letra..."
              aria-label="Buscar canciones y letras"
              enterKeyHint="search"
              className="w-40 sm:w-48 md:w-44 lg:w-60 bg-white/[0.05] hover:bg-white/[0.08] focus:bg-black/70 text-[13px] text-white placeholder:text-white/40 pl-9 pr-3 py-2.5 rounded-full border border-[#ffecc8]/10 focus:border-[#f2b33d]/60 focus:outline-none transition-all"
            />
            <i className="fas fa-search absolute left-3.5 text-white/40 text-xs pointer-events-none"></i>
            {navSearch && (
              <button
                type="button"
                onClick={() => setNavSearch('')}
                className="absolute right-2.5 text-white/40 hover:text-white text-xs"
                aria-label="Borrar búsqueda"
              >
                <i className="fas fa-times"></i>
              </button>
            )}
          </form>

          <a
            href="/#catalogo"
            onClick={(e) => {
              // La musica vive en este mismo sitio: lleva al catalogo de la pagina de inicio
              e.preventDefault();
              const goToCatalog = () => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
              if (location.pathname === '/') goToCatalog();
              else { navigate('/'); setTimeout(goToCatalog, 600); }
            }}
            className="hidden lg:inline-flex items-center gap-2 px-5 py-2.5 bg-[#f2b33d] text-[#120d05] font-bold uppercase text-[11px] tracking-[0.14em] rounded-full hover:bg-[#ffd27a] transition-colors shrink-0"
            style={{ fontFamily: 'var(--font-bold)' }}
          >
            <i className="fas fa-headphones text-[11px]"></i>
            Música
          </a>
        </div>
      </div>
    </nav>
  );
};

const NavLink: React.FC<{ active: boolean, onClick: () => void, label: string }> = ({ active, onClick, label }) => (
  <button
    onClick={onClick}
    aria-current={active ? 'page' : undefined}
    className={`px-3 lg:px-3.5 py-2 rounded-full text-[12px] font-semibold uppercase tracking-[0.12em] transition-colors ${
      active ? 'bg-white/[0.08] text-white' : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
    }`}
    style={{ fontFamily: 'var(--font-bold)' }}
  >
    {label}
  </button>
);

export default Navbar;
