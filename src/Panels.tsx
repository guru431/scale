import { useState, useRef, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronRight, Download, Globe2, MapPin, Minus, Orbit, Search, X } from 'lucide-react'
import { probeEpoch } from './data/solar'
import { modelFor, type Model } from './space/scene'
import { measurable, separation } from './space/stellar'
import { eventYear, reignStart, reignEnd } from './data/reigns'
import type { Study } from './App'
import { catalogReady, readingConnections, measure, orbitRange, solarDomain, distance, scaleDistance, hasSatellites, keyFor, lightTime, orbit, type Item, type Timeline } from './catalog'
import { useLocale } from './locale'
import { Globe } from './Solar'
import { IconButton, colorVar } from './Controls'
import { MA, ORIGIN, chart, periodFor, type Period } from './data/periods'
import { DAY_MS, YEAR, eventTime, number, periodDates, years, absoluteTime, focusDate, frame, intersects, ruler, wholeSystem, type Domain, type Frame, type View } from './scale'
import type { HistoryCategory, HistoryEvent } from './data/history'
import { expandTopics, packTopics, parentOf, sections, humanTopic, inHumanity, type Topic } from './topics'
import type { Library } from './library'
import { ResultTools } from './ResultTools'
import { Gallery } from './Gallery'
import { cellByKey, queryDate, search, tableHits, type Table, type Hit, type Band } from './search'
import { Artwork, EventImage, ThumbnailLabel } from './Artwork'
import { chapters, lengths } from './data/micro'
import { Reading, WikiLinks } from './Reading'
import { OfflinePanel, useConnection, type useOffline } from './offline'
import { photos } from './data/photos'
import { spaceWiki } from './data/spaceWiki'
import { hubble, hyg, openNGC } from './data/universe'
import { SpaceFacts } from './SpaceFacts'
import { distanceUnit, unitName, yearView, LY } from './scale'

