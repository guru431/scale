import { useMemo, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Globe2, CalendarRange, ArrowUpRight, Bookmark, LocateFixed, GitFork, Cpu } from 'lucide-react'
import type { HistoryEvent } from './data/history'
import { charts, sceneFor, type Period, MA } from './data/periods'
import { humanDomain, startHumanity } from './data/humanity'
import { YEAR, intersects, nearest, calendarMode, eventTime, focusDate, historyDomain, number, periodDates, position, ruler, startHistory, years, type Frame, type View, clamp } from './scale'
import { EventImage } from './Artwork'
import { Climate } from './Climate'
import { keyFor } from './catalog'
import { useLocale } from './locale'
import { Arrows, colorVar, Overview, Ruler, Toolbar, type PairMarks } from './Controls'
import type { Bounds } from './map/bounds'
import { useNavigation } from './navigation'
import { subdivisions, bandView } from './bands'

const minCards = 4

export function cardSlots(width: number) {
  return Math.max(minCards, Math.round(width / 237))
}

// For an empty window, compare the nearest edges of processes as well as dated points.
export function neighbors(items: HistoryEvent[], f: Frame) {
  let before, after
  for (const item of items) {
    const end = -(item.endAge ?? item.age)
    if (end < f.start && (!before || end > before.at)) before = { item, at: end }
    if (-item.age > f.end && (!after || -item.age < after.at)) after = { item, at: -item.age }
  }
  return { before, after }
}

function alignCards(items: { e: HistoryEvent; x: number }[], width: number, gap: number) {
  let left = gap / 2
  return items.map(({ e, x }, i) => {
    const center = clamp(x, left, width - (items.length - i - .5) * gap)
    left = center + gap
    return { e, x, center }
  })
}

export function arrange(items: HistoryEvent[], f: Frame, width: number, target?: string, pageStart?: number) {
  const slots = cardSlots(width)
  const gap = width / slots
  const pin = (e: HistoryEvent) => {
    const start = clamp(-e.age, f.start, f.end)
    const end = clamp(-(e.endAge ?? e.age), f.start, f.end)
    return position((start + end) / 2, f) * width
  }
  // An explicit topic selection gets consecutive pages, even if every date lands in the same slot.
  if (pageStart !== undefined) {
    const page = items.slice(pageStart, pageStart + slots).map(e => ({ e, x: pin(e) }))
    return { cards: alignCards(page, width, gap), gap }
  }
  const rankLimit = f.span > 680 * MA ? 1 : f.span > 100 * MA ? 2 : f.span > 15 * MA ? 3 : 4
  const visible = rankLimit === 4 ? items : items.filter(e => e.rank <= rankLimit || -e.age === f.focus || e.endAge === -f.focus || target && keyFor(e) === target)
  const pool = visible.length < slots ? items : visible
  const cells = Array.from({length:slots},():{ e:HistoryEvent; center:number; score:number; x:number } | undefined=>undefined)
  for (const e of pool) {
    const x = pin(e)
    const i = clamp(Math.floor(x / gap), 0, slots - 1)
    const center = gap * (i + 0.5)
    const score = target && keyFor(e) === target ? -2 : -e.age === f.focus || e.endAge === -f.focus ? -1 : Math.abs(center - x) / gap + (e.rank - 1) * 0.21
    if (!cells[i] || score < cells[i].score) cells[i] = { e, x, score, center }
  }
  const cards = cells.flatMap((cell, i) => {
    if (!cell) return []
    const { e, x, center } = cell
    const left = cells[i - 1] ? center : Math.max(gap / 2, x)
    const right = cells[i + 1] ? center : Math.min(width - gap / 2, x)
    const target = clamp(x, Math.min(center, left), Math.max(center, right))
    return [{ e, x, center: target }]
  })
  // Crowded dates can share one slot. Keep its featured event and fill the row with other matches.
  const missing = Math.min(minCards, pool.length) - cards.length
  if (missing > 0) {
    const selected = new Set(cards.map(({ e }) => e))
    const focus = position(f.focus, f) * width
    const extra = pool.filter(e => !selected.has(e)).map(e => ({ e, x: pin(e) }))
      .sort((a, b) => a.e.rank - b.e.rank || Math.abs(a.x - focus) - Math.abs(b.x - focus))
      .slice(0, missing)
    const row = [...cards, ...extra].sort((a, b) => a.x - b.x)
    return { cards: alignCards(row, width, gap), gap }
  }
  return { cards, gap }
}

