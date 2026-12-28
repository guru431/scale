import { useRef, type CSSProperties, type ReactNode, type PointerEvent } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, List, Minus, Plus, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { clamp, position, zoom, type Domain, type Frame, type Ticks, type View } from './scale'
import { ORIGIN } from './data/periods'
import { useLocale } from './locale'

export const colorVar = (color: string) => ({ '--tone': color }) as CSSProperties

export function IconButton({ label, action, children, active, disabled, className = '' }: {
  label: string; action: () => void; children: ReactNode; active?: boolean; disabled?: boolean; className?: string
}) {
  return <button type="button" className={'icon ' + (active ? 'active ' : '') + className} disabled={disabled}
    onClick={action} aria-label={label} title={label}>{children}</button>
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
  filtered: boolean
  focus: string
  scaleLabel: string
  children?: ReactNode
}

export function Toolbar({ view, domain, change, reset, showFilters, showList, showScale, filtered, focus, scaleLabel, children }: ToolProps) {
  const { t } = useLocale()
  return <div className="tools" data-controls>
    <div className="left-tools">
      <button className={'tool filter ' + (filtered ? 'selected' : '')} aria-label={t.filters} onClick={showFilters}>
        <SlidersHorizontal /><span>{t.filters}</span>{filtered && <i className="lit" />}
      </button>
      {children}
      <IconButton label={t.asList} action={showList} className="list-tool"><List /></IconButton>
    </div>
    <button className="focus-value" title={t.chooseScale} onClick={showScale}>{focus}</button>
    <div className="right-tools">
      <div className="zoom">
        <IconButton label={t.zoomOut} action={() => change(zoom(view, domain, 2))} disabled={view.span >= domain.max - domain.min}><Minus /></IconButton>
        <button className="step-label" title={t.tickSpacing} onClick={showScale}>{scaleLabel} <ChevronDown /></button>
        <IconButton label={t.zoomIn} action={() => change(zoom(view, domain, 0.5))} disabled={view.span <= domain.minSpan}><Plus /></IconButton>
      </div>
      <IconButton label={t.resetView} action={reset} className="reset"><RotateCcw /></IconButton>
    </div>
  </div>
}

export function Ruler({ view, divisions, change }: { view: Frame; divisions: Ticks; change: (view: View) => void }) {
  const marker = position(view.focus, view)
  return <div className="ruler" onClick={e => {
    const rect = e.currentTarget.getBoundingClientRect()
    change({ span: view.span, focus: view.start + view.span * (e.clientX - rect.left) / rect.width })
  }}>
    {divisions.ticks.map(tick => {
      const x = position(tick.at, view)
      const half = ((tick.label?.length || 0) * 4 + 5) / window.innerWidth
      const label = x > half && x < 1 - half && Math.abs(x - marker) > half && tick.label
      return <div key={tick.at} className={'tick ' + (tick.label ? 'major' : tick.middle ? 'middle' : '')} style={{ left: x * 100 + '%' }}>
        {label && <span>{label}</span>}
      </div>
    })}
    <div className="cursor" style={{ left: marker * 100 + '%' }} />
  </div>
}

type OverviewProps = { view: Frame; domain: Domain; change: (view: View) => void; onStart: () => void; onEnd: () => void }
export function Overview({ view, domain, change, onStart, onEnd }: OverviewProps) {
  const { t, periods } = useLocale()
  const range = domain.max - domain.min
  const p = (view.start - domain.min) / range * 100
  const w = view.span / range * 100
  const drag = useRef({ mode: 'seek', x: 0, initial: view })
  const seek = (e: PointerEvent<HTMLDivElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect()
    const { initial, mode, x } = drag.current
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
    <button onClick={onStart} title={t.firstTitle}><ChevronsLeft />{t.first}</button>
    <div className="scrubber" onPointerDown={e => {
      const mode = (e.target as HTMLElement).dataset.drag ?? 'seek'
      drag.current = { mode, x: e.clientX, initial: view }
      e.currentTarget.setPointerCapture(e.pointerId)
      if (mode === 'seek') seek(e)
    }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e) }}
      role="slider" aria-label={t.fullTimeline} aria-valuemin={domain.min} aria-valuemax={domain.max}
      aria-valuenow={view.focus} tabIndex={0}>
      <div className="ages">{periods.map((period, i) => <span key={period.title}
        style={{ ...colorVar(period.color), width: (period.start - period.end) / ORIGIN * 100 + '%' }}>
        {i < 3 && period.short}</span>)}</div>
      <div className="window" data-drag="move" style={{ left: 'clamp(0%, ' + p + '%, 100% - 13px)', width: w + '%' }}>
        <i data-drag="left" /><i data-drag="right" />
      </div>
    </div>
    <button onClick={onEnd} title={t.today}>{t.today}<ChevronsRight /></button>
  </footer>
}
