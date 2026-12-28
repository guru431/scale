import { useState, useRef, useEffect, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronRight, CircleCheck, Download, Globe2, MapPin, Orbit, Search, X } from 'lucide-react'
import { artwork, catalogs, distance, hasSatellites, keyFor, lightTime, orbit, type Item } from './catalog'
import { useLocale } from './locale'
import { Globe } from './Solar'
import { IconButton, colorVar } from './Controls'
import { MA, ORIGIN, chart, type Period } from './data/periods'
import { AU_KM, DAY_MS, YEAR, eventTime, number, periodDates, years, type View } from './scale'
import type { HistoryEvent } from './data/history'
import { photos } from './data/photos'

export function Modal({ label, close, children, variant = '' }: { label: string; close: () => void; children: ReactNode; variant?: string }) {
  const { t } = useLocale()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    node.querySelector<HTMLInputElement>('input[type=search]')?.focus()
    return () => node.close()
  }, [])
  return <dialog className={variant} ref={ref} aria-label={label} onCancel={close} onClick={e => {
    if (e.target === e.currentTarget) close()
  }}>
    <div className="inside">
      {variant !== 'map-dialog' && <IconButton label={t.close} className="close" action={close}><X /></IconButton>}
      {children}
    </div>
  </dialog>
}

export function Filters({ options, active, apply }: {
  options: Record<string, { title: string; color: string }>; active: string[]; apply: (next: string[]) => void
}) {
  const { t } = useLocale()
  const [values, set] = useState(active)
  const names = Object.keys(options)
  const all = values.length === names.length
  return <div className="pad">
    <h2>{t.filters}</h2>
    <div className="check-list">
      <button onClick={() => set(all ? [] : names)} aria-pressed={all} className="all">
        {t.all} <span className="check">{all && <Check />}</span>
      </button>
      {names.map(key => <button key={key} aria-pressed={values.includes(key)} style={colorVar(options[key].color)}
        onClick={() => set(values.includes(key) ? values.filter(k => k !== key) : [...values, key])}>
        <i />{options[key].title} <span className="check">{values.includes(key) && <Check />}</span>
      </button>)}
    </div>
    <div className="panel-actions">
      <button className="text-button" onClick={() => set(names)}>{t.reset}</button>
      <button className="primary" onClick={() => apply(values)} disabled={!values.length}>{t.apply}</button>
    </div>
  </div>
}

function Thumb({ item }: { item: Item }) {
  return 'kind' in item ? <span className="thumb body-thumb"><Globe body={item} /></span> :
    <img className="thumb" src={'/events/' + item.image + '.webp'} loading="lazy" alt="" />
}

export function Result({ item, select }: { item: Item; select: (item: Item) => void }) {
  const { lang, kinds, byId } = useLocale()
  const caption = 'age' in item ? eventTime(item, lang) : (item.parent ? byId.get(item.parent)?.title : kinds[item.kind].title) + ' · ' + orbit(item, lang)
  return <button className="result" onClick={() => select(item)}>
    <Thumb item={item} /><span><b>{item.title}</b><small>{caption}</small></span><ChevronRight />
  </button>
}

