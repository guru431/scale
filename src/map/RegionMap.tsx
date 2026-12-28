import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Check, Earth, Hand, MapPin, Minus, Plus, Scan, SquareDashed, X } from 'lucide-react'
import { box, contains, fit, maxZoom, transform, world, type Bounds, type Position, type View } from './bounds'
import { Frame, Geography, groupPoints, type MapPoint, type Size } from './Geography'
import { useLocale } from '../locale'
import './RegionMap.css'

export { contains, type Bounds } from './bounds'

interface RegionMapProps {
  points: MapPoint[]
  value: Bounds | null
  onApply: (value: Bounds | null) => void
  onClose: () => void
}

const presets: Bounds[] = [
  { label: 'europe', west: -25, east: 60, north: 72, south: 35 },
  { label: 'asia', west: 25, east: -170, north: 80, south: -10 },
  { label: 'africa', west: -18, east: 52, north: 38, south: -35 },
  { label: 'northAmerica', west: -169, east: -45, north: 75, south: 7 },
  { label: 'southAmerica', west: -83, east: -33, north: 14, south: -56 },
  { label: 'oceania', west: 110, east: -130, north: 10, south: -49 },
]

const center = { x: 0.5, y: 0.5 }
type Mode = 'select' | 'move'
interface Gesture {
  start: Position
  view: View
  mode: Mode
  distance?: number
  marker?: string
}

function position(el: HTMLElement, event: { clientX: number; clientY: number }): Position {
  const rect = el.getBoundingClientRect()
  return {
    x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
    y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
  }
}

function pinch(contacts: Map<number, Position>, size: Size) {
  const [a, b] = contacts.values()
  return {
    midpoint: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.max(1, Math.hypot((a.x - b.x) * size.width, (a.y - b.y) * size.height)),
  }
}

