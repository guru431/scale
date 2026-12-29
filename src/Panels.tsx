import { useState, useRef, useEffect, useLayoutEffect, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronRight, Download, Globe2, MapPin, Orbit, Search, X } from 'lucide-react'
import { measure, orbitRange, solarDomain, distance, hasSatellites, keyFor, lightTime, orbit, type Item } from './catalog'
import { useLocale } from './locale'
import { Globe } from './Solar'
import { IconButton, colorVar } from './Controls'
import { MA, ORIGIN, chart, periodFor, type Period } from './data/periods'
import { AU_KM, DAY_MS, YEAR, eventTime, number, periodDates, years, absoluteTime, calendarMode, focusDate, frame, intersects, ruler, wholeSystem, type Domain, type Frame, type View } from './scale'
import type { HistoryEvent } from './data/history'
import { search, type Hit, type Band } from './search'
import { Artwork, EventImage, ThumbnailLabel } from './Artwork'
import { OfflinePanel, type useOffline } from './offline'
import { photos } from './data/photos'

export function Modal({ label, close, children, variant = '' }: { label: string; close: () => void; children: ReactNode; variant?: string }) {
  const { t } = useLocale()
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    node.querySelector<HTMLInputElement>('input[type=search]')?.focus()
    return () => node.close()
  }, [])
  return <dialog className={variant} ref={ref} aria-label={label} onCancel={e => { e.preventDefault(); close() }} onClick={e => {
    if (e.target === e.currentTarget) close()
  }}>
    <div className="inside">
      {variant !== 'map-dialog' && variant !== 'detail-dialog' && <IconButton label={t.close} className="close" action={close}><X /></IconButton>}
      {children}
    </div>
  </dialog>
}

export function Filters({ options, active, apply, counts }: {
  options: Record<string, { title: string; color: string }>; counts: Record<string, number>; active: string[]; apply: (next: string[]) => void
}) {
  const { t, lang } = useLocale()
  const [values, set] = useState(active)
  const names = Object.keys(options)
  const all = values.length === names.length
  const total = values.reduce((n, k) => n + (counts[k] ?? 0), 0)
  const plural = new Intl.PluralRules(lang).select(total)
  const noun = lang === 'en' ? (names.includes('earth') ? 'event' : 'object') + (plural === 'one' ? '' : 's') :
    names.includes('earth') ? (plural === 'one' ? 'событие' : plural === 'few' ? 'события' : 'событий') :
      (plural === 'one' ? 'объект' : plural === 'few' ? 'объекта' : 'объектов')
  const alternative = names.find(k => counts[k] && !values.includes(k))
  return <div className="pad">
    <h2>{t.filters}</h2>
    <div className="check-list">
      <button onClick={() => set(all ? [] : names)} aria-pressed={all} className="all">
        {t.all} <span className="check">{all && <Check />}</span>
      </button>
      {names.map(key => <div key={key} className="filter-row"><button aria-label={options[key].title} aria-pressed={values.includes(key)} style={colorVar(options[key].color)}
        onClick={() => set(values.includes(key) ? values.filter(k => k !== key) : [...values, key])}>
        <i /><span>{options[key].title}</span> <small>{counts[key] ?? 0}</small> <span className="check">{values.includes(key) && <Check />}</span>
      </button><button className="only" onClick={() => set([key])} aria-label={t.only + ' · ' + options[key].title}>{t.only}</button></div>)}
    </div>
    {!total && <p>{alternative ? t.show + ' · ' + options[alternative].title : t.noItems}</p>}
    <p>{t.legend}</p>
    <div className="panel-actions">
      <button className="text-button" onClick={() => set(names)}>{t.reset}</button>
      <button className="primary" onClick={() => apply(values)} disabled={!values.length} aria-label={t.apply} aria-description={total + ' ' + noun}>{t.show} {total} {noun}</button>
    </div>
  </div>
}

function Thumb({ item }: { item: Item }) {
  return <span className="thumb body-thumb">{'kind' in item ? <Globe body={item} /> : <EventImage event={item} />}<ThumbnailLabel item={item}/></span>
}

type Context = { parent?: string; km: boolean }