type HistoryProps = {
  tree: () => void
  pair?: PairMarks
  width: number; view: Frame; today: number; change: (view: View) => void
  todayCommand: (view: View) => void
  visit: (view: View, e: HistoryEvent) => void; windowChange: (view: View) => void
  conditions: string; target?: string; activePeriod: Period; periods: Period[]; jump: (period: Period) => void
  items: HistoryEvent[]; current: HistoryEvent[]; filtered: boolean; region: Bounds | null; blocked: boolean; saved: string[]
  open: (id: 'filters' | 'map' | 'list' | 'period' | 'periods' | 'plates' | 'scale' | 'go') => void
  detail: (event: HistoryEvent) => void; clear: () => void
  pageStart?: number
  turnCards?: (delta: number) => void
  clearArea: () => void; missingPlaces: number
}

export function History({ tree, pair, width, view: f, today, change, activePeriod: period, periods, jump, items, current, conditions, target, filtered, region, blocked, open, saved, detail, clear, clearArea, missingPlaces, visit, todayCommand, windowChange, pageStart, turnCards }: HistoryProps) {
  const { t, lang, categories } = useLocale()
  const domain = period.humanity ? humanDomain : historyDomain
  const now = -f.focus
  const [expanded, setExpanded] = useState(false)
  const nav = useNavigation(f, domain, change, blocked, turnCards)
  const selected = periods.indexOf(period)
  const divisions = ruler(f, width, today, undefined, lang, period.humanity)
  const { cards, gap } = useMemo(()=>arrange(current,f,width,target,pageStart),[current,f.start,f.span,f.focus,width,target,pageStart])
  const anchored = target ? current.find(e => keyFor(e) === target && intersects(e, f.focus - .5/YEAR, f.focus + .5/YEAR)) : undefined
  const focus = anchored && !anchored.date && (anchored.year || !anchored.endAge) ? eventTime(anchored, lang) :
    (now >= MA && f.span < 1 && !Number.isInteger(now) ? t.pointer + ' · ' : '') + focusDate(now, f.span, today, lang, period.humanity)
  divisions.unit = calendarMode(f, today, period.humanity) ? t.calendar : divisions.unit + ' ' + t.ago
  const scene = period.humanity ? period.image : sceneFor(now)
  const goTo = (i: number) => periods[i] ? () => jump(periods[i]!) : undefined
  const days = divisions.step * YEAR
  const scaleLabel = divisions.step < 1
    ? number(days, 2, lang) + (lang === 'ru' ? ' дн.' : Math.abs(days - 1) < 1e-8 ? ' day' : ' days')
    : years(divisions.step, lang)
  const mapTitle = region ? t.box + ' · ' + t[region.label] : t.selectRegion
  const { before, after } = !current.length && (filtered || region) ? neighbors(items, f) : {}
  const goToMatch = (point: { item: HistoryEvent; at: number }) => {
    visit({ focus: point.at, span: f.span }, point.item)
    detail(point.item)
  }
  return <main className={expanded ? 'history expanded' : 'history'} {...nav}>
    <section className={'hero scene-' + scene + (period.humanity ? ' human-era' : '')}>
      <img className="panorama" src={'/scenes/' + scene + '.webp'} key={scene} draggable={false} alt="" />
      <div className="hero-text">
        <button className="eyebrow" onClick={() => open('periods')} title={t.choosePeriod}>
          <i />{period.era}<ChevronDown />
        </button>
        <h1 tabIndex={-1} className={period.title.length >= 20 ? 'long' : ''}>{period.title}</h1>
        <div className="dates"><CalendarRange />{periodDates(period, lang)}</div>
        {!period.humanity && <Climate age={now} today={today} compact />}
        {scene === 'triassic' && <small>{t.lateTriassic}</small>}
        <button className="about" onClick={() => open('period')}>{t.period} <ArrowRight /></button>
      </div>
      <div className="hero-links" data-controls>
        <button className="tree-launch" onClick={tree}>{period.humanity ? <><Cpu/>{t.techTree}</> : <><GitFork/>{t.lifeButton}</>}</button>
        {!period.humanity && <button className="plate-launch" aria-label={t.plates} title={t.plates} onClick={() => open('plates')}><Globe2/>3D</button>}
      </div>
      <button className="expand-scene" data-controls aria-label={expanded ? t.collapseScene : t.expandScene}
        onClick={() => setExpanded(!expanded)} aria-expanded={expanded}><ChevronDown /></button>
      <Arrows back={goTo(selected - 1)} forward={goTo(selected + 1)} />
    </section>
    <section className="timeline" aria-label={t.timeline}>
      <Toolbar view={f} domain={domain} change={change} reset={() => change(period.humanity ? startHumanity : startHistory)}
        showFilters={() => open('filters')} filtered={filtered} showList={() => open('list')}
        conditions={conditions} go={() => open('go')} count={current.length}
        focus={focus} description={now >= MA && f.span < 1 ? t.datingLimit : undefined} scaleLabel={scaleLabel} showScale={() => open('scale')}>
        <div className="map-wrapper" title={mapTitle}>
          <button className={'tool map ' + (region ? 'selected' : '')} aria-haspopup="dialog"
            aria-label={region ? t[region.label] : t.world} aria-description={mapTitle} onClick={() => open('map')}>
            <Globe2 /><span>{region ? t[region.label] : t.world}</span><ChevronDown />
          </button>
        </div>
      </Toolbar>
      <Ruler pair={pair} divisions={divisions} view={f} change={change} />
      <div className="periods">
        {subdivisions(f, today, lang, period.humanity ? periods : undefined).map(p => {
          const left = clamp(position(-p.start, f), 0, 1)
          const right = clamp(position(-p.end, f), 0, 1)
          const edge = 'currentDay' in p && p.currentDay && p.start === 0
          const size = edge ? Math.min(width * .46, p.title.length * 9 + 25) : (right - left) * width
          if (size < .1) return null
          return <button key={p.title} onClick={() => change(bandView(p.start, p.end, !!period.humanity && 'era' in p))} style={{ ...colorVar(p.color), left: edge ? width - size : left * width, width: size, zIndex: edge ? 1 : undefined }}
            title={p.title} aria-label={p.title} className={now <= p.start && (now > p.end || now === 0 && p.end === 0 && (!('currentDay' in p) || p.currentDay)) ? 'current' : ''}>
            {size > p.short.length * 7 && (size > p.title.length * 8 + 30 ? p.title : p.short)}
          </button>
        })}
      </div>
      <div className="events">
        {cards.map(({ e, x, center }) => {
          const tone = colorVar(categories[e.category].color)
          const left = clamp(position(-e.age, f), 0, 1)
          const right = clamp(position(-(e.endAge ?? e.age), f), 0, 1)
          return <div className="event-wrap" key={e.id} style={{ ...tone, width: gap, left: center }}>
            {e.endAge !== undefined && <div className={'time-range' + (e.uncertain ? ' uncertain' : '')}
              style={{ left: gap / 2 + left * width - center, width: (right - left) * width }}>
              {-e.age < f.start && <b className="earlier">‹</b>}{-e.endAge > f.end && <b className="later">›</b>}
            </div>}
            {(filtered || Math.abs(x - center) > gap * .35) && <svg className="card-leader" aria-hidden="true">
              <line x1={gap / 2 + x - center} x2={gap / 2} y2="100%" />
            </svg>}
            <div className="pin" style={{ left: gap / 2 + x - center }} />
            <button className="event-card" onClick={() => detail(e)} title={e.title + ' · ' + eventTime(e, lang)}>
              <div className="photo">
                <EventImage event={e} />
                {saved.includes(keyFor(e)) && <Bookmark className="marked" fill="currentColor" />}
                <ArrowUpRight className="read" />
              </div>
              <div className="caption">
                <div className="when">{eventTime(e, lang)}{e.year && !e.approximate && <small> · {t.dayUnknown}</small>}</div>
                <h2>{e.action && e.action !== 'datedEvent' && <>{t[e.action]} · </>}{e.title}</h2>
              </div>
            </button>
          </div>
        })}
        {!cards.length && <div className="empty-band">
          <p>{t.noEvents}{region && missingPlaces > 0 && ' · ' + t.noLocation + ' ' + missingPlaces}</p>
            {!!items.length && <div className="match-nav" data-controls>
              {(filtered || region) && <button className="icon" disabled={!before} aria-label={t.previousEvent}
                title={before?.item.title} onClick={() => before && goToMatch(before)}><ChevronLeft /></button>}
              <button className="text-button" onClick={() => goToMatch(nearest(items, f.focus))}><LocateFixed /> {t.nearest}</button>
              {(filtered || region) && <button className="icon" disabled={!after} aria-label={t.nextEvent}
                title={after?.item.title} onClick={() => after && goToMatch(after)}><ChevronRight /></button>}
            </div>}
            {region && <button className="text-button" onClick={clearArea}>{t.clearArea}</button>}
            {filtered && <button className="text-button" onClick={clear}>{t.clearFilters}</button>}
        </div>}
      </div>
    </section>
    <Overview periods={period.humanity ? periods : charts[lang].overview} period={period} visit={visit} target={target} windowChange={windowChange} items={items} focus={focus} select={detail} view={f} domain={domain} change={change}
      onStart={() => change({ focus: domain.min, span: Math.max(f.span, (period.humanity ? 10 : 90) * MA) })}
      onEnd={() => todayCommand({ focus: 0, span: Math.min(f.span, 150) })} />
  </main>
}
