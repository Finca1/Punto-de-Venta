// FINCA PWA cache version 1
const CACHE = 'finca-shell-v1';
const FILES = ['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('finca-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || u.pathname.endsWith('.json') || u.pathname.includes('identitytoolkit') || u.pathname.includes('securetoken')) return;
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(cached=>cached || fetch(e.request).then(r=>{
    if (r.ok && (u.pathname.endsWith('.html') || u.pathname.endsWith('.css') || u.pathname.endsWith('.js'))) {
      const copy=r.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy));
    }
    return r;
  })));
});