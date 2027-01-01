import { Suspense, useState, useRef, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Check, ChevronRight, Download, Globe2, Minus, X } from 'lucide-react'
import { solarDomain, distance, scaleDistance, hasSatellites, keyFor, type Item } from './catalog'
import { useLocale } from './locale'
import { CardNav, IconButton, colorVar, type CardPages } from './Controls'
import { MA, ORIGIN, chart, type Period } from './data/periods'
import { calendarMode,firstCalendar, DAY_MS, YEAR, eventTime, number, periodDates, years, absoluteTime, focusDate, frame, intersects, ruler, wholeSystem, type Domain, type Frame, type View } from './scale'
import type { HistoryCategory, HistoryEvent } from './data/history'
import { expandTopics, packTopics, parentOf, sections, humanTopic, type Topic } from './topics'
import { Boundary } from './Boundary'
import { Climate } from './Climate'
import { type Band } from './search'
import { OfflinePanel, type useOffline } from './offline'
import { hyg, openNGC } from './data/universe'
import { distanceUnit, unitName, yearView, LY } from './scale'
import { Thumb, Result, useEventOrder } from './Results'

export function Modal({ label, close, children, variant = '', turn }: {
  label: string; close: () => void; children: ReactNode; variant?: string; turn?: (delta: number) => void
}) {
  const { t } = useLocale()
  const ref = useRef<HTMLDialogElement>(null)
  const backdrop = useRef(false)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    const previous = document.activeElement
    node.showModal()
    node.querySelector<HTMLInputElement>('input[type=search]')?.focus()
    return () => {
      node.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true})
    }
  }, [])
  return <dialog className={variant} ref={ref} aria-label={label} onCancel={e => { e.preventDefault(); close() }}
    onKeyDown={e => {
      if (!turn || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.nativeEvent.isComposing ||
        (e.target as Element).closest('input,textarea,select,[contenteditable=true],[role=slider]')) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      turn(e.key === 'ArrowLeft' ? -1 : 1)
    }}
    onTouchStart={e => {
      const finger = e.touches[0]
      swipe.current = turn && finger && e.touches.length === 1 && e.target !== e.currentTarget &&
        !(e.target as Element).closest('input,textarea,select,[contenteditable=true],[role=slider]') ?
        { x: finger.clientX, y: finger.clientY } : null
    }}
    onTouchCancel={() => { swipe.current = null }}
    onTouchEnd={e => {
      const start = swipe.current, finger = e.changedTouches[0]
      swipe.current = null
      if (!turn || !start || !finger || e.touches.length || window.getSelection()?.isCollapsed === false) return
      const dx = start.x - finger.clientX
      if (Math.abs(dx) > Math.max(50, Math.abs(start.y - finger.clientY) * 1.5)) turn(Math.sign(dx))
    }}
    onPointerDown={e=>{backdrop.current=e.target===e.currentTarget}} onClick={e => {
    if (backdrop.current && e.target === e.currentTarget) close()
  }}>
    <div className="inside">
      {variant !== 'map-dialog' && variant !== 'detail-dialog' && <IconButton label={t.close} className="close" action={close}><X /></IconButton>}
      <Boundary close={close}><Suspense fallback={<p className="pad" role="status">{t.loadingCatalog}</p>}>{children}</Suspense></Boundary>
    </div>
  </dialog>
}

