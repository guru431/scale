import { useSearch } from './searchClient'
import { useDeferredValue, useState, useRef, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import { Bookmark, ChevronRight, Orbit, Search } from 'lucide-react'
import { measure, distance, orbit, type Item, type Timeline } from './catalog'
import { useLocale } from './locale'
import { Globe } from './Solar'
import { periodFor } from './data/periods'
import { eventTime, intersects, type Frame } from './scale'
import type { HistoryEvent } from './data/history'
import { humanTopic, inHumanity } from './topics'
import type { Library } from './library'
import { ResultTools } from './ResultTools'
import { Gallery } from './lazy'
import { cellByKey, queryDate, simplify, tableHits, type Table, type Hit, type Band } from './search'
import { DepthArt, EventImage, ThumbnailLabel } from './Artwork'
import { elevation } from './data/depth'
import { spaceWiki } from './data/spaceWiki'
import { yearView } from './scale'

export function Thumb({ item }: { item: Item }) {
  return <span className="thumb body-thumb">
    {'height' in item ? <DepthArt point={item}/> : 'chapter' in item ? <img src={item.image} loading="lazy" alt="" /> : 'kind' in item ? <Globe body={item} /> : <EventImage event={item} />}
    <ThumbnailLabel item={item}/>
  </span>
}

type Context = { parent?: string; km: boolean }

export function topicLabel(item: HistoryEvent, t: ReturnType<typeof useLocale>['t']) {
  const human = humanTopic(item)
  return inHumanity(item) && !item.humanOnly && human !== item.topic
    ? t.history + ' · ' + t[item.topic] + ' / ' + t.humanity + ' · ' + t[human] : t[item.topic]
}

function highlight(text:string,query:string) {
  const norm=simplify(text)
  const match=simplify(query).split(' ').find(token=>token && norm.includes(token))
  if (!match) return text
  const i=norm.indexOf(match)
  return <>{text.slice(0,i)}<mark>{text.slice(i,i+match.length)}</mark>{text.slice(i+match.length)}</>
}

export function Result({ item, select, context, extra, query='' }: {
  query?:string
  item: Item; select: (item: Item) => void; context?: Context; extra?: string
}) {
  const { lang, t, kinds, byId } = useLocale()
  const caption = 'height' in item ? [t.depth, t[item.realm], elevation(item.height,lang)].join(' · ') :
    'chapter' in item ? [t.micro, t[item.chapter], item.fact].join(' · ') :
    'age' in item ? [eventTime(item, lang), item.action && item.action !== 'datedEvent' && t[item.action], topicLabel(item,t)].filter(Boolean).join(' · ') :
    context?.parent === item.id ? distance(0, context.km, lang) + ' · ' + t.reference :
      [item.parent ? byId.get(item.parent)?.title : kinds[item.kind].title, orbit(item, lang, context?.km),
        item.kind === 'moon' && t[measure(item)]].filter(Boolean).join(' · ')
  return <button className="result" onClick={() => select(item)}>
    <Thumb item={item} /><span><b>{highlight(item.title,query)}</b><small>{highlight(caption,query)}</small>{extra && <small>{highlight(extra,query)}</small>}</span><ChevronRight />
  </button>
}

export function useEventOrder(items: HistoryEvent[], today: number, clock?: Frame) {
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
  return 'height' in item ? 'compareDepth' : 'kind' in item ? 'compareSpace' : 'age' in item ? 'compareDates' : 'compareCell'
}

export function Results({ loading, library, items, select, title, mode, jump, context, system, current, shown, children, tour, filter, returning, humanity, today, clock, openTable, openSystem, wholeList, goDate, first }: {
  items: Item[]; select: (item: Item, order: string[], scope?: Timeline) => void; returning?: string; title: string; mode: 'search' | 'list' | 'saved'; jump: (period: Band) => void
  library: Library; humanity: boolean; today: number
  clock?: Frame; first?: Item; openTable: (table: Table) => void; openSystem: (id: string, list?: boolean) => void; wholeList: boolean
  goDate: (day: number, key: Timeline, year?: number) => void
  context?: Context; system?: Item[]; current: Item[]; shown?: number; children?: ReactNode; tour: (index: number) => void
  loading?:boolean; filter: (key?: string) => void
}) {
  const { lang, t, kinds, categories, humanFilters, bodies } = useLocale()
  const terms = lang === 'ru' ? ['Пангея', 'Люси', 'Пирамиды', 'Юпитер', 'Оорта', 'ДНК'] : ['Pangaea', 'Lucy', 'Pyramids', 'Jupiter', 'Oort', 'DNA']
  const [value, set] = useState('')
  const [scope,setScope] = useState(system && wholeList ? 'inSystem' : 'everywhere')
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
  const byDesignation = mode === 'search' && (scope === 'everywhere' || scope === 'distances') &&
    /^(?:(?:hip|hd|hr|ngc|ic)\s*\d|s\/\d{4}\s|\(\d+\))/i.test(value.trim())
  const source = useMemo(() => byDesignation ? bodies : scope === 'window' ? current : scope === 'inSystem' ? system! :
    scope === 'everywhere' ? clock ? ordered : items : items.filter(item => 'height' in item ? scope === 'depth' : 'chapter' in item ? scope === 'micro' : 'age' in item ?
      scope === 'history' ? !item.humanOnly : scope === 'humanity' && inHumanity(item) : scope === 'distances'),
  [scope, items, current, system, ordered, !!clock, byDesignation, bodies])
  const term=useDeferredValue(value)
  const {hits,pending}=useSearch(source,loading?'':term,lang,mode==='search' && ['history','everywhere'].includes(scope),
    mode==='search' && ['humanity','everywhere'].includes(scope),today)
  const matches = useMemo(() => {
    if (term!==value || pending || value && loading) return []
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
  }, [hits, value, term, pending, loading, lang, mode, scope, today, first, mode === 'saved' && library.saved])
  const year = mode === 'search' && /^\d{1,4}$/.test(value.trim()) && ['everywhere','history','humanity'].includes(scope) ? Number(value) : 0
  const names = year ? matches.filter(h => h.group === 'asTitle').length : 0
  const dates = year ? matches.filter(h => h.group === 'asDate').length : 0
  const numeric = !!names && !!dates
  const found = useMemo(()=>numeric && group ? matches.filter(h => (h.group ?? 'otherMatches') === group) : matches,[matches,numeric,group])
  const galleryItems = useMemo(()=>gallery ? found.flatMap(h=>h.item?[h.item]:[]) : [],[found,gallery])
  const sequence = useMemo(()=>found.flatMap(hit=>hit.item?[hit.key]:[]),[found])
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
  const openRow = (item: Item) => select(item, sequence,
    scope === 'humanity' || scope === 'history' ? scope : undefined)
  const choose = (hit: Hit) => hit.item ? openRow(hit.item) : hit.table ? openTable(hit.table) :
    hit.system ? openSystem(hit.system) : jump(hit.band!)
  const queued = useRef<string|undefined>(undefined)
  const busy = pending || term!==value || loading
  function submit() {
    if (!gallery && !ambiguous && found[0] && found[0].extra !== t.similarName) choose(found[0])
  }
  useEffect(()=>{
    if (!busy && queued.current===value) { queued.current=undefined; submit() }
  },[busy,value,found])
  const groups = useMemo(() => new Set<string>(mode === 'list' ? source.map(i => 'height' in i ? i.realm : 'chapter' in i ? i.chapter : 'age' in i ? humanity ? humanTopic(i) : i.category : i.kind) : []), [source, mode, humanity])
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
          if (busy) queued.current=e.currentTarget.value
          else submit()
        }} />
    </label>}
    {(mode === 'search' || system) && <div className="quick" role="group" aria-label={t.scope}>
      {(system ? ['window', 'inSystem'] as const : ['everywhere', 'history', 'humanity', 'micro', 'distances', 'depth', 'window'] as const).map(s =>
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
        const n = [names,dates,matches.length-names-dates][i]!
        return n > 0 && <button key={key} aria-pressed={group===key} onClick={() => setGroup(group===key ? undefined : key)}>{t[key]} · {n}</button>
      })}
      <button onClick={() => goDate(today,scope === 'humanity' || scope === 'everywhere' && humanity ? 'humanity':'history',year)}>{t.toDate} · {year}</button>
    </div>}
    {mode === 'search' && queryDay && Date.parse(queryDay)<=today && ['everywhere','history','humanity'].includes(scope) &&
      <button className="text-button" onClick={() => goDate(Date.parse(queryDay),scope === 'humanity' || scope === 'everywhere' && humanity ? 'humanity':'history')}>
        {t.toDate} · {queryDay} · {t.possibleDates} {found.filter(x=>x.rank===3).length}</button>}
    {mode === 'search' && <small role="status">{busy ? t.loadingCatalog : t.total} · {found.length}{!busy && !found.length && ' · ' + t.noResults}</small>}
    {mode === 'list' && (items[0] && 'height' in items[0] ? <small>{t.total} · {found.length}</small> : <details className="legend">
      <summary>{shown != null && !value && ordered.length===items.length && scope !== 'inSystem' ? t.showing + ' ' + shown + ' ' + t.of : t.total} {found.length}</summary>
      <p>{t.legend}</p>
      <div className="quick">{themes.map(([k, theme]) => <button key={k} style={{color: theme.color}} onClick={() => filter(k)}>{t.only} · {theme.title}</button>)}
        <button onClick={() => filter()}>{t.clearFilters}</button></div>
    </details>)}
    {!first && !multi && (gallery || found.some(h=>h.item)) &&
      <button className="gallery-toggle" aria-pressed={gallery} onClick={()=>{showGallery(!gallery);rows.current!.scrollTop=0}}>
        {gallery ? t.showRows : t.gallery}</button>}
    {!gallery && mode !== 'saved' && !first && (mode === 'list' || !!value) && found.some(h=>h.item) &&
      <ResultTools hits={found} context={mode === 'list' || scope === 'window' ? context : undefined} library={library} checked={checked} today={today} toggle={open => { toggle(open); if (!open) check([]) }} />}
    <div className="results" ref={rows}>
      {gallery ? <Gallery key={JSON.stringify([value,scope,savedName,group])} items={galleryItems} humanity={scope==='humanity' || mode==='list' && humanity} returning={returning}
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
        <Result query={value} item={hit.item} select={openRow} context={mode === 'list' || scope === 'window' ? context : undefined}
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
