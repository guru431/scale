import { lazy, Suspense, useState, useCallback, useEffect, useLayoutEffect, useMemo } from 'react'
import { Bookmark, CircleHelp, History as HistoryIcon, Maximize, Minimize, Orbit, Search } from 'lucide-react'
import { catalogs, keyFor, solarDomain, startSolar, type Item, type Section } from './catalog'
import { applyLanguage, initialLanguage, languageKey, type Language } from './language'
import { LanguageContext } from './locale'
import { MAP_LIMIT, MA, periodFor, type Period } from './data/periods'
import { frame, historyDomain, startHistory, limit, type View } from './scale'
import { History } from './History'
import { bandView } from './bands'
import { Solar } from './Solar'
import { IconButton } from './Controls'
import { contains, type Bounds } from './map/bounds'
import { useWidth } from './navigation'
import { Filters, Help, Info, Modal, PeriodInfo, PeriodList, Results, Scales, Systems } from './Panels'

const RegionMap = lazy(() => import('./map/RegionMap'))
type Panel = 'search' | 'list' | 'filters' | 'saved' | 'period' | 'periods' | 'map' | 'system' | 'scale' | 'detail' | 'help'
type InstallEvent = Event & { prompt: () => Promise<unknown> }
const allCategories = Object.keys(catalogs.ru.categories)
const allKinds = Object.keys(catalogs.ru.kinds)

function readSaved(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem('scale-bookmarks') ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch { return [] }
}

function todayAtUTC() {
  const d = new Date()
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}