export function Result({ item, select, context, extra }: {
  item: Item; select: (item: Item) => void; context?: Context; extra?: string
}) {
  const { lang, t, categories, kinds, byId } = useLocale()
  const caption = 'age' in item ? eventTime(item, lang) + ' · ' + categories[item.category].title :
    context?.parent === item.id ? distance(0, context.km, lang) + ' · ' + t.reference :
      [item.parent ? byId.get(item.parent)?.title : kinds[item.kind].title, orbit(item, lang, context?.km),
        item.kind === 'moon' && t[measure(item)]].filter(Boolean).join(' · ')
  return <button className="result" onClick={() => select(item)}>
    <Thumb item={item} /><span><b>{item.title}</b><small>{caption}</small>{extra && <small>{extra}</small>}</span><ChevronRight />
  </button>
}

export function Results({ items, select, title, mode, jump, context, system, current, shown, children, tour, filter }: {
  items: Item[]; select: (item: Item) => void; title: string; mode: 'search' | 'list' | 'saved'; jump: (period: Band) => void
  context?: Context; system?: Item[]; current: Item[]; shown?: number; children?: ReactNode; tour: (index: number) => void
  filter: (key?: string) => void
}) {
  const { lang, t, kinds, categories } = useLocale()
  const terms = lang === 'ru' ? ['Пангея', 'Человек', 'Земля', 'Юпитер', 'Оорта'] : ['Pangaea', 'Human', 'Earth', 'Jupiter', 'Oort']
  const [value, set] = useState('')
  const [scope, setScope] = useState('everywhere')
  const [count, setCount] = useState(50)
  const rows = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    rows.current!.scrollTop = 0
    setCount(50)
  }, [value, scope])
  const source = scope === 'window' ? current : scope === 'inSystem' ? system! :
    scope === 'everywhere' ? items : items.filter(item => ('age' in item ? 'history' : 'distances') === scope)
  const found = search(source, value, lang, mode === 'search' && ['history', 'everywhere'].includes(scope))
  const choose = (hit: Hit) => hit.item ? select(hit.item) : jump(hit.band!)
  const groups = new Set<string>(source.map(i => 'age' in i ? i.category : i.kind))
  const themes = Object.entries({...kinds, ...categories}).filter(([key]) => groups.has(key))
  return <div className="pad catalog">
    <h2>{title}</h2>
    {children}
    {(mode === 'search' || items.length > 10 || system || value) && <label className="search-field">
      <Search /><input type="search" aria-label={mode === 'search' ? t.search + ' · ' + t.brand : t.findInList + ' · ' + title}
        placeholder={mode === 'search' ? t.find : t.findInList} value={value}
        onChange={e => set(e.target.value)} onKeyDown={e => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          e.preventDefault()
          if (found[0]) choose(found[0])
        }} />
    </label>}
    {(mode === 'search' || system) && <div className="quick" role="group" aria-label={t.scope}>
      {(system ? ['window', 'inSystem'] as const : ['everywhere', 'history', 'distances', 'window'] as const).map(s =>
        <button key={s} aria-pressed={scope === s || !!system && scope === 'everywhere' && s === 'window'}
          onClick={() => setScope(s)}>{t[s]}{system && ' · ' + (s === 'window' ? current : system).length}</button>)}
    </div>}
    {mode === 'search' && !value && <div className="quick">
      {terms.map(term => <button key={term} onClick={() => set(term)}>{term}</button>)}
    </div>}
    {mode === 'list' && <details className="legend">
      <summary>{shown != null && !value && scope !== 'inSystem' ? t.showing + ' ' + shown + ' ' + t.of : t.total} {found.length}</summary>
      <p>{t.legend}</p>
      <div className="quick">{themes.map(([k, theme]) => <button key={k} style={{color: theme.color}} onClick={() => filter(k)}>{t.only} · {theme.title}</button>)}
        <button onClick={() => filter()}>{t.clearFilters}</button></div>
    </details>}
    <div className="results" ref={rows}>
      {mode === 'search' && !value && scope === 'everywhere' && <div className="tours">
        <strong>{t.routes}</strong>
        <button onClick={() => tour(0)}>{lang === 'ru' ? 'Галилей → луны Юпитера → JUICE' : 'Galileo → Jupiter’s moons → JUICE'}</button>
        <button onClick={() => tour(1)}>{lang === 'ru' ? '«Вояджер-1» → гелиопауза → аппарат' : 'Voyager 1 → heliopause → spacecraft'}</button>
      </div>}
      {found.slice(0, count).map(hit => hit.item ?
        <Result key={hit.key} item={hit.item} select={select} context={context} extra={hit.extra} /> :
        <button className="result" key={hit.key} onClick={() => choose(hit)}>
          <img className="thumb" src={'/scenes/' + periodFor(hit.band!.start).image + '.webp'} alt="" />
          <span><b>{hit.title}</b><small>{hit.extra}</small></span><ChevronRight />
        </button>)}
      {found.length > count && <button className="text-button more" onClick={() => setCount(count + 50)}>{t.more} · {found.length - count}</button>}
      {!found.length && <div className="nothing">{mode === 'saved' && !items.length
        ? <><Bookmark /><p>{t.noBookmarks}</p></>
        : value ? t.noResults : t.noItems}</div>}
    </div>
  </div>
}

