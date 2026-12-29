import { useState, useCallback, useEffectEvent, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Bookmark, Earth, Menu, Microscope, Orbit, Search, UsersRound } from 'lucide-react'
import { catalogs, itemByKey, keyFor, solarDomain, startSolar, compactDistance, type Item, type Section, type Timeline } from './catalog'
import { applyLanguage, initialLanguage, languageKey, type Language } from './language'
import { LanguageContext } from './locale'
import { MAP_LIMIT, MA } from './data/periods'
import { humanDomain, humanPeriods, startHumanity } from './data/humanity'
import { focusDate, frame, historyDomain, startHistory, limit, type View, DAY_MS, YEAR, calendarMode, intersects, nearest, eventTime } from './scale'
import { History, arrange } from './History'
import { bandView, subdivisions } from './bands'
import { Solar, visibleBodies } from './Solar'
import { Micro } from './Micro'
import { Cosmos, initialScene, initialCamera } from './space/Cosmos'
import { sceneFor, type Model } from './space/scene'
import { ParticleTable, PeriodicTable } from './MicroTables'
import { IconButton } from './Controls'
import { contains, type Bounds } from './map/bounds'
import { MapPanel } from './map/MapPanel'
import { useWidth } from './navigation'
import { Filters, Help, Info, Modal, PeriodInfo, PeriodList, Results, Scales, Systems } from './Panels'
import { LibraryTools, SaveView, linkFor, readLink, resolveView, useLibrary, type Snapshot } from './library'
import { OfflinePanel, useOffline } from './offline'
import type { HistoryEvent } from './data/history'
import { categories as allCategories, includesEvent, packTopics, expandTopics, humanTopics, humanTopic, inHumanity, type Topic } from './topics'
import { warmSearch, type Band, type Table } from './search'
import { catalogReady, loadCatalog } from './catalog'
import type { Scope } from './data/indexes'

type Panel = 'search' | 'list' | 'filters' | 'saved' | 'period' | 'periods' | 'map' | 'system' | 'scale' | 'go' | 'help' | 'view' | 'offlinePanel'
type InstallEvent = Event & { prompt: () => Promise<unknown> }
const allKinds = Object.keys(catalogs.ru.kinds)
const tours = [
  [['history/galileo', 'timeToOrbit'], ['solar/ganymede', 'orbitToTime'], ['history/juice', 'juiceQuestion']],
  [['history/voyager', 'voyageQuestion'], ['history/heliopause', 'boundaryQuestion'], ['solar/voyager-1', 'probeQuestion']],
] as const

export function sectionFromHash(): Section {
  if (location.hash === '#humanity') return 'humanity'
  if (location.hash === '#micro' || location.hash.startsWith('#micro/')) return 'micro'
  return location.hash === '#distances' ? 'distances' : 'history'
}

function microFromHash() {
  return catalogs.ru.microById.get(location.hash.slice('#micro/'.length))?.id ?? 'cell'
}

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

type TimeState = View & { day?: number; filters: string[]; region: Bounds | null; target?: string; previous?: Snapshot }
const domains = { history: historyDomain, humanity: humanDomain }
const defaults = { history: allCategories, humanity: [...humanTopics] }
function timeState(key: Timeline, initial?: Snapshot): TimeState {
  if (initial?.section === key) return { focus: initial.focus, span: initial.span, day: initial.day,
    region: initial.region ?? null, target: initial.target,
    filters: key === 'humanity' ? initial.filters : packTopics(expandTopics(initial.filters)) }
  return { ...(key === 'humanity' ? startHumanity : startHistory), region: null, filters: defaults[key] }
}

function timeFrame(time: TimeState, key: Timeline, today: number) {
  const focus = time.day === undefined ? time.focus : (time.day - today) / DAY_MS / YEAR
  return frame({ focus, span: time.span }, domains[key])
}

const resumeKey = 'scale-last-view'
function lastView(today: number, raw: string | null) {
  try { return resolveView(JSON.parse(raw ?? 'null'), today) } catch { return }
}

