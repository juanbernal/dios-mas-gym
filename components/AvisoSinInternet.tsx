import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

// Franja que aparece cuando el telefono se queda sin internet
const AvisoSinInternet: React.FC = () => {
  const [sinInternet, setSinInternet] = useState(() => navigator.onLine === false);
  const { pathname } = useLocation();

  useEffect(() => {
    const revisar = () => setSinInternet(navigator.onLine === false);
    window.addEventListener('online', revisar);
    window.addEventListener('offline', revisar);
    return () => {
      window.removeEventListener('online', revisar);
      window.removeEventListener('offline', revisar);
    };
  }, []);

  if (!sinInternet) return null;
  const enRutinas = pathname.startsWith('/rutinas');

  return (
    <div role="status" className="relative z-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2.5 text-center text-sm bg-[#1a1610] border-b border-[#f2b33d]/40 text-[#e8e0d2]">
      <span>{enRutinas ? 'Sin internet. Tus rutinas funcionan; la música no.' : 'Estás sin internet.'}</span>
      {!enRutinas && <Link to="/rutinas" className="font-bold text-[#f2b33d] underline underline-offset-4">Abrir mis rutinas</Link>}
    </div>
  );
};

export default AvisoSinInternet;