export function Filters({ history, options, active, apply, counts, timeline, focus, jump, region, interval, systemCounts }: {
  history: boolean
  timeline?: HistoryEvent[]; focus: number; jump: (event: HistoryEvent, values: string[]) => void; region: string | null; interval: string
  systemCounts?: Record<string, number>
  options: Record<string, { title: string; color: string }>; counts: Record<string, number>; active: string[]; apply: (next: string[], allTime: boolean) => void
}) {
  const { t, lang } = useLocale()
  const global = useMemo(() => {
    if (systemCounts) return systemCounts
    const counts: Record<string, number> = {}
    for (const e of timeline ?? []) {
      const key = history ? e.topic : humanTopic(e)
      counts[key] = (counts[key] ?? 0) + 1
      if (history) counts[e.category] = (counts[e.category] ?? 0) + 1
    }
    return counts
  }, [timeline, history, systemCounts])
  const [values, set] = useState(() => history ? expandTopics(active) : active)
  const [expanded, expand] = useState(() => new Set<string>(history ? active.filter(k => !Object.hasOwn(options, k))
    .map(k => parentOf[k as Topic]) : []))
  const names = Object.keys(options)
  const leaves = history ? expandTopics(names) : names
  const all = values.length === leaves.length
  const sum = (rows: Record<string, number>) => values.reduce((n, k) => n + (rows[k] ?? 0), 0)
  const total = sum(counts)
  const plural = new Intl.PluralRules(lang).select(total)
  const events = history || names.includes('hominins')
  const noun = lang === 'en' ? (events ? 'event' : 'object') + (plural === 'one' ? '' : 's') :
    events ? (plural === 'one' ? 'событие' : plural === 'few' ? 'события' : 'событий') :
      (plural === 'one' ? 'объект' : plural === 'few' ? 'объекта' : 'объектов')
  const alternative = names.find(k => counts[k])
  const coverage = useMemo(() => {
    if (!timeline || values.length !== 1) return
    const rows = timeline.filter(e => (history ? e.topic : humanTopic(e)) === values[0])
    if (!rows.length) return
    const target = rows.reduce((a,b) => Math.abs(b.age+focus)<Math.abs(a.age+focus) ? b : a)
    return {start:rows[0]!,end:rows.at(-1)!,target}
  }, [values, timeline, history, focus])
  const selection = history ? packTopics(values) : values
  function option(id: string, title: string, keys: readonly string[], color: string, parent = false) {
    const checked = keys.every(k => values.includes(k))
    const partial = !checked && keys.some(k => values.includes(k))
    const rest = values.filter(k => !keys.includes(k))
    return <div key={id} className={'filter-row' + (parent ? ' branch' : '')} style={colorVar(color)}>
      {parent && <button className="disclosure" aria-label={t.outline + ' · ' + title} aria-expanded={expanded.has(id)}
        onClick={() => {
          const next = new Set(expanded)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          expand(next)
        }}><ChevronRight /></button>}
      <button className="filter-choice" aria-pressed={partial ? 'mixed' : checked}
        onClick={() => set(checked ? rest : [...rest, ...keys])}>
        <i /><span>{title}</span> <small>{counts[id] ?? 0} / {global[id] ?? 0}</small>
        <span className="check">{checked ? <Check /> : partial && <Minus />}</span>
      </button>
      <button className="only" onClick={() => set([...keys])} aria-label={t.only + ' · ' + title}>{t.only}</button>
    </div>
  }
  return <div className="pad">
    <h2>{t.filters}</h2>
    <div className="filter-interval">
      <strong>{interval}{region && ' · ' + region}</strong>
      <span>{t.window} / {timeline ? t.allTime : t.inSystem}</span>
    </div>
    <div className="check-list">
      <button onClick={() => set(all ? [] : leaves)} aria-pressed={all} className="all">
        {t.all} <span className="check">{all && <Check />}</span>
      </button>
      {names.map(key => {
        const { title, color } = options[key]!
        if (!history) return option(key, title, [key], color)
        const children = sections[key as HistoryCategory]
        return <div key={key}>
          {option(key, title, children, color, true)}
          {expanded.has(key) && <div className="subtopics" role="group" aria-label={title}>
            {children.map(k => option(k, t[k], [k], color))}
          </div>}
        </div>
      })}
    </div>
    {!total && <p>{timeline && sum(global) ? t.outsideInterval : alternative ? t.show + ' · ' + options[alternative]!.title : t.noItems}</p>}
    {!timeline && <p>{t.legend}</p>}
    <div className="panel-actions">
      {coverage && <section className="coverage">
        <strong>{t[values[0] as Topic]}</strong>
        <small>{eventTime(coverage.start,lang)} – {eventTime(coverage.end,lang)}</small>
        <button className="text-button" onClick={() => jump(coverage.target,selection)}>{t.nearest} · {coverage.target.title}</button>
      </section>}
      <button className="text-button" onClick={() => set(leaves)}>{t.reset}</button>
      <button className="primary" onClick={() => apply(selection, false)} disabled={!values.length} aria-description={t.apply}>{t.show} {total} {noun}</button>
      <button className="all-time" onClick={() => apply(selection, true)} disabled={!sum(global)}
        aria-label={timeline ? t.showAllTime : t.fitSelection} aria-description={t.total + ' ' + sum(global)}>
        {timeline ? t.showAllTime : t.fitSelection} · {sum(global)}
      </button>
      {region && <small>{t.fullTimeRegion}</small>}
    </div>
  </div>
}

