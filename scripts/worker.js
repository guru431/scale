// The build supplies the version and hashes for this exact set of resources.
const files = Object.keys(hashes)
const report = (state, count) => ({ state, count, total: files.length, bytes, cacheName })
async function fill(cache, missing) {
  let count = files.length - missing.length
  for (let i = 0; i < missing.length; i += 10) {
    await Promise.all(missing.slice(i, i + 10).map(async file => {
      const response = await fetch(file, { cache: 'reload' })
      if (!response.ok) throw Error(file)
      const content = await response.clone().arrayBuffer()
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', content))
      const hash = Array.from(digest, n => n.toString(16).padStart(2, '0')).join('')
      if (hash !== hashes[file]) throw Error('Build mismatch ' + file)
      await cache.put(file, response)
      count++
    }))
    for (const client of await self.clients.matchAll({ includeUncontrolled: true })) {
      client.postMessage(report('preparing', count))
    }
  }
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => fill(cache, files)))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(n => n.startsWith('scale-') && n !== cacheName).map(n => caches.delete(n)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', event => {
  if (event.data !== 'check' && event.data !== 'repair') return
  event.waitUntil((async () => {
    const reply = result => event.ports[0].postMessage(result)
    try {
      const cache = await caches.open(cacheName)
      const missing = async () => {
        const urls = new Set((await cache.keys()).map(req => req.url))
        return files.filter(file => !urls.has(new URL(file, self.location.origin).href))
      }
      let absent = await missing()
      if (absent.length && event.data === 'repair') {
        await fill(cache, absent)
        absent = await missing()
      }
      reply(report(absent.length ? 'error' : 'ready', files.length - absent.length))
    } catch { reply(report('error', 0)) }
  })())
})

self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  const entry = req.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)
  const mapRetry = url.searchParams.has('mapRetry') && /^\/assets\/RegionMap-/.test(url.pathname)
  const key = entry ? '/index.html' : mapRetry ? url.pathname : req.url
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(key)) ?? fetch(req)))
})
