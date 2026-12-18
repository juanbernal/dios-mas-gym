import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AppView } from '../types';

interface BottomNavProps {
  currentView: AppView;
  changeView: (view: AppView) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentView, changeView }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    {
      label: 'Inicio',
      icon: 'fa-house',
      action: () => changeView('inicio'),
      isActive: location.pathname === '/',
    },
    {
      label: 'Letras',
      icon: 'fa-file-lines',
      action: () => {
        if (location.pathname === '/' || currentView === 'inicio') {
          const el = document.getElementById('seccion-letras');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
            return;
          }
        }
        navigate('/buscar');
      },
      isActive: location.pathname.startsWith('/letra') || location.pathname.startsWith('/lyrics'),
    },
    {
      label: 'Rutinas',
      icon: 'fa-dumbbell',
      action: () => navigate('/rutinas'),
      isActive: location.pathname === '/rutinas',
    },
    {
      label: 'Oración',
      icon: 'fa-hands-praying',
      action: () => navigate('/oracion'),
      isActive: location.pathname === '/oracion',
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-[5000] md:hidden bg-[#0e0c0a]/95 backdrop-blur-2xl border-t border-[#ffecc8]/10">
      <div className="flex items-center justify-around px-2 pt-1.5 pb-safe">
        {navItems.map(item => (
          <button
            key={item.label}
            onClick={item.action}
            aria-current={item.isActive ? 'page' : undefined}
            className={`flex flex-col items-center gap-1 px-4 py-1.5 transition-colors ${
              item.isActive ? 'text-[#f2b33d]' : 'text-white/45 hover:text-white/70'
            }`}
          >
            <span className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors ${item.isActive ? 'bg-[#f2b33d]/15' : ''}`}>
              <i className={`fas ${item.icon} text-[17px]`} />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ fontFamily: 'var(--font-bold)' }}>{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;