// The generated manifest identifies a complete, immutable edition.
const allFiles = Object.keys(hashes)
const own = name => /^scale-[0-9a-f]{16}$/.test(name)
const objects = 'scale-objects'
const profile = new URL(self.location.href).searchParams.get('profile') || 'full'
const included = file => {
  const language = /^\/(?:history|humanity)\/(ru|en)\//.exec(file)?.[1]
  return !language || profile === 'full' || profile === language
}
const files = allFiles.filter(included)
const total = files.reduce((n,f)=>n+sizes[f],0)
const shared = file => /^\/(history|humanity|micro|photos|events|planets|hubble|exoplanets)\//.test(file) || /^\/assets\/.*\.json$/.test(file)
const key = file => shared(file) ? '/.objects/'+hashes[file]+'.'+file.split('.').pop() : file
const verified = new Set()
function report(job,state,problem) {
  return {state,profile,count:job.count,total:files.length,bytes:total,remaining:job.remaining,cacheName,
    reason:problem?.name==='QuotaExceededError'?'quota':problem?.reason,file:problem?.file}
}
const types = {
  html: ['text/html'], css: ['text/css'], js: ['text/javascript','application/javascript'],
  txt: ['text/plain'], woff2: ['font/woff2'],
  webp: ['image/webp'], png: ['image/png'], jpg: ['image/jpeg'], svg: ['image/svg+xml'],
  webmanifest: ['application/manifest+json','application/json'], json: ['application/json'],
}

function invalid(file,response) {
  if (!response || response.status!==200 || !response.body || response.redirected) return 'missing'
  const allowed=types[file.split('.').pop()]
  const type=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (allowed && !allowed.includes(type)) return 'format'
}

async function matches(file,data) {
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
  return Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')===hashes[file]
}

async function cached(file,cache,full=false) {
  const saved=await cache.match(key(file),{ignoreVary:true})
  const reason=invalid(file,saved)
  if (reason) return {reason}
  if (full || !verified.has(file)) {
    if (!await matches(file,await saved.clone().arrayBuffer())) return {reason:'mismatch'}
    verified.add(file)
  }
  return {saved}
}

async function download(file,job,refresh=false) {
  const controller=new AbortController()
  job?.transfers.add(controller)
  let timer
  const touch=()=>{
    clearTimeout(timer)
    timer=setTimeout(() => controller.abort(), 20000)
  }
  touch()
  try {
    if (job?.paused) throw {reason:'paused'}
    const response=await fetch(file,{cache:refresh?'reload':'force-cache',signal:controller.signal})
    let reason=invalid(file,response)
    if (!reason) {
      const reader=response.body.getReader()
      const chunks=[]
      while (true) {
        const {done,value}=await reader.read()
        if (done) break
        chunks.push(value)
        touch()
      }
      const data=await new Blob(chunks).arrayBuffer()
      if (await matches(file,data)) {
        const headers=new Headers(response.headers)
        for (const header of ['content-length','content-encoding','vary']) headers.delete(header)
        return new Response(data,{headers})
      }
      reason='mismatch'
    }
    if (!refresh && !job?.paused) return download(file,job,true)
    throw {reason}
  } catch (e) {
    throw {file,reason:controller.signal.aborted?'timeout':e.reason??'network'}
  } finally { clearTimeout(timer); job?.transfers.delete(controller) }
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

let installation, running
const newJob = () => ({count:0,remaining:total,transfers:new Set(),paused:false,repair:false})
async function verify(job,install=false) {
  try {
    const cache=await caches.open(cacheName)
    const assets=files.some(shared) ? await caches.open(objects) : null
    const sources=[]
    if (install) {
      for (const name of (await caches.keys()).filter(own)) {
        if (name===cacheName) continue
        const old=await caches.open(name)
        if (await old.match('/.incomplete')) await caches.delete(name)
        else sources.push(old)
      }
      await cache.put('/.incomplete',new Response('1'))
      await cache.put('/.profile',new Response(profile))
      await broadcast({...report(job,'preparing'),resumed:true})
    }
    const missing=[]
    let checked=0
    await batches(files,async file=>{
      if (job.paused) throw {reason:'paused'}
      const dest=shared(file)?assets:cache
      let {reason}=await cached(file,dest,true)
      if (reason && install) {
        for (const old of sources) {
          const candidate=await old.match(file,{ignoreVary:true})
          if (invalid(file,candidate) || !await matches(file,await candidate.clone().arrayBuffer())) continue
          await dest.put(key(file),candidate)
          reason=undefined
          break
        }
      }
      if (reason) {
        verified.delete(file)
        missing.push({file,reason})
      } else {
        job.remaining-=sizes[file]
        job.count++
      }
      if (++checked%25===0) await broadcast({...report(job,'preparing'),checking:true})
    })
    missing.sort((a,b)=>Number(b.file==='/index.html')-Number(a.file==='/index.html'))
    if (!install && !job.repair && missing.length) return report(job,'error',missing[0])
    await batches(missing,async ({file})=>{
      if (job.paused) throw {reason:'paused'}
      try {
        const response=await download(file,job)
        await (shared(file)?assets:cache).put(key(file),response)
        verified.add(file)
        job.remaining-=sizes[file]
        job.count++
        await broadcast(report(job,'preparing'))
      } catch (e) { throw {name:e.name,reason:e.reason??'storage',file} }
    })
    if (job.paused) throw {reason:'paused'}
    if (install) {
      installation=undefined
      await cache.delete('/.incomplete')
    }
    return report(job,'ready')
  } catch(e) { return report(job,job.paused?'paused':'error',job.paused?undefined:e) }
}

self.addEventListener('install',event=>{
  installation=newJob()
  event.waitUntil(verify(installation,true).then(async result=>{
    installation=undefined
    if (result.state!=='ready') {
      await broadcast(result)
      throw Error(result.reason??result.state)
    }
  }))
})

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const name of (await caches.keys()).filter(own)) if (name!==cacheName) await caches.delete(name)
    if (await caches.has(objects)) {
      const assets=await caches.open(objects)
      const keep=new Set(files.filter(shared).map(key))
      for(const request of await assets.keys()) if(!keep.has(new URL(request.url).pathname)) await assets.delete(request)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('message',event=>{
  if (event.data==='pause' && installation) {
    installation.paused=true
    for(const controller of installation.transfers) controller.abort()
    return
  }
  if (event.data==='apply') { event.waitUntil(self.skipWaiting()); return }
  if (event.data==='version') { event.ports[0].postMessage(cacheName);return }
  if (!['check','repair'].includes(event.data)) return
  if (!running) {
    running=newJob()
    running.done=verify(running).finally(()=>{running=undefined})
  }
  if (event.data==='repair') running.repair=true
  event.waitUntil(running.done.then(result=>event.ports[0].postMessage(result)))
})

self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  const entry = req.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)
  const mapRetry = url.searchParams.has('mapRetry') && url.pathname.startsWith('/assets/RegionMap-')
  const file = entry ? '/index.html' : mapRetry ? url.pathname : url.pathname + url.search
  if (!Object.hasOwn(hashes,file) || !included(file)) return
  event.respondWith((async()=>{
    const cache=await caches.open(shared(file)?objects:cacheName)
    const {saved}=await cached(file,cache)
    if (saved) return saved
    const response=await download(file)
    try { await cache.put(key(file),response.clone()); verified.add(file) } catch { /* Still usable online. */ }
    return response
  })())
})
