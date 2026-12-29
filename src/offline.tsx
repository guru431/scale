import { useCallback, useEffect, useRef, useState } from 'react'
import { probeEpoch } from './data/solar'
import { useLocale } from './locale'

type Reason = 'network' | 'missing' | 'timeout' | 'quota' | 'format' | 'mismatch' | 'storage'
type Status = { profile?:string; checking?:boolean; remaining?: number; resumed?: boolean; reason?: Reason; file?: string; state: 'unsupported' | 'idle' | 'preparing' | 'ready' | 'error' | 'paused'; count: number; total: number; bytes: number; cacheName?: string }
const empty: Status = { state: 'preparing', count: 0, total: 0, bytes: 0 }
const build = document.querySelector<HTMLMetaElement>('meta[name=build]')?.content
const size = Number(document.querySelector<HTMLMetaElement>('meta[name=offline-size]')?.content)

export function useConnection() {
  const [online,setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine)
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])
  return online
}

const profiles=['core','ru','en','full']
const sizes=document.querySelector<HTMLMetaElement>('meta[name=profiles]')?.content.split(' ').map(Number)

export function useOffline() {
  const [status, set] = useState<Status>({...empty,state:build && navigator.serviceWorker ? 'idle' : 'unsupported'})
  const [profile,choose] = useState('full')
  const [progressUpdate,progressOf] = useState<Status>()
  const latest = useRef(status)
  latest.current=status
  const applying=useRef(false)
  const [installing, track] = useState<ServiceWorker>()
  const enabled = useRef(!!navigator.serviceWorker?.controller)
  const stopped = useRef(false)
  const [waiting, update] = useState('')
  const [failure, setFailure] = useState<Status>()
  const repairing = useRef(false)
  const heartbeat = useRef<() => void>(undefined)
  const sequence = useRef(0)
  const registration = useRef<Promise<ServiceWorkerRegistration> | undefined>(undefined)
  const check = useCallback(async (repair = false) => {
    if (!enabled.current || repairing.current || stopped.current) return
    const n = ++sequence.current
    if (repair) {
      repairing.current = true
      setFailure(undefined)
      set(empty)
    }
    const error = (reason: Reason = 'network') => {
      if (n !== sequence.current || stopped.current) return
      repairing.current = false
      set(s => ({ ...s, state: 'error', reason: s.reason ?? reason }))
    }
    if (!build || !navigator.serviceWorker) return error()
    try {
      if (!registration.current) registration.current = navigator.serviceWorker.getRegistration().then(reg=>{
        if (!reg) throw Error()
        return reg
      })
      const reg = await registration.current
      if (n !== sequence.current) return
      const watch = () => {
        if (n !== sequence.current) return
        const pending = reg.waiting
        if (pending) {
          const channel = new MessageChannel()
          channel.port1.onmessage = ({ data }) => {
            if (reg.waiting === pending && n === sequence.current) update(data)
            channel.port1.close()
          }
          pending.postMessage('version', [channel.port2])
        } else update('')
        const installing = reg.installing
        track(installing?.state==='installing' ? installing : undefined)
        if (installing?.state!=='installing') return
        installing.onstatechange = () => {
          if (n !== sequence.current) return
          if (installing.state!=='installing') { track(undefined); progressOf(undefined) }
          if (installing.state === 'installed' && reg.active) watch()
          if (installing.state === 'redundant' && !reg.active) error()
        }
      }
      reg.onupdatefound = watch
      watch()
      const worker = reg.active
      if (!worker) {
        repairing.current = false
        if (!reg.installing && !reg.waiting) error()
        return
      }
      const channel = new MessageChannel()
      let timeout: ReturnType<typeof setTimeout>
      const touch = () => {
        clearTimeout(timeout)
        timeout = setTimeout(() => { channel.port1.close(); error('timeout') }, 30000)
      }
      heartbeat.current = touch
      touch()
      channel.port1.onmessage = ({ data }: MessageEvent<Status>) => {
        clearTimeout(timeout)
        channel.port1.close()
        if (n !== sequence.current) return
        repairing.current = false
        heartbeat.current = undefined
        set(data.cacheName === build ? data : { ...data, state: 'error', reason: 'mismatch' })
      }
      worker.postMessage(repair ? 'repair' : 'check', [channel.port2])
    } catch { error() }
  }, [])

  useEffect(() => {
    const verify = () => {
      if (navigator.serviceWorker?.controller) enabled.current = true
      void check()
    }
    let pending: ReturnType<typeof setTimeout>
    const repair = () => {
      if (latest.current.state==='ready') return
      // The window can receive "online" before its worker regains network access.
      clearTimeout(pending)
      pending = setTimeout(() => { if (navigator.onLine) void check(true) }, 350)
    }
    const activated = () => {
      if (applying.current) { location.reload(); return }
      stopped.current = false
      repairing.current = false
      registration.current = undefined
      setFailure(undefined)
      verify()
    }
    const progress = ({ data }: MessageEvent<Status>) => {
      if (!data?.cacheName) return
      if (data.resumed) void syncRegistration()
      if (data.cacheName===build && data.profile && !data.checking) choose(data.profile)
      if (data.cacheName === build && data.resumed) {
        stopped.current = false
        enabled.current = true
        set(data)
      }
      if (data.cacheName === build && data.state === 'paused') {
        stopped.current = true
        set(data)
        return
      }
      if (stopped.current) return
      if (data.state === 'error') {
        progressOf(undefined)
        setFailure(data)
        if (data.cacheName === build) set(data)
      }
      if (data.state === 'preparing') {
        if (!data.checking) setFailure(undefined)
        if (data.cacheName !== build) progressOf(data)
        if (data.cacheName === build) {
          heartbeat.current?.()
          set(previous => previous.state === 'preparing' || previous.state==='idle' ? data : previous)
        }
      }
    }
    const sw = navigator.serviceWorker
    async function syncRegistration() {
      const reg=await sw?.getRegistration()
      if (!reg) return
      reg.onupdatefound=()=>void syncRegistration()
      const worker=reg.installing
      if (worker?.state==='installing') {
        track(worker)
        set(s=>s.state==='idle'?empty:s)
        worker.addEventListener('statechange',()=>{
          if(worker.state!=='installing') {track(undefined);progressOf(undefined)}
          if(worker.state==='installed' && reg.active) verify()
        })
      }
    }
    void syncRegistration()
    const channel=typeof BroadcastChannel!=='undefined' ? new BroadcastChannel('scale-edition') : undefined
    if(channel) channel.onmessage=({data})=>{
      if (data==='apply') {
        applying.current=true
        window.dispatchEvent(new Event('scale-update'))
      }
      if(data==='removed') clear()
    }
    sw?.addEventListener('controllerchange', activated)
    sw?.addEventListener('message', progress)
    window.addEventListener('online', repair)
    window.addEventListener('offline', verify)
    verify()
    return () => {
      clearTimeout(pending)
      sw?.removeEventListener('controllerchange', activated)
      sw?.removeEventListener('message', progress)
      window.removeEventListener('online', repair)
      window.removeEventListener('offline', verify)
      channel?.close()
    }
  }, [check])
  async function start() {
    void navigator.storage?.persist?.().catch(()=>{})
    const resume=stopped.current
    const reg=await navigator.serviceWorker.getRegistration()
    if (failure && failure.cacheName!==build && reg?.active) {
      setFailure(undefined)
      try { await reg.update() } catch { setFailure(failure) }
      return
    }
    const old=reg?.installing
    if (resume && old?.state==='installing') await new Promise<void>(resolve=>{
      old.addEventListener('statechange',()=>resolve(),{once:true})
    })
    enabled.current=true
    stopped.current=false
    if (!reg?.active) registration.current=navigator.serviceWorker.register('/sw.js'+(profile==='full'?'':'?profile='+profile))
    void check(true)
  }
  function clear() {
    enabled.current=false
    stopped.current=true
    sequence.current++
    registration.current=undefined
    setFailure(undefined)
    track(undefined)
    update('')
    set({...empty,state:'idle'})
  }
  function signal(message:string) {
    if(typeof BroadcastChannel==='undefined') return
    const channel=new BroadcastChannel('scale-edition')
    channel.postMessage(message)
    channel.close()
  }
  async function remove() {
    const reg=await navigator.serviceWorker.getRegistration()
    await reg?.unregister()
    for (const name of await caches.keys()) if (/^scale-([0-9a-f]{16}|objects)$/.test(name)) await caches.delete(name)
    clear()
    signal('removed')
  }
  async function apply() {
    const worker=(await navigator.serviceWorker.getRegistration())?.waiting
    if (!worker) return
    applying.current=true
    signal('apply')
    window.dispatchEvent(new Event('scale-update'))
    worker.postMessage('apply')
  }
  function pause() {
    if (!installing) return
    stopped.current = true
    installing.postMessage('pause')
    set(s => ({...s,state:'paused'}))
  }
  return { status, waiting, check, failure, start, profile, choose, progressUpdate, remove, apply, pause:installing?.state==='installing' && status.count<status.total ? pause : undefined }
}