export function App() {
  const [today, setToday] = useState(todayAtUTC)
  const [link] = useState(() => readLink(today))
  const initial = link?.view
  const [lang, setLang] = useState(initialLanguage)
  const { t, categories, humanFilters, kinds, chronology, periods: earthPeriods, bodies, system, related, byId, micro, microById } = catalogs[lang]
  const width = useWidth()
  const [section, setSection] = useState<Section>(initial?.section ?? sectionFromHash())
  const [microId, setMicroId] = useState(initial?.section === 'micro' ? initial.target.slice(6) : microFromHash())
  const topic = microById.get(microId)!
  const isHuman = section === 'humanity'
  const timeline = isHuman ? 'humanity' : 'history'
  const domain = domains[timeline]
  const [times, setTimes] = useState(() => ({ history: timeState('history', initial), humanity: timeState('humanity', initial) }))
  const time = times[timeline]
  const { filters: topics, region, target: timeTarget, previous: previousTime } = time
  const updateTime = useCallback((patch: Partial<TimeState>, key: Timeline = timeline) => {
    setTimes(previous => ({ ...previous, [key]: { ...previous[key], ...patch } }))
  }, [timeline])
  const setTopics = (filters: string[]) => updateTime({ filters })
  const [space, setSpace] = useState<View>(initial?.section === 'distances' ? initial : startSolar)
  const [model, setModel] = useState<Model | undefined>(initial?.model)
  const [table, showTable] = useState<Table>()
  const camera = useRef({yaw:0,pitch:0,zoom:1})
  const scene = useMemo(() => model && sceneFor(model.level,bodies,model.cut,
    model.example && model.example !== 'milky-way' ? byId.get(model.example) : undefined),
    [model?.level, model?.cut, model?.example, bodies, byId])
  useLayoutEffect(() => {
    if (model) camera.current = model.camera ? {...model.camera} : initialCamera(model)
  }, [model])
  const [parent, setParent] = useState(initial?.section === 'distances' ? initial.parent : undefined)
  const [units, setUnits] = useState<Record<string, boolean>>(initial?.section === 'distances' ? { [parent ?? 'sun']: !!initial.km } : {})
  const km = units[parent ?? 'sun'] ?? !!parent
  const [previousSun, rememberSun] = useState({ view: startSolar, types: allKinds })
  const [types, setTypes] = useState(initial?.section === 'distances' ? initial.filters : allKinds)
  const [panel, show] = useState<Panel | null>(null)
  const [selection, select] = useState(link?.item)
  const [searchTimeline, setSearchTimeline] = useState<Timeline>()
  const [solarTarget, pinSpace] = useState(initial?.section === 'distances' ? initial.target : undefined)
  const [sequence, setSequence] = useState<string[]>([])
  const [searchId, resetSearch] = useState(0)
  const [group, setGroup] = useState<string[]>()
  const [wholeList, setWholeList] = useState(false)
  const [spot, setSpot] = useState<string>()
  const [spread, setSpread] = useState(initial?.section === 'distances' ? initial.spread : undefined)
  const [first, compare] = useState(link?.first)
  const [temporary, setTemporary] = useState(false)
  const [tour, setTour] = useState<{ index: number; step: number }>()
  const [notice, notify] = useState('')
  const [reading, setReading] = useState(readingMode)
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement)
  const [installer, setInstaller] = useState<InstallEvent>()
  const offline = useOffline()
  const library = useLibrary(today)
  const { saved } = library
  const isSolar = section === 'distances'
  const isMicro = section === 'micro'
  const blocked = !!panel || !!selection || !!table
  const initiator = useRef<HTMLElement | null>(null)
  const returnToScale = useRef(false)
  const nested = useRef(false)
  const popping = useRef(false)
  const request = useRef(0)
  const [loader,setLoader] = useState<{ failed: boolean; retry: () => void }>()
  function ensure(scope: Scope, done?: () => void) {
    const n = ++request.current
    if (catalogReady(scope)) {
      setLoader(undefined)
      done?.()
      return
    }
    const retry = () => ensure(scope, done)
    setLoader({failed:false,retry})
    void loadCatalog(scope).then(() => {
      if (n !== request.current) return
      setLoader(undefined)
      done?.()
    }, () => {
      if (n === request.current) setLoader({failed:true,retry})
    })
  }

  useLayoutEffect(() => applyLanguage(lang), [lang])
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('reading', reading)
  }, [reading])
  useLayoutEffect(() => {
    if (blocked) return
    const node = initiator.current
    if (node || returnToScale.current) {
      const dest = !returnToScale.current && node?.isConnected ? node : document.querySelector<HTMLElement>('.focus-value, .micro h1')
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
    if (p === 'list') { setGroup(undefined); setWholeList(false) }
    if (p === 'search' || p === 'saved') {
      show(null)
      ensure('all', () => show(p))
    }
    else show(p)
  }

  function openTable(table: Table) {
    window.history.pushState({table}, '', location.href)
    showTable(table)
  }
  function enterScene(next: Model) {
    if (window.history.state?.model) window.history.replaceState({model:next}, '', location.href)
    else window.history.pushState({model:next}, '', location.href)
    setModel(next)
  }
  function exitScene() {
    if (window.history.state?.model) window.history.back()
    else setModel(undefined)
  }

  function simpleURL(s: Section, id = microId) {
    const url = new URL(location.href)
    for (const k of ['item','view','v','compare']) url.searchParams.delete(k)
    url.hash = s === 'micro' && id !== 'cell' ? 'micro/' + id : s
    return url
  }

  function close() {
    if (selection && first && selection !== first) compare(undefined)
    if (nested.current) {
      nested.current = false
      popping.current = true
      window.history.back()
    } else if (location.search && readLink(today)) {
      window.history.pushState(null, '', simpleURL(section))
    }
    select(undefined)
    setSearchTimeline(undefined)
    setTour(undefined)
    setSpot(undefined)
    show(null)
    library.dismiss()
  }

  const visitHistory = useEffectEvent(() => {
    if (popping.current) { popping.current = false; return }
    if (table) { showTable(undefined); return }
    if (window.history.state?.table) { showTable(window.history.state.table); return }
    const id = window.history.state?.detail
    if (id && getItem(id)) {
      nested.current = true
      select(id)
      return
    }
    select(undefined)
    setSpot(undefined)
    setTour(undefined)
    if (nested.current) {
      nested.current = false
      return
    }
    show(null)
    setLang(initialLanguage())
    const shared = readLink(todayAtUTC())
    compare(shared?.first)
    if (shared) {
      applyView(shared.view)
      setSection(shared.view.section)
      select(shared.item)
    } else {
      setModel(window.history.state?.model)
      const section = sectionFromHash()
      if (section === 'micro') setMicroId(microFromHash())
      setSection(section)
    }
  })
  useEffect(() => {
    const sync = () => setFullscreen(!!document.fullscreenElement)
    const updateDay = () => setToday(todayAtUTC())
    const timer = setInterval(updateDay, 60_000)
    const remember = (e: Event) => { e.preventDefault(); setInstaller(e as InstallEvent) }
    const hash = () => {
      const scope = new URLSearchParams(location.search).has('item') ? 'all' : sectionFromHash()
      if (catalogReady(scope)) visitHistory()
      else void loadCatalog(scope).then(() => visitHistory(), () => location.reload())
    }
    window.addEventListener('beforeinstallprompt', remember)
    window.addEventListener('popstate', hash)
    window.addEventListener('focus', updateDay)
    document.addEventListener('visibilitychange', updateDay)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      clearInterval(timer)
      window.removeEventListener('beforeinstallprompt', remember)
      window.removeEventListener('popstate', hash)
      window.removeEventListener('focus', updateDay)
      document.removeEventListener('visibilitychange', updateDay)
      document.removeEventListener('fullscreenchange', sync)
    }
  }, [])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (blocked || e.isComposing || e.target instanceof HTMLInputElement || document.querySelector('.micro-dialog[open]')) return
      if (e.key === '/' || ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK'))) {
        e.preventDefault()
        open('search')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [blocked])

  function navigate(s: Section, scene?: Model, id = microId) {
    ensure(s)
    setModel(scene)
    if (s === 'micro') setMicroId(id)
    if (blocked) returnToScale.current = true
    setSection(s)
    const url = simpleURL(s, id)
    if (location.href !== url.href && (s !== section || !nested.current)) {
      if (nested.current) window.history.replaceState(null, '', url)
      else window.history.pushState(null, '', url)
      nested.current = false
    }
    if (scene) enterScene(scene)
    else if (model && window.history.state?.model && s === section) exitScene()
    close()
  }

  const clock = timeFrame(time, timeline, today)
  const changeTime = useCallback((v: View, anchor?: number | null, event?: HistoryEvent, exactWindow = false, key: Timeline = timeline) => {
    const next = limit(v, domains[key])
    const time = times[key]
    const stationary = next.focus === timeFrame(time, key, today).focus && anchor === undefined
    const calendar = calendarMode(next, today, key === 'humanity') || event?.date || event?.year
    const relative = event && !event.date && !event.year
    const day = relative || anchor === null ? undefined : anchor ?? (stationary && !exactWindow ? time.day :
      !exactWindow && next.focus !== 0 && calendar ? today + Math.round(next.focus * YEAR) * DAY_MS : undefined)
    updateTime({ ...next, day, target: event ? keyFor(event) : stationary ? time.target : undefined,
      ...(next.span > MAP_LIMIT && { region: null }) }, key)
  }, [today, timeline, times, updateTime])
  const eras = useMemo(() => humanPeriods(today, lang), [today, lang])
  const periods = isHuman ? eras : earthPeriods
  const period = periods.find(p => -clock.focus > p.end) ?? periods[periods.length - 1]
  const events = useMemo(() => chronology(today, true), [chronology, today])
  const timelines = useMemo(() => ({ history: events.filter(e => !e.humanOnly), humanity: events.filter(inHumanity) }), [events])
  const history = timelines[timeline]
  const themed = useMemo(() => {
    const active = new Set(isHuman ? topics : expandTopics(topics))
    return history.filter(e => active.has(isHuman ? humanTopic(e) : e.topic))
  }, [history, topics, isHuman])
  const eraEvents = useMemo(() => region ? themed.filter(e => inRegion(e, region)) : themed, [region, themed])
  const inRange = (e: HistoryEvent) => intersects(e, clock.start, clock.end)
  const spaceSystem = useMemo(() => system(parent), [parent, system])
  const options = useMemo(() => {
    const present = new Set(spaceSystem.objects.map(b => b.kind))
    return Object.fromEntries(Object.entries(kinds).filter(([key]) => present.has(key as keyof typeof kinds)))
  }, [spaceSystem, kinds])
  const solar = frame(space, spaceSystem.domain)
  const filtered = useMemo(() => types.length === allKinds.length ? spaceSystem.objects :
    spaceSystem.objects.filter(b => types.includes(b.kind)), [spaceSystem, types])
  const changeSpace = useCallback((v: View) => { if (v.focus !== space.focus) pinSpace(undefined); setSpace(limit(v, spaceSystem.domain)) }, [spaceSystem, space.focus])
  const clearHistory = () => updateTime({ filters: defaults[timeline], region: null })
  const jump = (p: Band) => {
    const key = p.humanity ? 'humanity' : panel === 'periods' ? timeline : 'history'
    changeTime(bandView(p.start, p.end, !!p.humanity), undefined, undefined, true, key)
    navigate(key)
  }
  const preset = (v: View) => {
    if (parent) setTypes(previousSun.types)
    setParent(undefined)
    pinSpace(undefined)
    if (parent) setSpread(undefined)
    setSpace(limit(v, solarDomain))
    close()
  }
  function keepSun() {
    if (!parent) rememberSun({ view: space, types })
  }
  function openSystem(id: string, list = false) {
    keepSun()
    pinSpace(undefined)
    if (id !== parent && byId.get(spread ?? '')?.parent !== id) setSpread(undefined)
    setParent(id)
    setSpace(system(id).initial)
    if (id !== parent || list) setTypes(allKinds)
    navigate('distances')
    if (list) {
      show('list')
      setWholeList(true)
      setGroup(undefined)
    }
  }
  function detail(item: Item, order: string[] = [], scope?: Timeline) {
    if (!blocked) initiator.current = document.activeElement as HTMLElement
    if (panel && !nested.current) {
      window.history.pushState({ detail: keyFor(item) }, '', location.href)
      nested.current = true
    }
    setSequence(order)
    setSearchTimeline(scope)
    select(keyFor(item))
  }
  function destination(item: HistoryEvent): Timeline {
    return item.humanOnly || (searchTimeline ?? timeline) === 'humanity' && inHumanity(item) ? 'humanity' : 'history'
  }
  function withTopic(key: Timeline, item: HistoryEvent) {
    const filters = times[key].filters
    if (key === 'humanity') return filters.includes(humanTopic(item)) ? filters : [...filters, humanTopic(item)]
    return includesEvent(filters, item) ? filters : packTopics([...expandTopics(filters), item.topic])
  }
  function locate(item: Item, whole = false) {
    if ('chapter' in item) return navigate('micro', undefined, item.id)
    const adjustments = []
    if ('age' in item) {
      const key = destination(item)
      const { region, filters } = times[key]
      const next = withTopic(key, item)
      if (next !== filters) {
        updateTime({filters: next}, key)
        adjustments.push(t[item.topic])
      }
      if (region && !inRegion(item, region)) { updateTime({region: null}, key); adjustments.push(t[region.label]) }
      const span = whole ? (item.age - item.endAge!) * 1.15 : item.date || item.year ? Math.max(3, (item.age - (item.endAge ?? item.age)) * 1.2) :
        item.age === 0 ? 150 : Math.max(50, Math.min(item.age * .6, 250 * MA))
      const age = item.year || whole ? (item.age + item.endAge!) / 2 : item.age
      changeTime({ focus: -age, span: !whole && region && inRegion(item, region) ? Math.min(span, MAP_LIMIT) : span }, undefined, item, false, key)
      navigate(key)
    } else {
      const { domain, objects } = system(item.parent)
      const span = item.toAu ? (item.toAu - item.au) * 1.65 : item.au === 0 ? startSolar.span : item.au * .7
      if (item.parent && !parent) keepSun()
      setSpace(limit({ focus: (item.au + (item.toAu ?? item.au)) / 2, span }, domain))
      setParent(item.parent)
      if (byId.get(spread ?? '')?.parent !== item.parent) setSpread(undefined)
      pinSpace(keyFor(item))
      if (types.length !== allKinds.length) {
        const applicable = types.filter(kind => objects.some(b => b.kind === kind))
        if (!applicable.includes(item.kind)) {
          applicable.push(item.kind)
          adjustments.push(kinds[item.kind].title)
        }
        setTypes(applicable)
      }
      navigate('distances')
    }
    if (adjustments.length) notify(t.removed + ' · ' + adjustments.join(', '))
  }

  const target = isSolar ? solarTarget : timeTarget
  const inWindow = useMemo(() => {
    if (isSolar || isMicro) return []
    const events = eraEvents.filter(inRange)
    // At calendar zoom the selected day comes first, then dated entries, then broader estimates.
    if (clock.span <= 1) {
      const priority = (e: HistoryEvent) => e.year ? 2 : e.date && Math.abs(e.age + clock.focus) < 0.5 / YEAR ? 0 : 1
      events.sort((a, b) => priority(a) - priority(b))
    }
    return events
  }, [isSolar, isMicro, eraEvents, clock.start, clock.end, clock.span, clock.focus])
  const current = useMemo(() => isMicro ? micro.filter(x => x.chapter === topic.chapter) :
    scene ? [...scene.members].map(id => byId.get(id)!) : isSolar ? visibleBodies(filtered, solar) : inWindow,
    [isMicro, micro, topic.chapter, isSolar, filtered, solar.start, solar.end, inWindow, scene, byId])
  const viewTarget = target && (scene ? visibleBodies(filtered,solar) : current).some(item => keyFor(item) === target) ? target : undefined
  const activeSpread = spread && byId.get(spread)?.parent === parent ? spread : undefined
  const snapshot: Snapshot = isMicro ? { section, target: keyFor(topic) } : isSolar
    ? { section, parent, km, filters: types, focus: solar.focus, span: solar.span, target: viewTarget,
      spread: activeSpread, model:model && {...model,camera:{...camera.current}} }
    : { section, region, filters: topics, day: time.day, focus: clock.focus, span: clock.span, target: viewTarget }
  const [last] = useState(() => {
    try { return localStorage.getItem(resumeKey) } catch { return null }
  })
  const resume = useMemo(() => lastView(today,last),[today,last,chronology])
  const initialSnapshot = useRef(JSON.stringify(snapshot))
  const remember = useEffectEvent(() => {
    if (!catalogReady(section)) return
    const json = JSON.stringify(snapshot.model ? {...snapshot, model:{...snapshot.model,camera:camera.current}} : snapshot)
    if (json === initialSnapshot.current) return
    try { localStorage.setItem(resumeKey, json); initialSnapshot.current = json } catch { /* Optional preference. */ }
  })
  useEffect(() => {
    const onHide = () => remember()
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [])
  useEffect(() => {
    const timer = setTimeout(() => remember(), 450)
    return () => clearTimeout(timer)
  }, [section, microId, time, space, model, types, km, parent, spread])
  const resumeLabel = resume && (resume.section === 'micro' ? microById.get(resume.target.slice(6))?.title :
    resume.section === 'distances' ? [byId.get(resume.model?.example ?? resume.parent ?? 'sun')?.title,
      resume.model ? '3D' : compactDistance(resume.focus,!!resume.km,lang)].join(' · ') :
      focusDate(-timeFrame(timeState(resume.section,resume),resume.section,today).focus,resume.span,today,lang,resume.section==='humanity'))
  function applyView(v: Snapshot) {
    setModel(v.model)
    if (v.section === 'micro') {
      setMicroId(v.target.slice(6))
    } else if (v.section !== 'distances') {
      updateTime({ ...timeState(v.section, v), previous: undefined }, v.section)
    } else {
      if (v.parent) keepSun()
      setSpace(limit(v, system(v.parent).domain))
      pinSpace(v.target)
      setSpread(v.spread)
      setTypes(v.filters)
      setParent(v.parent)
      setUnits({ ...units, [v.parent ?? 'sun']: !!v.km })
    }
  }
  function restore(v: Snapshot) {
    applyView(v)
    navigate(v.section, v.model, v.section === 'micro' ? v.target.slice(6) : undefined)
  }
  const items = useMemo(() => isMicro ? [...micro, ...events, ...bodies] :
    isSolar ? [...bodies, ...events, ...micro] : [...events, ...bodies, ...micro], [isMicro, isSolar, micro, bodies, events])
  useEffect(() => warmSearch(items, lang), [items, lang])
  const dates = useMemo(() => new Map(events.map(item => [item.id, item])), [events])
  const getItem = (key: string) => itemByKey(key, dates, byId, microById)
  const item = getItem(selection ?? '')
  const position = sequence.indexOf(selection ?? '')
  const browse = (i: number) => {
    const id = sequence[i]
    window.history.replaceState({detail: id}, '', location.href)
    select(id)
  }
  const lookup = (ids: string[]) => ids.flatMap(id => getItem(id) ?? [])
  const counts: Record<string, number> = {}
  if (panel === 'filters') for (const e of isSolar ? visibleBodies(spaceSystem.objects, solar) : history.filter(e => inRange(e) && inRegion(e, region))) {
    const key = 'age' in e ? e.category : e.kind
    counts[key] = (counts[key] ?? 0) + 1
    if ('age' in e) {
      const topic = isHuman ? humanTopic(e) : e.topic
      counts[topic] = (counts[topic] ?? 0) + 1
    }
  }
  const choices: Record<string, { title: string; color: string }> = isSolar ? options : isHuman ? humanFilters : categories
  const active = isSolar ? types.filter(key => key in options) : topics
  const narrowed = !isMicro && !model && !Object.keys(choices).every(key => active.includes(key))
  const chips = narrowed ? active.map(k => ({ title: choices[k]?.title ?? t[k as Topic], remove: () => {
    const next = active.length === 1 ? undefined : active.filter(id => id !== k)
    if (isSolar) setTypes(next ?? allKinds)
    else setTopics(next ?? defaults[timeline])
  }})) : []
  if (!isSolar && !isMicro && region) chips.unshift({title: t.box + ' · ' + t[region.label], remove: () => updateTime({region: null})})
  const conditions = chips.map(chip => chip.title).join(', ')
  const mapped = useMemo(() => themed.filter(e => e.lat !== undefined), [themed])
  const closeUp = frame({focus: clock.focus, span: MAP_LIMIT}, domain)
  const startMap = (view: View) => { updateTime({previous: previousTime ?? snapshot}); changeTime(view, view.focus === 0 ? null : undefined) }
  const place = spot ? dates.get(spot) : undefined
  const placeKey = place ? destination(place) : timeline
  const placeClock = placeKey === timeline ? clock : timeFrame(times[placeKey], placeKey, today)
  const nearby = place && (placeClock.span > MAP_LIMIT || !intersects(place, placeClock.start, placeClock.end))
    ? frame({focus: -place.age, span: Math.min(MAP_LIMIT, Math.max(150, place.age * .6))}, domains[placeKey])
    : placeClock
  const placeTopics = place ? withTopic(placeKey, place) : topics
  const places = place ? timelines[placeKey].filter(e => (placeKey === 'humanity' ? placeTopics.includes(humanTopic(e)) : includesEvent(placeTopics, e))
    && e.lat !== undefined && intersects(e,nearby.start,nearby.end))
    : panel === 'map' && clock.span <= MAP_LIMIT ? mapped.filter(inRange) : []
  const mapProps = {
    spanLabel: place ? focusDate(-nearby.start, nearby.span, today, lang, placeKey === 'humanity') + ' – ' + focusDate(-nearby.end, nearby.span, today, lang, placeKey === 'humanity') : undefined,
    points: places.map(e => ({
      location: [e.location, t[e.placeType!], e.lat + '°, ' + e.lon + '°',
        e.coordinateStep ? t.roundedCoordinates + ' ' + e.coordinateStep.toLocaleString(lang) + '°' : t.approximatePlace].filter(Boolean).join(' · '),
      source: e.coordinateSource, reference: e.source,
      id: e.id, title: e.title, lat: e.lat!, lon: e.lon!, caption: eventTime(e, lang) + ' · ' + categories[e.category].title,
    })),
    value: region, onClose: close, onApply: (value: Bounds | null) => {
      if (place) {
        updateTime({ previous: snapshot, filters: placeTopics }, placeKey)
        if (nearby !== placeClock) changeTime(nearby, undefined, place, false, placeKey)
        navigate(placeKey)
      } else close()
      updateTime({ region: value }, placeKey)
    },
    detailItem: (id: string) => detail(dates.get(id)!, [], placeKey),
    locate: (id: string) => locate(dates.get(id)!),
    totalEvents: !place && panel === 'map' ? themed.filter(inRange).length : undefined,
    nearest: mapped.length ? () => startMap({focus: nearest(mapped, clock.focus).at, span: clock.span}) : undefined,
  }
  const error = library.error && <button className="warning" role="alert" onClick={library.dismiss}>{t[library.error]} ×</button>
  const results = panel === 'list' || panel === 'saved' || panel === 'search'
  function step(index: number, step: number) {
    setTour({index, step})
    select(tours[index][step][0])
  }

  return <LanguageContext value={lang}>
    <header className="top">
      <button className="brand" aria-label={t.brand + ' · ' + t.home} onClick={() => ensure('history', () => {
        setTimes({ ...times, history: timeState('history') })
        navigate('history')
      })}>
        <img src="/mark.svg" alt="" />{t.brand}
      </button>
      <nav className="sections" aria-label={t.sections}>
        <button aria-current={section === 'history' ? 'page' : undefined} onClick={() => navigate('history')}><Earth />{t.history}</button>
        <button aria-current={isHuman ? 'page' : undefined} onClick={() => navigate('humanity')}><UsersRound />{t.humanity}</button>
        <button aria-current={isMicro ? 'page' : undefined} onClick={() => navigate('micro')}><Microscope />{t.micro}</button>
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
    {loader && <div className="chips" role={loader.failed ? 'alert' : 'status'}>
      {loader.failed ? <><span>{t.catalogFailure}</span><button onClick={loader.retry}>{t.retry}</button></> :
        <><progress /><span>{t.loadingCatalog}</span></>}
      <button onClick={() => {
        request.current++
        setLoader(undefined)
        if (!catalogReady(section)) window.history.back()
      }}>{t.close}</button>
    </div>}
    {(conditions || notice || first || (!isSolar && !isMicro && previousTime) || (isSolar && !model && activeSpread)) && <div className="chips">
      {chips.map(c => <button key={c.title} onClick={c.remove}>{c.title} ×</button>)}
      {conditions && <button onClick={isSolar ? () => setTypes(allKinds) : clearHistory}>{t.clearFilters}</button>}
      {notice && <span role="status">{notice}</span>}
      {first && <button onClick={() => compare(undefined)}>{getItem(first)?.title} · {t.chooseSecond} ×</button>}
      {!isSolar && !isMicro && previousTime && <button onClick={() => { updateTime({ previous: undefined }); restore(previousTime) }}>{t.mapReturn}</button>}
      {isSolar && !model && activeSpread && <button onClick={() => setSpread(undefined)}>{t.spread} · {byId.get(activeSpread)?.title} ×</button>}
    </div>}
    {!catalogReady(section) ? null : isMicro ? <Micro topic={topic} change={id => navigate('micro', undefined, id)} blocked={blocked} detail={() => detail(topic)} openTable={openTable}
      saved={saved.includes(keyFor(topic))} readable={library.readable}
      bookmark={() => library.merge([keyFor(topic)], saved.includes(keyFor(topic)))} />
    : !isSolar ?
      <History key={timeline} view={clock} today={today} width={width} change={changeTime} activePeriod={period} periods={periods} jump={jump} region={region}
        todayCommand={view => changeTime(view, null)}
        visit={(view, event) => changeTime(view, undefined, event)} windowChange={v => changeTime(v, undefined, undefined, true)}
        items={eraEvents} current={inWindow} filtered={narrowed} blocked={blocked} saved={saved} clear={clearHistory} target={target}
        clearArea={() => updateTime({region:null})} missingPlaces={region && !inWindow.length ? themed.filter(e => inRange(e) && e.lat == null).length : 0}
        detail={detail} conditions={conditions} open={open} />
      : model && scene ? <Cosmos key={model.level} model={model} scene={scene} camera={camera} change={enterScene} blocked={blocked} back={exitScene} detail={detail} />
      : <Solar key={parent ?? 'sun'} view={solar} domain={spaceSystem.domain} parent={parent} change={changeSpace} explore={() => enterScene({level:initialScene(solar)})}
        preset={preset} exit={() => preset(previousSun.view)} reset={() => changeSpace(spaceSystem.initial)}
        objects={filtered} filtered={narrowed} clear={() => setTypes(allKinds)} conditions={conditions} target={target}
        km={km} setKm={value => setUnits({...units, [parent ?? 'sun']: value})} spread={activeSpread}
        width={width} blocked={blocked} open={open} list={members => { open('list'); setGroup(members.map(keyFor)) }}
        detail={b => detail(byId.get(b.id)!)} />}
    {isMicro && !blocked && error}
    {panel && <Modal key={panel === 'search' ? panel + searchId : panel} label={panel === 'list' && isSolar ? group ? t.nearby : t.objects : panel === 'periods' && isHuman ? t.humanPeriods : t[panel]} close={close} variant={panel + '-dialog'}>
      {!item && error}
      {panel === 'view' && <div className="pad">
        <h2>{t.view}</h2>
        {last && <button className="row" onClick={() => { close(); ensure('all', () => {
          const v = lastView(today,last)
          if (v) restore(v)
          else notify(t.staleViews)
        }) }}>{t.resume}<small>{resume && t[resume.section]} · {resumeLabel}</small></button>}
        <div className="quick">{[false,true].map(value =>
          <button key={String(value)} aria-pressed={reading === value} onClick={() => {
            setReading(value)
            try { localStorage.setItem('scale-reading', String(value)); setTemporary(false) } catch { setTemporary(true) }
          }}>{value ? t.reading : t.panoramas}</button>)}</div>
        {temporary && <p role="alert">{t.temporary}</p>}
        {document.fullscreenEnabled && <button className="row" onClick={() => {
          close()
          void (fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen())
        }}>{fullscreen ? t.exitFullscreen : t.fullscreen}</button>}
        <button className="row" onClick={() => show('help')}>{t.help}</button>
        <button className="row" onClick={() => show('offlinePanel')}>{t.offlinePanel}
          <small>{offline.waiting ? t.updateReady : offline.status.state === 'ready' ? t.offline : offline.status.state === 'error' ? t.offlineError :
            offline.status.state === 'idle' ? t.offlineChoice : offline.status.state === 'paused' ? t.downloadPaused : t.preparing}</small></button>
        <SaveView library={library} view={snapshot} done={() => open('saved')} />
      </div>}
      {panel === 'offlinePanel' && <div className="pad"><h2>{t.offlinePanel}</h2><OfflinePanel offline={offline} /></div>}
      {panel === 'filters' && <Filters history={section === 'history'} options={choices} counts={counts} active={active}
        timeline={isSolar ? undefined : history} focus={clock.focus} jump={(event,values) => {
          locate(event)
          setTopics(values)
        }} apply={values => {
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
      {panel === 'periods' && <PeriodList periods={periods} current={period} jump={jump} bands={subdivisions(clock,today,lang,isHuman ? eras : undefined).filter(p => -p.start < clock.end && -p.end > clock.start)} />}
      {panel === 'period' && <PeriodInfo period={period} history={history} filtered={eraEvents} clock={clock} today={today} select={detail} />}
      {panel === 'system' && <Systems select={openSystem} />}
      {(panel === 'scale' || panel === 'go') && <Scales estimate={!isSolar ? inWindow.find(e => keyFor(e) === viewTarget && !e.date && e.age > 0) ??
        (clock.span < 1 ? inWindow.find(e => e.uncertain) : undefined) : undefined} space={isSolar} view={isSolar ? solar : clock} parent={parent} today={today}
        km={km} span={panel === 'scale'} width={width} domain={isSolar ? spaceSystem.domain : domain}
        change={(v, day) => {
          if (isSolar) changeSpace(v)
          else changeTime(v, day)
          close()
        }} preset={preset} periodsMenu={() => show('periods')} />}
      {results && <Results mode={panel} title={panel === 'list' && isSolar ? group ? t.nearby : t.objects : t[panel]}
        select={detail} jump={jump} current={current} tour={i => step(i, 0)} today={today} humanity={isHuman}
        returning={selection} clock={!isSolar && !isMicro && panel === 'list' ? clock : undefined}
        openTable={openTable} openSystem={openSystem} wholeList={wholeList} first={first ? getItem(first) : undefined}
        goDate={(day, key) => {
          changeTime({focus:(day-today)/DAY_MS/YEAR,span:7/YEAR},day,undefined,false,key)
          navigate(key)
        }}
        context={isSolar ? { parent, km } : undefined}
        system={panel === 'list' && isSolar && !group ? filtered.slice().sort((a,b) => a.au - b.au) : undefined}
        shown={panel === 'list' && !isSolar ? arrange(inWindow, clock, width, target).cards.length : undefined}
        filter={key => {
          if (isSolar) setTypes(key ? [key] : allKinds)
          else if (key) setTopics([key])
          else clearHistory()
          close()
        }}
        items={panel === 'list' ? group ? lookup(group) : current : panel === 'saved' ? lookup(saved) : items}>
        {panel === 'saved' && <LibraryTools library={library} restore={restore} />}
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
      <Info item={item} connections={related(item, timelines.history)} locate={locate} close={close} collection={library.name || '★ ' + t.defaultCollection + ' · ' + t.builtin} readable={library.readable}
        page={results && position >= 0 ? { position, count: sequence.length, browse } : undefined}
        back={panel && !tour ? () => window.history.back() : undefined}
        bookmark={() => library.merge([selection!], saved.includes(selection!))} saved={saved.includes(selection!)} system={openSystem}
        place={() => panel === 'map' ? window.history.back() : setSpot(item.id)}
        compare={() => { close(); compare(first ?? selection); resetSearch(n => n + 1); open('search') }} first={first ? getItem(first) : undefined}
        link={linkFor(snapshot, selection!, lang)} pair={first && first !== selection ? linkFor(snapshot, selection!, lang, first) : undefined} spread={spread === item.id}
        toggle={() => setSpread(spread === item.id ? undefined : item.id)} />
    </Modal>}
    {table && <Modal label={t[table.type]} close={() => window.history.back()} variant={'micro-dialog ' + table.type}>
      {table.type === 'periodicTable' ? <PeriodicTable symbol={table.symbol} /> : <ParticleTable initial={table.symbol} />}
    </Modal>}
    {spot && <Modal label={t.place} close={() => setSpot(undefined)} variant="map-dialog">
      <MapPanel {...mapProps} place={spot} value={null} onClose={() => setSpot(undefined)}
        detailItem={id => { setSpot(undefined); if (id !== spot) detail(dates.get(id)!, [], placeKey) }} />
    </Modal>}
  </LanguageContext>
}