export default function RegionMap({ points, value, onApply, onClose }: RegionMapProps) {
  const { t } = useLocale()
  const [view, setView] = useState(() => fit(value))
  const [selection, setSelection] = useState(value)
  const [draft, setDraft] = useState<Bounds | null>(null)
  const [mode, setMode] = useState<Mode>('select')
  const [detail, setDetail] = useState<string>()
  const [size, setSize] = useState<Size>({ width: 800, height: 400 })
  const surface = useRef<HTMLDivElement>(null)
  const contacts = useRef(new Map<number, Position>())
  const gesture = useRef<Gesture | null>(null)
  const groups = useMemo(() => groupPoints(view, size, points), [view, size, points])
  const active = groups.find(group => group.points[0].id === detail)
  const bounds = draft ?? selection
  const inside = (p: MapPoint) => !bounds || contains(bounds, p.lat, p.lon)

  useEffect(() => {
    const el = surface.current!
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect))
    observer.observe(el)
    function wheel(event: WheelEvent) {
      event.preventDefault()
      if (contacts.current.size) return
      const pos = position(el, event)
      const delta = event.deltaY * (event.deltaMode ? 16 : 1)
      setView(v => transform(v, pos, pos, Math.exp(-delta / 350)))
      setDetail(undefined)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer.disconnect()
      el.removeEventListener('wheel', wheel)
    }
  }, [])

  function choose(region: Bounds | null) {
    setSelection(region)
    setView(fit(region))
    setDetail(undefined)
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || contacts.current.size >= 2) return
    const start = position(event.currentTarget, event)
    event.currentTarget.setPointerCapture(event.pointerId)
    contacts.current.set(event.pointerId, start)
    if (contacts.current.size === 2) {
      const pair = pinch(contacts.current, size)
      gesture.current = { start: pair.midpoint, distance: pair.distance, view, mode: 'move' }
      setDraft(null)
    } else {
      const marker = (event.target as Element).closest<HTMLElement>('[data-marker]')?.dataset.marker
      gesture.current = { start, view, mode, marker }
    }
    setDetail(undefined)
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g || !contacts.current.has(event.pointerId)) return
    const pos = position(event.currentTarget, event)
    contacts.current.set(event.pointerId, pos)
    if (g.distance) {
      const pair = pinch(contacts.current, size)
      setView(transform(g.view, g.start, pair.midpoint, pair.distance / g.distance))
    } else if (g.mode === 'move') {
      setView(transform(g.view, g.start, pos))
    } else {
      setDraft(box(g.view, g.start, pos))
    }
  }

  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g || !contacts.current.delete(event.pointerId)) return
    if (event.type === 'pointerup' && !g.distance) {
      const pos = position(event.currentTarget, event)
      const dx = Math.abs(g.start.x - pos.x) * size.width
      const dy = Math.abs(g.start.y - pos.y) * size.height
      if (dx < 5 && dy < 5) setDetail(g.marker)
      else if (g.mode === 'select' && dx >= 3 && dy >= 3) setSelection(box(g.view, g.start, pos))
    }
    setDraft(null)
    // After a pinch the remaining finger pans, even when area selection is active.
    const [remaining] = contacts.current.values()
    gesture.current = remaining ? { start: remaining, view, mode: 'move' } : null
  }

  function zoom(scale: number) {
    setView(v => transform(v, center, center, scale))
    setDetail(undefined)
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const move: Record<string, Position> = {
      ArrowLeft: { x: 0.65, y: 0.5 }, ArrowRight: { x: 0.35, y: 0.5 },
      ArrowUp: { x: 0.5, y: 0.65 }, ArrowDown: { x: 0.5, y: 0.35 },
    }
    if (event.key === '+' || event.key === '=') zoom(1.5)
    else if (event.key === '-') zoom(1 / 1.5)
    else if (move[event.key]) {
      setView(v => transform(v, center, move[event.key]))
      setDetail(undefined)
    } else return
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <div className="region-map">
      <div className="region-map-head">
        <h2>{t.map}</h2>
        <button type="button" className="region-map-icon" onClick={onClose} aria-label={t.mapClose}><X size={21} /></button>
      </div>
      <div className="region-map-presets" role="group" aria-label={t.mapPresets}>
        <button type="button" aria-pressed={!bounds} onClick={() => choose(null)}><Earth size={16} />{t.world}</button>
        {presets.map(region => (
          <button type="button" key={region.label} aria-pressed={bounds?.label === region.label}
            onClick={() => choose(region)}>{t[region.label]}</button>
        ))}
      </div>
      <div className="region-map-tools">
        <div role="group" aria-label={t.mapAction}>
          <button type="button" aria-pressed={mode === 'select'} onClick={() => setMode('select')}><SquareDashed size={17} />{t.select}</button>
          <button type="button" aria-pressed={mode === 'move'} onClick={() => setMode('move')}><Hand size={17} />{t.pan}</button>
        </div>
        <div role="group" aria-label={t.mapScale}>
          <button type="button" onClick={() => zoom(1 / 1.6)} disabled={view.zoom <= 1} aria-label={t.mapZoomOut}><Minus size={18} /></button>
          <button type="button" onClick={() => zoom(1.6)} disabled={view.zoom >= maxZoom} aria-label={t.mapZoomIn}><Plus size={18} /></button>
          <button type="button" onClick={() => { setView(world); setDetail(undefined) }} aria-label={t.mapReset} title={t.mapReset}><Scan size={18} /></button>
        </div>
      </div>
      <div className="region-map-stage">
        <div ref={surface} className="region-map-surface" data-mode={mode} tabIndex={0} role="group"
          aria-label={t.mapKeys}
          onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
          onPointerCancel={pointerEnd} onKeyDown={keyDown}>
          <Geography view={view} size={size} groups={groups} />
          {bounds && <Frame bounds={bounds} view={view} />}
          {groups.map(group => {
            const id = group.points[0].id
            return (
              <button type="button" className="region-map-point" data-marker={id} key={id}
                data-outside={!group.points.some(inside)} aria-expanded={detail === id}
                aria-label={group.points.map(p => p.title).join(', ')}
                onClick={event => { if (!event.detail) setDetail(id) }}
                style={{ left: 100 * group.x + '%', top: 100 * group.y + '%' }}>
                <span>{group.points.length > 1 ? group.points.length : null}</span>
              </button>
            )
          })}
        </div>
        {active && <div className="region-map-detail" role="status">
          <div>{active.points.map(p => (
            <div key={p.id}><MapPin size={14} />{p.title}</div>
          ))}</div>
          <button type="button" className="region-map-icon" onClick={() => setDetail(undefined)} aria-label={t.hideNames}><X size={17} /></button>
        </div>}
      </div>
      <div className="region-map-note">
        <span>{mode === 'select' ? t.mapDraw : t.mapDrag} {t.mapTap}</span>
        <span>{t.modern} · Natural Earth</span>
      </div>
      <div className="region-map-footer">
        <div aria-live="polite">
          <strong>{bounds ? t[bounds.label] : t.world}</strong>
          <span>{points.length ? t.mapped + ' · ' + points.filter(inside).length + ' ' + t.of + ' ' + points.length : t.unmapped}</span>
        </div>
        <button type="button" className="region-map-apply" onClick={() => onApply(selection)}><Check size={18} />{t.apply}</button>
      </div>
    </div>
  )
}