const simplify = (s: string) => s.toLowerCase().replaceAll('ё', 'е')
  .normalize('NFD').replace(/([a-z])\p{M}+/gu, '$1').normalize('NFC').replace(/[ʻ‘’']/g, '').trim()

export function Results({ items, select, title, mode, jump }: {
  items: Item[]; select: (item: Item) => void; title: string; mode: 'search' | 'list' | 'saved'; jump: (period: Period) => void
}) {
  const { lang, t, categories, kinds, periods } = useLocale()
  const other = catalogs[lang === 'ru' ? 'en' : 'ru']
  const terms = lang === 'ru' ? ['Пангея', 'Человек', 'Земля', 'Юпитер', 'Оорта'] : ['Pangaea', 'Human', 'Earth', 'Jupiter', 'Oort']
  const [value, set] = useState('')
  const [count, setCount] = useState(50)
  const query = simplify(value)
  const score = (item: Item) => {
    const name = simplify(item.title)
    const alternate = 'age' in item ? other.eventById.get(item.id)! : other.byId.get(item.id)!
    const alias = simplify(alternate.title)
    if (name === query || alias === query) return -1
    if (name.startsWith(query) || alias.startsWith(query)) return 0
    if (name.includes(query) || alias.includes(query)) return 1
    if (simplify(item.id + ' ' + ('age' in item ? [item.location, item.date, item.year, categories[item.category].title].join(' ') : kinds[item.kind].title)).includes(query)) return 2
    return simplify(item.description).includes(query) ? 3 : 4
  }
  const matches = query ? items.map(item => ({ item, n: score(item) })).filter(row => row.n < 4)
    .sort((a, b) => a.n - b.n).map(row => row.item) : items
  const suggestions = mode === 'search' && query ? periods.filter((p, i) =>
    simplify([p.title, p.era, other.periods[i].title, other.periods[i].era].join(' ')).includes(query)) : []
  return <div className="pad catalog">
    <h2>{title}</h2>
    {(mode === 'search' || items.length > 10) && <label className="search-field">
      <Search /><input type="search" placeholder={mode === 'search' ? t.find : t.findInList} value={value}
        onChange={e => { set(e.target.value); setCount(50) }} onKeyDown={e => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          // Otherwise Enter can also activate the next dialog’s focused close button.
          e.preventDefault()
          if (matches.length) select(matches[0])
          else if (suggestions.length) jump(suggestions[0])
        }} />
    </label>}
    {mode === 'search' && !query && <div className="quick">
      {terms.map(term => <button key={term} onClick={() => set(term)}>{term}</button>)}
    </div>}
    <div className="results">
      {suggestions.map(p => <button className="result" key={p.title} onClick={() => jump(p)}>
        <img className="thumb" src={'/scenes/' + p.image + '.webp'} alt="" />
        <span><b>{p.title}</b><small>{periodDates(p, lang)}</small></span><ChevronRight />
      </button>)}
      {matches.slice(0, count).map(item => <Result key={keyFor(item)} item={item} select={select} />)}
      {matches.length > count && <button className="text-button more" onClick={() => setCount(count + 50)}>{t.more} · {matches.length - count}</button>}
      {!matches.length && !suggestions.length && <div className="nothing">{mode === 'saved' && !items.length
        ? <><Bookmark /><p>{t.noBookmarks}</p></>
        : query ? t.noResults : t.noItems}</div>}
    </div>
  </div>
}

export function PeriodList({ current, jump }: { current: Period; jump: (p: Period) => void }) {
  const { lang, t, periods } = useLocale()
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => { requestAnimationFrame(() => active.current?.scrollIntoView({ block: 'center' })) }, [])
  return <div className="pad catalog">
    <h2>{t.periods}</h2>
    <div className="results">{periods.map(p => <button className={'result ' + (p === current ? 'chosen' : '')}
      ref={p === current ? active : null} key={p.title} onClick={() => jump(p)}>
      <img className="thumb" alt="" src={'/scenes/' + p.image + '.webp'} />
      <span><b>{p.title}</b><small>{periodDates(p, lang)}</small></span>{p === current ? <Check /> : <ChevronRight />}
    </button>)}</div>
  </div>
}

export function PeriodInfo({ period, history, select }: { period: Period; history: HistoryEvent[]; select: (item: Item) => void }) {
  const { t, lang } = useLocale()
  const items = history.filter(e => e.age <= period.start && (period.end === 0 || e.age > period.end))
  return <>
    <img className="scene-top" alt="" src={'/scenes/' + period.image + '.webp'} />
    <div className="pad detail">
      <div className="section-name">{period.era}</div>
      <h2>{period.title}</h2>
      <div className="detail-time">{periodDates(period, lang)}</div>
      <p>{period.story}</p>
      <a href={chart} target="_blank" rel="noreferrer">{t.chart} <ArrowUpRight /></a>
      <h3>{t.periodEvents} · {items.length}</h3>
      {items.map(e => <Result key={e.id} item={e} select={select} />)}
    </div>
  </>
}

export function Info({ item: it, connections, locate, bookmark, saved, system }: {
  item: Item; connections: Item[]; locate: (item: Item) => void; bookmark: () => void; saved: boolean; system: (id: string) => void
}) {
  const { lang, t, categories, kinds, byId } = useLocale()
  const event = 'age' in it
  const theme = event ? categories[it.category] : kinds[it.kind]
  const parent = !event && it.parent ? byId.get(it.parent) : undefined
  const photo = event ? undefined : photos[it.id]
  const scene = event ? '/events/' + it.image + '.webp' : !photo && artwork(it)
  return <>
    <div className={'detail-art ' + (event ? '' : 'cosmos')}>
      {scene ? <img src={scene} alt="" /> :
        photo ? <img className="nasa" alt={it.title} src={'/photos/' + it.id + '.webp'} /> : !event && <Globe body={it} />}
      <IconButton label={saved ? t.removeBookmark : t.addBookmark} action={bookmark} active={saved} className="save">
        <Bookmark fill={saved ? 'currentColor' : 'none'} />
      </IconButton>
    </div>
    <div className="pad detail" style={colorVar(theme.color)}>
      <div className="section-name">{theme.title}</div>
      <h2>{it.title}</h2>
      <div className="detail-time">{event ? eventTime(it, lang) : (parent ? parent.title + ' · ' : '') + orbit(it, lang)}</div>
      {event && it.location && <div className="place"><MapPin />{it.location}</div>}
      <p>{it.description}</p>
      {!event && <dl className="facts">
        {it.au > 0 && <><dt>{parent ? t.center : t.fromSun}</dt>
          <dd>{parent ? parent.title : distance(it.au, true, lang) + (it.toAu ? ' – ' + distance(it.toAu, true, lang) : '')}</dd></>}
        {it.radiusKm !== undefined && <><dt>{t.radius}</dt><dd>{number(it.radiusKm, 4, lang)} {t.km}</dd></>}
        {it.periodDays !== undefined && <><dt>{t.orbitalPeriod}</dt><dd>{number(Math.abs(it.periodDays), 5, lang)} {t.days}</dd></>}
        {it.au > 0 && <><dt>{t.lightTravel}</dt><dd>{lightTime(it.au, lang)}{it.toAu ? ' – ' + lightTime(it.toAu, lang) : ''}</dd></>}
      </dl>}
      <div className="source-row">
        <a href={it.source} target="_blank" rel="noreferrer">{t.source} <ArrowUpRight /></a>
        {photo ? <a className="credit" href={'https://images.nasa.gov/details/' + photo[0]} target="_blank" rel="noreferrer">{t.photo} · {photo[1]} <ArrowUpRight /></a> :
          <span>{scene ? t.illustration : t.schematic}</span>}
      </div>
      <div className="panel-actions">
        {!event && hasSatellites.has(it.id) && <button className="text-button" onClick={() => system(it.id)}><Orbit />{t.openSystem}</button>}
        <button className="primary" onClick={() => locate(it)}>{event ? t.onTimeline : t.onScale} <ArrowRight /></button>
      </div>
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
          <Thumb item={b} /><span><b>{b.title}</b><small>{t.systemCount} · {satellites(b.id).length}</small></span><ChevronRight />
        </button>)}
    </div>
  </div>
}