export function Modal({ label, close, children, variant = '' }: { label: string; close: () => void; children: ReactNode; variant?: string }) {
  const { t } = useLocale()
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    const selected = node.querySelector<HTMLElement>('[data-cell-focus] [aria-pressed=true]')
    if (selected) {
      selected.focus({preventScroll:true})
      selected.scrollIntoView({block:'nearest',inline:'nearest'})
    } else node.querySelector<HTMLInputElement>('input[type=search]')?.focus()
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

export function Filters({ history, options, active, apply, counts, timeline, focus, jump }: {
  history: boolean
  timeline?: HistoryEvent[]; focus: number; jump: (event: HistoryEvent, values: string[]) => void
  options: Record<string, { title: string; color: string }>; counts: Record<string, number>; active: string[]; apply: (next: string[]) => void
}) {
  const { t, lang } = useLocale()
  const [values, set] = useState(() => history ? expandTopics(active) : active)
  const [expanded, expand] = useState(() => new Set<string>(history ? active.filter(k => !Object.hasOwn(options, k))
    .map(k => parentOf[k as Topic]) : []))
  const names = Object.keys(options)
  const leaves = history ? expandTopics(names) : names
  const all = values.length === leaves.length
  const total = values.reduce((n, k) => n + (counts[k] ?? 0), 0)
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
    return {start:rows[0],end:rows.at(-1)!,target}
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
        <i /><span>{title}</span> <small>{counts[id] ?? 0}</small>
        <span className="check">{checked ? <Check /> : partial && <Minus />}</span>
      </button>
      <button className="only" onClick={() => set([...keys])} aria-label={t.only + ' · ' + title}>{t.only}</button>
    </div>
  }
  return <div className="pad">
    <h2>{t.filters}</h2>
    <div className="check-list">
      <button onClick={() => set(all ? [] : leaves)} aria-pressed={all} className="all">
        {t.all} <span className="check">{all && <Check />}</span>
      </button>
      {names.map(key => {
        const { title, color } = options[key]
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
    {!total && <p>{alternative ? t.show + ' · ' + options[alternative].title : t.noItems}</p>}
    <p>{t.legend}</p>
    <div className="panel-actions">
      {coverage && <section className="coverage">
        <strong>{t[values[0] as Topic]}</strong>
        <small>{eventTime(coverage.start,lang)} – {eventTime(coverage.end,lang)}</small>
        <button className="text-button" onClick={() => jump(coverage.target,selection)}>{t.nearest} · {coverage.target.title}</button>
      </section>}
      <button className="text-button" onClick={() => set(leaves)}>{t.reset}</button>
      <button className="primary" onClick={() => apply(selection)} disabled={!values.length} aria-description={t.apply}>{t.show} {total} {noun}</button>
    </div>
  </div>
}

function Thumb({ item }: { item: Item }) {
  return <span className="thumb body-thumb">
    {'chapter' in item ? <img src={item.image} loading="lazy" alt="" /> : 'kind' in item ? <Globe body={item} /> : <EventImage event={item} />}
    <ThumbnailLabel item={item}/>
  </span>
}

type Context = { parent?: string; km: boolean }

function topicLabel(item: HistoryEvent, t: ReturnType<typeof useLocale>['t']) {
  const human = humanTopic(item)
  return inHumanity(item) && !item.humanOnly && human !== item.topic
    ? t.history + ' · ' + t[item.topic] + ' / ' + t.humanity + ' · ' + t[human] : t[item.topic]
}

export function Result({ item, select, context, extra }: {
  item: Item; select: (item: Item) => void; context?: Context; extra?: string
}) {
  const { lang, t, kinds, byId } = useLocale()
  const caption = 'chapter' in item ? [t.micro, t[item.chapter], item.fact].join(' · ') :
    'age' in item ? [eventTime(item, lang), item.action && item.action !== 'datedEvent' && t[item.action], topicLabel(item,t)].filter(Boolean).join(' · ') :
    context?.parent === item.id ? distance(0, context.km, lang) + ' · ' + t.reference :
      [item.parent ? byId.get(item.parent)?.title : kinds[item.kind].title, orbit(item, lang, context?.km),
        item.kind === 'moon' && t[measure(item)]].filter(Boolean).join(' · ')
  return <button className="result" onClick={() => select(item)}>
    <Thumb item={item} /><span><b>{item.title}</b><small>{caption}</small>{extra && <small>{extra}</small>}</span><ChevronRight />
  </button>
}

function useEventOrder(items: HistoryEvent[], today: number, clock?: Frame) {
  const { t } = useLocale()
  const [sort, order] = useState('default')
  const [year, setYear] = useState('')
  const [exact, onlyExact] = useState(false)
  const date = Number(year)
  const invalid = year !== '' && (!/^-?\d+$/.test(year) || !date || date < -9999 || date > new Date(today).getUTCFullYear())
  const narrow = clock && clock.span <= 1
  const uncertain = (e: HistoryEvent) => !!(e.year || e.uncertain || e.approximate || !e.date && e.age > 0 && !e.endAge)
  const possible = narrow ? items.filter(uncertain).length : 0
  const ongoing = narrow ? items.filter(e => !uncertain(e) && -e.age < clock.start).length : 0
  const ordered = useMemo(() => {
    let rows = exact && narrow ? items.filter(e => !uncertain(e)) : items
    if (invalid) return []
    if (date) {
      const {focus,span} = yearView(Math.abs(date),date < 0,today)
      rows = rows.filter(e => intersects(e,focus-span/2,focus+span/2))
    }
    if (sort === 'new') return rows.slice().sort((a,b) => a.age-b.age)
    if (clock && sort === 'near') {
      const gap = (e: HistoryEvent) => Math.max(0, -e.age-clock.focus, clock.focus+(e.endAge ?? e.age))
      return rows.slice().sort((a,b) => gap(a)-gap(b))
    }
    return clock && (sort === 'old' || !narrow) ? rows.slice().sort((a,b) => b.age-a.age) : rows
  }, [items,sort,date,invalid,today,exact,narrow,clock?.focus])
  const controls = clock && items.length > 0 && <div className="event-order">
    {items.length > 10 && <>
      <select aria-label={t.orderBy} value={sort} onChange={e => order(e.target.value)}>
        {narrow && <option value="default">{t.exactDays}</option>}
        <option value={narrow ? 'old' : 'default'}>{t.oldestFirst}</option>
        <option value="new">{t.newestFirst}</option>
        <option value="near">{t.nearPointer}</option>
      </select>
      <input type="text" aria-invalid={invalid} title={t.invalidFilterYear} placeholder={t.yearInput}
        aria-label={t.calendarYear} value={year} onChange={e => setYear(e.target.value)} />
    </>}
    {invalid && <small role="alert">{t.invalidFilterYear}</small>}
    {narrow && !invalid && <small>{t.exactDays} · {items.length-possible-ongoing} · {t.ongoing} · {ongoing}
      {!!possible && <label><input type="checkbox" checked={!exact} onChange={e => onlyExact(!e.target.checked)} />{t.possibleDates} · {possible}</label>}</small>}
  </div>
  return {ordered, controls}
}

function comparisonHint(item: Item) {
  return 'kind' in item ? 'compareSpace' : 'age' in item ? 'compareDates' : 'compareCell'
}

export function Results({ library, items, select, title, mode, jump, context, system, current, shown, children, tour, filter, returning, humanity, today, clock, openTable, openSystem, wholeList, goDate, first }: {
  items: Item[]; select: (item: Item, order: string[], scope?: Timeline) => void; returning?: string; title: string; mode: 'search' | 'list' | 'saved'; jump: (period: Band) => void
  library: Library; humanity: boolean; today: number
  clock?: Frame; first?: Item; openTable: (table: Table) => void; openSystem: (id: string, list?: boolean) => void; wholeList: boolean
  goDate: (day: number, key: Timeline, year?: number) => void
  context?: Context; system?: Item[]; current: Item[]; shown?: number; children?: ReactNode; tour: (index: number) => void
  filter: (key?: string) => void
}) {
  const { lang, t, kinds, categories, humanFilters } = useLocale()
  const terms = lang === 'ru' ? ['Пангея', 'Люси', 'Пирамиды', 'Юпитер', 'Оорта', 'ДНК'] : ['Pangaea', 'Lucy', 'Pyramids', 'Jupiter', 'Oort', 'DNA']
  const [value, set] = useState('')
  const [scope, setScope] = useState(system && wholeList ? 'inSystem' : 'everywhere')
  const [count, setCount] = useState(50)
  const [group, setGroup] = useState<Hit['group']>()
  const [multi, toggle] = useState(false)
  const [gallery, showGallery] = useState(false)
  const [checked, check] = useState<string[]>([])
  const [copiedName, copyName] = useState('')
  const savedName = mode === 'saved' ? library.name : undefined
  const {ordered,controls} = useEventOrder(items as HistoryEvent[],today,clock)
  const queryDay = queryDate(value)
  const input = useRef<HTMLInputElement>(null)
  const previous = useRef<string>(undefined)
  const focusRow = useRef<number>(undefined)
  const rows = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    rows.current!.scrollTop = 0
    setCount(50)
    check([])
  }, [value, scope, clock && ordered, group, savedName])
  useLayoutEffect(() => { setGroup(undefined) }, [value,scope])
  useLayoutEffect(() => { if (!value && mode === 'search') toggle(false) },[value,mode])
  useLayoutEffect(() => { if (mode === 'saved') set('') },[savedName])
  const source = useMemo(() => scope === 'window' ? current : scope === 'inSystem' ? system! :
    scope === 'everywhere' ? clock ? ordered : items : items.filter(item => 'chapter' in item ? scope === 'micro' : 'age' in item ?
      scope === 'history' ? !item.humanOnly : scope === 'humanity' && inHumanity(item) : scope === 'distances'),
  [scope, items, current, system, ordered, !!clock])
  const matches = useMemo(() => {
    const hits = search(source, value, lang, mode === 'search' && ['history', 'everywhere'].includes(scope),
      mode === 'search' && ['humanity', 'everywhere'].includes(scope) ? today : undefined, today)
    if (mode === 'search' && ['everywhere','micro'].includes(scope) && !first) {
      const cells = tableHits(value, lang)
      if (cells.length) return [...cells,...hits].sort((a,b) => a.rank-b.rank)
    }
    if (mode === 'saved') {
      const ids = new Set(library.saved)
      const cells = value ? tableHits(value,lang).filter(h => ids.has(h.key)) :
        library.saved.flatMap(key => cellByKey(key,lang) ?? [])
      return [...cells,...hits]
    }
    return hits
  }, [source, value, lang, mode, scope, today, first, mode === 'saved' && library.saved])
  const year = mode === 'search' && /^\d{4}$/.test(value.trim()) && ['everywhere','history','humanity'].includes(scope) ? Number(value) : 0
  const names = year ? matches.filter(h => h.group === 'asTitle').length : 0
  const dates = year ? matches.filter(h => h.group === 'asDate').length : 0
  const numeric = !!names && !!dates
  const found = numeric && group ? matches.filter(h => (h.group ?? 'otherMatches') === group) : matches
  const ambiguous = matches[0]?.rank === -2 && matches[1]?.rank === -2
  const end = Math.min(count, Math.max(50, Math.ceil(found.length/50)*50))
  const start = Math.max(0,end-100)
  useLayoutEffect(() => { if (count > end) setCount(end) }, [end,count])
  useLayoutEffect(() => {
    const id = previous.current
    previous.current = returning
    if (returning || gallery) return
    const index = id ? found.findIndex(hit => hit.key === id) : focusRow.current
    if (index == null || index < 0) return
    if (index >= count || index < start) {
      focusRow.current = index
      setCount(Math.ceil((index+1)/50)*50)
      return
    }
    focusRow.current = undefined
    const row = rows.current?.querySelectorAll<HTMLButtonElement>('.result')[index-start]
    row?.focus({preventScroll: true})
    row?.scrollIntoView({block: 'nearest'})
  }, [returning, count])
  const openRow = (item: Item) => select(item, found.flatMap(hit => hit.item ? [hit.key] : []),
    scope === 'humanity' || scope === 'history' ? scope : undefined)
  const choose = (hit: Hit) => hit.item ? openRow(hit.item) : hit.table ? openTable(hit.table) :
    hit.system ? openSystem(hit.system) : jump(hit.band!)
  const groups = useMemo(() => new Set<string>(mode === 'list' ? source.map(i => 'chapter' in i ? i.chapter : 'age' in i ? humanity ? humanTopic(i) : i.category : i.kind) : []), [source, mode, humanity])
  const themes = Object.entries(humanity ? humanFilters : {...kinds, ...categories}).filter(([key]) => groups.has(key))
  return <div className="pad catalog">
    <h2>{title}</h2>
    {first && <small>{first.title} · {t[comparisonHint(first)]} {t.compareText}</small>}
    {children}
    {(mode === 'search' || items.length > 10 || system || value) && <label className="search-field">
      <Search /><input ref={input} type="search" aria-label={mode === 'search' ? t.search + ' · ' + t.brand : t.findInList + ' · ' + title}
        placeholder={mode === 'search' ? t.find : t.findInList} value={value}
        onChange={e => set(e.target.value)} onKeyDown={e => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          e.preventDefault()
          if (!gallery && !ambiguous && found[0] && found[0].extra !== t.similarName) choose(found[0])
        }} />
    </label>}
    {(mode === 'search' || system) && <div className="quick" role="group" aria-label={t.scope}>
      {(system ? ['window', 'inSystem'] as const : ['everywhere', 'history', 'humanity', 'micro', 'distances', 'window'] as const).map(s =>
        <button key={s} aria-pressed={scope === s || !!system && scope === 'everywhere' && s === 'window'}
          onClick={() => setScope(s)}>{t[s]}{system && ' · ' + (s === 'window' ? current : system).length}</button>)}
    </div>}
    {mode === 'search' && !value && <div className="quick">
      {terms.map(term => <button key={term} onClick={() => { set(term); input.current?.focus() }}>{term}</button>)}
    </div>}
    {controls}
    {ambiguous && <small role="status">{t.chooseTable}</small>}
    {year > 0 && year <= new Date(today).getUTCFullYear() && <div className="quick">
      {numeric && (['asTitle','asDate','otherMatches'] as const).map((key,i) => {
        const n = [names,dates,matches.length-names-dates][i]
        return n > 0 && <button key={key} aria-pressed={group===key} onClick={() => setGroup(group===key ? undefined : key)}>{t[key]} · {n}</button>
      })}
      <button onClick={() => goDate(today,scope === 'humanity' || scope === 'everywhere' && humanity ? 'humanity':'history',year)}>{t.toDate} · {year}</button>
    </div>}
    {mode === 'search' && queryDay && Date.parse(queryDay)<=today && ['everywhere','history','humanity'].includes(scope) &&
      <button className="text-button" onClick={() => goDate(Date.parse(queryDay),scope === 'humanity' || scope === 'everywhere' && humanity ? 'humanity':'history')}>
        {t.toDate} · {queryDay} · {t.possibleDates} {found.filter(x=>x.rank===3).length}</button>}
    {mode === 'search' && <small role="status">{t.total} · {found.length}{!found.length && ' · ' + t.noResults}</small>}
    {mode === 'list' && <details className="legend">
      <summary>{shown != null && !value && ordered.length===items.length && scope !== 'inSystem' ? t.showing + ' ' + shown + ' ' + t.of : t.total} {found.length}</summary>
      <p>{t.legend}</p>
      <div className="quick">{themes.map(([k, theme]) => <button key={k} style={{color: theme.color}} onClick={() => filter(k)}>{t.only} · {theme.title}</button>)}
        <button onClick={() => filter()}>{t.clearFilters}</button></div>
    </details>}
    {!first && !multi && (gallery || found.some(h=>h.item)) &&
      <button className="gallery-toggle" aria-pressed={gallery} onClick={()=>{showGallery(!gallery);rows.current!.scrollTop=0}}>
        {gallery ? t.showRows : t.gallery}</button>}
    {!gallery && mode !== 'saved' && !first && (mode === 'list' || !!value) && found.some(h=>h.item) &&
      <ResultTools hits={found} context={mode === 'list' || scope === 'window' ? context : undefined} library={library} checked={checked} today={today} toggle={open => { toggle(open); if (!open) check([]) }} />}
    <div className="results" ref={rows}>
      {gallery ? <Gallery key={JSON.stringify([value,scope,savedName,group])} items={found.flatMap(h=>h.item?[h.item]:[])} returning={returning}
        select={(item,keys)=>select(item,keys,scope==='humanity'||scope==='history'?scope:undefined)} /> : <>
      {mode === 'search' && !value && scope === 'everywhere' && <div className="tours">
        <strong>{t.routes}</strong>
        <button onClick={() => tour(0)}>{lang === 'ru' ? 'Галилей → луны Юпитера → JUICE' : 'Galileo → Jupiter’s moons → JUICE'}</button>
        <button onClick={() => tour(1)}>{lang === 'ru' ? '«Вояджер-1» → гелиопауза → аппарат' : 'Voyager 1 → heliopause → spacecraft'}</button>
      </div>}
      {start>0 && <button className="text-button" onClick={() => { focusRow.current = start-1; setCount(count-50) }}>← {t.previousResult} · {start}</button>}
      {found.slice(start, end).map(hit => {
        const star = hit.item && 'star' in hit.item && hit.item.star && mode === 'search' ? spaceWiki(hit.item,lang) : undefined
        return hit.item ? <div key={hit.key} className="hit-row">
        {multi && <input type="checkbox" aria-label={hit.title} checked={checked.includes(hit.key)}
          onChange={e => check(e.target.checked ? [...checked,hit.key] : checked.filter(k => k !== hit.key))} />}
        <Result item={hit.item} select={openRow} context={mode === 'list' || scope === 'window' ? context : undefined}
          extra={hit.extra ?? (clock && 'age' in hit.item ? hit.item.year || hit.item.uncertain ? clock.span <= 1 ? t.possibleDates : undefined :
            -hit.item.age < clock.start && hit.item.endAge !== undefined ? t.ongoing : undefined : undefined)} />
        {star && <small className="star-link">{star.label === 'wikiLink' ? t.wikiArticle :
          <>{t.wikiList} · {t.wikiSearch} <button className="text-button" onClick={async () => {
            try { await navigator.clipboard.writeText(star.term); copyName(t.nameCopied+' · '+star.term) }
            catch { copyName(star.term) }
          }}>{t.copyName} · {star.term}</button>
            {copiedName.endsWith(star.term) && <span className="copy" role="status">{copiedName}</span>}</>}</small>}
        </div> :
        hit.system ? <div key={hit.key} className="system-match">
          <button className="result" onClick={() => choose(hit)}>
            <Orbit /><span><b>{hit.title}</b><small>{hit.extra}</small></span><ChevronRight />
          </button>
          <button className="text-button" onClick={() => openSystem(hit.system!,true)}>{t.asList}</button>
        </div> : <button className="result" key={hit.key} onClick={() => choose(hit)}>
          {hit.band ? <img className="thumb" src={'/scenes/' + (hit.band.image ?? periodFor(hit.band.start).image) + '.webp'} alt="" /> :
            <span className="thumb body-thumb">{hit.table?.symbol}</span>}
          <span><b>{hit.title}</b><small>{hit.extra}</small></span><ChevronRight />
        </button>})}
      {found.length > count && <button className="text-button more" onClick={() => { focusRow.current = count; setCount(count + 50) }}>{t.more} · {found.length - count}</button>}
      {!found.length && <div className="nothing">{mode === 'saved' && !library.saved.length
        ? <><Bookmark /><p>{t.noBookmarks}</p></>
        : value ? t.noResults : t.noItems}</div>}
      </>}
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
      ref={p === current ? active : null} key={p.title} onClick={() => jump(p)}>
      <img className="thumb" alt="" src={'/scenes/' + p.image + '.webp'} />
      <span><b>{p.title}</b><small>{periodDates(p, lang)}</small></span>{p === current ? <Check /> : <ChevronRight />}
    </button>)}</div>
  </div>
}