export function PeriodList({ current, jump, bands }: { current: Period; jump: (p: Band) => void; bands: Band[] }) {
  const { lang, t, periods } = useLocale()
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => { requestAnimationFrame(() => active.current?.scrollIntoView({ block: 'center' })) }, [])
  return <div className="pad catalog">
    <h2>{t.periods}</h2>
    <div className="results">{bands.filter(b => !('era' in b)).map(b => <button className="row" key={b.title} onClick={() => jump(b)}>{b.title}</button>)}{periods.map(p => <button className={'result ' + (p === current ? 'chosen' : '')}
      ref={p === current ? active : null} key={p.title} onClick={() => jump(p)}>
      <img className="thumb" alt="" src={'/scenes/' + p.image + '.webp'} />
      <span><b>{p.title}</b><small>{periodDates(p, lang)}</small></span>{p === current ? <Check /> : <ChevronRight />}
    </button>)}</div>
  </div>
}

export function PeriodInfo({ period, history, select }: { period: Period; history: HistoryEvent[]; select: (item: Item) => void }) {
  const { t, lang } = useLocale()
  const items = history.filter(e => intersects(e, -period.start, -period.end, true))
  return <>
    <img className="scene-top" alt="" src={'/scenes/' + period.image + '.webp'} />
    <div className="pad detail">
      <div className="section-name">{period.era}</div>
      <h2>{period.title}</h2>
      <div className="detail-time">{periodDates(period, lang)}</div>
      <p>{period.story}</p>
      <a href={chart} target="_blank" rel="noreferrer">{t.chart} <ArrowUpRight /></a>
      <h3>{t.periodEvents} · {items.length}</h3>
      {items.map(e => <Result key={e.id} item={e} select={select} extra={e.age > period.start ? t.earlier : undefined} />)}
    </div>
  </>
}

function Comparison({ a, b }: { a: Item; b: Item }) {
  const { t, lang, byId } = useLocale()
  let text = t.incomparable
  if ('age' in a && 'age' in b) {
    const gap = Math.max(a.endAge ?? a.age, b.endAge ?? b.age) - Math.min(a.age, b.age)
    text = gap <= 0 ? t.intersection : t.gap + ' · ' + (gap < 1 ? number(gap * YEAR, 0, lang) + ' ' + t.days : years(gap, lang))
  } else if ('kind' in a && 'kind' in b && measure(a) === measure(b) && a.parent === b.parent &&
    ['axis', 'barycenter'].includes(measure(a))) {
    text = t.difference + ' · ' + distance(Math.abs(a.au - b.au), true, lang) + ' · ' +
      t.ratio + ' × ' + number(Math.max(a.au, b.au) / Math.min(a.au, b.au), 4, lang) + '. ' + t.orbitCaution
  }
  return <section className="comparison">
    {[a, b].map(item => <p key={keyFor(item)}>{item.title} · {'age' in item ? eventTime(item, lang) :
      [byId.get(item.parent ?? 'sun')!.title, t[measure(item)], orbit(item, lang)].join(' · ')}</p>)}
    <strong>{text}</strong>
  </section>
}