export function Scales({ space, view, change, preset, today, parent, periodsMenu }: {
  space: boolean; view: View; change: (v: View) => void; preset: (v: View) => void; today: number; parent?: string; periodsMenu: () => void
}) {
  const { t, lang, solarViews, byId } = useLocale()
  const spans: [string, number][] = [
    [t.fullHistory, ORIGIN], [t.mesozoic, 185.902 * MA],
    ...[10 * MA, MA, 100_000, 10_000, 1000, 100, 1].map((span): [string, number] => [years(span, lang), span]),
    [lang === 'ru' ? '7 дней' : '7 days', 7 / YEAR],
  ]
  const [date, setDate] = useState('')
  const [offset, setOffset] = useState('')
  return <div className="pad scales">
    <h2>{t.scale}</h2>
    {space ? <>
      {parent && <button className="text-button" onClick={() => change({ focus: 0, span: 300_000 })}>{t.wholeSystem} · {byId.get(parent)?.title}</button>}
      {solarViews.map(v => <button className="row" key={v.title} onClick={() => preset(v)}>
        {v.title}<small>{distance(v.span, false, lang)}</small><ChevronRight />
      </button>)}
    </> : <>
      <button className="text-button" onClick={periodsMenu}>{t.toPeriod} <ChevronRight /></button>
      <p>{t.interval}</p>
      <div className="scale-grid">{spans.map(([title, span], i) => <button key={title} onClick={() => {
        const focus = i === 0 ? -ORIGIN / 2 : i === 1 ? -158.951 * MA : span <= MA && view.focus < -MA ? -span / 2 : view.focus
        change({ focus, span })
      }}>{title}</button>)}</div>
      <p>{t.toDate}</p>
      <form onSubmit={e => { e.preventDefault(); change({ focus: (Date.parse(date) - today) / DAY_MS / YEAR, span: 30 / YEAR }) }}>
        <input type="date" aria-label={t.calendarDate} min="0001-01-01" max={new Date(today).toISOString().slice(0, 10)} value={date} required onChange={e => setDate(e.target.value)} />
        <button className="primary" title={t.toDate}><ArrowRight /></button>
      </form>
    </>}
    <p>{space ? (parent ? t.fromCenter : t.fromSun + ', ' + t.au) : t.yearsAgo}</p>
    <form onSubmit={e => {
      e.preventDefault()
      const focus = space ? Number(offset) / (parent ? AU_KM : 1) : -Number(offset)
      change({ focus, span: Math.min(view.span, Math.max(Math.abs(focus) * .5, space ? 0.000001 : 1)) })
    }}>
      <input type="number" step="any" min={0} max={space ? parent ? undefined : 300000 : ORIGIN} required
        aria-label={space ? t.distance : t.yearsAgo} value={offset} onChange={e => setOffset(e.target.value)} />
      <button className="primary" title={t.toValue}><ArrowRight /></button>
    </form>
  </div>
}

export function Help({ offline, install }: { offline: boolean; install?: () => void }) {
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
    {offline && <div className="offline"><CircleCheck /> {t.offline}</div>}
    <p>{t.installHelp}</p>
    {install && <button className="primary" onClick={install}><Download /> {t.install} {lang === 'ru' ? '«Шкалу мира»' : t.brand}</button>}
  </div>
}
