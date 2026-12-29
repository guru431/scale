import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale } from './locale'

type Reason = 'network' | 'missing' | 'timeout' | 'quota' | 'format' | 'mismatch' | 'storage'
type Status = { remaining?: number; resumed?: boolean; reason?: Reason; file?: string; state: 'unsupported' | 'idle' | 'preparing' | 'ready' | 'error' | 'paused'; count: number; total: number; bytes: number; cacheName?: string }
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

export function useOffline() {
  const [status, set] = useState<Status>({...empty,state:build && navigator.serviceWorker ? 'idle' : 'unsupported'})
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
      if (!registration.current || repair) registration.current = navigator.serviceWorker.register('/sw.js')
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
        track(installing ?? undefined)
        if (!installing) return
        installing.onstatechange = () => {
          if (n !== sequence.current) return
          if (installing.state === 'redundant' || installing.state === 'activated') track(undefined)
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
      // The window can receive "online" before its worker regains network access.
      clearTimeout(pending)
      pending = setTimeout(() => { if (navigator.onLine) void check(true) }, 350)
    }
    const activated = () => {
      stopped.current = false
      repairing.current = false
      registration.current = undefined
      setFailure(undefined)
      verify()
    }
    const progress = ({ data }: MessageEvent<Status>) => {
      if (!data?.cacheName) return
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
        setFailure(data)
        if (data.cacheName === build) set(data)
      }
      if (data.state === 'preparing') {
        setFailure(undefined)
        if (data.cacheName === build) {
          heartbeat.current?.()
          set(previous => previous.state === 'preparing' ? data : previous)
        }
      }
    }
    const sw = navigator.serviceWorker
    sw?.addEventListener('controllerchange', activated)
    sw?.addEventListener('message', progress)
    window.addEventListener('online', repair)
    window.addEventListener('offline', verify)
    window.addEventListener('focus', verify)
    verify()
    return () => {
      clearTimeout(pending)
      sw?.removeEventListener('controllerchange', activated)
      sw?.removeEventListener('message', progress)
      window.removeEventListener('online', repair)
      window.removeEventListener('offline', verify)
      window.removeEventListener('focus', verify)
    }
  }, [check])
  function start() {
    enabled.current = true
    stopped.current = false
    void check(true)
  }
  function pause() {
    if (!installing) return
    stopped.current = true
    installing.postMessage('pause')
    set(s => ({...s,state:'paused'}))
  }
  return { status, waiting, check, failure, start, pause:installing ? pause : undefined }
}

export function OfflinePanel({ offline }: { offline: ReturnType<typeof useOffline> }) {
  const { t, lang } = useLocale()
  const { status, check, waiting, failure, start, pause } = offline
  const [copied, setCopied] = useState('')
  const [free, setFree] = useState<number>()
  const remaining = status.remaining ?? size
  const mb = (n: number) => (n / 1e6).toLocaleString(lang,{maximumFractionDigits:1}) + ' MB'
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
  return <section className="offline" role="status">
    <strong>{status.state === 'unsupported' ? t.offlineUnsupported : status.state === 'ready' ? t.offline : status.state === 'error' ? t.offlineError :
      status.state === 'idle' ? t.offlineChoice : status.state === 'paused' ? t.downloadPaused : t.preparing}</strong>
    {status.state === 'unsupported' && <p>{t.requireWorker}</p>}
    {(status.state === 'idle' || status.state === 'paused') && <>
      <small>{t.offlineSize} · {mb(size)}</small>
      {free != null && <small>{t.spaceFree} · {mb(free)}<br/>{t.bytesLeft} · {mb(remaining)}
        {remaining > free && <strong> · {t.spaceLow}</strong>}</small>}
      <button className="primary download-offline" disabled={!build || !navigator.serviceWorker || !!pause} onClick={start}>
        {status.state === 'paused' ? t.resumeDownload : t.downloadOffline}</button>
    </>}
    {status.state === 'preparing' && pause && <button className="text-button" onClick={pause}>{t.pauseDownload}</button>}
    {status.total > 0 && <>
      <progress max={status.total} value={status.count} />
      <small>{status.count} / {status.total} · {(status.bytes / 1e6).toFixed(1)} MB</small>
    </>}
    <small>HTML · {build || 'dev'}<br/>{t.cache} · {status.cacheName || '—'}<br/>
      {t.snapshot} · {lang === 'ru' ? '29.12.2026' : '2026-12-29'}</small>
    {waiting && <p>{t.updateReady} · {waiting}</p>}
    {problem.reason && <small>{t[problem.reason]} · {problem.file} · {problem.cacheName}</small>}
    {(status.state === 'error' || failure) && <button className="text-button" onClick={start}>{t.retry}</button>}
    <button className="text-button" onClick={async () => {
      try { await navigator.clipboard.writeText(diagnostic); setCopied(t.diagnosticCopied) }
      catch { setCopied(diagnostic) }
    }}>{t.copyDiagnostic}</button>
    {copied && <small className="copy">{copied}</small>}
  </section>
}
