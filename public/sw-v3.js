// Service worker del sitio: cache de archivos, abrir sin internet y avisos propios.
//
// No se registra solo: lo carga /OneSignalSDKWorker.js, que es el UNICO worker registrado.
// Antes este archivo y el de OneSignal se registraban por separado con el mismo alcance ("/") y se
// quitaban el lugar uno al otro; segun cual ganara, los avisos salian con texto generico.
const CACHE_VERSION = 'dmg-static-v16';
const FONTS_CACHE = 'dmg-fonts-v1';
const SHELL = '/';                    // index.html: con el arranca cualquier pagina de la app
const PRECACHE_LIST = '/precache.json'; // lo genera vite.config.ts en cada build
const NAV_TIMEOUT_MS = 6000;          // con senal muy mala no se espera mas que esto

// ── Copia para abrir sin internet ──────────────────────────────────────────
// Guarda index.html junto con los archivos que necesita. index.html se guarda al final:
// asi nunca queda una portada nueva apuntando a archivos que no se alcanzaron a bajar.
async function guardarCopia() {
  const cache = await caches.open(CACHE_VERSION);
  const res = await fetch(SHELL, { cache: 'no-cache' });
  if (!res.ok || res.redirected) return;
  const html = await res.clone().text();
  const anterior = await cache.match(SHELL);
  if (anterior && (await anterior.text()) === html) return;

  const lista = await fetch(PRECACHE_LIST, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error('sin lista');
    return r.json();
  });
  await Promise.all(lista.map(async (ruta) => {
    // Los archivos de /assets llevan hash en el nombre: si ya estan, son los mismos
    if (ruta.startsWith('/assets/') && (await cache.match(ruta))) return;
    const r = await fetch(ruta);
    if (!r.ok || (r.headers.get('content-type') || '').includes('text/html')) throw new Error('no se pudo guardar ' + ruta);
    await cache.put(ruta, r);
  }));
  await cache.put(SHELL, res);

  // Quitar los archivos de versiones anteriores para no llenar el telefono
  const vigentes = new Set(lista);
  for (const req of await cache.keys()) {
    const p = new URL(req.url).pathname;
    if (p.startsWith('/assets/') && !vigentes.has(p)) await cache.delete(req);
  }
}
let copiaEnCurso = null;
const actualizarCopia = () => (copiaEnCurso ||= guardarCopia().catch(() => { copiaEnCurso = null; }));

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('dmg-') && key !== CACHE_VERSION && key !== FONTS_CACHE).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
      .then(actualizarCopia)
  );
});

