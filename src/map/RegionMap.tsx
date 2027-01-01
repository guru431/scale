import { reducedMotion } from '../motion'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Check, Earth, Hand, MapPin, Minus, Plus, Scan, SquareDashed, X, Play, Pause, SkipBack, SkipForward, Clock3 } from 'lucide-react'
import { presets, area, surfaceArea, box, contains, fit, maxZoom, project, transform, world, type Bounds, type Position, type View } from './bounds'
import type { HistoryEvent } from '../data/history'
import { intersects, yearView } from '../scale'
import { simplify } from '../search'
import { Frame, Geography, mapLabels, groupPoints, geographicIndex, type MapPoint, type Size } from './Geography'
import { useLocale } from '../locale'
import { RockMap, type RockMapProps } from './RockMap'
import './RegionMap.css'

export { contains, type Bounds } from './bounds'

interface RegionMapProps {
  openRocks?: () => void
  example?:boolean
  points: (MapPoint & {event:HistoryEvent})[]
  today: number
  value: Bounds | null
  place?: string
  spanLabel?: string
  detailItem: (id: string, order: string[]) => void
  locate: (id: string) => void
  nearest?: () => void
  totalEvents?: number
  onApply: (value: Bounds | null) => void
  onClose: () => void
}

const fields = ['south','west','north','east'] as const
const center = { x: 0.5, y: 0.5 }
type Mode = 'select' | 'move' | 'corners'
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
  const [a,b]=[...contacts.values()] as [Position,Position]
  return {
    midpoint: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.max(1, Math.hypot((a.x - b.x) * size.width, (a.y - b.y) * size.height)),
  }
}

export default function RegionMap(props: RegionMapProps | RockMapProps) {
  return 'rockIndex' in props ? <RockMap {...props} /> : <EventMap {...props} />
}

