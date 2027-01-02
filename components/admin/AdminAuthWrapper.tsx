import React, { useState, useEffect, useRef, useCallback } from "react";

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
import { getAdminKey, setAdminKey, clearAdminKey, ADMIN_LOGOUT_EVENT } from "../../services/adminKey";

const ErrorBox: React.FC<{ text: string }> = ({ text }) => (
  <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left text-xs text-red-200">
    <i className="fas fa-circle-exclamation mt-0.5 text-red-400" />
    <span>{text}</span>
  </div>
);

const AdminAuthWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);

  const [isVerifying, setIsVerifying] = useState(false);
  const [googleError, setGoogleError] = useState("");
  // loading: preguntando si Google está configurado · ready: botón listo · off: solo clave maestra
  const [googleState, setGoogleState] = useState<"loading" | "ready" | "off">("loading");
  const [showPassword, setShowPassword] = useState(false);
  const [revealPassword, setRevealPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [notice, setNotice] = useState("");
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // La sesión se guarda en este dispositivo (localStorage) y caduca a las 8 horas.
    if (getAdminKey()) {
      setIsAuthenticated(true);
      if (typeof window !== 'undefined' && window.OneSignalDeferred) {
          window.OneSignalDeferred.push((OneSignal: any) => {
              if (OneSignal.User) OneSignal.User.addTag("admin", "true");
          });
      }
    } else {
      setIsAuthenticated(false);
      clearAdminKey();
      if (typeof window !== 'undefined' && window.OneSignalDeferred) {
          window.OneSignalDeferred.push((OneSignal: any) => {
              if (OneSignal.User) OneSignal.User.removeTag("admin");
          });
      }
    }
  }, []);

  const startSession = useCallback((secret: string) => {
    setAdminKey(secret);
    setNotice("");
    setPassword("");
    setIsAuthenticated(true);
    if (typeof window !== 'undefined' && window.OneSignalDeferred) {
      window.OneSignalDeferred.push((OneSignal: any) => {
          if (OneSignal.User) OneSignal.User.addTag("admin", "true");
      });
    }
  }, []);

  // Cerrar sesión (botón del panel) y vencimiento de la sesión mientras el panel está abierto.
  useEffect(() => {
    const endSession = (message: string) => {
      setIsAuthenticated(false);
      setShowPassword(false);
      setNotice(message);
      if (typeof window !== 'undefined' && window.OneSignalDeferred) {
        window.OneSignalDeferred.push((OneSignal: any) => {
          if (OneSignal.User) OneSignal.User.removeTag("admin");
        });
      }
    };
    const onLogout = () => endSession("Cerraste sesión. Vuelve a entrar cuando quieras.");
    window.addEventListener(ADMIN_LOGOUT_EVENT, onLogout);
    const timer = window.setInterval(() => {
      if (isAuthenticated && !getAdminKey()) endSession("Tu sesión venció. Vuelve a entrar para seguir.");
    }, 60_000);
    return () => {
      window.removeEventListener(ADMIN_LOGOUT_EVENT, onLogout);
      window.clearInterval(timer);
    };
  }, [isAuthenticated]);

  // Botón "Iniciar sesión con Google": solo aparece si GOOGLE_CLIENT_ID está configurado en Vercel.
  useEffect(() => {
    if (isAuthenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const cfg = await fetch('/api/google-config').then(r => r.ok ? r.json() : null);
        if (cancelled) return;
        if (!cfg?.clientId) { setGoogleState("off"); return; }
        await loadGoogleScript();
        const gsi = (window as any).google?.accounts?.id;
        if (cancelled) return;
        if (!gsi || !googleButtonRef.current) { setGoogleState("off"); return; }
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
          theme: "filled_blue",
          size: "large",
          shape: "pill",
          text: "signin_with",
          locale: "es",
          width: Math.max(220, Math.min(320, window.innerWidth - 104)),
        });
        setGoogleState("ready");
      } catch (err) {
        console.warn("Google login no disponible:", err);
        if (!cancelled) setGoogleState("off");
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
        // El servidor da una sesión firmada; así no se guarda la clave real en el navegador.
        if (data.token) startSession(data.token); else setError(true);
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
    const showPasswordForm = googleState === "off" || showPassword;
    return (
      <div className="fixed inset-0 z-[1000] overflow-y-auto bg-[#020d1a] font-sans text-white">
        {/* Fondo: brillo azul del sitio + rejilla tenue */}
        <div aria-hidden className="pointer-events-none fixed inset-0">
          <div className="absolute left-1/2 top-[-20%] h-[70vh] w-[70vh] -translate-x-1/2 rounded-full bg-[#2563a8]/25 blur-[120px]" />
          <div className="absolute bottom-[-25%] right-[-10%] h-[50vh] w-[50vh] rounded-full bg-[#c5a059]/10 blur-[120px]" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(126,184,247,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(126,184,247,.5) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
              maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
              WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
            }}
          />
        </div>

        <div className="relative flex min-h-full flex-col items-center justify-center px-5 py-10">
          <div className="w-full max-w-[400px] animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="relative rounded-[2rem] border border-white/10 bg-[#071325]/80 p-8 pt-7 shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)] backdrop-blur-2xl sm:p-10 sm:pt-8">
              <div aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#4a90d9]/70 to-transparent" />

              <img
                src="/logo-diosmasgym-md.webp"
                alt="Diosmasgym"
                width={320}
                height={178}
                className="mx-auto mb-5 h-24 w-auto drop-shadow-[0_10px_30px_rgba(37,99,168,.45)]"
              />

              <p className="mb-2 flex items-center justify-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.45em] text-[#4a90d9]">
                <span className="h-px w-6 bg-[#4a90d9]/40" /> Mando Ejecutivo <span className="h-px w-6 bg-[#4a90d9]/40" />
              </p>
              <h1 className="text-center font-serif text-5xl leading-none text-white">
                Hola, <span className="text-[#7eb8f7]">Juan</span>
              </h1>
              <p className="mx-auto mt-3 max-w-[260px] text-center text-sm text-white/50">
                Entra para administrar el sitio, la música y la tienda.
              </p>

              {notice && (
                <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#4a90d9]/30 bg-[#4a90d9]/10 px-4 py-3 text-left text-xs text-[#cfe3fb]">
                  <i className="fas fa-circle-info mt-0.5 text-[#7eb8f7]" />
                  <span>{notice}</span>
                </div>
              )}

              <div className="mt-7 space-y-4">
                {/* Google: primero, porque es lo más rápido */}
                {googleState === "loading" && (
                  <div className="mx-auto h-11 w-full max-w-[320px] animate-pulse rounded-full bg-white/10" aria-label="Cargando Google" />
                )}
                <div className={googleState === "ready" ? "relative" : "hidden"}>
                  <div ref={googleButtonRef} className="flex min-h-[44px] justify-center [color-scheme:light]" />
                  {isVerifying && !showPasswordForm && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-full bg-[#071325]/90 text-xs font-bold text-white/80">
                      <i className="fas fa-circle-notch fa-spin text-[#7eb8f7]" /> Verificando…
                    </div>
                  )}
                </div>
                {googleError && <ErrorBox text={googleError} />}

                {googleState === "ready" && !showPassword && (
                  <button
                    type="button"
                    onClick={() => setShowPassword(true)}
                    className="mx-auto flex items-center gap-2 text-xs font-semibold text-white/40 transition-colors hover:text-white"
                  >
                    <i className="fas fa-key text-[10px]" /> Usar la clave maestra
                  </button>
                )}

                {showPasswordForm && (
                  <form onSubmit={handleLogin} className="space-y-3 animate-in fade-in duration-300">
                    {googleState === "ready" && (
                      <div className="flex items-center gap-3 pb-1">
                        <span className="h-px flex-1 bg-white/10" />
                        <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30">Clave maestra</span>
                        <span className="h-px flex-1 bg-white/10" />
                      </div>
                    )}
                    <label htmlFor="admin-password" className="sr-only">Clave maestra</label>
                    <div
                      className={`flex items-center rounded-2xl border bg-black/30 transition-colors focus-within:border-[#4a90d9] focus-within:bg-black/40 ${
                        error ? "border-red-500/60 animate-[shake_.35s]" : "border-white/10"
                      }`}
                    >
                      <i className="fas fa-lock ml-4 text-sm text-white/30" />
                      <input
                        id="admin-password"
                        type={revealPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); if (error) setError(false); }}
                        onKeyUp={(e) => setCapsLock(e.getModifierState?.("CapsLock") ?? false)}
                        placeholder="Escribe la clave"
                        autoComplete="current-password"
                        className="min-w-0 flex-1 bg-transparent px-3 py-4 text-sm font-semibold tracking-wide text-white outline-none placeholder:font-normal placeholder:text-white/25"
                        autoFocus={googleState === "off" || showPassword}
                        disabled={isVerifying}
                      />
                      <button
                        type="button"
                        onClick={() => setRevealPassword((v) => !v)}
                        aria-label={revealPassword ? "Ocultar clave" : "Mostrar clave"}
                        className="px-4 py-4 text-white/30 transition-colors hover:text-white"
                      >
                        <i className={`fas ${revealPassword ? "fa-eye-slash" : "fa-eye"} text-sm`} />
                      </button>
                    </div>
                    {capsLock && (
                      <p className="flex items-center gap-2 pl-1 text-[11px] text-amber-300/80">
                        <i className="fas fa-triangle-exclamation" /> Tienes las mayúsculas activadas
                      </p>
                    )}
                    {error && <ErrorBox text="Esa clave no es correcta. Inténtalo de nuevo." />}
                    <button
                      type="submit"
                      disabled={isVerifying || !password.trim()}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2563a8] py-4 text-xs font-black uppercase tracking-[0.25em] text-white shadow-lg shadow-[#2563a8]/30 transition-all hover:bg-[#4a90d9] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isVerifying ? (<><i className="fas fa-circle-notch fa-spin" /> Verificando…</>) : (<>Entrar al panel <i className="fas fa-arrow-right text-[10px]" /></>)}
                    </button>
                  </form>
                )}
              </div>

              <p className="mt-7 flex items-center justify-center gap-2 border-t border-white/5 pt-5 text-[11px] text-white/35">
                <i className="fas fa-shield-halved text-[#4a90d9]/70" />
                La sesión dura 8 horas en este dispositivo, aunque cierres la pestaña.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between px-2 text-[11px] text-white/30">
              <a href="/" className="flex items-center gap-2 transition-colors hover:text-white">
                <i className="fas fa-arrow-left text-[9px]" /> Volver al sitio
              </a>
              <span>Diosmasgym Records © {new Date().getFullYear()}</span>
            </div>
          </div>
        </div>
        <style>{`@keyframes shake{10%,90%{transform:translateX(-1px)}20%,80%{transform:translateX(2px)}30%,50%,70%{transform:translateX(-4px)}40%,60%{transform:translateX(4px)}}`}</style>
      </div>
    );
  }

  // Botón fijo para volver al panel desde cualquier sección (algunas no traían el suyo o quedaba oculto)
  // Redes en Automático ya trae el suyo arriba y este tapaba el texto en el celular
  const isDashboard = ['/admin', '/admin/redes'].includes(location.pathname.replace(/\/+$/, ''));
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