export function PeriodList({ current, jump, bands, periods }: { current: Period; jump: (p: Band) => void; bands: Band[]; periods: Period[] }) {
  const { lang, t } = useLocale()
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => { requestAnimationFrame(() => active.current?.scrollIntoView({ block: 'center' })) }, [])
  return <div className="pad catalog">
    <h2>{current.humanity ? t.humanPeriods : t.periods}</h2>
    <div className="results">{bands.filter(b => !('era' in b)).map(b => <button className="row" key={b.title} onClick={() => jump(b)}>{b.title}</button>)}{periods.map(p => <button className={'result ' + (p === current ? 'chosen' : '')}
      ref={p === current ? active : null} key={p.title} onClick={() => jump(p)} data-level={p.level}
      aria-current={p === current || undefined}>
      <img className="thumb" alt="" src={'/scenes/' + p.image + '.webp'} />
      <span><b>{p.title}</b><small>{p.level && t[p.level === 'period' ? 'geologicPeriod' : p.level] + ' · '}{periodDates(p, lang)}</small></span>{p === current ? <Check /> : <ChevronRight />}
    </button>)}</div>
  </div>
}

export function PeriodInfo({ period, history, filtered, clock, today, select, page }: {
  period: Period; history: HistoryEvent[]; filtered: HistoryEvent[]; clock: Frame; today: number
  select: (item: Item, order: string[]) => void; page: CardPages
}) {
  const { t, lang } = useLocale()
  const [start, setStart] = useState(0)
  const [mine, setMine] = useState(false)
  const all = useMemo(() => history.filter(e => intersects(e, -period.start, -period.end, true)), [history,period])
  const active = useMemo(() => filtered.filter(e => intersects(e, -period.start, -period.end, true)), [filtered,period])
  const {ordered:items, controls} = useEventOrder(mine ? active : all,today,{...clock,span:period.start-period.end})
  useLayoutEffect(() => setStart(0),[items])
  return <>
    <img className="scene-top" alt="" src={'/scenes/' + period.image + '.webp'} />
    <div className="pad detail">
      <CardNav page={page} previous={t.previousPeriod} next={t.nextPeriod} />
      <div className="section-name">{period.era}</div>
      <h2>{period.title}</h2>
      <div className="detail-time">{periodDates(period, lang)}</div>
      <p>{period.story}</p>
      {!period.humanity && <Climate age={-clock.focus} today={today} />}
      {period.humanity ? <small>{t.humanHelp}</small> : <a href={chart} target="_blank" rel="noreferrer">{t.chart} <ArrowUpRight /></a>}
      <h3>{t.periodEvents} · {items.length}</h3>
      <div className="quick">
        <button aria-pressed={!mine} onClick={() => setMine(false)}>{t.unfiltered} · {all.length}</button>
        <button aria-pressed={mine} onClick={() => setMine(true)}>{t.filteredPeriod} · {active.length}</button>
      </div>
      {controls}
      {!!start && <button className="text-button" onClick={() => setStart(start-50)}>← {t.previousResult} · {start}</button>}
      {items.slice(start,start+50).map(e => <Result key={e.id} item={e} select={item => select(item, items.map(keyFor))} extra={e.age > period.start ? t.earlier : undefined} />)}
      {start+50 < items.length && <button className="text-button more" onClick={e => {
        setStart(start+50)
        e.currentTarget.parentElement?.querySelector('h3')?.scrollIntoView()
      }}>{t.more} · {items.length-start-50}</button>}
    </div>
  </>
}

export function Systems({ select }: { select: (id: string) => void }) {
  const { t, byId, satellites } = useLocale()
  return <div className="pad catalog">
    <h2>{t.system}</h2>
    <div className="results">
      {[...byId.values()].filter(b => hasSatellites.has(b.id)).sort((a, b) => a.au - b.au).map(b =>
        <button className="result" key={b.id} onClick={() => select(b.id)}>
          <Thumb item={b} /><span><b>{b.title}</b><small>{t.systemCount} · {satellites(b.id).length + 1} · {t.includesCenter}<br/>{t.moon} · {satellites(b.id).filter(m => m.kind === 'moon').length} · {t.region} · {satellites(b.id).filter(m => m.kind === 'region').length}</small></span><ChevronRight />
        </button>)}
    </div>
  </div>
}

