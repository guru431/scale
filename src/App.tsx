import { useSyncExternalStore, useState, useCallback, useEffectEvent, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Bookmark, ChevronLeft, ChevronRight, Earth, Layers, Menu, Microscope, Orbit, Search, UsersRound } from 'lucide-react'
import { elevation, startDepth, type DepthView } from './data/depth'
import { probeEpoch } from './data/solar'
import { catalogs, getCatalogs, subscribeCatalog, orbitRange, distance, itemByKey, keyFor, solarDomain, startSolar, compactDistance, type Item, type Section, type Timeline } from './catalog'
import { applyLanguage, initialLanguage, languageKey, type Language } from './language'
import { LanguageContext } from './locale'
import { charts, MAP_LIMIT, MA, periodsFor } from './data/periods'
import { mainBody, mainEvent } from './data/priorities'
import { rocks } from './data/rocks'
import { guideKeys, guides } from './data/guides'
import { humanDomain, humanPeriods, startHumanity } from './data/humanity'
import { intervalIndex, yearView, focusDate, timeWindow, frame, historyDomain, startHistory, limit, type View, DAY_MS, YEAR, calendarMode, intersects, nearest, eventTime, absoluteTime } from './scale'
import { eventYear, reignEnd, reignStart } from './data/reigns'
import { measurable } from './space/stellar'
import './study.css'
import { History, arrange, cardSlots } from './History'
import { bandView, subdivisions } from './bands'
import { Solar, visibleBodies } from './Solar'
import { Micro, type MicroDialog } from './Micro'
import { tours } from './data/tours'
import { Hub, Quiz, Bridge, Gallery, Parallel, MicroZoom, StarLab, Cosmos, Tectonics, PoleHistory, Depth, LifeTree, TechTree, PeriodicTable, ParticleTable, preloadStudy } from './lazy'
import { linkScope, needsHumanity, sectionFromHash, pageURL, transition } from './route'
import { initialScene, initialCamera, sceneFor, type Model } from './space/scene'
import { IconButton } from './Controls'
import { contains, type Bounds } from './map/bounds'
import { MapPanel } from './map/MapPanel'
import { useWidth } from './navigation'
import { Info } from './Info'
import { Result, Results } from './Results'
import { Filters, Help, Modal, PeriodInfo, PeriodList, Scales, Systems } from './Panels'
import { type Lesson, type StudyState, LibraryTools, SaveView, linkFor, readLink, resolveView, useLibrary, type Snapshot } from './library'
import { OfflinePanel, useOffline } from './offline'
import type { HistoryEvent } from './data/history'
import { categories as allCategories, includesEvent, packTopics, expandTopics, humanTopics, humanTopic, inHumanity, type Topic } from './topics'
import { cellByKey, type Band, type Table } from './search'
import { catalogReady, loadCatalog } from './catalog'
import type { Scope } from './data/indexes'