export function App() {
  const [lang, setLang] = useState(initialLanguage)
  const { t, categories, kinds, chronology, bodies, system, related } = catalogs[lang]
  const width = useWidth()
  const [section, setSection] = useState<Section>(location.hash === '#distances' ? 'distances' : 'history')
  const [time, setTime] = useState(startHistory)
  const [space, setSpace] = useState(startSolar)
  const [parent, setParent] = useState<string>()
  const [region, setRegion] = useState<Bounds | null>(null)
  const [topics, setTopics] = useState(allCategories)
  const [types, setTypes] = useState(allKinds)
  const [panel, show] = useState<Panel | null>(null)
  const [selection, select] = useState<Item>()
  const [collection, setCollection] = useState<{ items: Item[]; title: string }>()
  const [saved, setSaved] = useState(readSaved)
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement)
  const [offline, setOffline] = useState(false)
  const [installer, setInstaller] = useState<InstallEvent>()
  const [today, setToday] = useState(todayAtUTC)
  const isSolar = section === 'distances'
  const close = () => show(null)

  useLayoutEffect(() => applyLanguage(lang), [lang])

  function chooseLanguage(next: Language) {
    try { localStorage.setItem(languageKey, next) } catch { /* The URL retains the preference for this tab. */ }
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    window.history.replaceState(window.history.state, '', url)
    setLang(next)
  }

  useEffect(() => {
    const sync = () => setFullscreen(!!document.fullscreenElement)
    const updateDay = () => setToday(todayAtUTC())
    const timer = setInterval(updateDay, 60_000)
    const remember = (e: Event) => { e.preventDefault(); setInstaller(e as InstallEvent) }
    const hash = () => {
      close()
      setLang(initialLanguage())
      setSection(location.hash === '#distances' ? 'distances' : 'history')
    }
    window.addEventListener('beforeinstallprompt', remember)
    window.addEventListener('hashchange', hash)
    window.addEventListener('popstate', hash)
    document.addEventListener('fullscreenchange', sync)
    if ('serviceWorker' in navigator) void navigator.serviceWorker.ready.then(() => setOffline(true))
    return () => {
      clearInterval(timer)
      window.removeEventListener('beforeinstallprompt', remember)
      window.removeEventListener('hashchange', hash)
      window.removeEventListener('popstate', hash)
      document.removeEventListener('fullscreenchange', sync)
    }
  }, [])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!panel && (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) {
        e.preventDefault()
        show('search')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [panel])

  function navigate(s: Section) {
    setSection(s)
    if (location.hash !== '#' + s) window.history.pushState(null, '', '#' + s)
    close()
  }

  const changeTime = useCallback((v: View) => {
    setTime(limit(v, historyDomain))
    if (v.span > MAP_LIMIT) setRegion(null)
  }, [])
  const clock = frame(time, historyDomain)
  const period = periodFor(-clock.focus, lang)
  const history = useMemo(() => chronology(today), [chronology, today])
  const themed = useMemo(() => history.filter(e => topics.includes(e.category)), [history, topics])
  const eraEvents = useMemo(() => region ? themed.filter(e =>
    e.lat !== undefined && e.lon !== undefined && contains(region, e.lat, e.lon)) : themed, [region, themed])
  const inRange = (e: typeof history[number]) => -e.age <= clock.end && -(e.endAge ?? e.age) >= clock.start
  const spaceSystem = useMemo(() => system(parent), [parent, system])
  const options = useMemo(() => {
    const present = new Set(spaceSystem.objects.map(b => b.kind))
    return Object.fromEntries(Object.entries(kinds).filter(([key]) => present.has(key as keyof typeof kinds)))
  }, [spaceSystem, kinds])
  const solar = frame(space, spaceSystem.domain)
  const filtered = useMemo(() => spaceSystem.objects.filter(b => types.includes(b.kind)), [spaceSystem, types])
  const changeSpace = useCallback((v: View) => setSpace(limit(v, spaceSystem.domain)), [spaceSystem])
  const clearHistory = () => { setTopics(allCategories); setRegion(null) }
  const jump = (p: Period) => { changeTime(bandView(p.start, p.end)); navigate('history') }
  const preset = (v: View) => {
    if (parent) setTypes(allKinds)
    setParent(undefined)
    setSpace(limit(v, solarDomain))
    close()
  }
  function openSystem(id: string) {
    setParent(id)
    setSpace(system(id).initial)
    setTypes(allKinds)
    navigate('distances')
  }
  function list(items: Item[], title: string) {
    setCollection({ items, title })
    show('list')
  }
  function detail(item: Item) { select(item); show('detail') }
  function locate(item: Item) {
    if ('age' in item) {
      clearHistory()
      const span = item.date ? 3 : item.age === 0 ? 150 : Math.max(50, Math.min(item.age * 0.6, 250 * MA))
      changeTime({ focus: -item.age, span })
      navigate('history')
    } else {
      const { domain } = system(item.parent)
      const span = item.toAu ? (item.toAu - item.au) * 1.65 : item.au === 0 ? startSolar.span : item.au * 0.7
      setSpace(limit({ focus: (item.au + (item.toAu ?? item.au)) / 2, span }, domain))
      setParent(item.parent)
      setTypes(allKinds)
      navigate('distances')
    }
  }
  function bookmark(item: Item) {
    const id = keyFor(item)
    const next = saved.includes(id) ? saved.filter(i => i !== id) : [id, ...saved]
    setSaved(next)
    try { localStorage.setItem('scale-bookmarks', JSON.stringify(next)) } catch { /* memory-only mode */ }
  }

  const blocked = panel !== null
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
        <IconButton label={t.search} action={() => show('search')}><Search /></IconButton>
        <IconButton label={t.saved} action={() => show('saved')}><Bookmark /></IconButton>
        <i />
        {document.fullscreenEnabled && <IconButton className="expand" label={fullscreen ? t.exitFullscreen : t.fullscreen}
          action={() => { void (fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen()) }} >
          {fullscreen ? <Minimize /> : <Maximize />}
        </IconButton>}
        <IconButton label={t.help} action={() => show('help')}><CircleHelp /></IconButton>
      </div>
    </header>
    {!isSolar ?
      <History view={clock} today={today} width={width} change={changeTime} activePeriod={period} jump={jump} region={region}
        items={eraEvents} filtered={topics.length !== allCategories.length} blocked={blocked} saved={saved} clear={clearHistory}
        detail={detail} open={id => id === 'list' ? list(eraEvents.filter(inRange), t.list) : show(id)} />
      : <Solar key={parent ?? 'sun'} view={solar} domain={spaceSystem.domain} parent={parent} change={changeSpace}
        preset={preset} exit={() => preset(startSolar)} reset={() => changeSpace(spaceSystem.initial)}
        objects={filtered} filtered={types.length !== allKinds.length} clear={() => setTypes(allKinds)}
        width={width} blocked={blocked} open={show} list={list} detail={detail} />}
    {panel && <Modal key={panel} label={t[panel]} close={close} variant={panel + '-dialog'}>
      {panel === 'filters' && <Filters options={isSolar ? options : categories} active={isSolar ? types.filter(key => key in options) : topics}
        apply={values => {
          if (isSolar) setTypes(values.length === Object.keys(options).length ? allKinds : values)
          else setTopics(values)
          close()
        }} />}
      {panel === 'map' && <Suspense fallback={<div className="pad">{t.loadingMap}</div>}>
        <RegionMap value={region} onClose={close} onApply={value => { setRegion(value); close() }}
          points={themed.filter(inRange).flatMap(({ id, title, lat, lon }) => lat === undefined || lon === undefined ? [] : [{ id, title, lat, lon }])} />
      </Suspense>}
      {panel === 'periods' && <PeriodList current={period} jump={jump} />}
      {panel === 'period' && <PeriodInfo period={period} history={history} select={detail} />}
      {panel === 'system' && <Systems select={openSystem} />}
      {panel === 'scale' && <Scales space={isSolar} view={isSolar ? solar : clock} parent={parent} today={today}
        change={v => { if (isSolar) changeSpace(v); else changeTime(v); close() }} preset={preset} periodsMenu={() => show('periods')} />}
      {panel === 'detail' && selection && <Info item={selection} connections={related(selection, history)} locate={locate}
        bookmark={() => bookmark(selection)} saved={saved.includes(keyFor(selection))} system={openSystem} />}
      {(panel === 'search' || panel === 'saved' || panel === 'list') &&
        <Results mode={panel} title={panel === 'list' && collection ? collection.title : t[panel]} select={detail} jump={jump}
          items={panel === 'list' && collection ? collection.items : panel === 'saved' ?
            saved.flatMap(k => [...history, ...bodies].filter(item => keyFor(item) === k)) :
            isSolar ? [...bodies, ...history] : [...history, ...bodies]} />}
      {panel === 'help' && <Help offline={offline} install={installer ? () => { void installer.prompt(); setInstaller(undefined) } : undefined} />}
    </Modal>}
  </LanguageContext>
}