const isStaticAsset = (url) =>
  /\.(js|css|webp|png|jpe?g|svg|gif|woff2?|ttf|ico)$/.test(url.pathname);

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Rutinas publicas: red primero; sin internet, las ultimas que se vieron
  // (la version del admin lleva parametros y nunca se guarda)
  if (url.origin === self.location.origin && url.pathname === '/api/rutinas' && !url.search) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_VERSION);
      try {
        const res = await fetch(request);
        if (res.ok) event.waitUntil(cache.put(request, res.clone()));
        return res;
      } catch (err) {
        const guardada = await cache.match(request);
        if (guardada) return guardada;
        throw err;
      }
    })());
    return;
  }

  // El resto de la API: siempre a la red, nunca cache (datos dinamicos)
  if (url.pathname.startsWith('/api/')) return;

  // Tipografias de Google: del cache al instante y se refrescan en segundo plano
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith((async () => {
      const cache = await caches.open(FONTS_CACHE);
      const guardada = await cache.match(request);
      if (guardada && url.hostname === 'fonts.gstatic.com') return guardada;
      const red = fetch(request).then((res) => {
        if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
        return res;
      });
      if (!guardada) return red;
      event.waitUntil(red.catch(() => {}));
      return guardada;
    })());
    return;
  }

  // Solo cacheamos recursos del mismo origen
  if (url.origin !== self.location.origin) return;

  // Navegacion (HTML): red primero. Sin internet, o si la senal no responde a tiempo,
  // se abre la copia guardada y la app muestra la pagina pedida.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const red = fetch(request);
      const copia = await caches.open(CACHE_VERSION).then((c) => c.match(SHELL));
      if (!copia) return red;
      let reloj;
      const espera = new Promise((ok) => { reloj = setTimeout(() => ok(copia), NAV_TIMEOUT_MS); });
      return Promise.race([red.catch(() => copia), espera]).finally(() => clearTimeout(reloj));
    })());
    event.waitUntil(actualizarCopia());
    return;
  }

  // Assets estaticos: stale-while-revalidate (responde del cache al instante si existe,
  // y en paralelo pide la red para refrescar el cache; si no hay red usa lo que haya en cache).
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(CACHE_VERSION).then((cache) =>
        cache.match(request).then((cached) => {
          const network = fetch(request)
            .then((response) => {
              // Nunca guardar HTML bajo una URL de asset: antes, un chunk viejo que ya
              // no existia respondia con index.html (200) y la seccion quedaba rota
              // hasta borrar la cache.
              const type = response.headers.get('content-type') || '';
              if (response.ok && !type.includes('text/html')) cache.put(request, response.clone());
              return response;
            })
            .catch(() => cached);
          return cached || network;
        })
      )
    );
  }
});

// ── Avisos (push) ──────────────────────────────────────────────────────────
// Los muestra OneSignal. Este codigo solo entra si su archivo no se pudo cargar
// (por ejemplo, un bloqueador de anuncios), y entiende el mismo formato.
self.addEventListener('push', (event) => {
  if (self.__ONESIGNAL_CARGADO__) return;
  let d = {};
  try { if (event.data) d = event.data.json() || {}; } catch (e) {}
  event.waitUntil(
    self.registration.showNotification(d.title || '🎵 Diosmasgym', {
      body: d.alert || d.body || 'Nuevo lanzamiento disponible',
      icon: d.icon || '/icon-192.png',
      badge: '/icon-192.png',
      image: d.image || d.cover || undefined,
      data: { url: (d.custom && d.custom.u) || d.url || '/' }
    })
  );
});

// ── Tocar un aviso propio (temporizador de rutinas, prueba, estreno del panel) ─────
// Los de OneSignal traen notificationId y los atiende OneSignal. Para los propios se corta el evento
// aqui, si no OneSignal abriria ademas su pagina por defecto. Por eso este archivo se carga primero.
self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {};
  if (data.notificationId) return;
  event.stopImmediatePropagation();
  event.notification.close();
  const targetUrl = new URL(data.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = clients.find(c => c.url.startsWith(self.location.origin));
    // Aviso del temporizador de rutinas: solo regresar a la pagina, sin recargarla (no corta la musica)
    if (event.notification.tag === 'dg-rutina-timer') {
      const rutinas = clients.find(c => c.url.includes('/rutinas')) || existing;
      return rutinas ? rutinas.focus() : self.clients.openWindow(targetUrl);
    }
    if (!existing) return self.clients.openWindow(targetUrl);
    await existing.focus();
    return existing.navigate(targetUrl).catch(() => self.clients.openWindow(targetUrl));
  })());
});

// ── Message: trigger manual notification from admin panel ─────────────────
self.addEventListener('message', (event) => {
  // Security: only process messages from our own origin
  if (event.origin && event.origin !== self.location.origin) return;
  if (event.data && event.data.type === 'SHOW_RELEASE_NOTIFICATION') {
    const { title, body, cover, url } = event.data;
    self.registration.showNotification(title || '🎶 Lanzamiento Hoy', {
      body: body || 'Un nuevo estreno está disponible ahora.',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      image: cover || undefined,
      tag: 'release-' + Date.now(),
      data: { url: url || '/admin/proximos-lanzamientos' }
    });
  }
});
