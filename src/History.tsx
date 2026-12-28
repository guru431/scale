import { useMemo } from 'react'
import { ArrowRight, ChevronDown, Globe2, LockKeyhole, CalendarRange, ArrowUpRight, Bookmark, LocateFixed } from 'lucide-react'
import type { HistoryEvent } from './data/history'
import { MAP_LIMIT, ORIGIN, sceneFor, type Period, MA } from './data/periods'
import { YEAR, eventTime, focusDate, historyDomain, number, periodDates, position, ruler, startHistory, years, type Frame, type View, clamp } from './scale'
import { keyFor } from './catalog'
import { useLocale } from './locale'
import { Arrows, colorVar, Overview, Ruler, Toolbar } from './Controls'
import type { Bounds } from './map/bounds'
import { useNavigation } from './navigation'
import { subdivisions, bandView } from './bands'

// Each card occupies one slot. Its pin stays on the precise date even when a title is long.
// Priority matters at a distance, proximity to the middle of a slot matters up close.
export function arrange(items: HistoryEvent[], f: Frame, width: number) {
  const slots = Math.max(2, Math.round(width / (width < 700 ? 173 : 237)))
  const gap = width / slots
  const rankLimit = f.span > 680 * MA ? 1 : f.span > 100 * MA ? 2 : f.span > 15 * MA ? 3 : 4
  const visible = items.filter(e => e.rank <= rankLimit || -e.age === f.focus)
  const pool = visible.length < slots ? items : visible
  const cells = Array.from({ length: slots }, (_, i) => {
    const center = gap * (i + 0.5)
    let best
    for (const e of pool) {
      const x = position(clamp(-e.age, f.start, f.end), f) * width
      if (clamp(Math.floor(x / gap), 0, slots - 1) !== i) continue
      const score = -e.age === f.focus ? -1 : Math.abs(center - x) / gap + (e.rank - 1) * 0.21
      if (!best || score < best.score) best = { e, x, score, center }
    }
    return best
  })
  const cards = cells.flatMap((cell, i) => {
    if (!cell) return []
    const { e, x, center } = cell
    const left = cells[i - 1] ? center : Math.max(gap / 2, x)
    const right = cells[i + 1] ? center : Math.min(width - gap / 2, x)
    const target = clamp(x, Math.min(center, left), Math.max(center, right))
    return [{ e, x, center: target }]
  })
  return { cards, gap }
}

type HistoryProps = {
  width: number; view: Frame; today: number; change: (view: View) => void
  activePeriod: Period; jump: (period: Period) => void
  items: HistoryEvent[]; filtered: boolean; region: Bounds | null; blocked: boolean; saved: string[]
  open: (id: 'filters' | 'map' | 'list' | 'period' | 'periods' | 'scale') => void
  detail: (event: HistoryEvent) => void; clear: () => void
}