export function OfflinePanel({ offline }: { offline: ReturnType<typeof useOffline> }) {
  const { t, lang } = useLocale()
  const { status, check, waiting, failure, start, pause, profile, choose, progressUpdate } = offline
  const [copied, setCopied] = useState('')
  const [free, setFree] = useState<number>()
  const amount=sizes?.[profiles.indexOf(profile)]??size
  const remaining = status.remaining ?? amount
  const mb = (n: number) => (n / 1e6).toLocaleString(lang,{maximumFractionDigits:1}) + (lang==='ru'?' МБ':' MB')
  useEffect(() => {
    if (!navigator.storage?.estimate) return
    void navigator.storage.estimate().then(({quota,usage}) => {
      if (quota != null && usage != null) setFree(Math.max(0,quota-usage))
    }).catch(() => {})
  }, [status.state])
  const problem = failure ?? status
  const diagnostic = JSON.stringify({ build, active: status.cacheName, waiting, failed: failure?.cacheName,
    state: status.state, count: status.count, total: status.total, reason: status.state === 'unsupported' ? !build ? 'development' : 'serviceWorker' : problem.reason, file: problem.file })
  useEffect(() => { void check() }, [check])
  return <section className="offline">
    <strong role="status">{status.state === 'unsupported' ? t.offlineUnsupported : status.state === 'ready' ? t.offline : status.state === 'error' ? t.offlineError :
      status.state === 'idle' ? t.offlineChoice : status.state === 'paused' ? t.downloadPaused : t.preparing}</strong>
    {status.state === 'unsupported' && <p>{t.requireWorker}</p>}
    {(status.state === 'idle' || status.state === 'paused') && <>
      <select aria-label={t.profile} value={profile} disabled={status.state==='paused'} onChange={e=>choose(e.target.value)}>
        {profiles.map((p,i)=><option key={p} value={p}>{p==='core'?t.corePack:p==='full'?t.fullPack:t.packLanguage+' '+p.toUpperCase()} · {mb(sizes?.[i]??size)}</option>)}
      </select>
      <small>{t.offlineSize} · {mb(amount)}</small>
      {free != null && <small>{t.spaceFree} · {mb(free)}<br/>{t.bytesLeft} · {mb(remaining)}
        {remaining > free && <strong> · {t.spaceLow}</strong>}</small>}
      <button className="primary download-offline" disabled={!build || !navigator.serviceWorker || !!pause} onClick={start}>
        {status.state === 'paused' ? t.resumeDownload : t.downloadOffline}</button>
    </>}
    {status.state === 'preparing' && pause && <button className="text-button" onClick={pause}>{t.pauseDownload}</button>}
    {status.total > 0 && <>
      <progress max={status.total} value={status.count} />
      <small>{status.count} / {status.total} · {mb(status.bytes)}</small>
    </>}
    <small>HTML · {build || 'dev'}<br/>{t.cache} · {status.cacheName || '—'}<br/>
      {t.snapshot} · {lang === 'ru' ? probeEpoch.slice(0,10).split('-').reverse().join('.') : probeEpoch.slice(0,10)}</small>
    {progressUpdate && !waiting && <small>{t.updateProgress} · {progressUpdate.count}/{progressUpdate.total}</small>}
    {waiting && <p>{t.updateReady} · {waiting} <button className="primary" onClick={offline.apply}>{t.applyNow}</button></p>}
    {['paused','ready','error'].includes(status.state) && !progressUpdate &&
      <button className="text-button" onClick={()=>{if(confirm(t.removeConfirm)) void offline.remove()}}>{t.removePack}</button>}
    {problem.reason && <small>{t[problem.reason]} · {problem.file} · {problem.cacheName}</small>}
    {(status.state === 'error' || failure) && <button className="text-button" onClick={start}>{t.retry}</button>}
    <button className="text-button" onClick={async () => {
      try { await navigator.clipboard.writeText(diagnostic); setCopied(t.diagnosticCopied) }
      catch { setCopied(diagnostic) }
    }}>{t.copyDiagnostic}</button>
    {copied && <small className="copy">{copied}</small>}
  </section>
}
