import { useState, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Bookmark, History as HistoryIcon, Menu, Orbit, Search } from 'lucide-react'
import { catalogs, keyFor, solarDomain, startSolar, type Item, type Section } from './catalog'
import { applyLanguage, initialLanguage, languageKey, type Language } from './language'
import { LanguageContext } from './locale'
import { MAP_LIMIT, MA, periodFor } from './data/periods'
import { frame, historyDomain, startHistory, limit, type View, DAY_MS, YEAR, calendarMode, intersects, nearest, eventTime } from './scale'
import { History, arrange } from './History'
import { bandView, subdivisions } from './bands'
import { Solar, visibleBodies } from './Solar'
import { IconButton } from './Controls'
import { contains, type Bounds } from './map/bounds'
import { MapPanel } from './map/MapPanel'
import { useWidth } from './navigation'
import { Filters, Help, Info, Modal, PeriodInfo, PeriodList, Results, Scales, Systems } from './Panels'
import { LibraryTools, linkFor, readLink, useLibrary, type Snapshot } from './library'
import { OfflinePanel, useOffline } from './offline'
import type { HistoryEvent } from './data/history'
import type { Band } from './search'

type Panel = 'search' | 'list' | 'filters' | 'saved' | 'period' | 'periods' | 'map' | 'system' | 'scale' | 'go' | 'help' | 'view' | 'offlinePanel'
type InstallEvent = Event & { prompt: () => Promise<unknown> }
const allCategories = Object.keys(catalogs.ru.categories)
const allKinds = Object.keys(catalogs.ru.kinds)
const tours = [
  [['history/galileo', 'timeToOrbit'], ['solar/ganymede', 'orbitToTime'], ['history/juice', 'juiceQuestion']],
  [['history/voyager', 'voyageQuestion'], ['history/heliopause', 'boundaryQuestion'], ['solar/voyager-1', 'probeQuestion']],
] as const

function todayAtUTC() {
  const d = new Date()
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}

function readingMode() {
  try {
    const saved = localStorage.getItem('scale-reading')
    if (saved !== null) return saved === 'true'
  } catch { /* The system setting works without storage. */ }
  return matchMedia('(prefers-contrast: more)').matches
}

function inRegion(e: HistoryEvent, region: Bounds | null) {
  return !region || (e.lat !== undefined && e.lon !== undefined && contains(region, e.lat, e.lon))
}