export function History({ width, view: f, today, change, activePeriod: period, jump, items, filtered, region, blocked, open, saved, detail, clear }: HistoryProps) {
  const { t, lang, categories, periods } = useLocale()
  const now = -f.focus
  const nav = useNavigation(f, historyDomain, change, blocked)
  const selected = periods.indexOf(period)
  const divisions = ruler(f, width, today, undefined, lang)
  const current = useMemo(() => items.filter(e => -e.age <= f.end && -(e.endAge ?? e.age) >= f.start), [items, f.start, f.end])
  const { cards, gap } = arrange(current, f, width)
  const mapEnabled = f.span <= MAP_LIMIT
  const focus = focusDate(now, f.span, today, lang)
  const scene = sceneFor(now)
  const goTo = (i: number) => periods[i] ? () => jump(periods[i]) : undefined
  const days = divisions.step * YEAR
  const scaleLabel = divisions.step < 1
    ? number(days, 2, lang) + (lang === 'ru' ? ' дн.' : Math.abs(days - 1) < 1e-8 ? ' day' : ' days')
    : years(divisions.step, lang)
  const mapTitle = mapEnabled ? (region ? t[region.label] : t.selectRegion) : t.mapDisabled
  return <main className="history" {...nav}>
    <section className={'hero scene-' + scene}>
      <img className="panorama" src={'/scenes/' + scene + '.webp'} key={scene} draggable={false} alt="" />
      <div className="hero-text">
        <button className="eyebrow" onClick={() => open('periods')} title={t.choosePeriod}>
          <i />{period.era}<ChevronDown />
        </button>
        <h1 className={period.title.length >= 20 ? 'long' : ''}>{period.title}</h1>
        <div className="dates"><CalendarRange />{periodDates(period, lang)}</div>
        <button className="about" onClick={() => open('period')}>{t.period} <ArrowRight /></button>
      </div>
      <Arrows back={goTo(selected - 1)} forward={goTo(selected + 1)} />
    </section>
    <section className="timeline" aria-label={t.timeline}>
      <Toolbar view={f} domain={historyDomain} change={change} reset={() => change(startHistory)}
        showFilters={() => open('filters')} filtered={filtered} showList={() => open('list')}
        focus={focus} scaleLabel={scaleLabel} showScale={() => open('scale')}>
        <div className="map-wrapper" title={mapTitle}>
          <button className={'tool map ' + (region ? 'selected' : '')} disabled={!mapEnabled}
            aria-label={mapTitle} onClick={() => open('map')}>
            <Globe2 /><span>{region ? t[region.label] : t.world}</span>{mapEnabled ? <ChevronDown /> : <LockKeyhole />}
          </button>
        </div>
      </Toolbar>
      <Ruler divisions={divisions} view={f} change={change} />
      <div className="periods">
        {subdivisions(f, today, lang).map(p => {
          const left = clamp(position(-p.start, f), 0, 1)
          const right = clamp(position(-p.end, f), 0, 1)
          const size = (right - left) * width
          if (size < .1) return null
          return <button key={p.title} onClick={() => change(bandView(p.start, p.end))} style={{ ...colorVar(p.color), left: left * width, width: size }}
            title={p.title} aria-label={p.title} className={now <= p.start && now >= p.end ? 'current' : ''}>
            {size > p.short.length * 7 && (size > p.title.length * 8 + 30 ? p.title : p.short)}
          </button>
        })}
      </div>
      <div className="events">
        {cards.map(({ e, x, center }) => {
          const tone = colorVar(categories[e.category].color)
          return <div className="event-wrap" key={e.id} style={{ ...tone, width: gap, left: center }}>
            <div className="pin" style={{ left: gap / 2 + x - center }} />
            <button className="event-card" onClick={() => detail(e)} title={e.title + ' · ' + eventTime(e, lang)}>
              <div className="photo">
                <img src={'/events/' + e.image + '.webp'} alt="" draggable={false} />
                {saved.includes(keyFor(e)) && <Bookmark className="marked" fill="currentColor" />}
                <ArrowUpRight className="read" />
              </div>
              <div className="caption">
                <div className="when">{eventTime(e, lang)}</div>
                <h3>{e.title}</h3>
              </div>
            </button>
          </div>
        })}
        {!cards.length && <div className="empty-band">
          <p>{t.noEvents}</p>
          {filtered || region ? <button className="text-button" onClick={clear}>{t.clearFilters}</button> :
            <button className="text-button" onClick={() => {
              const closest = items.reduce((a, b) => Math.abs(a.age - now) < Math.abs(b.age - now) ? a : b)
              change({ focus: -closest.age, span: f.span })
            }}><LocateFixed /> {t.nearest}</button>}
        </div>}
      </div>
    </section>
    <Overview view={f} domain={historyDomain} change={change}
      onStart={() => change({ focus: -ORIGIN, span: Math.max(f.span, 90 * MA) })}
      onEnd={() => change({ focus: 0, span: Math.min(f.span, 150) })} />
  </main>
}