export function PeriodInfo({ period, history, filtered, clock, today, select }: {
  period: Period; history: HistoryEvent[]; filtered: HistoryEvent[]; clock: Frame; today: number; select: (item: Item) => void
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
      <div className="section-name">{period.era}</div>
      <h2>{period.title}</h2>
      <div className="detail-time">{periodDates(period, lang)}</div>
      <p>{period.story}</p>
      {period.humanity ? <small>{t.humanHelp}</small> : <a href={chart} target="_blank" rel="noreferrer">{t.chart} <ArrowUpRight /></a>}
      <h3>{t.periodEvents} · {items.length}</h3>
      <div className="quick">
        <button aria-pressed={!mine} onClick={() => setMine(false)}>{t.unfiltered} · {all.length}</button>
        <button aria-pressed={mine} onClick={() => setMine(true)}>{t.filteredPeriod} · {active.length}</button>
      </div>
      {controls}
      {!!start && <button className="text-button" onClick={() => setStart(start-50)}>← {t.previousResult} · {start}</button>}
      {items.slice(start,start+50).map(e => <Result key={e.id} item={e} select={select} extra={e.age > period.start ? t.earlier : undefined} />)}
      {start+50 < items.length && <button className="text-button more" onClick={e => {
        setStart(start+50)
        e.currentTarget.parentElement?.querySelector('h3')?.scrollIntoView()
      }}>{t.more} · {items.length-start-50}</button>}
    </div>
  </>
}

function Comparison({ a, b, both }: { a: Item; b: Item; both: () => void }) {
  const { t, lang, byId } = useLocale()
  let text = t.incomparable
  let compatible = false
  if ('age' in a && 'age' in b) {
    compatible = (!a.humanOnly && !b.humanOnly) || (inHumanity(a) && inHumanity(b))
    const gap = Math.max(a.endAge ?? a.age, b.endAge ?? b.age) - Math.min(a.age, b.age)
    const estimated = [a,b].some(e => e.uncertain || e.approximate || (!e.date && e.age > 0))
    if (estimated) {
      const rounded = Number(gap.toPrecision(2))
      text = gap <= 0 ? t.possibleOverlap : t.minGap + ' · ' + (gap < 1 ? t.lessYear : years(Math.round(rounded), lang))
    } else text = gap <= 0 ? t.intersection : t.gap + ' · ' + number(gap * YEAR, 0, lang) + ' ' + t.days
  } else if ('chapter' in a && 'chapter' in b && lengths[a.id] && lengths[b.id]) {
    text = [a,b].map(item => {
      const [type,lo,hi] = lengths[item.id]
      const range = number(lo,9,lang) + (hi ? '–'+number(hi,9,lang) : '')
      return item.title+' · '+t[type]+' ≈ '+range+' '+t.nanometre
    }).join(' · ')
    if (lengths[a.id][0] !== lengths[b.id][0]) text += '. '+t.unlikeLengths
    else if (lengths[a.id][0] === 'lengthDiameter') {
      const [x,y] = lengths[a.id][1] >= lengths[b.id][1] ? [a,b] : [b,a]
      const [,big,bigEnd=big] = lengths[x.id], [,small,smallEnd=small] = lengths[y.id]
      const ratios = [big/smallEnd,bigEnd/small]
      text += '. '+t.diameterRatio+' ('+x.title+' / '+y.title+') ≈ '+[...new Set(ratios)].map(v=>number(v,2,lang)).join('–')
    }
  } else if ('kind' in a && 'kind' in b && measure(a) === 'distance' && measure(b) === 'distance' &&
    !a.parent && !b.parent && !a.toAu && !b.toAu) {
    compatible = true
    const gap = Math.abs(a.au-b.au)
    text = t.distanceDifference + ' ≈ ' + (Math.max(a.au,b.au) >= 4*LY ?
      (gap/LY).toLocaleString(lang,{maximumSignificantDigits:4})+' '+t.ly : distance(gap,false,lang)) + '. ' +
      (measurable(a) && measurable(b) ? t.starChord+' ≈ '+number(separation(a,b),4,lang)+' '+t.ly : t.distanceGap)
  } else if ('kind' in a && 'kind' in b && measure(a) === measure(b) && a.parent === b.parent &&
    ['axis', 'barycenter'].includes(measure(a))) {
    compatible = true
    text = t.difference + ' · ' + distance(Math.abs(a.au - b.au), true, lang) + ' · ' +
      t.ratio + ' × ' + number(Math.max(a.au, b.au) / Math.min(a.au, b.au), 4, lang) + '. ' + t.orbitCaution
  } else if (!('kind' in a && 'kind' in b) || measure(a) === measure(b) && a.parent === b.parent) text = t.compareText
  return <section className="comparison">
    {[a, b].map(item => <p key={keyFor(item)}>{item.title} · {'chapter' in item ? item.fact : 'age' in item ? eventTime(item, lang) :
      [byId.get(item.parent ?? 'sun')!.title, t[measure(item)], orbit(item, lang)].join(' · ')}</p>)}
    <strong>{text}</strong>
    {compatible && <div><button className="text-button" onClick={both}>{t.showBoth}</button></div>}
  </section>
}

export function Info({ study, explore, both, openRelated, item: it, connections, locate, bookmark, saved, system, back, close, place, compare, first, link, pair, collection, readable, page, spread, toggle }: {
  study: (tool:Study)=>void
  explore: (m:Model) => void; both: (a:Item,b:Item) => void; openRelated: (id:string) => void
  item: Item; connections: Item[]; locate: (item: Item, whole?: boolean) => void; bookmark: () => void; saved: boolean; system: (id: string) => void
  back?: () => void; close: () => void; place: () => void; compare: () => void; first?: Item; link: string; collection: string
  readable: boolean; pair?: string; page?: { position: number; count: number; browse: (i: number) => void }
  spread: boolean; toggle: () => void
}) {
  const { lang, t, categories, kinds, byId, periods, eventById } = useLocale()
  const [large, enlarge] = useState(false)
  const online = useConnection()
  const [copy, setCopy] = useState('')
  async function share(url: string) {
    try { await navigator.clipboard.writeText(url); setCopy(t.copied) } catch { setCopy(url) }
  }
  const event = 'age' in it
  const micro = 'chapter' in it
  const space = 'kind' in it
  const theme = micro ? { title: t.micro + ' · ' + t[it.chapter], color: chapters[it.chapter] } : event ? categories[it.category] : kinds[it.kind]
  const parent = space && it.parent ? byId.get(it.parent) : undefined
  const photo = space ? photos[it.id] : undefined
  const wiki = space && catalogReady('distances') ? spaceWiki(it, lang) : undefined
  const scene = space && catalogReady('distances') ? modelFor(it) : undefined
  const year = event && eventYear(it)
  const boundary = event ? periods.find(p => p.end === it.age && p.end) : undefined
  const range = space && orbitRange(it)
  return <>
    <div className="detail-bar">
      {back && <button className="text-button" aria-label={t.backResults} onClick={back}>← {t.backResults}</button>}
      <small title={collection}>{collection}</small>
      <IconButton label={saved ? t.removeBookmark : t.addBookmark} action={bookmark} disabled={!readable} active={saved} className="save">
        <Bookmark fill={saved ? 'currentColor' : 'none'} />
      </IconButton>
      <IconButton label={t.close} className="close" action={close}><X /></IconButton>
    </div>
    {page && page.count > 1 && <div className="result-nav">
      <button className="text-button" disabled={!page.position} onClick={() => page.browse(page.position - 1)}>← {t.previousResult}</button>
      <span>{page.position + 1}/{page.count}</span>
      <button className="text-button" disabled={page.position + 1 >= page.count} onClick={() => page.browse(page.position + 1)}>{t.nextResult} →</button>
    </div>}
    <Artwork item={it} large={large} enlarge={() => enlarge(!large)} />
    <div className="pad detail" style={colorVar(theme.color)} data-network={online ? undefined : t.needsNetwork}
      onClick={e => {
        const link = (e.target as Element).closest('a')
        if (online || !link || link.origin === location.origin) return
        e.preventDefault()
        void share(link.href)
      }}>
      <div className="section-name">◆ {theme.title}{event && ' · ' + topicLabel(it,t)}</div>
      <h2>{it.title}</h2>
      {!online && <small>{t.localReading}</small>}
      <div className="detail-time">{micro ? it.fact : event ? (it.action && it.action !== 'datedEvent' ? t[it.action] + ' · ' : '') + eventTime(it, lang) : (parent ? parent.title + ' · ' : '') + orbit(it, lang)}</div>
      {event ? <small>{it.action === 'firstRecord' ? t.fossilSpan : it.uncertain ? it.endAge == null ? t.disputedDate : t.uncertainRange : it.approximate ? t.approxYear : it.month ? t.uncertainMonth : it.year && !it.endYear ? t.uncertainYear : it.endAge !== undefined ? t.duration : it.date || it.age === 0 ? t.exactDate : t.estimate}</small> :
        space && <small>{t[measure(it)]}</small>}
      {event && boundary && <p>{t.boundary} · {boundary.short} / {periodFor(it.age, lang).short}</p>}
      {event && it.action === 'cityDate' && <p>{t.cityNote}</p>}
      {event && it.location && <button className="place" onClick={place}><MapPin />{it.location} · {t.place}</button>}
      {first && keyFor(first) !== keyFor(it) && <Comparison a={first} b={it} both={()=>both(first,it)} />}
      <div className="quick study-launch">
        {year && year>=reignStart && year<=reignEnd && <button onClick={()=>study('parallel')}>{t.parallel} · {year}</button>}
        {event && <button onClick={()=>study('lightSphere')}>{t.waveAction}</button>}
        {space && measurable(it) && <>
          <button onClick={()=>study('starRuler')}>{t.starRuler}</button>
          {it.id!=='sun' && <button onClick={()=>study('lightSphere')}>{t.starLight}</button>}
        </>}
        {micro && <button onClick={()=>study('microZoom')}>{t.microZoom}</button>}
      </div>
      {micro ? <><p>{it.lead}</p><p>{it.detail}</p><WikiLinks titles={it.wiki} /></> :
        event ? <Reading key={lang + it.id} event={it} /> : <p>{it.description}</p>}
      {space && it.marker === 'comoving' && <p><small>{it.redshift && t.redshiftNote + ' '}{t.cosmologyNote}</small></p>}
      {wiki && <div className="reading-links space-wiki">
        <a href={wiki.href} target="_blank" rel="noreferrer">{t[wiki.label]} <ArrowUpRight /></a>
        {wiki.search && <a href={wiki.search} target="_blank" rel="noreferrer">{t.wikiSearch} <Search /></a>}
        {wiki.label === 'wikiStars' && <small>{t.wikiCaution}</small>}
      </div>}
      {space && <dl className="facts">
        {it.au > 0 && <><dt>{parent ? t.center : it.marker === 'comoving' ? t.comoving : t.fromSun}</dt>
          <dd>{parent ? parent.title : distance(it.au, true, lang) + (it.toAu ? ' – ' + distance(it.toAu, true, lang) : '')}</dd></>}
        {it.radiusKm !== undefined && <><dt>{t.radius}</dt><dd>{number(it.radiusKm, 4, lang)} {t.km}</dd></>}
        {it.periodDays !== undefined && <><dt>{t.orbitalPeriod}</dt><dd>{number(Math.abs(it.periodDays), 5, lang)} {t.days}
          {['io', 'europa', 'ganymede', 'callisto'].includes(it.id) && <><br/><a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html" target="_blank" rel="noreferrer">{t.periodSource} · NASA</a></>}</dd></>}
        {it.discoveryYear && <><dt>{t.discovered}</dt><dd><a href="https://ssd.jpl.nasa.gov/sats/discovery.html" target="_blank" rel="noreferrer">{it.discoveryYear} · JPL</a></dd></>}
        {it.au > 0 && it.marker !== 'comoving' && <><dt>{t.lightTravel}</dt><dd>{it.id === 'mk2' && '≥ '}{lightTime(it.au, lang)}{it.toAu ? ' – ' + lightTime(it.toAu, lang) : ''}</dd></>}
        <SpaceFacts body={it} />
      </dl>}
      {space && it.discoveryYear && <p><small>{t.observed}</small></p>}
      {space && it.circular && <p>
        <a href="https://www.iau.org/IAU/IAU/News/Ann2026/MPC-New-Moons-Saturn-Jupiter.aspx" target="_blank" rel="noreferrer">{t.announced} · 2026-03-26</a>
        {' · '}<a href={'https://' + (it.circular === '14' ? '' : 'www.') + 'minorplanetcenter.net/mpec/K26/K26F' + it.circular + '.html'} target="_blank" rel="noreferrer">MPEC 2026-F{it.circular}</a>
      </p>}
      {space && it.horizons && <details>
        <summary>{t.probeMethod}</summary>
        <p>{probeEpoch} TDB · {t.center} · {byId.get('sun')!.title} (500@10)<br/>
          {t.probeCode} · {it.horizons} · VECTORS 6 · RG ({t.au})</p>
        <a href={'https://ssd.jpl.nasa.gov/api/horizons.api?' + new URLSearchParams({
          format: 'text', COMMAND: String(it.horizons), CENTER: '500@10', EPHEM_TYPE: 'VECTORS',
          TIME_TYPE: 'TDB', TLIST: "'" + probeEpoch + "'", OUT_UNITS: 'AU-D', VEC_TABLE: '6',
        })} target="_blank" rel="noreferrer">{t.request} <ArrowUpRight /></a>
      </details>}
      {space && range && <>
        <button className="text-button" aria-pressed={spread} onClick={toggle}>{t.spread} · {spread ? '✓' : '+'}</button>
        {spread && <div className="range-note">
          <p>a × (1 ± e) · e = {number(it.eccentricity!, 6, lang)}</p>
          <div className="orbit-line"><i /></div>
          {distance(range[0], true, lang)} – {distance(range[1], true, lang)}
        </div>}
      </>}
      <div className="source-row">
        {(event || !it.source.includes('wikipedia.org')) && <a href={it.source} target="_blank" rel="noreferrer">{range ? t.orbitSource : t.source} <ArrowUpRight /></a>}
        {space && it.deep?.[1] ? <>
          <a href={openNGC} target="_blank" rel="noreferrer">OpenNGC <ArrowUpRight /></a>
          <a className="credit" href={it.source} target="_blank" rel="noreferrer">{t.photo} · {hubble[it.deep[1]]} <ArrowUpRight /></a>
        </> : null}
        {space && (it.deep || it.star) && <a href={'https://simbad.cds.unistra.fr/simbad/sim-id?Ident=' +
          encodeURIComponent(it.deep?.[0] ?? (it.star![0] > 0 ? 'HIP ' + it.star![0] : it.title))} target="_blank" rel="noreferrer">SIMBAD <ArrowUpRight /></a>}
        {space && it.redshift && <a href="https://arxiv.org/abs/1807.06209" target="_blank" rel="noreferrer">ΛCDM · Planck <ArrowUpRight /></a>}
        {photo && <a className="credit" href={'https://images.nasa.gov/details/' + photo[0]} target="_blank" rel="noreferrer">{t.photo} · {photo[1]} <ArrowUpRight /></a>}
      </div>
      <div className="panel-actions">
        {scene && <button className="text-button" onClick={() => explore(scene)}>{t.modelView}</button>}
        {space && hasSatellites.has(it.id) && <button className="text-button" onClick={() => system(it.id)}><Orbit />{t.openSystem}</button>}
        {event && it.endAge !== undefined && <button className="text-button" onClick={() => locate(it, true)}>{t.wholeInterval}</button>}
        <button className="primary" onClick={() => locate(it)}>{micro ? t.inMicro : event ? t.onTimeline : t.onScale} <ArrowRight /></button>
      </div>
      <div className="panel-actions">
        <button className="text-button" onClick={compare}>{pair ? t.compareAgain : t.compare}</button>
        {pair && <button className="text-button" onClick={close}>{t.finishPair}</button>}
        <button className="text-button" onClick={() => share(link)}>{t.copy}</button>
        {pair && <button className="text-button" onClick={() => share(pair)}>{t.sharePair}</button>}
      </div>
      {copy && <p className="copy" role="status">{copy}</p>}
      {event && readingConnections(it.id).map(({id,label}) => <button key={id} className="row" onClick={() => openRelated(id)}>
        {t[label]} · {eventById.get(id)?.title}</button>)}
      {connections.length > 0 && <>
        <h3>{'chapter' in connections[0] ? t.micro : event ? t.inSpace : t.inHistory}</h3>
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
  const y = new Date(ms).getUTCFullYear()
  const [year,setYear] = useState(String(estimate?.year ?? (y>0 ? y : y<=0 && !estimate ? 1-y : '')))
  const [bce,setBce] = useState(y<=0)
  const base = space ? distanceUnit(view, km) : 1
  const factor = 1 / base
  const max = space ? Number((domain.max * factor).toPrecision(15)) : -domain.min
  const [offset, setOffset] = useState(String(Number((Math.abs(view.focus) * factor).toPrecision(space ? 15 : 8))))
  const [invalid, setInvalid] = useState(false)
  const unit = space ? unitName(base, lang) : t.yearsAgo
  const label = space ? t.distance + ' · ' + unit : unit
  const fmt = (n: number) => space ? scaleDistance(n, step, km, lang, base) : focusDate(-n, view.span, today, lang, human)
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
        change({ focus, span: Math.min(view.span, Math.max(Math.abs(focus) * .5, space ? domain.minSpan : 1)) })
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