export function App() {
  const [link] = useState(readLink)
  const initial = link?.view
  const [lang, setLang] = useState(initialLanguage)
  const { t, categories, kinds, chronology, bodies, system, related, byId } = catalogs[lang]
  const width = useWidth()
  const [section, setSection] = useState<Section>(initial?.section ?? (location.hash === '#distances' ? 'distances' : 'history'))
  const [today, setToday] = useState(todayAtUTC)
  const [time, setTime] = useState<View & {day?: number}>(initial?.section === 'history' ? initial : startHistory)
  const [space, setSpace] = useState<View>(initial?.section === 'distances' ? initial : startSolar)
  const [parent, setParent] = useState(initial?.section === 'distances' ? initial.parent : undefined)
  const [units, setUnits] = useState<Record<string, boolean>>(initial?.section === 'distances' ? { [parent ?? 'sun']: !!initial.km } : {})
  const km = units[parent ?? 'sun'] ?? !!parent
  const [previousSun, rememberSun] = useState({ view: startSolar, types: allKinds })
  const [region, setRegion] = useState<Bounds | null>(initial?.section === 'history' ? initial.region ?? null : null)
  const [topics, setTopics] = useState(initial?.section === 'history' ? initial.filters : allCategories)
  const [types, setTypes] = useState(initial?.section === 'distances' ? initial.filters : allKinds)
  const [panel, show] = useState<Panel | null>(null)
  const [selection, select] = useState(link?.item)
  const [target, pin] = useState(initial?.target)
  const [group, setGroup] = useState<string[]>()
  const [previousTime, rememberTime] = useState<typeof time>()
  const [spot, setSpot] = useState<string>()
  const [spread, setSpread] = useState<string>()
  const [first, compare] = useState<string>()
  const [tour, setTour] = useState<{ index: number; step: number }>()
  const [notice, notify] = useState('')
  const [reading, setReading] = useState(readingMode)
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement)
  const [installer, setInstaller] = useState<InstallEvent>()
  const offline = useOffline()
  const library = useLibrary()
  const { saved } = library
  const isSolar = section === 'distances'
  const blocked = !!panel || !!selection
  const initiator = useRef<HTMLElement | null>(null)
  const returnToScale = useRef(false)
  const nested = useRef(false)
  const pressed = useRef<HTMLElement | null>(null)

  useLayoutEffect(() => applyLanguage(lang), [lang])
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('reading', reading)
  }, [reading])
  useLayoutEffect(() => {
    if (blocked) return
    const node = initiator.current
    if (node || returnToScale.current) {
      const dest = !returnToScale.current && node?.isConnected ? node : document.querySelector<HTMLElement>('.focus-value')
      dest?.focus({preventScroll: true})
    }
    initiator.current = null
    returnToScale.current = false
  }, [blocked])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => notify(''), 6500)
    return () => clearTimeout(timer)
  }, [notice])

  function chooseLanguage(next: Language) {
    try { localStorage.setItem(languageKey, next) } catch { /* URL retains the preference. */ }
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    window.history.replaceState(window.history.state, '', url)
    setLang(next)
  }

  function open(p: Panel) {
    if (!blocked) initiator.current = document.activeElement as HTMLElement
    if (p === 'list') setGroup(undefined)
    show(p)
  }

  function close() {
    if (nested.current) {
      nested.current = false
      window.history.replaceState(null, '', location.href)
    }
    select(undefined)
    setTour(undefined)
    setSpot(undefined)
    show(null)
    library.dismiss()
  }

  useEffect(() => {
    const sync = () => setFullscreen(!!document.fullscreenElement)
    const updateDay = () => setToday(todayAtUTC())
    const timer = setInterval(updateDay, 60_000)
    const remember = (e: Event) => { e.preventDefault(); setInstaller(e as InstallEvent) }
    const hash = () => {
      if (nested.current) {
        nested.current = false
        select(undefined)
        setSpot(undefined)
        requestAnimationFrame(() => pressed.current?.focus({preventScroll: true}))
        return
      }
      close()
      setLang(initialLanguage())
      setSection(location.hash === '#distances' ? 'distances' : 'history')
    }
    window.addEventListener('beforeinstallprompt', remember)
    window.addEventListener('hashchange', hash)
    window.addEventListener('popstate', hash)
    window.addEventListener('focus', updateDay)
    document.addEventListener('visibilitychange', updateDay)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      clearInterval(timer)
      window.removeEventListener('beforeinstallprompt', remember)
      window.removeEventListener('hashchange', hash)
      window.removeEventListener('popstate', hash)
      window.removeEventListener('focus', updateDay)
      document.removeEventListener('visibilitychange', updateDay)
      document.removeEventListener('fullscreenchange', sync)
    }
  }, [])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (blocked || e.isComposing || e.target instanceof HTMLInputElement) return
      if (e.key === '/' || ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK'))) {
        e.preventDefault()
        open('search')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [blocked])

  function navigate(s: Section) {
    if (blocked) returnToScale.current = true
    setSection(s)
    const url = new URL(location.href)
    for (const k of ['item','view','v']) url.searchParams.delete(k)
    url.hash = s
    if (location.href !== url.href) window.history.pushState(null, '', url)
    close()
  }

  const changeTime = useCallback((v: View, anchor?: number) => {
    const next = limit(v, historyDomain)
    const day = anchor ?? (next.focus !== 0 && calendarMode(next, today) ? today + Math.round(next.focus * YEAR) * DAY_MS : undefined)
    setTime({ ...next, day })
    pin(undefined)
    if (next.span > MAP_LIMIT) setRegion(null)
  }, [today])
  const clock = frame(time.day === undefined ? time : { ...time, focus: (time.day - today) / DAY_MS / YEAR }, historyDomain)
  const period = periodFor(-clock.focus, lang)
  const history = useMemo(() => chronology(today), [chronology, today])
  const themed = useMemo(() => history.filter(e => topics.includes(e.category)), [history, topics])
  const eraEvents = useMemo(() => themed.filter(e => inRegion(e, region)), [region, themed])
  const inRange = (e: HistoryEvent) => intersects(e, clock.start, clock.end)
  const spaceSystem = useMemo(() => system(parent), [parent, system])
  const options = useMemo(() => {
    const present = new Set(spaceSystem.objects.map(b => b.kind))
    return Object.fromEntries(Object.entries(kinds).filter(([key]) => present.has(key as keyof typeof kinds)))
  }, [spaceSystem, kinds])
  const solar = frame(space, spaceSystem.domain)
  const filtered = useMemo(() => spaceSystem.objects.filter(b => types.includes(b.kind)), [spaceSystem, types])
  const changeSpace = useCallback((v: View) => { pin(undefined); setSpace(limit(v, spaceSystem.domain)) }, [spaceSystem])
  const clearHistory = () => { setTopics(allCategories); setRegion(null) }
  const jump = (p: Band) => { changeTime(bandView(p.start, p.end)); navigate('history') }
  const preset = (v: View) => {
    if (parent) setTypes(previousSun.types)
    setParent(undefined)
    pin(undefined)
    setSpace(limit(v, solarDomain))
    close()
  }
  function keepSun() {
    if (!parent) rememberSun({ view: space, types })
  }
  function openSystem(id: string) {
    keepSun()
    pin(undefined)
    setParent(id)
    setSpace(system(id).initial)
    if (id !== parent) setTypes(allKinds)
    navigate('distances')
  }
  function detail(item: Item) {
    pressed.current = document.activeElement as HTMLElement
    if (!blocked) initiator.current = pressed.current
    if (panel && !nested.current) {
      window.history.pushState({ detail: true }, '', location.href)
      nested.current = true
    }
    select(keyFor(item))
  }
  function locate(item: Item) {
    const adjustments = []
    if ('age' in item) {
      if (!topics.includes(item.category)) {
        setTopics([...topics, item.category])
        adjustments.push(categories[item.category].title)
      }
      if (region && !inRegion(item, region)) { setRegion(null); adjustments.push(t[region.label]) }
      const span = item.date || item.year ? Math.max(3, (item.age - (item.endAge ?? item.age)) * 1.2) :
        item.age === 0 ? 150 : Math.max(50, Math.min(item.age * .6, 250 * MA))
      const age = item.year ? (item.age + item.endAge!) / 2 : item.age
      changeTime({ focus: -age, span: region && inRegion(item, region) ? Math.min(span, MAP_LIMIT) : span })
      navigate('history')
    } else {
      const { domain } = system(item.parent)
      const span = item.toAu ? (item.toAu - item.au) * 1.65 : item.au === 0 ? startSolar.span : item.au * .7
      if (item.parent && !parent) keepSun()
      setSpace(limit({ focus: (item.au + (item.toAu ?? item.au)) / 2, span }, domain))
      setParent(item.parent)
      if (!types.includes(item.kind)) {
        setTypes([...types, item.kind])
        adjustments.push(kinds[item.kind].title)
      }
      navigate('distances')
    }
    pin(keyFor(item))
    if (adjustments.length) notify(t.removed + ' · ' + adjustments.join(', '))
  }

  const viewTarget = target?.startsWith(isSolar ? 'solar/' : 'history/') ? target : undefined
  const snapshot: Snapshot = isSolar
    ? { section, parent, km, filters: types, focus: solar.focus, span: solar.span, target: viewTarget }
    : { section, region, filters: topics, day: time.day, focus: clock.focus, span: clock.span, target: viewTarget }
  function restore(v: Snapshot) {
    if (v.section === 'history') {
      setTime({focus: v.focus, span: v.span, day: v.day})
      setTopics(v.filters)
      setRegion(v.span <= MAP_LIMIT ? v.region ?? null : null)
    } else {
      if (v.parent) keepSun()
      setSpace(limit(v, system(v.parent).domain))
      setTypes(v.filters)
      setParent(v.parent)
      setUnits({ ...units, [v.parent ?? 'sun']: !!v.km })
    }
    pin(v.target)
    navigate(v.section)
  }
  const items = useMemo(() => isSolar ? [...bodies, ...history] : [...history, ...bodies], [isSolar, bodies, history])
  const index = useMemo(() => new Map(items.map(item => [keyFor(item), item])), [items])
  const item = index.get(selection ?? '')
  const current = isSolar ? visibleBodies(filtered, solar) : eraEvents.filter(inRange)
  const lookup = (ids: string[]) => ids.flatMap(id => index.get(id) ?? [])
  const counts: Record<string, number> = {}
  for (const e of isSolar ? visibleBodies(spaceSystem.objects, solar) : history.filter(e => inRange(e) && inRegion(e, region))) {
    const key = 'age' in e ? e.category : e.kind
    counts[key] = (counts[key] ?? 0) + 1
  }
  const choices: Record<string, { title: string; color: string }> = isSolar ? options : categories
  const active = isSolar ? types.filter(key => key in options) : topics
  const narrowed = active.length < Object.keys(choices).length
  const chips = narrowed ? active.map(k => ({ title: choices[k].title, remove: () => {
    const next = active.length === 1 ? undefined : active.filter(id => id !== k)
    if (isSolar) setTypes(next ?? allKinds)
    else setTopics(next ?? allCategories)
  }})) : []
  if (!isSolar && region) chips.unshift({title: t.box + ' · ' + t[region.label], remove: () => setRegion(null)})
  const conditions = chips.map(chip => chip.title).join(', ')
  const mapped = themed.filter(e => e.lat !== undefined)
  const closeUp = frame({focus: clock.focus, span: MAP_LIMIT}, historyDomain)
  const startMap = (view: View) => { rememberTime(time); changeTime(view) }
  const mapProps = {
    points: (spot ? history.filter(e => e.id === spot) : mapped.filter(inRange)).map(e => ({
      id: e.id, title: e.title, lat: e.lat!, lon: e.lon!, caption: eventTime(e, lang) + ' · ' + categories[e.category].title,
    })),
    value: region, onClose: close, onApply: (value: Bounds | null) => { setRegion(value); close() },
    detailItem: (id: string) => detail(index.get('history/' + id)!),
    locate: (id: string) => locate(index.get('history/' + id)!),
    nearest: mapped.length ? () => changeTime({focus: nearest(mapped, clock.focus).at, span: clock.span}) : undefined,
  }
  const error = library.error && <button className="warning" role="alert" onClick={library.dismiss}>{t.storageError} ×</button>
  const results = panel === 'list' || panel === 'saved' || panel === 'search'
  function step(index: number, step: number) {
    setTour({index, step})
    select(tours[index][step][0])
  }

  return <LanguageContext value={lang}>
    <header className="top">
      <button className="brand" aria-label={t.brand + ' · ' + t.home} onClick={() => { clearHistory(); changeTime(startHistory); navigate('history') }}>
        <img src="/mark.svg" alt="" />{t.brand}
      </button>
      <nav className="sections" aria-label={t.sections}>
        <button aria-current={!isSolar ? 'page' : undefined} onClick={() => navigate('history')}><HistoryIcon />{t.history}</button>
        <button aria-current={isSolar ? 'page' : undefined} onClick={() => navigate('distances')}><Orbit />{t.distances}</button>
      </nav>
      <div className="utilities">
        <div className="languages" role="group" aria-label={t.language}>
          <button lang="ru" aria-label="Русский" title="Русский" aria-pressed={lang === 'ru'} onClick={() => chooseLanguage('ru')}>RU</button>
          <button lang="en" aria-label="English" title="English" aria-pressed={lang === 'en'} onClick={() => chooseLanguage('en')}>EN</button>
        </div>
        <IconButton label={t.search} action={() => open('search')}><Search /></IconButton>
        <IconButton label={t.saved} action={() => open('saved')}><Bookmark /></IconButton>
        <button className="icon menu" aria-label={t.view} title={t.view} onClick={() => open('view')}><Menu /><span>{t.view}</span></button>
      </div>
    </header>
    {(conditions || notice || first || (!isSolar && previousTime) || (isSolar && spread)) && <div className="chips">
      {chips.map(c => <button key={c.title} onClick={c.remove}>{c.title} ×</button>)}
      {conditions && <button onClick={isSolar ? () => setTypes(allKinds) : clearHistory}>{t.clearFilters}</button>}
      {notice && <span role="status">{notice}</span>}
      {first && <button onClick={() => compare(undefined)}>{index.get(first)?.title} · {t.chooseSecond} ×</button>}
      {!isSolar && previousTime && <button onClick={() => { setTime(previousTime); rememberTime(undefined); setRegion(null); pin(undefined) }}>{t.mapReturn}</button>}
      {isSolar && spread && <button onClick={() => setSpread(undefined)}>{t.spread} · {byId.get(spread)?.title} ×</button>}
    </div>}
    {!isSolar ?
      <History view={clock} today={today} width={width} change={changeTime} activePeriod={period} jump={jump} region={region}
        items={eraEvents} filtered={narrowed} blocked={blocked} saved={saved} clear={clearHistory} target={target}
        detail={detail} conditions={conditions} open={open} />
      : <Solar key={parent ?? 'sun'} view={solar} domain={spaceSystem.domain} parent={parent} change={changeSpace}
        preset={preset} exit={() => preset(previousSun.view)} reset={() => changeSpace(spaceSystem.initial)}
        objects={filtered} filtered={narrowed} clear={() => setTypes(allKinds)} conditions={conditions} target={target}
        km={km} setKm={value => setUnits({...units, [parent ?? 'sun']: value})} spread={spread}
        width={width} blocked={blocked} open={open} list={members => { open('list'); setGroup(members.map(keyFor)) }}
        detail={b => detail(byId.get(b.id)!)} />}
    {panel && <Modal key={panel} label={t[panel]} close={close} variant={panel + '-dialog'}>
      {!item && error}
      {panel === 'view' && <div className="pad">
        <h2>{t.view}</h2>
        <div className="quick">{[false,true].map(value =>
          <button key={String(value)} aria-pressed={reading === value} onClick={() => {
            setReading(value)
            try { localStorage.setItem('scale-reading', String(value)) } catch { notify(t.storageError) }
          }}>{value ? t.reading : t.panoramas}</button>)}</div>
        {document.fullscreenEnabled && <button className="row" onClick={() => {
          close()
          void (fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen())
        }}>{fullscreen ? t.exitFullscreen : t.fullscreen}</button>}
        <button className="row" onClick={() => show('help')}>{t.help}</button>
        <button className="row" onClick={() => show('offlinePanel')}>{t.offlinePanel}
          <small>{offline.waiting ? t.updateReady : offline.status.state === 'ready' ? t.offline : offline.status.state === 'error' ? t.offlineError : t.preparing}</small></button>
        <form className="save-view" onSubmit={async e => {
          e.preventDefault()
          const name = String(new FormData(e.currentTarget).get('name')).trim()
          const form = e.currentTarget
          if (name && await library.saveView(name, snapshot) && form.isConnected) show('saved')
        }}>
          <input required name="name" maxLength={70} aria-label={t.viewName} placeholder={t.viewName}
            onChange={e => e.target.setCustomValidity(!e.target.value.trim() || library.snapshots.some(s => s.name === e.target.value.trim()) ? t.viewName : '')} />
          <button className="text-button">{t.saveView}</button>
        </form>
      </div>}
      {panel === 'offlinePanel' && <div className="pad"><h2>{t.offlinePanel}</h2><OfflinePanel offline={offline} /></div>}
      {panel === 'filters' && <Filters options={choices} counts={counts} active={active} apply={values => {
        if (isSolar) setTypes(values.length === Object.keys(options).length ? allKinds : values)
        else setTopics(values)
        close()
      }} />}
      {panel === 'map' && (clock.span > MAP_LIMIT ? <div className="pad">
        <h2>{t.map}</h2>
        <button className="row" onClick={() => startMap(closeUp)}>{t.mapZoom} · {mapped.filter(e => intersects(e, closeUp.start, closeUp.end)).length}</button>
        <button className="row" onClick={() => startMap({focus: 0, span: 150})}>{t.today}</button>
        <button className="row" onClick={close}>{t.mapClose}</button>
      </div> : <MapPanel {...mapProps} />)}
      {panel === 'periods' && <PeriodList current={period} jump={jump} bands={subdivisions(clock,today,lang).filter(p => -p.start < clock.end && -p.end > clock.start)} />}
      {panel === 'period' && <PeriodInfo period={period} history={history} select={detail} />}
      {panel === 'system' && <Systems select={openSystem} />}
      {(panel === 'scale' || panel === 'go') && <Scales space={isSolar} view={isSolar ? solar : clock} parent={parent} today={today}
        km={km} span={panel === 'scale'} width={width} domain={isSolar ? spaceSystem.domain : historyDomain}
        change={(v, day) => {
          if (isSolar) changeSpace(v)
          else {
            changeTime(v, day)
            if (panel === 'scale' && v.focus === clock.focus) pin(target)
          }
          close()
        }} preset={preset} periodsMenu={() => show('periods')} />}
      {results && <Results mode={panel} title={panel === 'list' && isSolar ? group ? t.nearby : t.objects : t[panel]}
        select={detail} jump={jump} current={current} tour={i => step(i, 0)}
        context={panel === 'list' && isSolar ? { parent, km } : undefined}
        system={panel === 'list' && isSolar && !group ? filtered.slice().sort((a,b) => a.au - b.au) : undefined}
        shown={panel === 'list' && !isSolar ? arrange(eraEvents.filter(inRange), clock, width, target).cards.length : undefined}
        filter={key => {
          if (isSolar) setTypes(key ? [key] : allKinds)
          else setTopics(key ? [key] : allCategories)
          close()
        }}
        items={panel === 'list' ? group ? lookup(group) : current : panel === 'saved' ? lookup(saved) : items}>
        {panel === 'saved' && <LibraryTools key={library.name} library={library} restore={restore} />}
      </Results>}
      {panel === 'help' && <Help offline={offline} install={installer ? () => { void installer.prompt(); setInstaller(undefined) } : undefined} />}
    </Modal>}
    {item && <Modal key={selection} label={t.detail} close={close} variant="detail-dialog">
      {error}
      {tour && <div className="tour">
        <p>{tour.step + 1}/3 · {t[tours[tour.index][tour.step][1]]}</p>
        <button onClick={close}>{t.exitTour}</button>
        {tour.step < 2 && <button className="text-button" onClick={() => step(tour.index, tour.step + 1)}>{t.next} →</button>}
      </div>}
      <Info item={item} connections={related(item, history)} locate={locate} close={close} collection={library.name}
        back={panel && !tour ? () => window.history.back() : undefined}
        bookmark={() => library.merge([selection!], saved.includes(selection!))} saved={saved.includes(selection!)} system={openSystem}
        place={() => panel === 'map' ? window.history.back() : setSpot(item.id)}
        compare={() => { compare(selection); close(); show('search') }} first={first ? index.get(first) : undefined}
        link={linkFor(snapshot, selection!, lang)} spread={spread === item.id}
        toggle={() => setSpread(spread === item.id ? undefined : item.id)} />
    </Modal>}
    {spot && <Modal label={t.place} close={() => setSpot(undefined)} variant="map-dialog">
      <MapPanel {...mapProps} place={spot} value={null} onClose={() => setSpot(undefined)}
        detailItem={() => setSpot(undefined)} onApply={() => setSpot(undefined)} />
    </Modal>}
  </LanguageContext>
}
