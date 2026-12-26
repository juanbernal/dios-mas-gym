import React, { useState, useEffect } from 'react';
import { pedirTurnoPopup } from '../services/popupTurno';

const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [show, setShow] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if already installed or dismissed
    const wasDismissed = sessionStorage.getItem('pwa-prompt-dismissed');
    if (wasDismissed) return;

    // Check if running as standalone (already installed)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as any).standalone === true;
    if (isStandalone) {
      setInstalled(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Sale despues de 15 s para no interrumpir la entrada y dar prioridad a la ventana de estrenos
      setTimeout(() => { if (pedirTurnoPopup('instalar')) setShow(true); }, 15000);
    };

    window.addEventListener('beforeinstallprompt', handler as EventListener);
    window.addEventListener('appinstalled', () => {
      setInstalled(true);
      setShow(false);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handler as EventListener);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstalled(true);
    }
    setShow(false);
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShow(false);
    setDismissed(true);
    sessionStorage.setItem('pwa-prompt-dismissed', '1');
  };

  if (!show || installed || dismissed) return null;

  return (
    <div
      className="fixed bottom-24 left-4 right-4 md:left-auto md:right-6 md:w-80 z-[9000] animate-fade-in-up"
      style={{ animationDuration: '0.4s' }}
    >
      <div
        style={{
          background: 'rgba(22,19,15,0.95)',
          border: '1px solid rgba(201,138,30,0.35)',
          borderTop: '2px solid #f2b33d',
          borderRadius: '4px',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 40px rgba(201,138,30,0.1)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(201,138,30,0.15)' }}>
          <div className="flex items-center gap-3">
            <img
              src="/logo-diosmasgym-sm.webp"
              alt="Diosmasgym"
              className="w-9 h-9 object-cover"
              style={{ borderRadius: '6px', border: '1px solid rgba(201,138,30,0.3)' }}
            />
            <div>
              <p className="label-tag" style={{ color: '#f2b33d', fontSize: '0.45rem' }}>
                Instalar App
              </p>
              <p className="text-white font-bold" style={{ fontFamily: 'var(--font-gothic)', fontSize: '0.95rem' }}>
                Diosmasgym
              </p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(232,224,210,0.4)', padding: '4px' }}
          >
            <i className="fas fa-times" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4">
          <p style={{ color: 'rgba(232,224,210,0.6)', fontSize: '0.82rem', lineHeight: 1.6, marginBottom: '1rem' }}>
            Ten Diosmasgym en tu pantalla de inicio y entra con un toque.
          </p>

          {/* Features */}
          <div className="space-y-2 mb-5">
            {[
              { icon: 'fa-dumbbell', text: 'Tus rutinas, aunque no tengas internet' },
              { icon: 'fa-music', text: 'Toda la música y las letras' },
              { icon: 'fa-cross', text: 'Versículos y muro de oración' },
            ].map(f => (
              <div key={f.text} className="flex items-center gap-2">
                <i className={`fas ${f.icon} text-xs`} style={{ color: '#f2b33d', width: '14px' }} />
                <span style={{ color: 'rgba(232,224,210,0.5)', fontSize: '0.75rem' }}>{f.text}</span>
              </div>
            ))}
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleInstall}
              className="btn-primary flex-1"
              style={{ clipPath: 'none', borderRadius: '3px', padding: '0.65rem', fontSize: '0.55rem' }}
            >
              <i className="fas fa-download mr-1.5" />
              Instalar Gratis
            </button>
            <button
              onClick={handleDismiss}
              className="btn-secondary"
              style={{ clipPath: 'none', borderRadius: '3px', padding: '0.65rem 1rem', fontSize: '0.55rem' }}
            >
              Ahora no
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PWAInstallPrompt;