export function Scales({ estimate, space, view, change, preset, today, parent, periodsMenu, km, span, domain, width }: {
  estimate?: HistoryEvent; space: boolean; view: Frame; change: (v: View, day?: number) => void; preset: (v: View) => void; today: number; parent?: string; periodsMenu: () => void
  km: boolean; span: boolean; domain: Domain; width: number
}) {
  const { t, lang, solarViews, byId } = useLocale()
  const human = !space && domain.min !== -ORIGIN
  const spans: [string, number][] = [
    [human ? t.allHumanity : t.fullHistory, -domain.min], human ? [years(5000, lang), 5000] : [t.mesozoic, 185.902 * MA],
    ...[10 * MA, MA, 100_000, 10_000, 1000, 100, 1].map((span): [string, number] => [years(span, lang), span]),
    [lang === 'ru' ? '7 дней' : '7 days', 7 / YEAR],
  ]
  const [size, setSize] = useState(span)
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
  const ms = absoluteTime(-view.focus,today)
  const [date, setDate] = useState(!space && !estimate && ms >= Date.parse('0001-01-01') ? iso(ms) : '')
  const y = ms >= firstCalendar[human ? 'humanity':'history'] ? new Date(ms).getUTCFullYear() : NaN
  const [year,setYear] = useState(String(estimate?.year ?? (y>0 ? y : y<=0 && !estimate ? 1-y : '')))
  const [bce,setBce] = useState(y<=0)
  const base = space ? distanceUnit(view, km) : 1
  const factor = 1 / base
  const max = space ? Number((domain.max * factor).toPrecision(15)) : -domain.min
  const [offset, setOffset] = useState(String(Number((Math.abs(view.focus) * factor).toPrecision(space ? 15 : 8))))
  const [invalid, setInvalid] = useState(false)
  const unit = space ? unitName(base, lang) : t.yearsAgo
  const label = space ? t.distance + ' · ' + unit : unit
  const fmt = (n: number) => space ? scaleDistance(n, step, km, lang, base) : focusDate(-n, view.span, today, lang, human, calendarMode(view,today,human))
  const { step } = ruler(view, width, today, space ? 1 / factor : undefined, lang, human)
  return <div className="pad scales">
    <h2>{t.scale}</h2>
    <div className="quick">
      <button aria-pressed={!size} onClick={() => setSize(false)}>{t.go}</button>
      <button aria-pressed={size} onClick={() => setSize(true)}>{t.span}</button>
    </div>
    {!size ? <>
      {!space && <>
        <p>{t.toDate}</p>
        {(estimate || -view.focus >= MA) && <small>{estimate && <>{eventTime(estimate,lang)} · {t.calculatedDate} </>}{t.datingLimit}</small>}
        <form onSubmit={e => { e.preventDefault(); change({ focus: (Date.parse(date) - today) / DAY_MS / YEAR, span: 30 / YEAR }, Date.parse(date)) }}>
          <input type="date" aria-label={t.calendarDate} min="0001-01-01" max={iso(today)} value={date} required onChange={e => setDate(e.target.value)} />
          <button className="primary" title={t.toDate}><ArrowRight /></button>
        </form>
        <form className="year-form" onSubmit={e => {
          e.preventDefault()
          const v = yearView(Number(year),bce,today)
          change(v,v.day)
        }}>
          <input type="number" aria-label={t.calendarYear} min={1} max={bce ? human ? 4000 : 2000 : new Date(today).getUTCFullYear()}
            placeholder={t.yearInput} required value={year} onChange={e => setYear(e.target.value)} />
          <select aria-label={t.eraChoice} value={bce?'BCE':'CE'} onChange={e => setBce(e.target.value==='BCE')}>
            <option value="CE">{t.commonEra}</option><option value="BCE">{t.beforeEra}</option>
          </select>
          <button className="primary" aria-label={t.calendarYear}><ArrowRight /></button>
        </form>
      </>}
      <p><label htmlFor="value">{label}</label></p>
      <form noValidate onSubmit={e => {
        e.preventDefault()
        const n = Number(offset)
        if (!offset || !Number.isFinite(n) || n < 0 || n > max) { setInvalid(true); return }
        const focus = space ? n / factor : -n
        change({ focus, span: focus===0 ? view.span : Math.min(view.span, Math.max(Math.abs(focus) * .5, space ? domain.minSpan : 1)) })
      }}>
        <input type="number" step="any" min={0} max={max} required id="value" aria-invalid={invalid} aria-describedby="range"
          value={offset} onChange={e => { setOffset(e.target.value); setInvalid(false) }} />
        <button className="primary" title={t.toValue}><ArrowRight /></button>
      </form>
      <p id="range" role={invalid ? 'alert' : undefined}>{t.range} · 0 – {max.toLocaleString(lang, {maximumSignificantDigits: 15})} {unit}</p>
    </> : <>
      <p>{fmt(view.start)} – {fmt(view.end)}<br/>{t.step} · {space ? base > 1 && step < base ? scaleDistance(step,step,false,lang,LY) : fmt(step) : step < 1 ? number(step * YEAR, 2, lang) + ' ' + t.days : years(step, lang)}</p>
      {estimate && <p>{estimate.title} · {eventTime(estimate,lang)}. {t.datingLimit}
        {estimate.endAge !== undefined && <button className="text-button" onClick={() =>
          change({focus:-(estimate.age+estimate.endAge!)/2,span:(estimate.age-estimate.endAge!)*1.1})}>{t.wholeInterval}</button>}</p>}
      {space ? <>
        {parent && <button className="text-button" onClick={() => change(wholeSystem(domain))}>{t.wholeSystem} · {byId.get(parent)?.title}</button>}
        {solarViews.map(v => {
          const f = frame(v, solarDomain)
          return <button className="row" key={v.title} onClick={() => preset(v)}>
            {v.title}<small>{t.window} · {f.start ? distance(f.start, false, lang) : '0'}–{distance(f.end, false, lang)}</small><ChevronRight />
          </button>
        })}
      </> : <>
        <button className="text-button" onClick={periodsMenu}>{t.toPeriod} <ChevronRight /></button>
        <p>{t.interval}</p>
        <div className="scale-grid">{spans.map(([title, span], i) => <button key={title}
          onClick={() => change({ focus: i === 1 && !human ? -158.951 * MA : view.focus, span })}>{title}</button>)}</div>
      </>}
    </>}
  </div>
}

