// FINCA PWA · Shell v2
const CACHE = 'finca-shell-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('finca-shell-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  // No interceptar Firebase, autenticación ni solicitudes externas.
  if (url.origin !== self.location.origin ||
      url.pathname.endsWith('.json') ||
      url.pathname.includes('identitytoolkit') ||
      url.pathname.includes('securetoken') ||
      request.method !== 'GET') return;

  const isIndex = request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname === new URL('./index.html', self.registration.scope).pathname;

  if (isIndex) {
    // Network-first: cada apertura intenta obtener la versión publicada más reciente.
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request, { cache: 'no-store' });
        if (fresh && fresh.ok) {
          const copy = fresh.clone();
          const cache = await caches.open(CACHE);
          await cache.put('./index.html', copy);
        }
        return fresh;
      } catch (error) {
        const cached = await caches.match('./index.html');
        if (cached) return cached;
        throw error;
      }
    })());
    return;
  }

  // Los recursos estáticos permanecen disponibles sin conexión.
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response && response.ok &&
          (url.pathname.endsWith('.css') || url.pathname.endsWith('.js') ||
           url.pathname.endsWith('.png') || url.pathname.endsWith('.webmanifest'))) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
