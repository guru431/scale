// The build prepends cacheName and the list of local assets.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(file => new Request(file, { cache: 'reload' })))))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(n => n.startsWith('scale-') && n !== cacheName).map(n => caches.delete(n)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  // Match precached assets with the same headers as install, including on hosts with Vary: Origin.
  const url = new URL(req.url)
  const key = req.mode === 'navigate' && url.pathname === '/' ? '/index.html' : req.url
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(key)) ?? fetch(req)))
})
