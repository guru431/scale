// The build supplies the version and hashes for this exact set of resources.
const files = Object.keys(hashes)
const own = name => /^scale-[0-9a-f]{16}$/.test(name)
let remaining = bytes
const report = (state, count, problem) => ({
  state, count, total: files.length, bytes, remaining, cacheName,
  reason: problem?.name === 'QuotaExceededError' ? 'quota' : problem?.reason,
  file: problem?.file,
})
const types = {
  html: ['text/html'], css: ['text/css'], js: ['text/javascript','application/javascript'],
  webp: ['image/webp'], png: ['image/png'], jpg: ['image/jpeg'], svg: ['image/svg+xml'],
  webmanifest: ['application/manifest+json','application/json'], json: ['application/json'],
}

async function problem(file, response) {
  if (!response || response.status !== 200 || response.redirected) return 'missing'
  const allowed = types[file.split('.').pop()]
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (allowed && !allowed.includes(type)) return 'format'
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer()))
  if (Array.from(digest, n => n.toString(16).padStart(2, '0')).join('') !== hashes[file]) return 'mismatch'
}

const transfers = new Set()
let paused = false
async function download(file, refresh = false) {
  const controller = new AbortController()
  transfers.add(controller)
  let timer
  const touch = () => {
    clearTimeout(timer)
    timer = setTimeout(() => controller.abort(), 20000)
  }
  touch()
  try {
    const response = await fetch(file, { cache: refresh ? 'reload' : 'force-cache', signal: controller.signal })
    if (!response.ok || response.redirected) {
      if (!refresh) return download(file, true)
      throw { reason: 'missing' }
    }
    const reader = response.clone().body.getReader()
    while (!(await reader.read()).done) touch()
    const reason = await problem(file, response)
    if (reason && !refresh) return download(file, true)
    if (reason) throw { reason }
    return response
  } catch (e) {
    throw { file, reason: controller.signal.aborted ? 'timeout' : e.reason ?? 'network' }
  } finally { clearTimeout(timer); transfers.delete(controller) }
}

async function broadcast(message) {
  for (const client of await self.clients.matchAll({ includeUncontrolled:true })) client.postMessage(message)
}

async function batches(list, process) {
  for (let i = 0; i < list.length; i += 10) {
    const results = await Promise.allSettled(list.slice(i,i+10).map(process))
    const failure = results.find(r => r.status === 'rejected')
    if (failure) throw failure.reason
  }
}

async function fill(cache, missing, sources = []) {
  let count = files.length - missing.length
  await batches(missing, async file => {
    try {
      if (paused) throw { reason: 'paused' }
      let response
      for (const previous of sources) {
        const candidate = await previous.match(file)
        if (!await problem(file, candidate)) { response = candidate; break }
      }
      await cache.put(file, response ?? await download(file))
      remaining -= sizes[file]
      count++
      if (count % 10 === 0 || count === files.length) await broadcast(report('preparing', count))
    } catch (error) {
      throw { name:error.name, reason:error.reason ?? 'storage', file, count }
    }
  })
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const names = (await caches.keys()).filter(own)
    try {
      // Only a successful install can serve this version. Keep its verified
      // entries after a failure, separate from the active worker's cache.
      const cache = await caches.open(cacheName)
      const sources = []
      for (const name of names) {
        if (name === cacheName) continue
        const old = await caches.open(name)
        if (await old.match('/.incomplete')) await caches.delete(name)
        else sources.push(old)
      }
      await cache.put('/.incomplete', new Response('1'))
      const missing = []
      if (names.includes(cacheName)) {
        await batches(files, async file => {
          if (await problem(file, await cache.match(file))) missing.push(file)
        })
      } else missing.push(...files)
      remaining = missing.reduce((sum,file) => sum + sizes[file],0)
      await broadcast({ ...report('preparing', files.length - missing.length), resumed:true })
      await fill(cache, missing, sources)
      if (paused) throw { reason: 'paused' }
      await cache.delete('/.incomplete')
    } catch (e) {
      await broadcast(report(paused ? 'paused' : 'error', e.count ?? 0, paused ? undefined : e))
      throw e
    }
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(n => own(n) && n !== cacheName).map(n => caches.delete(n)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', event => {
  if (event.data === 'pause') {
    paused = true
    for (const controller of transfers) controller.abort()
    return
  }
  if (event.data === 'version') { event.ports[0].postMessage(cacheName); return }
  if (event.data !== 'check' && event.data !== 'repair') return
  event.waitUntil((async () => {
    const reply = result => event.ports[0].postMessage(result)
    try {
      const cache = await caches.open(cacheName)
      const failures = []
      await batches(files, async file => {
        const reason = await problem(file, await cache.match(file))
        if (reason) failures.push({file, reason})
      })
      if (failures.length && event.data === 'repair') {
        remaining = failures.reduce((sum,e) => sum + sizes[e.file],0)
        await fill(cache, failures.map(e => e.file))
        failures.length = 0
      }
      reply(report(failures.length ? 'error' : 'ready', files.length - failures.length, failures[0]))
    } catch (e) { reply(report('error', e.count ?? 0, e)) }
  })())
})

self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  const entry = req.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)
  const mapRetry = url.searchParams.has('mapRetry') && /^\/assets\/RegionMap-/.test(url.pathname)
  const file = entry ? '/index.html' : mapRetry ? url.pathname : url.pathname + url.search
  if (!Object.hasOwn(hashes, file)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const saved = await cache.match(file)
    if (saved && !await problem(file, saved)) return saved
    const response = await download(file)
    try { await cache.put(file, response.clone()) } catch { /* Still usable online. */ }
    return response
  })())
})