type Panel = 'search' | 'list' | 'filters' | 'saved' | 'period' | 'periods' | 'map' | 'rocks' | 'poles' | 'plates' | 'guide' | 'system' | 'scale' | 'go' | 'help' | 'view' | 'offlinePanel' | 'gallery' | 'hub' | 'shortcuts'
export type Study = StudyState['key'] | 'quiz'
const studyScope: Record<Study,Scope> = { lifeTree:'history',techTree:'humanity',bridge:'distances',quiz:'all',parallel:'humanity', microZoom:'micro', starRuler:'distances', lightSphere:'all' }
type InstallEvent = Event & { prompt: () => Promise<unknown> }
const allKinds = Object.keys(catalogs.ru.kinds)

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
  useSyncExternalStore(subscribeCatalog,getCatalogs)
  const [today, setToday] = useState(todayAtUTC)
  const [link] = useState(() => readLink(today))
  const initial = link?.view
  const [lang, setLang] = useState(initialLanguage)
  const { t, categories, humanFilters, kinds, chronology, bodies: allBodies, system, related, byId, micro, microById, depths, depthById } = catalogs[lang]
  const [reference, setReference] = useState(initial?.section !== 'micro' && initial?.section !== 'depth' && !!initial?.reference)
  const [depth,setDepth] = useState<DepthView>(initial?.section==='depth' ? initial : startDepth)
  const bodies = useMemo(() => reference ? allBodies : allBodies.filter(mainBody), [reference, allBodies])
  const width = useWidth()
  const [section, setSection] = useState<Section>(initial?.section ?? sectionFromHash())
  const [microId, setMicroId] = useState(initial?.section === 'micro' ? initial.target.slice(6) : microFromHash())
  const topic = microById.get(microId)!
  const isHuman = section === 'humanity'
  const isDepth = section === 'depth'
  const isTime = section === 'history' || isHuman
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
  const [microDialog, setMicroDialog] = useState<MicroDialog>()
  const [viewLink, setViewLink] = useState('')
  const camera = useRef({yaw:0,pitch:0,zoom:1})
  const scene = useMemo(() => model && sceneFor(model.level,bodies,model.level==='web'?false:model.cut,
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
  const [rockIndex, selectRock] = useState(0)
  const [route, setRoute] = useState('')
  const paths = guides.filter(p => p.section === section)
  const guide = paths.find(p => p.id === route) ?? paths[0]!
  const languageIndex = lang === 'ru' ? 0 : 1
  const turnRock = (delta: number) => {
    if (rocks[rockIndex + delta]) selectRock(rockIndex + delta)
  }
  const [study, setStudy] = useState<Study>()
  const [params,configure]=useState<StudyState>()
  const [example,demo]=useState(false)
  const [lesson,teach]=useState<{data:Lesson;step:number}>()
  useLayoutEffect(()=>{
    if(initial?.section==='micro' && location.hash==='#micro' && initial.target!=='micro/cell') {
      const url=new URL(location.href)
      url.hash=initial.target
      window.history.replaceState(window.history.state,'',url)
    }
    if (initial?.study || initial?.table) {
      const shared=location.href
      window.history.replaceState(null,'',simpleURL(initial.section))
      if(initial.study) studyView(initial.study.key,initial.study)
      else if(initial.table) openTable(cellByKey(initial.table,lang)!.table!)
      window.history.replaceState(window.history.state,'',shared)
    }
    if(location.hash.startsWith('#collect=')) open('saved')
  },[])
  const [selection, select] = useState(link?.item)
  const [searchTimeline, setSearchTimeline] = useState<Timeline>()
  const [solarTarget, pinSpace] = useState(initial?.section === 'distances' ? initial.target : undefined)
  const [sequence, setSequence] = useState<string[]>([])
  const [searchId, resetSearch] = useState(0)
  const [group, setGroup] = useState<string[]>()
  const [wholeList, setWholeList] = useState(false)
  const [spot, setSpot] = useState<string>()
  const [spread, setSpread] = useState(initial?.section === 'distances' ? initial.spread : undefined)
  const [pair, setPair] = useState<{section:Section; keys:string[]}>()
  const [first, compare] = useState(link?.first)
  const [temporary, setTemporary] = useState(false)
  const [tour, setTour] = useState<{ index: number; step: number }>()
  const [notice, notify] = useState('')
  const [preferences,adjust]=useState(()=>{
    const defaults={font:100,motion:false,labels:false}
    try {
      const data=JSON.parse(localStorage.getItem('scale-accessibility')??'{}')
      return {font:[100,115,130].includes(data.font)?Number(data.font):100,motion:data.motion===true,labels:data.labels===true}
    } catch {return defaults}
  })
  useLayoutEffect(()=>{
    const root=document.documentElement
    root.classList.toggle('reduce',preferences.motion)
    root.classList.toggle('labels',preferences.labels)
    root.style.setProperty('--font-scale',String(preferences.font/100))
    try {localStorage.setItem('scale-accessibility',JSON.stringify(preferences))} catch { /* Session only */ }
  },[preferences])
  const [reading, setReading] = useState(readingMode)
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement)
  const [installer, setInstaller] = useState<InstallEvent>()
  const offline = useOffline()
  const library = useLibrary(today)
  const { saved } = library
  const isSolar = section === 'distances'
  const isMicro = section === 'micro'
  const blocked = !!panel || !!selection || !!table || !!microDialog || !!study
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
      const dest = !returnToScale.current && node?.isConnected ? node : document.querySelector<HTMLElement>('.focus-value, .micro h1, .depth h1, .cosmos-view button') ?? document.querySelector<HTMLElement>('.utilities button')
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
    demo(false)
    if (!blocked) initiator.current = document.activeElement as HTMLElement
    if (p === 'list') { setGroup(undefined); setWholeList(false) }
    if (p === 'search' || p === 'saved') {
      show(p)
      ensure('all')
    }
    else { setViewLink(''); show(p) }
  }

  function showMicro(dialog?: MicroDialog) {
    if (!dialog) return window.history.back()
    window.history.pushState({dialog}, '', location.href)
    setMicroDialog(dialog)
  }
  function studyView(key:Study,state?:StudyState) {
    if (!blocked) initiator.current=document.activeElement as HTMLElement
    configure(state)
    window.history.pushState({study:key,params:state},'',location.href)
    setStudy(key)
    ensure(studyScope[key])
  }
  function openTable(table: Table) {
    window.history.pushState({table}, '', location.href)
    showTable(table)
  }
  function enterScene(next: Model) {
    if (window.history.state?.model) window.history.replaceState({...window.history.state,model:next}, '', location.href)
    else {
      if (isSolar && !model && !panel) window.history.replaceState({ruler:snapshot}, '', location.href)
      window.history.pushState({model:next}, '', location.href)
    }
    setModel(next)
  }
  function exploreFromCard(next: Model) {
    if (!nested.current && !readLink(today)?.item) {
      window.history.pushState({detail:selection}, '', location.href)
    }
    nested.current = false
    show(null)
    select(undefined)
    setParent(undefined)
    setTypes(allKinds)
    if (parent) setSpace(previousSun.view)
    setSection('distances')
    ensure('distances')
    window.history.pushState({model:next,fromCard:true}, '', simpleURL('distances'))
    setModel(next)
  }
  function exitScene() {
    if (window.history.state?.model) window.history.back()
    else {
      window.history.replaceState({captureRuler:true},'',simpleURL('distances'))
      setModel(undefined)
    }
  }

  function simpleURL(s: Section, id = microId) {
    return pageURL(location.href,s,id)
  }

  function close() {
    if (panel === 'saved' || panel === 'search') { request.current++; setLoader(undefined) }
    if (selection && first && selection !== first) compare(undefined)
    if (nested.current) {
      nested.current = false
      popping.current = true
      window.history.back()
    } else if (location.search && readLink(today)?.item) {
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
    const state = window.history.state
    if(location.hash.startsWith('#collect=')) {
      nested.current=false
      select(undefined)
      showTable(undefined)
      setStudy(undefined)
      setMicroDialog(undefined)
      setSpot(undefined)
      open('saved')
      return
    }
    // A manually edited fragment can change section while a nested viewer is open.
    const samePage = sectionFromHash() === section && (!isMicro || microFromHash() === microId)
    if (samePage && state?.study) {
      configure(state.params)
      setStudy(state.study)
      ensure(studyScope[state.study as Study])
      return
    }
    if (study) {
      setStudy(undefined)
      request.current++
      setLoader(undefined)
      if (samePage) return
    }
    if (!samePage) {
      setMicroDialog(undefined)
      showTable(undefined)
      setSpot(undefined)
      nested.current = false
    }
    if (state?.dialog || samePage && microDialog) { setMicroDialog(state?.dialog); return }
    if (state?.spot) { setSpot(state.spot); return }
    if (samePage && spot) { setSpot(undefined); return }
    if (samePage && table) { showTable(undefined); return }
    if (window.history.state?.table) { showTable(window.history.state.table); return }
    const id = window.history.state?.detail
    if (id && getItem(id)) {
      nested.current = true
      setSection(sectionFromHash())
      setModel(state.underModel)
      select(id)
      return
    }
    select(undefined)
    setSpot(undefined)
    setTour(undefined)
    if (nested.current) {
      nested.current = false
      if (!state?.fromCard) return
    }
    show(null)
    setLang(initialLanguage())
    const shared = state?.ruler || state?.model ? undefined : readLink(todayAtUTC())
    compare(shared?.first)
    if (shared) {
      applyView(shared.view)
      setSection(shared.view.section)
      setSequence([])
      select(shared.item)
    } else {
      if (state?.ruler) applyView(state.ruler)
      setModel(state?.model)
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
      const url=new URL(location.href)
      const scope=linkScope(url)
      ensure(scope,()=>{
        if(scope==='history' && needsHumanity(url,catalogs.ru.eventById)) ensure('humanity',visitHistory)
        else visitHistory()
      })
    }
    if (!catalogReady(section)) ensure(section)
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

  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if (blocked || e.isComposing || (e.target instanceof Element && e.target.matches('input, textarea, select, [contenteditable=true]')) || document.querySelector('.micro-dialog[open]')) return
      if (e.key==='?' && !e.ctrlKey && !e.metaKey && !e.altKey) {e.preventDefault();open('shortcuts');return}
      if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey || ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK'))) {
        e.preventDefault()
        open('search')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [blocked])

  function navigate(s: Section, scene?: Model, id = microId) {
    setModel(scene)
    if (s === 'micro') setMicroId(id)
    if (blocked) returnToScale.current = true
    setSection(s)
    const url = simpleURL(s, id)
    const action = transition(nested.current, !!(study || table || microDialog || spot), !!model && !scene && s==='distances', location.href !== url.href)
    if (action==='capture' || action==='replace') {
      window.history.replaceState(model && s === 'distances' && !scene ? {captureRuler:true} : null, '', url)
      showTable(undefined)
      setMicroDialog(undefined)
      setStudy(undefined)
      nested.current = false
    } else if (action==='push') {
      window.history.pushState(null, '', url)
      nested.current = false
    }
    if (scene) enterScene(scene)
    close()
    ensure(s)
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
  const periods = isHuman ? eras : periodsFor(lang, clock.span)
  const period = periods.find(p => -clock.focus > p.end) ?? periods[periods.length - 1]!
  const periodIndex = periods.indexOf(period)
  const periodPage = {
    position: periodIndex, count: periods.length,
    turn: (delta: number) => {
      const next = periods[periodIndex + delta]
      if (next) changeTime(bandView(next.start, next.end, isHuman), undefined, undefined, true)
    },
  }
  const allEvents = useMemo(() => chronology(today, true), [chronology, today])
  const events = useMemo(() => reference ? allEvents : allEvents.filter(mainEvent), [allEvents, reference])
  const timelines = useMemo(() => ({ history: events.filter(e => !e.humanOnly), humanity: events.filter(inHumanity) }), [events])
  const history = timelines[timeline]
  const themed = useMemo(() => {
    const active = new Set(isHuman ? topics : expandTopics(topics))
    return history.filter(e => active.has(isHuman ? humanTopic(e) : e.topic))
  }, [history, topics, isHuman])
  const eraEvents = useMemo(() => region ? themed.filter(e => inRegion(e, region)) : themed, [region, themed])
  const inRange = (e: HistoryEvent) => intersects(e, clock.start, clock.end)
  const spaceSystem = useMemo(() => {
    const all = system(parent)
    return reference || parent ? all : { ...all, objects: all.objects.filter(mainBody) }
  }, [parent, system, reference])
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
    if ((panel || model) && !nested.current) {
      const underModel = model && {...model,camera:{...camera.current}}
      if (model && window.history.state?.model) window.history.replaceState({...window.history.state,model:underModel}, '', location.href)
      window.history.pushState({ detail:keyFor(item), underModel }, '', location.href)
      nested.current = true
    }
    else if (nested.current) window.history.replaceState({...window.history.state, spot:undefined, detail:keyFor(item)}, '', location.href)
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
  function locate(item: Item, whole = false, force?:Timeline) {
    if ('height' in item) {
      setDepth({section:'depth',focus:item.height,target:keyFor(item)})
      return navigate('depth')
    }
    if ('chapter' in item) return navigate('micro', undefined, item.id)
    if (!reference && !('age' in item ? mainEvent(item) : mainBody(item))) setReference(true)
    const adjustments = []
    if ('age' in item) {
      const key = force??destination(item)
      const { region, filters } = times[key]
      const next = withTopic(key, item)
      if (next !== filters) {
        updateTime({filters: next}, key)
        adjustments.push(t[key === 'humanity' ? humanTopic(item) : item.topic])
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

  function transferDate() {
    const other = isHuman ? 'history' : 'humanity'
    const next = limit(clock,domains[other])
    const day = time.day != null && calendarMode({...next,span:1},today,!isHuman) ? time.day : undefined
    const saved = times[other]
    const before: Snapshot = { section:other, focus:saved.focus, span:saved.span, day:saved.day, reference,
      filters:saved.filters, region:saved.region, target:saved.target }
    updateTime({ ...next, day, target:undefined, previous:before, region:next.span <= MAP_LIMIT ? saved.region : null },other)
    navigate(other)
  }

  const target = isSolar ? solarTarget : timeTarget
  const timeIndex = useMemo(()=>intervalIndex(eraEvents,e=>-e.age,e=>-(e.endAge??e.age)),[eraEvents])
  const distanceIndex = useMemo(()=>intervalIndex(filtered,b=>b.au,b=>b.toAu??b.au),[filtered])
  const visible = useMemo(()=>isSolar ? distanceIndex(solar) : [],[distanceIndex,isSolar,solar.start,solar.end])
  const inWindow = useMemo(() => {
    if (!isTime) return []
    const events = timeIndex(clock)
    // At calendar zoom the selected day comes first, then dated entries, then broader estimates.
    if (clock.span <= 1) {
      const priority = (e: HistoryEvent) => e.year ? 2 : e.date && Math.abs(e.age + clock.focus) < 0.5 / YEAR ? 0 : 1
      events.sort((a, b) => priority(a) - priority(b))
    }
    return events
  }, [isTime, eraEvents, clock.start, clock.end, clock.span, clock.focus])
  const current = useMemo(() => isDepth ? depths : isMicro ? micro.filter(x => x.chapter === topic.chapter) :
    scene ? [...scene.members].map(id => byId.get(id)!) : isSolar ? visible : inWindow,
    [isDepth, depths, isMicro, micro, topic.chapter, isSolar, filtered, solar.start, solar.end, inWindow, scene, byId])
  const viewTarget = target && (scene ? visible : current).some(item => keyFor(item) === target) ? target : undefined
  const activeSpread = spread && byId.get(spread)?.parent === parent ? spread : undefined
  const spreadBody = activeSpread ? byId.get(activeSpread) : undefined
  const spreadRange = spreadBody && orbitRange(spreadBody)
  const hiddenSpread = spreadBody && !types.includes(spreadBody.kind)
  const outsideSpread = spreadRange && (spreadRange[1] < solar.start || spreadRange[0] > solar.end)
  const snapshot: Snapshot = isDepth ? depth : isMicro ? { section, target: keyFor(topic) } : isSolar
    ? { section, parent, km, filters: types, focus: solar.focus, span: solar.span, target: viewTarget, reference,
      spread: activeSpread, model:model && {...model,camera:{...camera.current}} }
    : { section, region, filters: topics, day: time.day, focus: clock.focus, span: clock.span, target: viewTarget, reference: reference || undefined }
  useLayoutEffect(() => {
    if (isSolar && !model && window.history.state?.captureRuler) window.history.replaceState({ruler:snapshot},'',location.href)
  },[isSolar,model])
  const [last]=useState(() => {
    try { return localStorage.getItem(resumeKey) } catch { return null }
  })
  const lastSection = useMemo(() => {
    try {
      const key = JSON.parse(last ?? 'null')?.section
      if (['history','humanity','micro','distances','depth'].includes(key)) return key as Section
    } catch { /* Invalid local preference. */ }
  },[last])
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
    const update=()=>{
      remember()
      window.history.replaceState(window.history.state,'',linkFor(snapshot,selection,lang,first))
    }
    window.addEventListener('scale-update',update)
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('scale-update',update)
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [snapshot,selection,lang,first])
  useEffect(() => {
    const timer = setTimeout(() => remember(), 450)
    return () => clearTimeout(timer)
  }, [section, microId, time, space, model, types, km, parent, spread, reference, depth])
  const resumeLabel = resume && (resume.section === 'depth' ? elevation(resume.focus,lang) :
    resume.section === 'micro' ? microById.get(resume.target.slice(6))?.title :
    resume.section === 'distances' ? [byId.get(resume.model?.example ?? resume.parent ?? 'sun')?.title ?? resume.model?.example?.toUpperCase(),
      resume.model ? '3D' : compactDistance(resume.focus,!!resume.km,lang)].filter(Boolean).join(' · ') :
      focusDate(-timeFrame(timeState(resume.section,resume),resume.section,today).focus,resume.span,today,lang,resume.section==='humanity'))
  function applyView(v: Snapshot) {
    setModel(v.model)
    if (v.section === 'depth') { setDepth(v); return }
    if (v.section !== 'micro') setReference(!!v.reference)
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
    if(v.study) studyView(v.study.key,v.study)
    if(v.table) openTable(cellByKey(v.table,lang)!.table!)
  }
  const items = useMemo(() => isDepth ? [...depths,...events,...bodies,...micro] :
    isMicro ? [...micro, ...events, ...bodies,...depths] :
    isSolar ? [...bodies, ...events, ...micro,...depths] : [...events, ...bodies, ...micro,...depths], [isDepth, depths, isMicro, isSolar, micro, bodies, events])
  const dates = useMemo(() => new Map(allEvents.map(item => [item.id, item])), [allEvents])
  const getItem = (key: string) => itemByKey(key, dates, byId, microById, depthById)
  const item = getItem(selection ?? '')
  const firstItem = first ? getItem(first) : undefined
  const selectedYear = item && 'age' in item ? eventYear(item) :
    study==='parallel' ? new Date(absoluteTime(-clock.focus,today)).getUTCFullYear() : undefined
  function jumpToTime(age:number,human:boolean) {
    const key = human ? 'humanity' : 'history'
    updateTime({filters:defaults[key], region:null, target:undefined, previous:undefined},key)
    changeTime({focus:-age,span:Math.max(3,age*.03)},null,undefined,true,key)
    navigate(key)
  }
  function visitFromStudy(i:Item,scope?:Timeline) {
    locate('age' in i ? dates.get(i.id)! : i,false,scope)
    select(keyFor(i))
    setSequence([])
  }
  const lookup = (ids: string[]) => ids.flatMap(id => getItem(id) ?? [])
  function showPair(a: Item,b: Item) {
    if ([a,b].some(i => 'age' in i ? !mainEvent(i) : 'kind' in i && !mainBody(i))) setReference(true)
    const keys = [keyFor(a),keyFor(b)]
    if ('age' in a && 'age' in b) {
      const key = (a.humanOnly || b.humanOnly || timeline === 'humanity') && inHumanity(a) && inHumanity(b) ? 'humanity' : 'history'
      const start = -Math.max(a.age,b.age), end = -Math.min(a.endAge ?? a.age,b.endAge ?? b.age)
      const active = times[key].filters
      const filters = key === 'humanity' ? [...new Set([...active,humanTopic(a),humanTopic(b)])] :
        packTopics([...new Set([...expandTopics(active),a.topic,b.topic])])
      const region = times[key].region
      updateTime({filters,region:inRegion(a,region) && inRegion(b,region) ? region : null},key)
      changeTime({focus:(start+end)/2,span:(end-start)*1.25 || 1},undefined,undefined,true,key)
      setPair({section:key,keys})
      navigate(key)
    } else if ('kind' in a && 'kind' in b) {
      if (a.parent) keepSun()
      setParent(a.parent)
      setTypes(allKinds)
      if (a.parent) setUnits({...units,[a.parent]:true})
      setSpace(limit({focus:(a.au+b.au)/2,span:Math.abs(a.au-b.au)*1.25 || a.au*.2 || system(a.parent).initial.span},system(a.parent).domain))
      pinSpace(undefined)
      setPair({section:'distances',keys})
      navigate('distances')
    }
    compare(undefined)
  }
  const paired = pair?.section === section && !model ? lookup(pair.keys).map(item =>
    'kind' in item ? {title:item.title,at:item.au,label:distance(item.au,km,lang)} :
    'age' in item ? {title:item.title,at:-item.age,label:eventTime(item,lang)} : undefined
  ).filter(p => p !== undefined).sort((a,b)=>a.at-b.at) : undefined
  const pairVisible = paired && paired.length === 2 && pair!.keys.every(id => current.some(i=>keyFor(i)===id))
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
  const systemCounts = useMemo(() => {
    const total: Record<string, number> = {}
    for (const body of spaceSystem.objects) total[body.kind] = (total[body.kind] ?? 0) + 1
    return total
  }, [spaceSystem])
  function showDistances(values: string[]) {
    let start = Infinity, end = 0
    for (const b of spaceSystem.objects) {
      if (!values.includes(b.kind)) continue
      start = Math.min(start,b.au)
      end = Math.max(end,b.toAu ?? b.au)
    }
    if (start === Infinity) return
    pinSpace(undefined)
    changeSpace({ focus: (start + end)/2, span: (end - start)*1.1 || end*.2 || spaceSystem.initial.span })
  }
  const active = isSolar ? types.filter(key => key in options) : topics
  const narrowed = !isMicro && !isDepth && !model && !Object.keys(choices).every(key => active.includes(key))
  const slots = cardSlots(width)
  const [offset, setOffset] = useState(0)
  useLayoutEffect(() => {
    const index = narrowed && timeTarget ? inWindow.findIndex(e => keyFor(e) === timeTarget) : 0
    setOffset(Math.floor(Math.max(0, index) / slots) * slots)
  }, [inWindow, timeTarget, narrowed, slots])
  const pageStart = narrowed && !isSolar ? offset : undefined
  const turnCards = pageStart !== undefined && inWindow.length > slots ? (delta: number) => {
    const next = offset + slots * delta
    if (next >= 0 && next < inWindow.length) setOffset(next)
  } : undefined
  const cardItems = isTime ? eraEvents : isSolar && !scene ? filtered : isMicro ? micro : current
  const order = useMemo(() => sequence.length || !selection ? sequence : cardItems.map(keyFor), [sequence, !!selection, cardItems])
  const position = selection ? order.indexOf(selection) : -1
  const cardPage = !tour && position >= 0 && order.length > 1 ? {
    position, count: order.length, wrap: true,
    turn: (delta: number) => {
      const id = order[(position + delta + order.length) % order.length]!
      if (nested.current) window.history.replaceState({ ...window.history.state, detail: id }, '', location.href)
      else if (new URL(location.href).searchParams.has('item')) {
        window.history.replaceState(window.history.state, '', linkFor(snapshot, id, lang, first))
      }
      if (!panel && pageStart !== undefined) {
        const index = inWindow.findIndex(e => keyFor(e) === id)
        if (index >= 0) setOffset(Math.floor(index / slots) * slots)
      }
      select(id)
    },
  } : undefined
  const chips = narrowed ? active.map(k => ({ title: choices[k]?.title ?? t[k as Topic], remove: () => {
    const next = active.length === 1 ? undefined : active.filter(id => id !== k)
    if (isSolar) setTypes(next ?? allKinds)
    else setTopics(next ?? defaults[timeline])
  }})) : []
  if (isTime && region) chips.unshift({title: t.box + ' · ' + t[region.label], remove: () => updateTime({region: null})})
  const conditions = chips.map(chip => chip.title).join(', ')
  const mapped = useMemo(() => themed.filter(e => e.lat !== undefined), [themed])
  const closeUp = frame({focus: clock.focus, span: MAP_LIMIT}, domain)
  const startMap = (view: View) => { updateTime({previous: previousTime ?? snapshot}); changeTime(view, view.focus === 0 ? null : undefined) }
  function openPlace(id:string) {
    if (panel === 'map') return window.history.back()
    window.history.pushState({...window.history.state,spot:id},'',location.href)
    setSpot(id)
  }
  const place = spot ? dates.get(spot) : undefined
  const placeKey = place ? destination(place) : timeline
  const placeClock = placeKey === timeline ? clock : timeFrame(times[placeKey], placeKey, today)
  const nearby = place && (placeClock.span > MAP_LIMIT || !intersects(place, placeClock.start, placeClock.end))
    ? frame({focus: -place.age, span: Math.min(MAP_LIMIT, Math.max(150, place.age * .6))}, domains[placeKey])
    : placeClock
  const placeTopics = place ? withTopic(placeKey, place) : topics
  const points = useMemo(()=>{
    const places = place ? timelines[placeKey].filter(e => (placeKey === 'humanity' ? placeTopics.includes(humanTopic(e)) : includesEvent(placeTopics, e))
    && e.lat !== undefined && intersects(e,nearby.start,nearby.end))
    : panel === 'map' && clock.span <= MAP_LIMIT ? mapped.filter(inRange) : []
    return places.map(e => ({
      get location(){ return [e.location, t[e.placeType!], e.lat?.toLocaleString(lang,{maximumFractionDigits:6}) + '°, ' + e.lon?.toLocaleString(lang,{maximumFractionDigits:6}) + '°',
        e.coordinateStep ? t.roundedCoordinates + ' ' + e.coordinateStep.toLocaleString(lang) + '°' : t.approximatePlace].filter(Boolean).join(' · ') },
      source: e.coordinateSource, reference: e.source,
      event:e, id: e.id, title: e.title, lat: e.lat!, lon: e.lon!, get caption(){return eventTime(e,lang)+' · '+categories[e.category].title},
    }))
  },[place,placeKey,timelines,topics,nearby.start,nearby.end,panel,mapped,lang,t])
  const mapProps = {
    today,points,
    spanLabel: timeWindow(nearby, today, lang, placeKey === 'humanity'),
    value: region, onClose: close, onApply: (value: Bounds | null) => {
      if (place) {
        updateTime({ previous: snapshot, filters: placeTopics }, placeKey)
        if (nearby !== placeClock) changeTime(nearby, undefined, place, false, placeKey)
        navigate(placeKey)
      } else close()
      updateTime({ region: value }, placeKey)
    },
    detailItem: (id: string, order: string[]) => detail(dates.get(id)!, order.map(k => 'history/' + k), placeKey),
    locate: (id: string) => locate(dates.get(id)!),
    totalEvents: !place && panel === 'map' ? themed.filter(inRange).length : undefined,
    nearest: mapped.length ? () => startMap({focus: nearest(mapped, clock.focus).at, span: clock.span}) : undefined,
  }
  const error = library.error && <button className="warning" role="alert" onClick={library.dismiss}>{t[library.error]} ×</button>
  const results = panel === 'list' || panel === 'saved' || panel === 'search'
  function step(index: number, step: number) {
    setTour({index, step})
    select(tours[index]![step]![0])
  }

  function answer(index: number) {
    const route = tours[index]!
    const first = getItem(route[0][0])!, last = getItem(route[2][0])!
    if ('age' in first && first.date && 'age' in last && last.date) {
      const years = Number(last.date.slice(0,4))-Number(first.date.slice(0,4))-Number(last.date.slice(5)<first.date.slice(5))
      return eventTime(first,lang)+' → '+eventTime(last,lang)+' · '+t.fullYears+' · '+years
    }
    return 'kind' in last && last.horizons && last.au.toLocaleString(lang)+' '+t.au+' · '+probeEpoch+' TDB'
  }
  function launch(key:Study|'map'|'gallery') {
    if(key!=='map' && key!=='gallery') { studyView(key); return }
    const section=key==='map'?'humanity':'distances'
    ensure(section,()=>{
      if(section==='humanity') updateTime({...timeState('humanity'),...yearView(1812,false,today)},section)
      navigate(section)
      demo(true)
      show(key)
    })
  }
  function playLesson(data:Lesson,step=0) {
    ensure('all',()=>{
      const point=data.steps[step]
      if(!point) return
      const target=point.target
      if(typeof target==='string') {
        const card=getItem(target)
        const cell=cellByKey(target,lang)
        if(card) {
          visitFromStudy(card,'age' in card && inHumanity(card)?'humanity':undefined)
        } else if(cell?.table) { navigate('micro'); openTable(cell.table) }
        else { notify(t.staleViews); return }
      } else {
        const view=resolveView(target,today)
        if(!view) { notify(t.staleViews);return }
        restore(view)
      }
      teach({data,step})
    })
  }
  const prompt=lesson?.data.steps[lesson.step]
  const lessonBar=lesson && prompt && <aside className="lesson-bar">
    <strong>{lesson.data.name} · {lesson.step+1}/{lesson.data.steps.length}</strong>
    {prompt.question && <p>{prompt.question}</p>}
    {prompt.answer && <details key={lesson.step}><summary>{t.revealAnswer}</summary>{prompt.answer}</details>}
    <div className="quick">
      {lesson.step>0 && <button onClick={()=>playLesson(lesson.data,lesson.step-1)}>← {t.earlierStep}</button>}
      {lesson.step<lesson.data.steps.length-1 && <button onClick={()=>playLesson(lesson.data,lesson.step+1)}>{t.next} →</button>}
      <button onClick={()=>teach(undefined)}>{t.lessonEnd}</button>
    </div>
  </aside>
  const edition = <div className="quick edition">
    <button aria-pressed={!reference} onClick={() => setReference(false)}>{t.mainEdition}</button>
    <button aria-pressed={reference} onClick={() => setReference(true)}>{t.fullEdition}</button>
    {!isDepth && <button onClick={() => open('guide')}>{t.guide} ↗</button>}
  </div>
  return <LanguageContext value={lang}>
    <a className="skip" href="#scale" onClick={e=>{e.preventDefault();document.querySelector<HTMLElement>('main h1, .focus-value')?.focus()}}>{t.skipScale}</a>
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
        <button aria-current={isDepth ? 'page' : undefined} onClick={() => navigate('depth')}><Layers />{t.depth}</button>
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
    {(loader || !catalogReady(section)) && !results && !study && <div className="chips" role={!loader || loader.failed ? 'alert' : 'status'}>
      {!loader || loader.failed ? <><span>{t.catalogFailure}</span><button onClick={loader?.retry ?? (()=>ensure(section))}>{t.retry}</button></> :
        <><progress /><span>{t.loadingCatalog}</span></>}
      <button onClick={() => {
        request.current++
        setLoader(undefined)
        if (!catalogReady(section)) window.history.back()
      }}>{t.close}</button>
    </div>}
    {(conditions || notice || first || pairVisible || (isTime || isSolar) && (reference || isTime && previousTime) || (isSolar && !model && activeSpread)) && <div className="chips">
      {notice && <span role="status">{notice}</span>}
      {reference && (isTime || isSolar) && <button onClick={() => setReference(false)}>{t.fullEdition} ×</button>}
      {turnCards && <div className="card-pages">
        <IconButton label={t.previousCards} disabled={!offset} action={() => turnCards(-1)}><ChevronLeft /></IconButton>
        <span aria-live="polite">{offset + 1}–{Math.min(offset + slots, inWindow.length)} / {inWindow.length}</span>
        <IconButton label={t.nextCards} disabled={offset + slots >= inWindow.length} action={() => turnCards(1)}><ChevronRight /></IconButton>
      </div>}
      {chips.map(c => <button key={c.title} onClick={c.remove}>{c.title} ×</button>)}
      {conditions && <button onClick={isSolar ? () => setTypes(allKinds) : clearHistory}>{t.clearFilters}</button>}
      {pairVisible && <button onClick={() => setPair(undefined)}>{paired[0]!.title} ↔ {paired[1]!.title}
        {isSolar && ' · '+distance(paired[1]!.at-paired[0]!.at,km,lang)} ×</button>}
      {first && <button onClick={() => compare(undefined)}>{getItem(first)?.title} · {t.chooseSecond} ×</button>}
      {isTime && previousTime && <button onClick={() => { updateTime({ previous: undefined }); restore(previousTime) }}>{t.mapReturn}</button>}
      {isSolar && !model && spreadBody && spreadRange && (hiddenSpread || outsideSpread) && <button onClick={() => {
        if (hiddenSpread) setTypes([...types,spreadBody.kind])
        if (outsideSpread) changeSpace({ focus:spreadBody.au, span:(spreadRange[1]-spreadRange[0])*1.3 })
      }}>{hiddenSpread ? t.hiddenFilter+' · '+kinds[spreadBody.kind].title+' · '+t.restoreBody : t.beyondWindow+' · '+t.fitSpread}</button>}
      {isSolar && !model && activeSpread && <button onClick={() => setSpread(undefined)}>{t.spread} · {byId.get(activeSpread)?.title} ×</button>}
    </div>}
    {!catalogReady(section) ? null : isMicro ? <Micro dialog={microDialog} show={showMicro} zoom={()=>studyView('microZoom')} topic={topic} change={id => navigate('micro', undefined, id)} blocked={blocked} detail={() => detail(topic, micro.map(keyFor))} openTable={openTable}
      saved={saved.includes(keyFor(topic))} readable={library.readable}
      bookmark={() => library.merge([keyFor(topic)], saved.includes(keyFor(topic)))} />
    : isDepth ? <Depth view={depth} change={setDepth} detail={detail} list={()=>open('list')} blocked={blocked} library={library}/>
    : !isSolar ?
      <History tree={()=>studyView(isHuman?'techTree':'lifeTree')} pair={pairVisible ? paired : undefined} key={timeline} view={clock} today={today} width={width} change={changeTime} activePeriod={period} periods={periods} jump={jump} region={region}
        todayCommand={view => changeTime(view, null)}
        visit={(view, event) => changeTime(view, undefined, event)} windowChange={v => changeTime(v, undefined, undefined, true)}
        items={eraEvents} current={inWindow} filtered={narrowed} pageStart={pageStart} turnCards={turnCards} blocked={blocked} saved={saved} clear={clearHistory} target={target}
        clearArea={() => updateTime({region:null})} missingPlaces={region && !inWindow.length ? themed.filter(e => inRange(e) && e.lat == null).length : 0}
        detail={detail} conditions={conditions} open={open} />
      : model && scene ? <Cosmos key={model.level} model={model} scene={scene} camera={camera} change={enterScene} blocked={blocked} back={exitScene} detail={detail} measure={()=>studyView('starRuler')} />
      : <Solar pair={pairVisible ? paired : undefined} key={parent ?? 'sun'} view={solar} domain={spaceSystem.domain} parent={parent} change={changeSpace} explore={() => enterScene({level:initialScene(solar)})}
        preset={preset} exit={() => preset(previousSun.view)} reset={() => changeSpace(spaceSystem.initial)}
        visible={visible} filtered={narrowed} clear={() => setTypes(allKinds)} conditions={conditions} target={target}
        km={km} setKm={value => setUnits({...units, [parent ?? 'sun']: value})} spread={activeSpread} fit={() => showDistances(types)}
        width={width} blocked={blocked} open={open} list={members => { open('list'); setGroup(members.map(keyFor)) }}
        detail={(b, order) => detail(byId.get(b.id)!, order)} />}
    {!blocked && lessonBar}
    {(isDepth || isMicro) && !blocked && error}
    {panel && <Modal key={panel === 'search' ? panel + searchId : panel === 'period' ? period.title : panel}
      turn={panel === 'period' ? periodPage.turn : panel === 'rocks' ? turnRock : undefined}
      label={panel === 'list' && (isSolar || isDepth) ? group ? t.nearby : t.objects : panel === 'periods' && isHuman ? t.humanPeriods : t[panel]} close={close} variant={panel + '-dialog'}>
      {!item && error}
      {panel === 'plates' && <Tectonics initial={-clock.focus} openRocks={() => open('rocks')} visit={age => {
        changeTime({ focus: -age, span: Math.min(clock.span, 200*MA) })
        close()
      }}/>}
      {panel === 'poles' && <PoleHistory age={-clock.focus} visit={age => {
        changeTime({ focus: -age, span: Math.max(MA, age * .25) })
        close()
      }} />}
      {panel === 'guide' && <div className="pad catalog guide">
        <h2>{t.guide} · {t[section]}</h2>
        <div className="quick">{paths.map(p => <button key={p.id} aria-pressed={p === guide}
          onClick={() => setRoute(p.id)}>{p.label[languageIndex]}</button>)}</div>
        <div className="results" key={guide.id}>
          {guide.id === 'life' && <button className="row" onClick={()=>studyView('lifeTree')}>{t.lifeTree} ↗</button>}
          {guide.id === 'technology' && <button className="row" onClick={()=>studyView('techTree')}>{t.techTree} ↗</button>}
          {guide.id === 'poles' && <button className="row" onClick={() => open('poles')}>{t.poles} · 320 {t.millionAgo} ↗</button>}
          {guide.id === 'continents' && <button className="row" onClick={() => open('plates')}>{t.plates} ↗</button>}
          <p>{guide.about[languageIndex]} {guide.source && <a href={guide.source} target="_blank" rel="noreferrer">{t.source} ↗</a>}</p>
          {lookup(guideKeys(guide)).map(entry => <Result key={keyFor(entry)} item={entry}
            select={it => detail(it, guideKeys(guide), isHuman ? 'humanity' : 'history')} />)}
        </div>
      </div>}
      {panel==='hub' && <Hub launch={launch} start={playLesson}/>}
      {panel==='shortcuts' && <div className="pad">
        <h2>{t.shortcuts} · {t[section]}</h2>
        <p>/ · Ctrl K — {t.search}</p>
          <p>Esc — {t.close}</p>
          <p>{t.detail} · ← → · {t.previousCard} / {t.nextCard}</p>
        {isDepth && <p>↑ ↓ · Home / End — {t.depthScale}</p>}
        {!isMicro && !isDepth && <><p>← → · Shift ← → — {model?t.rotate:t.pan}</p>
          <p>+ / − — {t.zoomIn} / {t.zoomOut}</p><p>Home {model?'· '+t.resetView:' / End'}</p></>}
      </div>}
      {panel === 'view' && <div className="pad">
        <h2>{t.view}</h2>
        {isTime && <button className="row" onClick={()=>studyView(isHuman?'techTree':'lifeTree')}>{isHuman?t.techTree:t.lifeTree} ↗</button>}
        {section === 'history' && <div className="quick">
          <button onClick={() => open('plates')}>{t.plates} ↗</button>
          <button onClick={() => open('rocks')}>{t.rocks} ↗</button>
          <button onClick={() => open('poles')}>{t.poles} ↗</button>
        </div>}
        {isDepth ? <button className="row" onClick={()=>open('list')}>{t.objects} ↗</button> : <>{edition}
        <p>{t.editionHelp}</p></>}
        <div className="quick"><button onClick={()=>open('hub')}>{t.hub} ↗</button><button onClick={()=>open('shortcuts')}>? · {t.shortcuts}</button></div>
        <div className="quick study-launch">
          <button onPointerEnter={preloadStudy.gallery} onClick={()=>open('gallery')}>{t.gallery}</button>
          {isDepth ? null : isMicro ? <button onPointerEnter={preloadStudy.microZoom} onClick={()=>studyView('microZoom')}>{t.microZoom}</button> :
            <><button onPointerEnter={isSolar?preloadStudy.starRuler:preloadStudy.parallel} onClick={()=>studyView(isSolar?'starRuler':'parallel')}>{isSolar?t.starRuler:t.parallel}</button>
              <button onPointerEnter={preloadStudy.lightSphere} onClick={()=>studyView('lightSphere')}>{t.lightSphere}</button></>}
        </div>
        {isTime && clock.start >= humanDomain.min && <button className="row" onClick={transferDate}>
          {t.sameDate} · {isHuman ? t.history : t.humanity}</button>}
        <button className="row" onClick={async () => {
          const url = linkFor(snapshot,undefined,lang)
          try { await navigator.clipboard.writeText(url); setViewLink(t.copied) } catch { setViewLink(url) }
        }}>{t.linkView}</button>
        {viewLink && <p className="copy" role="status">{viewLink}</p>}
        {last && <button className="row" onClick={() => { close(); if (!lastSection) return notify(t.staleViews); ensure(lastSection, () => {
          const v = lastView(today,last)
          if (v) restore(v)
          else notify(t.staleViews)
        }) }}>{t.resume}<small>{[lastSection ? t[lastSection] : t.staleViews,resumeLabel].filter(Boolean).join(' · ')}</small></button>}
        <div className="quick">{[false,true].map(value =>
          <button key={String(value)} aria-pressed={reading === value} onClick={() => {
            setReading(value)
            try { localStorage.setItem('scale-reading', String(value)); setTemporary(false) } catch { setTemporary(true) }
          }}>{value ? t.reading : t.panoramas}</button>)}</div>
        <div className="quick">
          <label>{t.fontSize} <select value={preferences.font} onChange={e=>adjust({...preferences,font:+e.target.value})}>
            {[100,115,130].map(n=><option key={n} value={n}>{n}%</option>)}</select></label>
          <button aria-pressed={preferences.motion} onClick={()=>adjust({...preferences,motion:!preferences.motion})}>{t.lessMotion}</button>
          <button aria-pressed={preferences.labels} onClick={()=>adjust({...preferences,labels:!preferences.labels})}>{t.buttonLabels}</button>
        </div>
        {temporary && <p role="alert">{t.temporary}</p>}
        {document.fullscreenEnabled && <button className="row" onClick={() => {
          close()
          void (fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen())
        }}>{fullscreen ? t.exitFullscreen : t.fullscreen}</button>}
        <button className="row" onClick={() => show('help')}>{t.help}</button>
        <button className="row" onClick={() => show('offlinePanel')}>{t.offlinePanel}
          <small>{offline.status.state === 'unsupported' ? t.offlineUnsupported : offline.waiting ? t.updateReady : offline.status.state === 'ready' ? t.offline : offline.status.state === 'error' ? t.offlineError :
            offline.status.state === 'idle' ? t.offlineChoice : offline.status.state === 'paused' ? t.downloadPaused : t.preparing}</small></button>
        <SaveView library={library} view={snapshot} done={() => { notify(t.localSaved); open('saved') }} />
      </div>}
      {panel==='gallery' && <div className="pad">
        <h2>{t.gallery} · {t[section]}</h2>
        <Gallery example={example} humanity={isHuman} items={isDepth?depths:isSolar?bodies:isMicro?micro:history} windowItems={current} select={detail} returning={selection}/>
      </div>}
      {panel === 'offlinePanel' && <div className="pad"><h2>{t.offlinePanel}</h2><OfflinePanel offline={offline} /></div>}
      {panel === 'filters' && <Filters history={section === 'history'} options={choices} counts={counts} active={active}
        systemCounts={isSolar ? systemCounts : undefined}
        interval={isSolar ? distance(solar.start, km, lang) + ' – ' + distance(solar.end, km, lang) : timeWindow(clock, today, lang, isHuman)}
        region={!isSolar && region ? t[region.label] : null}
        timeline={isSolar ? undefined : history} focus={clock.focus} jump={(event,values) => {
          locate(event)
          setTopics(values)
        }} apply={(values, allTime) => {
        if (isSolar) {
          setTypes(values.length === Object.keys(options).length ? allKinds : values)
          if (allTime) showDistances(values)
        }
          else if (allTime) updateTime({ filters: values, region: null, target: undefined, day: undefined, focus: domain.min / 2, span: -domain.min })
        else setTopics(values)
        close()
      }} />}
      {panel === 'rocks' && <MapPanel rockIndex={rockIndex} selectRock={selectRock} turn={turnRock}
        visit={age => { changeTime({ focus: -age, span: 120 * MA }); close() }} onClose={close} />}
      {panel === 'map' && (clock.span > MAP_LIMIT ? <div className="pad">
        <h2>{t.map}</h2>
        {!isHuman && <button className="row" onClick={() => open('rocks')}>{t.rocks} ↗</button>}
        {!isHuman && <button className="row" onClick={() => open('plates')}>{t.plates} ↗</button>}
        <button className="row" onClick={() => startMap(closeUp)}>{t.mapZoom} · {mapped.filter(e => intersects(e, closeUp.start, closeUp.end)).length}</button>
        <button className="row" onClick={() => startMap({focus: 0, span: 150})}>{t.today}</button>
        <button className="row" onClick={close}>{t.mapClose}</button>
      </div> : <MapPanel example={example} {...mapProps} openRocks={isHuman ? undefined : () => open('rocks')} />)}
      {panel === 'periods' && <PeriodList periods={isHuman ? eras : charts[lang].menu} current={period} jump={jump} bands={subdivisions(clock,today,lang,isHuman ? eras : undefined).filter(p => -p.start < clock.end && -p.end > clock.start)} />}
      {panel === 'period' && <PeriodInfo period={period} history={history} filtered={eraEvents} clock={clock} today={today} select={detail} page={periodPage} />}
      {panel === 'system' && <Systems select={openSystem} />}
      {(panel === 'scale' || panel === 'go') && <Scales estimate={!isSolar ? inWindow.find(e => keyFor(e) === viewTarget && !e.date && e.age > 0) ??
        (clock.span < 1 ? inWindow.find(e => e.uncertain) : undefined) : undefined} space={isSolar} view={isSolar ? solar : clock} parent={parent} today={today}
        km={km} span={panel === 'scale'} width={width} domain={isSolar ? spaceSystem.domain : domain}
        change={(v, day) => {
          if (isSolar) changeSpace(v)
          else changeTime(v, day)
          close()
        }} preset={preset} periodsMenu={() => show('periods')} />}
      {results && <Results loading={!!loader && !loader.failed} library={library} mode={panel} title={panel === 'list' && (isSolar || isDepth) ? group ? t.nearby : t.objects : t[panel]}
        select={detail} jump={jump} current={current} tour={i => step(i, 0)} today={today} humanity={isHuman}
        returning={selection} clock={isTime && panel === 'list' ? clock : undefined}
        openTable={openTable} openSystem={openSystem} wholeList={wholeList} first={first ? getItem(first) : undefined}
        goDate={(day, key, year) => {
          const view = year ? yearView(year,false,today) : {focus:(day-today)/DAY_MS/YEAR,span:7/YEAR,day}
          changeTime(view,view.day,undefined,false,key)
          navigate(key)
        }}
        context={isSolar ? { parent, km } : undefined}
        system={panel === 'list' && isSolar && !group ? filtered.slice().sort((a,b) => a.au - b.au) : undefined}
        shown={panel === 'list' && isTime ? arrange(inWindow, clock, width, target, pageStart).cards.length : undefined}
        filter={key => {
          if (isSolar) setTypes(key ? [key] : allKinds)
          else if (key) setTopics([key])
          else clearHistory()
          close()
        }}
        items={panel === 'list' ? group ? lookup(group) : current : panel === 'saved' ? lookup(saved) : items}>
        {panel === 'search' && edition}
        {panel === 'saved' && notice === t.localSaved && <small role="status">{notice}</small>}
        {loader && (loader.failed ? <div role="alert">{t.partialCatalog} <button className="text-button" onClick={loader.retry}>{t.retry}</button></div>
          : <small>{t.loadingCatalog}</small>)}
        {panel === 'saved' && <LibraryTools start={playLesson} library={library} restore={restore} />}
      </Results>}
      {panel === 'help' && <Help offline={offline} install={installer ? () => { void installer.prompt(); setInstaller(undefined) } : undefined} />}
    </Modal>}
    {item && <Modal key={selection} label={t.detail} close={close} variant="detail-dialog"
      turn={tour ? delta => {
        if (tours[tour.index]![tour.step + delta]) step(tour.index, tour.step + delta)
      } : cardPage?.turn}>
      {error}
      {lessonBar}
      {tour && <div className="tour">
        <p>{tour.step + 1}/3 · {t[tours[tour.index]![tour.step]![1]]}</p>
        <button onClick={close}>{t.exitTour}</button>
        {tour.step > 0 && <button className="text-button" onClick={() => step(tour.index,tour.step-1)}>← {t.earlierStep}</button>}
        {tour.step === 2 && <details><summary>{t.revealAnswer}</summary>{answer(tour.index)}</details>}
        {tour.step < 2 && <button className="text-button" onClick={() => step(tour.index, tour.step + 1)}>{t.next} →</button>}
      </div>}
      <Info study={studyView} explore={exploreFromCard} both={showPair} openRelated={id=>detail(dates.get(id)!)} item={item} connections={related(item, timelines.history)} locate={locate} close={close} collection={library.name || '★ ' + t.defaultCollection + ' · ' + t.builtin} readable={library.readable}
        page={cardPage}
        back={panel && !tour ? () => window.history.back() : undefined}
        bookmark={() => library.merge([selection!], saved.includes(selection!))} saved={saved.includes(selection!)} system={openSystem}
        place={() => openPlace(item.id)}
        compare={() => { close(); compare(first ?? selection); resetSearch(n => n + 1); open('search') }} first={first ? getItem(first) : undefined}
        link={linkFor(snapshot, selection!, lang)} pair={first && first !== selection ? linkFor(snapshot, selection!, lang, first) : undefined} spread={spread === item.id}
        toggle={() => setSpread(spread === item.id ? undefined : item.id)} />
    </Modal>}
    {table && <Modal label={t[table.type]} close={() => window.history.back()} variant={'micro-dialog ' + table.type}>
      {lessonBar}
      {table.type === 'periodicTable' ? <PeriodicTable library={library} visit={id=>navigate('micro',undefined,id)} symbol={table.symbol} /> :
        <ParticleTable library={library} visit={id=>navigate('micro',undefined,id)} initial={table.symbol} />}
    </Modal>}
    {spot && <Modal label={t.place} close={() => window.history.back()} variant="map-dialog">
      <MapPanel {...mapProps} place={spot} value={null} onClose={() => window.history.back()}
        detailItem={(id,order) => { if (id === spot) window.history.back(); else { window.history.replaceState({...window.history.state,spot:undefined},'',location.href); setSpot(undefined); mapProps.detailItem(id, order) } }} />
    </Modal>}
    {study && <Modal label={t[study]} variant="study-dialog" close={()=>window.history.back()}>
      {loader && <div className="pad">
        {loader?.failed ? <p role="alert">{t.catalogFailure} <button className="text-button" onClick={loader.retry}>{t.retry}</button></p> : t.loadingCatalog}
      </div>}
      {lessonBar}
      {!catalogReady(studyScope[study]) ? null : study==='quiz' ? <Quiz saved={saved} events={events} bodies={bodies} visit={visitFromStudy}/> :
        study==='lifeTree' ? <LifeTree state={params} library={library} current={item} visit={visitFromStudy} jump={age=>jumpToTime(age,false)}/> :
        study==='techTree' ? <TechTree state={params} library={library} current={item} visit={visitFromStudy}
          year={y=>{updateTime({...timeState('humanity'),...yearView(y,false,today)},'humanity');navigate('humanity')}}/> :
        study==='bridge' ? <Bridge library={library} state={params} visit={visitFromStudy} scene={m=>navigate('distances',m)}/> :
        study==='parallel' ? <Parallel library={library} state={params} events={timelines.humanity}
        selected={item && 'age' in item ? item : undefined}
        initial={selectedYear && selectedYear>=reignStart && selectedYear<=reignEnd ? selectedYear : undefined}
        visit={visitFromStudy} openYear={year=>{
          const v=yearView(year>0?year:1-year,year<=0,today)
          updateTime({...v,filters:defaults.humanity,region:null,target:undefined,previous:undefined},'humanity')
          navigate('humanity')
        }}/> :
        study==='microZoom' ? <MicroZoom library={library} state={params} id={item && 'chapter' in item?item.id:microId} visit={id=>navigate('micro',undefined,id)}/> :
        <StarLab library={library} state={params} initial={item && 'kind' in item && (measurable(item)||item.redshift)?item:undefined}
          second={firstItem && 'kind' in firstItem?firstItem:undefined} event={item && 'age' in item?item:undefined}
          light={study==='lightSphere'} events={events} today={today} jump={jumpToTime} open={visitFromStudy} withHistory={done=>ensure('all',done)}/>}
    </Modal>}
  </LanguageContext>
}
