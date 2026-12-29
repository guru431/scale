import { useMemo, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, List, Minus, Plus, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { number, years, periodDates, clamp, intersects, position, zoom, type Domain, type Frame, type Ticks, type View } from './scale'
import type { HistoryEvent } from './data/history'
import type { Period } from './data/periods'
import { keyFor } from './catalog'
import { useLocale } from './locale'

export const colorVar = (color: string) => ({ '--tone': color }) as CSSProperties

export function IconButton({ label, action, children, active, disabled, className = '' }: {
  label: string; action: () => void; children: ReactNode; active?: boolean; disabled?: boolean; className?: string
}) {
  return <button type="button" className={'icon ' + (active ? 'active ' : '') + className} disabled={disabled}
    onClick={action} aria-pressed={active} aria-label={label} title={label}>{children}</button>
}

export function Arrows({ back, forward }: { back?: () => void; forward?: () => void }) {
  const { t } = useLocale()
  return <div className="arrows" data-controls>
    <IconButton label={t.previousPeriod} action={() => back?.()} disabled={!back}><ChevronLeft /></IconButton>
    <IconButton label={t.nextPeriod} action={() => forward?.()} disabled={!forward}><ChevronRight /></IconButton>
  </div>
}

type ToolProps = {
  view: Frame
  domain: Domain
  change: (view: View) => void
  reset: () => void
  showFilters: () => void
  showList: () => void
  showScale: () => void
  go: () => void
  count: number
  conditions: string
  filtered: boolean
  focus: string
  description?: string
  scaleLabel: string
  children?: ReactNode
}

export function Toolbar({ view, domain, change, reset, showFilters, showList, showScale, go, count, conditions, filtered, focus, description, scaleLabel, children }: ToolProps) {
  const { t } = useLocale()
  return <div className="tools" data-controls>
    <div className="left-tools">
      <button className={'tool filter ' + (filtered ? 'selected' : '')} aria-label={t.filters} aria-pressed={filtered} aria-description={conditions} onClick={showFilters}>
        <SlidersHorizontal /><span>{t.filters}</span>{filtered && <i className="lit" />}
      </button>
      {children}
      <button className="tool list-tool" aria-label={t.asList} aria-description={t.total + ' ' + count} onClick={showList}>
        <List /><span>{t.countList}</span>{count}
      </button>
    </div>
    <button className="focus-value" aria-description={description} title={t.go} onClick={go}>{focus}</button>
    <div className="right-tools">
      <div className="zoom">
        <IconButton label={t.zoomOut} action={() => change(zoom(view, domain, 2))} disabled={view.span >= domain.max - domain.min}><Minus /></IconButton>
        <button className="step-label" title={t.tickSpacing} onClick={showScale}>{scaleLabel} <ChevronDown /></button>
        <IconButton label={t.zoomIn} action={() => change(zoom(view, domain, 0.5))} disabled={zoom(view, domain, .5).span >= view.span}><Plus /></IconButton>
      </div>
      <IconButton label={t.resetView} action={reset} className="reset"><RotateCcw /></IconButton>
    </div>
  </div>
}

export type PairMarks = {title:string; at:number; label:string}[]
export function Ruler({ view, divisions, change, pair }: { pair?:PairMarks; view: Frame; divisions: Ticks; change: (view: View) => void }) {
  const marker = position(view.focus, view)
  const labels = new Set<number>()
  let last = 0
  for (const tick of divisions.ticks) {
    if (!tick.label) continue
    const x = position(tick.at, view)
    const half = (tick.label.length * (window.innerWidth < 700 ? 4 : 5) + 6) / window.innerWidth
    if (x > last + half && x < 1 - half && Math.abs(x - marker) > half) {
      labels.add(tick.at)
      last = x + half
    }
  }
  if (pair?.length === 2 && pair.every(point => point.at >= view.start && point.at <= view.end)) {
    const [left,right] = pair.map(p => position(p.at,view)*100)
    return <div className="ruler paired">
      <i style={{left:left+'%',width:(right-left)+'%'}} />
      {pair.map(({title,label},i) => <span key={i} style={{left:(i ? right : left)+'%'}}>
        <b style={{transform:'translateX(-'+(i ? right : left)+'%)'}} title={title+' · '+label}>{title} · {label}</b></span>)}
    </div>
  }
  return <div className="ruler" onClick={e => {
    const rect = e.currentTarget.getBoundingClientRect()
    change({ span: view.span, focus: view.start + view.span * (e.clientX - rect.left) / rect.width })
  }}>
    <span className="axis-unit">{divisions.unit}</span>
    {divisions.ticks.map(tick => {
      const x = position(tick.at, view)
      const label = labels.has(tick.at) && tick.label
      return <div key={tick.at} className={'tick ' + (tick.label ? 'major' : tick.middle ? 'middle' : '')} style={{ left: x * 100 + '%' }}>
        {label && <span>{label}</span>}
      </div>
    })}
    {!labels.size && divisions.edges.map((label,i) => <div key={'edge'+i} className="tick major edge-label"
      style={{ left: i ? 'calc(100% - 1px)' : 0 }}><span style={{transform: i ? 'translateX(calc(-100% - 5px))' : 'translateX(5px)'}}>{label}</span></div>)}
    <div className="cursor" style={{ left: marker * 100 + '%' }} />
  </div>
}

type OverviewProps = {
  period: Period; periods: Period[]
  view: Frame; domain: Domain; change: (view: View) => void; onStart: () => void; onEnd: () => void
  visit: (view: View, e: HistoryEvent) => void; windowChange: (view: View) => void; target?: string
  focus: string; items: HistoryEvent[]; select: (event: HistoryEvent) => void
}
export function Overview({ period, periods, view, domain: full, change, onStart, onEnd, focus, items, select, target, visit: moveTo, windowChange }: OverviewProps) {
  const { t, lang } = useLocale()
  const [mode, setMode] = useState('full')
  const [bar, selectBar] = useState<{start:number; width:number; split:boolean}>()
  const domain = mode === 'period' ? { ...full, min: -period.start, max: -period.end } :
    mode === 'recent' ? { ...full, min: -500 } : full
  const range = domain.max - domain.min
  const p = clamp((view.start - domain.min) / range * 100, 0, 100)
  const w = clamp((view.end - domain.min) / range * 100, 0, 100) - p
  const drag = useRef({ mode: 'seek', x: 0, initial: view, moved: false })
  const bins = window.innerWidth <= 700 ? 8 : 20
  const bin = range / bins
  const counts = useMemo(() => Array.from({ length: bins }, (_, i) => {
    const start = domain.min + i * bin
    let count = 0
    for (const e of items) if (intersects(e, start, start + bin)) count++
    return count
  }), [items, bins, bin, domain.min])
  const max = Math.max(1, ...counts)
  const points = useMemo(() => items.filter(e => intersects(e, domain.min, domain.max, mode === 'period')).map(item => ({
    item, at: clamp(item.year ? -(item.age + item.endAge!) / 2 : -item.age, domain.min, domain.max),
  })).sort((a,b) => a.at - b.at), [items, mode, domain.min, domain.max])
  const index = target ? points.findIndex(p => keyFor(p.item) === target) : -1
  let before = index - 1
  if (index < 0) {
    before = points.length - 1
    while (before >= 0 && points[before].at >= view.focus) before--
  }
  const prev = points[before]
  const next = index >= 0 ? points[index + 1] : points.find(p => p.at > view.focus)
  const visit = (point: typeof prev | undefined) => {
    if (!point) return
    moveTo({ focus: point.at, span: Math.min(view.span, range) }, point.item)
    select(point.item)
  }
  const visibleWidth = (p: Period) => Math.max(0, Math.min(domain.max, -p.end) - Math.max(domain.min, -p.start)) / range * 100
  const seek = (e: PointerEvent<HTMLDivElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect()
    const { initial, mode, x } = drag.current
    if (mode === 'move' && !drag.current.moved && Math.abs(e.clientX - x) < 4) return
    drag.current.moved = true
    const delta = (e.clientX - x) / width * range
    if (mode === 'left' || mode === 'right') {
      const start = mode === 'left' ? clamp(initial.start + delta, domain.min, initial.end - domain.minSpan) : initial.start
      const end = mode === 'right' ? clamp(initial.end + delta, initial.start + domain.minSpan, domain.max) : initial.end
      change({ focus: (start + end) / 2, span: end - start })
    } else {
      const focus = mode === 'move' ? initial.focus + delta : domain.min + (e.clientX - left) / width * range
      change({ focus: clamp(focus, domain.min, domain.max), span: view.span })
    }
  }
  return <footer className="overview" data-controls>
    <div className="overview-actions">
      <select aria-label={t.density} value={mode} onChange={e => { selectBar(undefined); setMode(e.target.value) }}>
        <option value="full">{bins === 8 ? t.full : period.humanity ? t.allHumanity : t.fullHistory}</option>
        <option value="period">{bins === 8 ? period.short : t.currentPeriod}</option>
        <option value="recent">{bins === 8 ? t.recent : t.centuries}</option>
      </select>
      <IconButton label={t.previousEvent} disabled={!prev} action={() => visit(prev)}><ChevronLeft /></IconButton>
      <div className="density">{counts.map((n, i) =>
        <button key={i} style={{'--share': (100 * n / max) + '%'} as CSSProperties}
          title={Math.abs(domain.min + i * bin).toLocaleString(lang) + ' – ' + Math.abs(domain.min + (i + 1) * bin).toLocaleString(lang) + ' · ' + t.yearsAgo + ' · ' + n}
          onClick={() => {
            selectBar({start:domain.min+i*bin,width:bin,split:false})
            windowChange({focus:domain.min+(i+.5)*bin,span:bin})
          }}>
          {n && n >= 1000 && window.innerWidth < 960 ? Math.round(n / 1000) + 'k' : n || '·'}
        </button>)}</div>
      <IconButton label={t.nextEvent} disabled={!next} action={() => visit(next)}><ChevronRight /></IconButton>
    </div>
    {bar && <BarDetails bar={bar} selectBar={selectBar} items={items} change={windowChange} />}
    <button onClick={onStart} title={t.firstTitle}><ChevronsLeft />{t.first}</button>
    <div className="scrubber" onPointerDown={e => {
      const mode = (e.target as HTMLElement).dataset.drag ?? 'seek'
      drag.current = { mode, x: e.clientX, initial: view, moved: false }
      e.currentTarget.setPointerCapture(e.pointerId)
      if (mode === 'seek') seek(e)
    }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e) }}
      onPointerUp={e => {
        if (drag.current.mode === 'move' && !drag.current.moved) {
          drag.current.mode = 'seek'
          seek(e)
        }
      }}
      role="slider" aria-label={t.fullTimeline} aria-valuetext={focus} aria-valuemin={full.min} aria-valuemax={full.max}
      aria-valuenow={view.focus} tabIndex={0}>
      <div className="ages">{periods.map((period, i) => <span key={period.title}
        style={{ ...colorVar(period.color), width: visibleWidth(period) + '%' }}>
        {i < 3 && period.short}</span>)}</div>
      <div className="window" data-drag="move" style={{ left: 'clamp(0%, ' + p + '%, 100% - 13px)', width: w + '%', display: w ? undefined : 'none' }}>
        <i data-drag="left" /><i data-drag="right" />
      </div>
    </div>
    <button onClick={onEnd} title={t.today}>{t.today}<ChevronsRight /></button>
  </footer>
}

type Bar = {start:number; width:number; split:boolean}
function BarDetails({bar,selectBar,items,change}: {
  bar:Bar; selectBar:(bar?:Bar)=>void; items:HistoryEvent[]; change:(view:View)=>void
}) {
  const {lang,t} = useLocale()
  const {start,width,split} = bar
  const describe = (left:number, span:number) => {
    const n = items.filter(e => intersects(e,left,left+span)).length
    return periodDates({start:-left,end:Math.max(0,-left-span)},lang)+' · '+n+' / '+items.length+
      ' · '+number(100*n/Math.max(1,items.length),3,lang)+'%'
  }
  return <section className="bar-details">
    <button className="dismiss-bar" aria-label={t.close} onClick={()=>selectBar()}>×</button>
    <strong>{describe(start,width)} · {years(width,lang)}</strong>
    <p>{t.densityNote}</p>
    <button onClick={()=>{
      if (split) change({focus:start+width/2,span:width})
      selectBar({...bar,split:!split})
    }}>{split ? t.allBar : t.splitBar}</button>
    {split && [0,1,2,3].map(i => <button key={i} onClick={()=>change({focus:start+(i+.5)*width/4,span:width/4})}>
      {describe(start+i*width/4,width/4)}</button>)}
  </section>
}