function EventMap({ example, points, today, value, onApply, onClose, place, spanLabel, detailItem, locate, nearest, totalEvents, openRocks }: RegionMapProps) {
  const { t, lang, eventById } = useLocale()
  const [invalid, setInvalid] = useState(false)
  const [editing, setEditing] = useState(false)
  const coordinateBox = useRef<HTMLDetailsElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const fromMarker = useRef<HTMLButtonElement>(null)
  const pin = points.find(p => p.id === place)
  const [view, setView] = useState(() => pin ? transform({ lon: pin.lon, lat: pin.lat, zoom: 6 }, center, center) : fit(value))
  const [cursor, setCursor] = useState(center)
  const [corner, setCorner] = useState<Position>()
  const [selection, setSelection] = useState(value)
  const [draft, setDraft] = useState<Bounds | null>(null)
  const [mode, setMode] = useState<Mode>('select')
  const [detail, setDetail] = useState<string | undefined>(place)
  const [nearby, showNearby] = useState(false)
  const [query, search] = useState('')
  const names = useMemo(() => {
    const places = new Map<string,{name:string; lon:number; lat:number; id?:string}>()
    function add(name:string,lon:number,lat:number,id?:string) {
      const key = name+'/'+lon+'/'+lat
      if (!places.has(key)) places.set(key,{name,lon,lat,id})
    }
    for (const p of points) add(eventById.get(p.id)?.location ?? p.title,p.lon,p.lat,p.id)
    for (const label of mapLabels(lang,t)) add(label.name,label.lon,label.lat)
    for (const e of eventById.values()) if (e.location && e.lat != null && e.lon != null) add(e.location,e.lon,e.lat)
    return [...places.values()].map(p=>({...p,norm:simplify(p.name)}))
  },[points,eventById,lang,t])
  const locations=useMemo(()=>{
    const term=simplify(query)
    if(!term) return []
    const ordered:[typeof names,typeof names,typeof names]=[[],[],[]]
    for(const p of names) {
      const i=p.norm.indexOf(term)
      if(i<0) continue
      const group=ordered[i ? 2 : p.norm===term ? 0 : 1]
      if(group.length<12) group.push(p)
      if(ordered[0].length===12) break
    }
    return ordered.flat().slice(0,12)
  },[names,query])
  function centerPlace(p:{name:string;lat:number;lon:number;id?:string}) {
    setView(transform({lon:p.lon,lat:p.lat,zoom:10},center,center))
    setDetail(p.id)
    search('')
    surface.current?.focus()
  }
  const [limit, setLimit] = useState(30)
  const [size, setSize] = useState<Size>({ width: 800, height: 400 })
  const surface = useRef<HTMLDivElement>(null)
  const contacts = useRef(new Map<number, Position>())
  const gesture = useRef<Gesture | null>(null)
  const bounds = draft ?? selection
  const inside = (p: MapPoint) => !bounds || contains(bounds, p.lat, p.lon)
  const [playback, setPlayback] = useState(!!example)
  const [playing, play] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [step, seek] = useState(0)
  const [exact, onlyExact] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const validYear = (s:string) => !s || Number.isInteger(+s) && +s !== 0 && +s >= -9999 && +s <= new Date(today).getUTCFullYear()
  const invalidYears = !validYear(from) || !validYear(to) || !!from && !!to && +from > +to
  const track = useMemo(() => {
    if (!playback || invalidYears) return []
    const first = yearView(Math.abs(+from),+from<0,today)
    const last = yearView(Math.abs(+to),+to<0,today)
    // The catalogue is chronological, including the earliest bound of uncertain dates.
    return points.filter(p => (!selection || contains(selection,p.lat,p.lon)) && (!exact || p.event.date && !p.event.uncertain)
      && intersects(p.event,from ? first.focus-first.span/2 : -Infinity,to ? last.focus+last.span/2 : 0))
  },[playback,points,selection,exact,from,to,invalidYears,today])
  const index = Math.min(step,track.length-1)
  const current = track[index]
  function moveTo(i:number) {
    play(false)
    setDetail(undefined)
    seek(i)
  }
  useEffect(() => { if (playback) moveTo(0) }, [selection,exact,from,to,playback])
  useEffect(() => {
    if (!playing) return
    if (index < 0 || index === track.length-1 || detail) { play(false); return }
    const timer = setTimeout(() => seek(index+1), (reducedMotion()?2100:1400)/speed)
    return () => clearTimeout(timer)
  },[playing,speed,index,track.length,detail])
  useEffect(() => {
    if (!current) return
    setView(v => {
      const {x,y} = project(v,current.lon,current.lat)
      return x<.03 || y<.05 || x>.97 || y>.95 ? transform({...v,lon:current.lon,lat:current.lat},center,center) : v
    })
  }, [current?.id])
  const geo=useMemo(()=>geographicIndex(points),[points])
  const groups = useMemo(() => {
    if (playback) return groupPoints(view,size,track.slice(Math.max(0,index-18),index+1).reverse())
    return geo(view,size,pin)
  }, [view, size, geo, pin, playback, track, index])
  const active = groups.find(group => group.points.some(p => p.id === detail))

  useLayoutEffect(() => {
    setLimit(30)
    showNearby(false)
    if (detail && fromMarker.current) list.current?.querySelector<HTMLButtonElement>('[data-outside=false] button, [data-outside=true] button')?.focus()
  }, [detail])

  const selectedPoints = active?.points.filter(inside) ?? []
  const outsideCount = (active?.points.length ?? 0) - selectedPoints.length
  const mixed = selectedPoints.length > 0 && outsideCount > 0
  const visible = mixed && !nearby ? selectedPoints : active?.points ?? []

  function coordinates(pos: Position) {
    const {north, west} = box(view, pos, pos)
    return north.toLocaleString(lang,{maximumFractionDigits:4}) + '°, ' + west.toLocaleString(lang,{maximumFractionDigits:4}) + '°'
  }
  function changeMode(next: Mode) {
    setEditing(false)
    setInvalid(false)
    if (coordinateBox.current) coordinateBox.current.open = false
    setMode(next)
    setDraft(null)
    setCorner(undefined)
    setCursor(center)
    if (next === 'corners') { setDetail(undefined); surface.current?.focus() }
  }
  function mark(pos: Position) {
    setCursor(pos)
    if (!corner) setCorner(pos)
    else if (pos.x !== corner.x && pos.y !== corner.y) {
      setSelection(box(view, corner, pos))
      changeMode('select')
    }
  }

  useEffect(() => {
    const el = surface.current!
    const observer = new ResizeObserver(([entry]) => { if(entry) setSize(entry.contentRect) })
    observer.observe(el)
    function wheel(event: WheelEvent) {
      event.preventDefault()
      if (contacts.current.size || corner) return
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
  }, [corner])

  function choose(region: Bounds | null) {
    changeMode('select')
    setSelection(region)
    setView(fit(region))
    setDetail(undefined)
  }

  useLayoutEffect(()=>{ surface.current?.closest('dialog')?.querySelector<HTMLInputElement>('input[type=search]')?.focus({preventScroll:true}) },[])
  const moved = useRef(false)
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    play(false)
    if (event.button !== 0 || contacts.current.size >= 2) return
    const start = position(event.currentTarget, event)
    moved.current=false
    const button=(event.target as Element).closest('[data-marker]')
    ;(button??event.currentTarget).setPointerCapture(event.pointerId)
    contacts.current.set(event.pointerId, start)
    if (contacts.current.size === 2) {
      changeMode('move')
      const pair = pinch(contacts.current, size)
      gesture.current = { start: pair.midpoint, distance: pair.distance, view, mode: 'move' }
      setDraft(null)
    } else {
      const marker = (event.target as Element).closest<HTMLElement>('[data-marker]')?.dataset.marker
      gesture.current = { start, view, mode, marker }
    }
    if (!button) setDetail(undefined)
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
    } else if (g.mode === 'select') {
      setDraft(box(g.view, g.start, pos))
    }
  }

  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g || !contacts.current.delete(event.pointerId)) return
    moved.current=true
    if (event.type === 'pointerup' && !g.distance) {
      const pos = position(event.currentTarget, event)
      const dx = Math.abs(g.start.x - pos.x) * size.width
      const dy = Math.abs(g.start.y - pos.y) * size.height
      fromMarker.current = null
      if (g.mode === 'corners') mark(pos)
      else if (dx < 5 && dy < 5) moved.current=false
      else if (g.mode === 'select' && dx >= 3 && dy >= 3) {
        setSelection(box(g.view, g.start, pos))
        setInvalid(false)
        setEditing(false)
      }
    }
    setDraft(null)
    // After a pinch the remaining finger pans, even when area selection is active.
    const [remaining] = contacts.current.values()
    gesture.current = remaining ? { start: remaining, view, mode: 'move' } : null
  }

  function zoom(scale: number) {
    if (corner) return
    setView(v => transform(v, center, center, scale))
    setDetail(undefined)
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return
    if (mode === 'corners' && event.target === surface.current) {
      const step = event.shiftKey ? .1 : .01
      const x = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
      const y = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
      if (x || y || event.key === 'Escape' || event.key === 'Enter') {
        event.preventDefault()
        event.stopPropagation()
        if (event.key === 'Escape') changeMode('select')
        else if (event.key === 'Enter') mark(cursor)
        else {
          const pos = { x: Math.max(0, Math.min(1, cursor.x + x)), y: Math.max(0, Math.min(1, cursor.y + y)) }
          setCursor(pos)
          if (corner) setDraft(box(view, corner, pos))
        }
        return
      }
    }
    if (corner) return
    const move: Record<string, Position> = {
      ArrowLeft: { x: 0.65, y: 0.5 }, ArrowRight: { x: 0.35, y: 0.5 },
      ArrowUp: { x: 0.5, y: 0.65 }, ArrowDown: { x: 0.5, y: 0.35 },
    }
    if (event.key === '+' || event.key === '=') zoom(1.5)
    else if (event.key === '-') zoom(1 / 1.5)
    else if (move[event.key]) {
      setView(v => transform(v, center, move[event.key]!))
      setDetail(undefined)
    } else return
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <div className="region-map">
      <div className="region-map-head">
        <h2>{t.map}</h2>
        <input type="search" aria-label={t.mapFind} placeholder={t.mapFind} value={query} onChange={e => search(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && locations.length) centerPlace(locations[0]!) }} />
        <button type="button" className="region-map-icon" onClick={onClose} aria-label={t.mapClose}><X size={21} /></button>
      </div>
      {query && <div className="map-locations">
        {locations.map((p,i) => <button key={i} onClick={() => centerPlace(p)}>{p.name} · {p.lat.toLocaleString(lang)}°, {p.lon.toLocaleString(lang)}°</button>)}
        {!locations.length && <small>{t.noResults}</small>}
      </div>}
      <small id="box-note">{t.boxNote}</small>
      <div className="region-map-presets" role="group" aria-label={t.mapPresets}>
        {openRocks && <button type="button" onClick={openRocks}>{t.rocks} ↗</button>}
        <button type="button" aria-pressed={!bounds} onClick={() => choose(null)}><Earth size={16} />{t.world}</button>
        {presets.map(region => (
          <button type="button" key={region.label} aria-describedby="box-note" aria-pressed={bounds?.label === region.label}
            onClick={() => choose(region)} title={t.box + ' · ' + t[region.label]}>{t[region.label]}</button>
        ))}
      </div>
      <div className="region-map-tools">
        <div role="group" aria-label={t.mapAction}>
          <button type="button" aria-pressed={mode === 'select'} onClick={() => changeMode('select')}><SquareDashed size={17} />{t.select}</button>
          <button type="button" aria-pressed={mode === 'move'} onClick={() => changeMode('move')}><Hand size={17} />{t.pan}</button>
          <button type="button" aria-pressed={mode === 'corners'} onClick={() => changeMode('corners')}>{t.corners}</button>
        </div>
        <div role="group" aria-label={t.mapScale}>
          <button type="button" onClick={() => zoom(1 / 1.6)} disabled={view.zoom <= 1} aria-label={t.mapZoomOut}><Minus size={18} /></button>
          <button type="button" onClick={() => zoom(1.6)} disabled={view.zoom >= maxZoom} aria-label={t.mapZoomIn}><Plus size={18} /></button>
          <button type="button" onClick={() => { changeMode('select'); setView(world); setDetail(undefined) }} aria-label={t.mapReset} title={t.mapReset}><Scan size={18} /></button>
        </div>
      </div>
      {points.length > 0 && <button className="map-play-toggle" aria-expanded={playback} onClick={()=>{
        changeMode(playback ? 'select' : 'move')
        moveTo(0)
        setPlayback(!playback)
      }}><Clock3 />{t.mapPlayback} {playback ? '−' : '+'}</button>}
      <div className="region-map-stage">
        <div ref={surface} className="region-map-surface" data-mode={mode} tabIndex={0} role="group"
          aria-label={mode === 'corners' ? t.corners : t.mapKeys} aria-describedby={mode === 'corners' ? 'map-instructions' : undefined}
          onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
          onPointerCancel={pointerEnd} onKeyDown={keyDown}>
          <Geography view={view} size={size} groups={groups} />
          {bounds && <Frame bounds={bounds} view={view} />}
          {mode === 'corners' && <span className="crosshair" style={{left: cursor.x * 100 + '%', top: cursor.y * 100 + '%'}}>⊕</span>}
          {corner && <span className="crosshair" style={{left: corner.x * 100 + '%', top: corner.y * 100 + '%'}}>•</span>}
          {groups.map(group => {
            const count = group.points.filter(inside).length
            const total = group.points.length
            const id = group.points[0]!.id
            return (
              <button type="button" className="region-map-point" data-marker={id} key={id} data-now={current?.id===id}
                data-outside={!count} aria-expanded={active === group}
                aria-label={count + ' ' + t.of + ' ' + total + ' · ' + group.points.slice(0, 3).map(p => p.title).join(', ') + (total > 3 ? '…' : '')}
                onClick={event => {
                  if (!event.detail || !moved.current) { fromMarker.current = event.currentTarget; setDetail(active===group ? undefined : id) }
                  moved.current=false
                }}
                style={{ left: 100 * group.x + '%', top: 100 * group.y + '%',
                  opacity: playback ? Math.max(.22, 1-(index-track.findIndex(p=>p.id===id))*.055) : 1 }}>
                <span>{total > 1 ? count || total : null}</span>
              </button>
            )
          })}
        </div>
        {active && <div className="region-map-detail" ref={list}>
          <div key={detail}><strong>{selectedPoints.length} {t.of} {active.points.length}</strong>
          {mixed && <button className="neighbors" aria-expanded={nearby} onClick={() => showNearby(!nearby)}>
            {t.nearbyOutside} · {outsideCount} {nearby ? '−' : '+'}</button>}
          {visible.slice(0, limit).map(p => (
            <div key={p.id} data-outside={!inside(p)}>
              <button onClick={() => detailItem(p.id, visible.map(row => row.id))}><MapPin size={14} />{p.title} · {p.caption}{!inside(p) && ' · ' + t.outside}</button>
              <button className="text-button" onClick={() => locate(p.id)}>{t.onTimeline}</button>
              <small>{p.location} <a href={p.source ?? p.reference} target="_blank" rel="noreferrer">{p.source ? t.coordinateSource : t.placeSource}</a></small>
            </div>
          ))}
          {limit < visible.length && <button className="text-button more" onClick={() => setLimit(limit + 30)}>
            {t.more} · {visible.length - limit}
          </button>}</div>
          <button type="button" className="region-map-icon" onClick={() => {
            setDetail(undefined)
            if (fromMarker.current?.isConnected) fromMarker.current.focus()
            else surface.current?.focus()
            fromMarker.current = null
          }} aria-label={t.hideNames}><X size={17} /></button>
        </div>}
      </div>
      {playback && <section className="map-player" aria-label={t.mapPlayback}>
        {current ? <>
          <div className="map-track-controls">
            <button disabled={!index} aria-label={t.previousEvent} onClick={()=>moveTo(index-1)}><SkipBack/></button>
            <button disabled={track.length<2} aria-label={playing?t.pauseEvents:t.playEvents} onClick={()=>{
              if (!playing && index===track.length-1) seek(0)
              setDetail(undefined)
              play(!playing)
            }}>{playing ? <Pause/> : <Play/>}</button>
            <button disabled={index>=track.length-1} aria-label={t.nextEvent} onClick={()=>moveTo(index+1)}><SkipForward/></button>
            <input aria-label={t.mapTrack} type="range" min="0" max={track.length-1} value={index} aria-valuetext={current.caption+' · '+current.title}
              onChange={e=>moveTo(+e.target.value)}/>
            <select aria-label={t.playSpeed} value={speed} onChange={e=>setSpeed(+e.target.value)}>
              {[.5,1,2,4,8].map(n=><option key={n} value={n}>{n}×</option>)}
            </select>
          </div>
          <div className="map-current">
            <button onClick={()=>{play(false);detailItem(current.id,track.map(p => p.id))}}>
              <small>{index+1} / {track.length} · {current.event.action==='startEvent' && t.startEvent+' · '}{current.caption}</small>
              <b>{current.title}</b>
            </button>
            <button onClick={()=>{play(false);centerPlace({name:current.title,...current})}}>{t.mapCenter}</button>
          </div>
        </> : <strong role="status">{invalidYears ? t.mapYearInvalid : t.noResults}</strong>}
        <div className="map-years">
          <label>{t.mapSince}<input type="number" value={from} aria-invalid={invalidYears} onChange={e=>setFrom(e.target.value)}/></label>
          <label>{t.mapUntil}<input type="number" value={to} aria-invalid={invalidYears} onChange={e=>setTo(e.target.value)}/></label>
          <label><input type="checkbox" checked={exact} onChange={e=>onlyExact(e.target.checked)}/>{t.dayOnly}</label>
        </div>
        <small>{t.playStep} {t.mapYearHint}</small>
      </section>}
      <div className="region-map-note">
        <span aria-live="polite" id="map-instructions">
          {mode === 'corners' ? <>
            {t.corners} · {corner && t.confirmed + ' · ' + coordinates(corner) + '. '}
            {corner ? t.secondCorner : t.firstCorner} · {t.cursorPosition} · {coordinates(cursor)}
          </> : mode === 'select' ? t.mapDraw : t.mapDrag} {t.mapTap}
        </span>
        <span>{t.modern} · Natural Earth</span>
      </div>
      <div className="region-map-footer">
        <div aria-live="polite">
          {spanLabel && <span>{spanLabel}</span>}
          <strong>{bounds ? t.box + ' · ' + t[bounds.label] : t.world}</strong>
          {bounds && <span>{fields.map(k => t[k] + ' ' + bounds[k].toLocaleString(lang, {maximumFractionDigits:6}) + '°').join(' · ')}</span>}
          {!points.length && nearest && <button className="text-button" onClick={nearest}>{t.nearestPlace}</button>}
          {bounds && <span>≈ {area(bounds).toLocaleString(lang,{maximumFractionDigits:2})} {t.km}² · {(area(bounds)/surfaceArea).toLocaleString(lang,{style:'percent',maximumFractionDigits:4})}</span>}
          <span>{points.length ? t.mapped + ' · ' + points.filter(inside).length + ' ' + t.of + ' ' + points.length : t.unmapped}</span>
          {totalEvents !== undefined && <span>{t.noLocation} · {totalEvents - points.length} {t.of} {totalEvents}</span>}
          {value && !place && <button className="text-button" onClick={() => onApply(null)}>{t.clearArea}</button>}
        </div>
        <button type="button" className={'region-map-apply' + (place ? ' filter-place' : '')}
          disabled={!!corner || !!draft || editing || (!!place && !bounds)} onClick={() => onApply(bounds)}>
          <Check size={18} />{place ? t.applyPlace : t.apply}
        </button>
      </div>
      <details className="region-map-coordinates" ref={coordinateBox} onToggle={e => {
        if (!e.currentTarget.open) {
          e.currentTarget.querySelector('form')?.reset()
          setEditing(false)
          setInvalid(false)
        }
      }}>
        <summary>{t.coordinates}</summary>
        <p>{t.limits}</p>
        <form key={JSON.stringify(selection)} onChange={() => { setEditing(true); setInvalid(false) }} onSubmit={e => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const [south,west,north,east] = fields.map(k => Number(data.get(k))) as [number,number,number,number]
          if (south >= north || west === east || (west === 180 && east === -180)) { setInvalid(true); return }
          choose({south, west, north, east, label:'customRegion'})
          surface.current?.focus()
        }}>
          {fields.map(k => {
            const limit = k === 'south' || k === 'north' ? 90 : 180
            return <label key={k}>{t[k]}<input name={k} type="number" step="any" min={-limit} max={limit}
              required defaultValue={selection?.[k]} /></label>
          })}
          <button className="text-button">{t.preview}</button>
        </form>
        {invalid && <p role="alert">{t.checkBounds}</p>}
      </details>
    </div>
  )
}
