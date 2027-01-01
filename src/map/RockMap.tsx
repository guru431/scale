import { useLayoutEffect, useRef, useState } from 'react'
import { CardNav } from '../Controls'
import { useLocale } from '../locale'
import { MA, periodFor } from '../data/periods'
import { rocks } from '../data/rocks'
import { number, years } from '../scale'
import { Geography, groupPoints } from './Geography'
import { transform, world } from './bounds'

export interface RockMapProps {
  rockIndex: number; selectRock: (i: number) => void; turn: (delta: number) => void
  visit: (age: number) => void; onClose: () => void
}

export function RockMap({ rockIndex, selectRock, turn, visit }: RockMapProps) {
  const { t, lang } = useLocale()
  const i = lang === 'ru' ? 0 : 1
  const site = rocks[rockIndex]!
  const surface = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 640, height: 320 })
  const [zoom, setZoom] = useState(false)
  const top = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([row]) => { if (row) setSize(row.contentRect) })
    observer.observe(surface.current!)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => { top.current?.scrollIntoView({ block: 'nearest' }) }, [rockIndex])
  const center = { x: .5, y: .5 }
  const view = zoom ? transform({ lat: site.lat, lon: site.lon, zoom: 8 }, center, center) : world
  const points = rocks.map((r, n) => ({
    id: String(n), title: r.name[i], lat: r.lat, lon: r.lon, caption: years(r.ma * MA,lang),
  }))
  const groups = groupPoints(view, size, [points[rockIndex]!, ...points.filter((_, n) => n !== rockIndex)])
  return <div className="pad rock-atlas">
    <h2 ref={top}>{t.rocks}</h2>
    <div className="rock-layout">
      <div>
        <div className="region-map-surface rock-map" ref={surface}>
          <Geography view={view} size={size} groups={groups} />
          {groups.map(g => {
            const point = g.points[0]!
            const group = g.points.length > 1
            const label = g.points.map(p => p.title + ' · ' + p.caption).join(' / ')
            return <button key={point.id} className="rock-point" title={label} aria-label={label}
              aria-pressed={+point.id === rockIndex} data-kind={rocks[+point.id]!.kind}
              style={{ left: 100*g.x+'%', top: 100*g.y+'%' }}
              onClick={() => { selectRock(+point.id); if (group) setZoom(true) }}>
              {group ? g.points.length : '•'}
            </button>
          })}
        </div>
        <div className="rock-legend">
          {(['rock','mineral','disputed'] as const).map(kind => <span key={kind} data-kind={kind}>{t[kind]}</span>)}
          <button className="text-button" onClick={() => setZoom(!zoom)}>{zoom ? t.world : t.mapZoomIn}</button>
        </div>
        <select aria-label={t.rocks} value={rockIndex} onChange={e => selectRock(+e.target.value)}>
          {points.map(p => <option key={p.id} value={p.id}>{p.title} · {p.caption}</option>)}
        </select>
      </div>
      <div className="rock-description">
        <CardNav page={{position:rockIndex,count:rocks.length,turn}} previous={t.rockOlder} next={t.rockYounger}/>
        <div aria-live="polite">
          <h3>{site.name[i]}</h3>
          <strong>{years(site.ma * MA, lang)} · {t[site.kind]}</strong>
          <p>{site.detail[i]}</p>
          <small>{t.rockLocation} · {number(site.lat,2,lang)}°, {number(site.lon,2,lang)}°</small>
        </div>
        <a href={site.source} target="_blank" rel="noreferrer">{t.source} ↗</a>
        <button className="text-button" onClick={() => visit(site.ma * MA)}>
          {t.onTimeline} · {periodFor(site.ma * MA, lang).short} →
        </button>
      </div>
    </div>
    <p>{t.rocksHelp}</p>
  </div>
}
