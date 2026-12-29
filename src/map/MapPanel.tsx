import { useEffect, useState, type ComponentProps } from 'react'
import { useLocale } from '../locale'
import type RegionMap from './RegionMap'

let failed = false
let loaded: typeof RegionMap | undefined
let retry = 0

async function load() {
  if (loaded) return loaded
  const files = document.querySelector<HTMLMetaElement>('meta[name=map-assets]')?.content.split(' ')
  if (!failed || !files) return (await import('./RegionMap')).default
  // Browsers remember rejected module imports. Retry both split assets with a fresh URL.
  const suffix = '?mapRetry=' + ++retry
  const css = files.find(url => url.endsWith('.css'))!
  const js = files.find(url => url.endsWith('.js'))!
  await new Promise<void>((resolve, reject) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = css + suffix
    link.onload = () => resolve()
    link.onerror = () => { link.remove(); reject(Error(css)) }
    document.head.append(link)
  })
  return (await import(/* @vite-ignore */ js + suffix)).default as typeof RegionMap
}

export function MapPanel(props: ComponentProps<typeof RegionMap>) {
  const { t } = useLocale()
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState(false)
  const [Map, setMap] = useState(() => loaded)
  useEffect(() => {
    let active = true
    load().then(component => {
      loaded = component
      if (active) setMap(() => component)
    }).catch(() => {
      failed = true
      if (active) setError(true)
    })
    return () => { active = false }
  }, [attempt])
  if (Map) return <Map {...props} />
  return <div className="pad">
    <p role="status">{error ? t.mapFailed : t.loadingMap}</p>
    <div className="panel-actions">
      <button onClick={props.onClose}>{t.mapClose}</button>
      {error && <button className="primary" onClick={() => { setError(false); setAttempt(attempt + 1) }}>{t.retry}</button>}
    </div>
  </div>
}
