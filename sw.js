// Service worker do Thor's Hammer: deixa o app abrir offline.
// Ao mudar arquivos do app, aumente o número da versão para forçar a atualização.
const CACHE = 'thors-hammer-v7';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'backend.js', 'academy.js', 'firebase-config.js', 'icon.svg', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // GIFs, Firebase e fontes passam direto
  // catalog.json: rede primeiro (alunos sempre veem a versão mais nova), cache como reserva
  const networkFirst = url.pathname.endsWith('catalog.json');
  e.respondWith(networkFirst
    ? fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; }).catch(() => caches.match(req))
    : caches.match(req).then(hit => {
        const fresh = fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return r; }).catch(() => hit);
        return hit || fresh;
      }));
});
