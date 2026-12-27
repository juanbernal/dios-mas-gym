// Scripts de arranque del sitio. Se cargan desde index.html antes que la app.
// Viven aqui y no dentro del HTML para que la CSP pueda prohibir los scripts en linea.

window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
// Los dispositivos marcados como administrador no se cuentan en Google Analytics
// (antes solo se excluian los eventos propios, pero las paginas vistas de tu propio uso si contaban)
try {
  if (localStorage.getItem('pwa_admin_user') === 'true' || document.cookie.indexOf('is_admin_user=true') !== -1) {
    window['ga-disable-G-ZL60YWDMDD'] = true;
  }
} catch (e) {}
gtag('config', 'G-ZL60YWDMDD', { anonymize_ip: true });

window.OneSignalDeferred = window.OneSignalDeferred || [];
OneSignalDeferred.push(async function(OneSignal) {
    try {
        await OneSignal.init({
            appId: "7cf6d7f5-c5fc-4528-a45f-dec85b099881",
            safari_web_id: "web.onesignal.auto.21eb64f1-a307-4b53-9fa9-5af0b410a31b",
            notifyButton: { enable: false },
            serviceWorkerParam: { scope: '/' },
            serviceWorkerPath: '/OneSignalSDKWorker.js',
        });
    } catch (e) {
        // Se guarda el motivo para que la pagina explique el problema en vez de quedarse esperando
        window.__ONESIGNAL_INIT_ERROR__ = String((e && e.message) || e || 'init_failed');
        console.warn('[OneSignal] No se pudo iniciar:', window.__ONESIGNAL_INIT_ERROR__);
    }
});

// MASTER RESET SCRIPT (v5.0.7)
const APP_VERSION = '5.0.7';
try {
    const previousVersion = localStorage.getItem('app_version');
    const isFirstVisit = previousVersion === null;
    if ((!isFirstVisit && previousVersion !== APP_VERSION) || window.location.search.includes('reset')) {
        console.log('🧹 Versión antigua detectada o Reset manual. Limpiando caché...');
        localStorage.setItem('app_version', APP_VERSION);
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then(function(registrations) {
                for (let registration of registrations) {
                    // No tocar el worker de OneSignal: al desregistrarlo en cada
                    // subida de version los usuarios perdian la suscripcion a
                    // notificaciones sin enterarse.
                    var url = (registration.active && registration.active.scriptURL) || '';
                    if (url.indexOf('OneSignal') !== -1) continue;
                    registration.unregister();
                }
            });
        }
        if (window.caches) {
            caches.keys().then(function(names) {
                for (let name of names) {
                    if (name.toLowerCase().indexOf('onesignal') !== -1) continue;
                    caches.delete(name);
                }
            });
        }
        // Only reload if localStorage write succeeded (avoids infinite loop in private mode)
        if (localStorage.getItem('app_version') === APP_VERSION) {
            setTimeout(() => { window.location.reload(true); }, 500);
        }
    } else if (isFirstVisit) {
        // Primera visita real: no hay cache/SW viejo que limpiar, asi que
        // solo sembramos la version sin forzar un reload innecesario.
        localStorage.setItem('app_version', APP_VERSION);
    }
} catch(e) { /* localStorage blocked, skip reset */ }

// Backward compatibility for old hash URLs (#/post/...)
if (window.location.hash && window.location.hash.startsWith('#/')) {
  var newPath = window.location.hash.substring(1) + window.location.search;
  window.history.replaceState(null, '', newPath);
}

window.deferredPWAEvent = null;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    console.log('✅ PWA: Evento beforeinstallprompt capturado');
    window.deferredPWAEvent = e;
    window.dispatchEvent(new CustomEvent('pwa-ready'));
});