export function Info({ item: it, connections, locate, bookmark, saved, system, back, close, place, compare, first, link, collection, spread, toggle }: {
  item: Item; connections: Item[]; locate: (item: Item) => void; bookmark: () => void; saved: boolean; system: (id: string) => void
  back?: () => void; close: () => void; place: () => void; compare: () => void; first?: Item; link: string; collection: string
  spread: boolean; toggle: () => void
}) {
  const { lang, t, categories, kinds, byId, periods } = useLocale()
  const [large, enlarge] = useState(false)
  const [copy, setCopy] = useState('')
  const event = 'age' in it
  const theme = event ? categories[it.category] : kinds[it.kind]
  const parent = !event && it.parent ? byId.get(it.parent) : undefined
  const photo = event ? undefined : photos[it.id]
  const boundary = event ? periods.find(p => p.end === it.age && p.end) : undefined
  const range = !event && orbitRange(it)
  return <>
    <div className="detail-bar">
      {back && <button className="text-button" aria-label={t.backResults} onClick={back}>← {t.backResults}</button>}
      <small>{collection}</small>
      <IconButton label={saved ? t.removeBookmark : t.addBookmark} action={bookmark} active={saved} className="save">
        <Bookmark fill={saved ? 'currentColor' : 'none'} />
      </IconButton>
      <IconButton label={t.close} className="close" action={close}><X /></IconButton>
    </div>
    <Artwork item={it} large={large} enlarge={() => enlarge(!large)} />
    <div className="pad detail" style={colorVar(theme.color)}>
      <div className="section-name">◆ {theme.title}</div>
      <h2>{it.title}</h2>
      <div className="detail-time">{event ? eventTime(it, lang) : (parent ? parent.title + ' · ' : '') + orbit(it, lang)}</div>
      {event ? <small>{it.approximate ? t.approxYear : it.month ? t.uncertainMonth : it.year ? t.uncertainYear : it.endAge !== undefined ? t.duration : it.date || it.age === 0 ? t.exactDate : t.estimate}</small> :
        <small>{t[measure(it)]}</small>}
      {event && boundary && <p>{t.boundary} · {boundary.short} / {periodFor(it.age, lang).short}</p>}
      {event && it.location && <button className="place" onClick={place}><MapPin />{it.location} · {t.place}</button>}
      {first && keyFor(first) !== keyFor(it) && <Comparison a={first} b={it} />}
      <p>{it.description}</p>
      {!event && <dl className="facts">
        {it.au > 0 && <><dt>{parent ? t.center : t.fromSun}</dt>
          <dd>{parent ? parent.title : distance(it.au, true, lang) + (it.toAu ? ' – ' + distance(it.toAu, true, lang) : '')}</dd></>}
        {it.radiusKm !== undefined && <><dt>{t.radius}</dt><dd>{number(it.radiusKm, 4, lang)} {t.km}</dd></>}
        {it.periodDays !== undefined && <><dt>{t.orbitalPeriod}</dt><dd>{number(Math.abs(it.periodDays), 5, lang)} {t.days}
          {['io', 'europa', 'ganymede', 'callisto'].includes(it.id) && <><br/><a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html" target="_blank" rel="noreferrer">{t.periodSource} · NASA</a></>}</dd></>}
        {it.discoveryYear && <><dt>{t.discovered}</dt><dd><a href="https://ssd.jpl.nasa.gov/sats/discovery.html" target="_blank" rel="noreferrer">{it.discoveryYear} · JPL</a></dd></>}
        {it.au > 0 && <><dt>{t.lightTravel}</dt><dd>{it.id === 'mk2' && '≥ '}{lightTime(it.au, lang)}{it.toAu ? ' – ' + lightTime(it.toAu, lang) : ''}</dd></>}
      </dl>}
      {!event && range && <>
        <button className="text-button" aria-pressed={spread} onClick={toggle}>{t.spread} · {spread ? '✓' : '+'}</button>
        {spread && <div className="range-note">
          <p>a × (1 ± e) · e = {number(it.eccentricity!, 6, lang)}</p>
          <div className="orbit-line"><i /></div>
          {distance(range[0], true, lang)} – {distance(range[1], true, lang)}
        </div>}
      </>}
      <div className="source-row">
        <a href={it.source} target="_blank" rel="noreferrer">{range ? t.orbitSource : t.source} <ArrowUpRight /></a>
        {photo && <a className="credit" href={'https://images.nasa.gov/details/' + photo[0]} target="_blank" rel="noreferrer">{t.photo} · {photo[1]} <ArrowUpRight /></a>}
      </div>
      <div className="panel-actions">
        {!event && hasSatellites.has(it.id) && <button className="text-button" onClick={() => system(it.id)}><Orbit />{t.openSystem}</button>}
        <button className="primary" onClick={() => locate(it)}>{event ? t.onTimeline : t.onScale} <ArrowRight /></button>
      </div>
      <div className="panel-actions">
        <button className="text-button" onClick={compare}>{t.compare}</button>
        <button className="text-button" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setCopy(t.copied) } catch { setCopy(link) }
        }}>{t.copy}</button>
      </div>
      {copy && <p className="copy" role="status">{copy}</p>}
      {connections.length > 0 && <>
        <h3>{event ? t.inSpace : t.inHistory}</h3>
        {connections.map(item => <Result key={item.id} item={item} select={locate} />)}
      </>}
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

