import { useState, useRef, useEffect, type ReactNode } from 'react'
import type { HistoryEvent } from './data/history'
import files from './data/media.json?raw'
import { useRecord } from './edition'

export type Picture = [path: string, author: string, license: string, terms: string, local?: string]
export const media: Record<string, Picture> = JSON.parse(files)

export function EventPhoto({ event, placeholder, onReady }: {
  event: HistoryEvent; placeholder: ReactNode; onReady?: (photo: Picture) => void
}) {
  const [loaded, setLoaded] = useState(false)
  const marker = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)
  const local = media[event.id]
  const remote = event.action && !local && !onReady
  useEffect(() => {
    if (!remote || visible || !marker.current) return
    const observer = new IntersectionObserver(rows => {
      if (rows.some(row => row.isIntersecting)) setVisible(true)
    })
    observer.observe(marker.current)
    return () => observer.disconnect()
  }, [visible, remote])
  const { record } = useRecord<Picture>('media', (!remote || visible) && event.action && !local ? event : undefined)
  if (remote && !visible) return <span ref={marker}>{placeholder}</span>
  const photo = local ?? record
  if (!photo || (!photo[4] && !navigator.onLine)) return placeholder
  const src = photo[4] ? '/history/images/' + event.id + photo[4] : 'https://upload.wikimedia.org/wikipedia/commons/' + photo[0]
  return <>
    {!loaded && placeholder}
    <img className="commons" src={src}
      loading="lazy" referrerPolicy="no-referrer" decoding="async" alt="" draggable={false}
      style={{ opacity: loaded ? 1 : 0 }} onLoad={() => { setLoaded(true); onReady?.(photo) }} />
  </>
}