export function Help({ offline, install }: { offline: ReturnType<typeof useOffline>; install?: () => void }) {
  const { t, lang } = useLocale()
  return <div className="pad help">
    <h2>{t.brand} · {t.help}</h2>
    <p>{t.gestures}</p>
    <div className="keys"><kbd>←</kbd><kbd>→</kbd>{t.move} <kbd>−</kbd><kbd>+</kbd>{t.zoom} <kbd>/</kbd>{t.search}</div>
    <h3>{t.earthHistory}</h3>
    <p>{t.timelineHelp}</p>
    <p><Globe2 /> {t.mapHelp}</p>
    <h3>{t.humanity}</h3>
    <p>{t.humanHelp}</p>
    <h3>{t.distances}</h3>
    <p>{t.solarHelp}</p>
    <p>{t.spaceHelp}</p>
    <p>1 {t.au} = {distance(1, true, lang)}. {t.accuracy}</p>
    <h3>{t.micro}</h3>
    <p>{t.microHelp}</p>
    <h3>{t.credits}</h3>
    <p><a href={hyg} target="_blank" rel="noreferrer">HYG v4.1 · David Nash</a> · <a href={openNGC} target="_blank" rel="noreferrer">OpenNGC · Mattia Verga</a>.
      {' '}{t.spaceData} {t.license} <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</p>
    <p>{t.sources} <a href={chart} target="_blank" rel="noreferrer">{t.ics}</a>.
      {' '}{t.mapCredit} <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>.
      {' '}{t.textures} <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">Solar System Scope</a> {t.license} <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
    <p>{t.attribution} {import.meta.env.PROD && <a href="/licenses.txt" target="_blank" rel="noreferrer">{t.licenses}</a>}</p>
    <h3>{t.app}</h3>
    <OfflinePanel offline={offline} />
    <p>{t.installHelp}</p>
    {install && <button className="primary" onClick={install}><Download /> {t.install} {lang === 'ru' ? '«Шкалу мира»' : t.brand}</button>}
  </div>
}