export function Scales({ space, view, change, preset, today, parent, periodsMenu, km, span, domain, width }: {
  space: boolean; view: Frame; change: (v: View, day?: number) => void; preset: (v: View) => void; today: number; parent?: string; periodsMenu: () => void
  km: boolean; span: boolean; domain: Domain; width: number
}) {
  const { t, lang, solarViews, byId } = useLocale()
  const spans: [string, number][] = [
    [t.fullHistory, ORIGIN], [t.mesozoic, 185.902 * MA],
    ...[10 * MA, MA, 100_000, 10_000, 1000, 100, 1].map((span): [string, number] => [years(span, lang), span]),
    [lang === 'ru' ? '7 дней' : '7 days', 7 / YEAR],
  ]
  const [size, setSize] = useState(span)
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
  const [date, setDate] = useState(!space && calendarMode({ ...view, span: 1 }, today) ? iso(absoluteTime(-view.focus, today)) : '')
  const factor = space && km ? AU_KM : 1
  const max = space ? Number((domain.max * factor).toPrecision(15)) : ORIGIN
  const [offset, setOffset] = useState(String(Number((Math.abs(view.focus) * factor).toPrecision(15))))
  const [invalid, setInvalid] = useState(false)
  const unit = space ? (km ? t.km : t.au) : t.yearsAgo
  const label = space ? t.distance + ' · ' + unit : unit
  const fmt = (n: number) => space ? distance(n, km, lang) : focusDate(-n, view.span, today, lang)
  const { step } = ruler(view, width, today, space ? 1 / factor : undefined, lang)
  return <div className="pad scales">
    <h2>{t.scale}</h2>
    <div className="quick">
      <button aria-pressed={!size} onClick={() => setSize(false)}>{t.go}</button>
      <button aria-pressed={size} onClick={() => setSize(true)}>{t.span}</button>
    </div>
    {!size ? <>
      {!space && <>
        <p>{t.toDate}</p>
        <form onSubmit={e => { e.preventDefault(); change({ focus: (Date.parse(date) - today) / DAY_MS / YEAR, span: 30 / YEAR }, Date.parse(date)) }}>
          <input type="date" aria-label={t.calendarDate} min="0001-01-01" max={iso(today)} value={date} required onChange={e => setDate(e.target.value)} />
          <button className="primary" title={t.toDate}><ArrowRight /></button>
        </form>
      </>}
      <p><label htmlFor="value">{label}</label></p>
      <form noValidate onSubmit={e => {
        e.preventDefault()
        const n = Number(offset)
        if (!offset || !Number.isFinite(n) || n < 0 || n > max) { setInvalid(true); return }
        const focus = space ? n / factor : -n
        change({ focus, span: Math.min(view.span, Math.max(Math.abs(focus) * .5, space ? domain.minSpan : 1)) })
      }}>
        <input type="number" step="any" min={0} max={max} required id="value" aria-invalid={invalid} aria-describedby="range"
          value={offset} onChange={e => { setOffset(e.target.value); setInvalid(false) }} />
        <button className="primary" title={t.toValue}><ArrowRight /></button>
      </form>
      <p id="range" role={invalid ? 'alert' : undefined}>{t.range} · 0 – {max.toLocaleString(lang, {maximumSignificantDigits: 15})} {unit}</p>
    </> : <>
      <p>{fmt(view.start)} – {fmt(view.end)}<br/>{t.step} · {space ? distance(step, km, lang) : step < 1 ? number(step * YEAR, 2, lang) + ' ' + t.days : years(step, lang)}</p>
      {space ? <>
        {parent && <button className="text-button" onClick={() => change(wholeSystem(domain))}>{t.wholeSystem} · {byId.get(parent)?.title}</button>}
        {solarViews.map(v => {
          const f = frame(v, solarDomain)
          return <button className="row" key={v.title} onClick={() => preset(v)}>
            {v.title}<small>{t.window} · {number(f.start, 3, lang)}–{distance(f.end, false, lang)}</small><ChevronRight />
          </button>
        })}
      </> : <>
        <button className="text-button" onClick={periodsMenu}>{t.toPeriod} <ChevronRight /></button>
        <p>{t.interval}</p>
        <div className="scale-grid">{spans.map(([title, span], i) => <button key={title}
          onClick={() => change({ focus: i === 1 ? -158.951 * MA : view.focus, span })}>{title}</button>)}</div>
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
    <h3>{t.distances}</h3>
    <p>{t.solarHelp}</p>
    <p>1 {t.au} = {distance(1, true, lang)}. {t.accuracy}</p>
    <h3>{t.credits}</h3>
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
