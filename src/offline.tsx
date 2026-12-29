import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale } from './locale'

type Status = { state: 'preparing' | 'ready' | 'error'; count: number; total: number; bytes: number; cacheName?: string }
const empty: Status = { state: 'preparing', count: 0, total: 0, bytes: 0 }
const build = document.querySelector<HTMLMetaElement>('meta[name=build]')?.content

export function useOffline() {
  const [status, set] = useState(empty)
  const [waiting, update] = useState(false)
  const sequence = useRef(0)
  const registration = useRef<Promise<ServiceWorkerRegistration> | undefined>(undefined)
  const check = useCallback(async (repair = false) => {
    const n = ++sequence.current
    if (repair) set(empty)
    const error = () => { if (n === sequence.current) set(s => ({ ...s, state: 'error' })) }
    if (!build || !navigator.serviceWorker) return error()
    try {
      if (!registration.current || repair) registration.current = navigator.serviceWorker.register('/sw.js')
      const reg = await registration.current
      if (n !== sequence.current) return
      const watch = () => {
        if (n !== sequence.current) return
        update(!!reg.waiting)
        const installing = reg.installing
        if (!installing) return
        installing.onstatechange = () => {
          if (n !== sequence.current) return
          if (installing.state === 'installed' && reg.active) update(true)
          if (installing.state === 'redundant' && !reg.active) error()
        }
      }
      reg.onupdatefound = watch
      watch()
      const worker = reg.active
      if (!worker) {
        if (!reg.installing && !reg.waiting) error()
        return
      }
      const channel = new MessageChannel()
      const timeout = setTimeout(() => { channel.port1.close(); error() }, 30000)
      channel.port1.onmessage = ({ data }: MessageEvent<Status>) => {
        clearTimeout(timeout)
        channel.port1.close()
        if (n === sequence.current) set(data.cacheName === build ? data : { ...data, state: 'error' })
      }
      worker.postMessage(repair ? 'repair' : 'check', [channel.port2])
    } catch { error() }
  }, [])

  useEffect(() => {
    const verify = () => void check()
    let pending: ReturnType<typeof setTimeout>
    const repair = () => {
      // The window can receive "online" before its worker regains network access.
      clearTimeout(pending)
      pending = setTimeout(() => { if (navigator.onLine) void check(true) }, 350)
    }
    const progress = ({ data }: MessageEvent<Status>) => {
      if (data?.cacheName === build && data.state === 'preparing') set(previous => previous.state === 'error' ? previous : data)
    }
    const sw = navigator.serviceWorker
    sw?.addEventListener('controllerchange', verify)
    sw?.addEventListener('message', progress)
    window.addEventListener('online', repair)
    window.addEventListener('offline', verify)
    window.addEventListener('focus', verify)
    verify()
    return () => {
      clearTimeout(pending)
      sw?.removeEventListener('controllerchange', verify)
      sw?.removeEventListener('message', progress)
      window.removeEventListener('online', repair)
      window.removeEventListener('offline', verify)
      window.removeEventListener('focus', verify)
    }
  }, [check])
  return { status, waiting, check }
}

export function OfflinePanel({ offline }: { offline: ReturnType<typeof useOffline> }) {
  const { t, lang } = useLocale()
  const { status, check, waiting } = offline
  useEffect(() => { void check() }, [check])
  return <section className="offline" role="status">
    <strong>{status.state === 'ready' ? t.offline : status.state === 'error' ? t.offlineError : t.preparing}</strong>
    {status.total > 0 && <>
      <progress max={status.total} value={status.count} />
      <small>{status.count} / {status.total} · {(status.bytes / 1e6).toFixed(1)} MB</small>
    </>}
    <small>HTML · {build || 'dev'}<br/>{t.cache} · {status.cacheName || '—'}<br/>
      {t.snapshot} · {lang === 'ru' ? '29.12.2026' : '2026-12-29'}</small>
    {waiting && <p>{t.updateReady}</p>}
    {status.state === 'error' && <button className="text-button" onClick={() => check(true)}>{t.retry}</button>}
  </section>
}
