import React, { useState, useEffect, useRef, useCallback } from "react";

// Las sesiones de Google ("gs1.<datos>.<firma>") caducan: si ya venció, se pide entrar otra vez.
const isExpiredGoogleSession = (value: string): boolean => {
  if (!value.startsWith("gs1.")) return false;
  try {
    const payload = value.slice(4).split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
    const data = JSON.parse(atob(payload));
    return typeof data?.x !== "number" || data.x * 1000 < Date.now();
  } catch {
    return true;
  }
};

const GSI_SRC = "https://accounts.google.com/gsi/client";
const loadGoogleScript = (): Promise<void> =>
  new Promise((resolve, reject) => {
    if ((window as any).google?.accounts?.id) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    const script = existing || document.createElement("script");
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => reject(new Error("No cargó Google")));
    if (!existing) {
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });
import { useLocation, useNavigate } from "react-router-dom";

const AdminAuthWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);

  const [isVerifying, setIsVerifying] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [googleReady, setGoogleReady] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const session = localStorage.getItem("admin_session");
    const storedPassword = localStorage.getItem("admin_password");
    if (session === "true" && storedPassword && storedPassword.trim() !== "" && !isExpiredGoogleSession(storedPassword)) {
      setIsAuthenticated(true);
      if (typeof window !== 'undefined' && window.OneSignalDeferred) {
          window.OneSignalDeferred.push((OneSignal: any) => {
              if (OneSignal.User) OneSignal.User.addTag("admin", "true");
          });
      }
    } else {
      setIsAuthenticated(false);
      localStorage.removeItem("admin_session");
      localStorage.removeItem("admin_password");
      if (typeof window !== 'undefined' && window.OneSignalDeferred) {
          window.OneSignalDeferred.push((OneSignal: any) => {
              if (OneSignal.User) OneSignal.User.removeTag("admin");
          });
      }
    }
  }, []);

  const startSession = useCallback((secret: string) => {
    localStorage.setItem("admin_session", "true");
    localStorage.setItem("admin_password", secret);
    setIsAuthenticated(true);
    if (typeof window !== 'undefined' && window.OneSignalDeferred) {
      window.OneSignalDeferred.push((OneSignal: any) => {
          if (OneSignal.User) OneSignal.User.addTag("admin", "true");
      });
    }
  }, []);

  // Botón "Iniciar sesión con Google": solo aparece si GOOGLE_CLIENT_ID está configurado en Vercel.
  useEffect(() => {
    if (isAuthenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const cfg = await fetch('/api/google-config').then(r => r.ok ? r.json() : null);
        if (cancelled || !cfg?.clientId) return;
        await loadGoogleScript();
        const gsi = (window as any).google?.accounts?.id;
        if (cancelled || !gsi || !googleButtonRef.current) return;
        gsi.initialize({
          client_id: cfg.clientId,
          ux_mode: "popup",
          callback: async ({ credential }: { credential: string }) => {
            setIsVerifying(true);
            setGoogleError("");
            try {
              const res = await fetch('/api/google-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential }),
              });
              const data = await res.json().catch(() => ({}));
              if (res.ok && data.success && data.token) {
                startSession(data.token);
              } else {
                setGoogleError(data.message || "No se pudo entrar con Google");
              }
            } catch {
              setGoogleError("No se pudo entrar con Google");
            } finally {
              setIsVerifying(false);
            }
          },
        });
        gsi.renderButton(googleButtonRef.current, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: "signin_with",
          locale: "es",
          width: 320,
        });
        setGoogleReady(true);
      } catch (err) {
        console.warn("Google login no disponible:", err);
      }
    })();
    return () => { cancelled = true; };
  }, [isAuthenticated, startSession]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    setError(false);

    try {
      const response = await fetch('/api/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        startSession(password.trim());
      } else {
        setError(true);
        setPassword("");
      }
    } catch (err) {
      console.error("Auth error:", err);
      setError(true);
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 z-[1000] bg-[#05070a] flex items-center justify-center p-6 font-['Poppins']">
        <div className="w-full max-w-md animate-in fade-in zoom-in duration-500">
          <div className="bg-white/5 backdrop-blur-2xl border border-white/10 p-8 rounded-3xl shadow-2xl text-center">
            <div className="w-16 h-16 bg-[#c5a264]/20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-[0_0_20px_rgba(197,162,100,0.2)] border border-[#c5a264]/30">
              <i className={`fas ${isVerifying ? 'fa-spinner fa-spin' : 'fa-lock'} text-[#c5a264] text-3xl`}></i>
            </div>
            <h1 className="text-2xl font-black uppercase tracking-tighter text-white mb-2 italic">
              Modo <span className="text-[#c5a264]">Operador</span>
            </h1>
            <p className="text-white/40 text-xs uppercase tracking-widest font-bold mb-8">Acceso Restringido</p>
            
            <div className={googleReady ? "mb-6" : "hidden"}>
              <div ref={googleButtonRef} className="flex justify-center min-h-[44px]" />
              {googleError && <p className="mt-3 text-red-500 text-[10px] uppercase font-black">{googleError}</p>}
              <div className="flex items-center gap-3 mt-6">
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-white/30 text-[10px] uppercase tracking-widest font-bold">o con la clave maestra</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Introduzca la clave maestra..."
                className={`w-full bg-black/40 border ${error ? 'border-red-500/50' : 'border-white/10'} p-4 rounded-xl text-center outline-none focus:border-[#c5a264]/50 transition-all text-sm font-bold tracking-widest`}
                autoFocus
                disabled={isVerifying}
              />
              {error && <p className="text-red-500 text-[10px] uppercase font-black animate-bounce">Clave Incorrecta</p>}
              <button 
                type="submit"
                disabled={isVerifying}
                className="w-full bg-[#c5a264] text-black font-black uppercase py-4 rounded-xl text-xs tracking-widest hover:bg-white transition-all shadow-lg shadow-[#c5a264]/10 disabled:opacity-50"
              >
                {isVerifying ? 'Verificando...' : 'Desbloquear Consola'}
              </button>
            </form>
          </div>
          <p className="mt-8 text-center text-[10px] text-white/20 uppercase font-black tracking-[0.3em]">
            Diosmasgym Records © 2024
          </p>
        </div>
      </div>
    );
  }

  // Botón fijo para volver al panel desde cualquier sección (algunas no traían el suyo o quedaba oculto)
  const isDashboard = location.pathname.replace(/\/+$/, '') === '/admin';
  return (
    <>
      {children}
      {!isDashboard && (
        <button
          type="button"
          onClick={() => navigate('/admin')}
          aria-label="Volver al panel de administración"
          title="Volver al panel"
          className="print:hidden fixed left-3 bottom-3 md:left-5 md:bottom-5 z-[90] flex items-center gap-2 h-11 pl-3.5 pr-4 rounded-full bg-black/80 backdrop-blur-xl border border-[#c5a059]/40 text-[#c5a059] hover:bg-[#c5a059] hover:text-black shadow-lg shadow-black/50 transition-colors text-[10px] font-black uppercase tracking-[0.2em]"
        >
          <i className="fas fa-chevron-left text-[10px]"></i>
          Panel
        </button>
      )}
    </>
  );
};

export default AdminAuthWrapper;
