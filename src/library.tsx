import { useMemo, useEffect, useState, useRef } from 'react'
import { cell } from './csv'
import { sectionFromHash, encodeView, decodeView } from './route'
import { measurable } from './space/stellar'
import { countries } from './data/reigns'
import { cellByKey } from './search'
import { startSolar, catalogs, catalogReady, orbitRange, hasSatellites, itemByKey, keyFor, type Section } from './catalog'
import { frame, startHistory, historyDomain, firstCalendar, intersects, normalizeDates, DAY_MS, YEAR, type View } from './scale'
import { contains, type Bounds } from './map/bounds'
import { MAP_LIMIT } from './data/periods'
import { mainBody, mainEvent } from './data/priorities'
import { aircraft } from './data/edition'
import { includesEvent, validTopics, inHumanity, humanTopic } from './topics'
import { startHumanity, humanDomain } from './data/humanity'
import { useLocale } from './locale'
import { examples, levels, type Model } from './space/scene'
import { bottom, top, startDepth, type DepthView } from './data/depth'
import { lifeById, techById } from './data/trees'

export type LessonStep = { target:string|Snapshot; question:string; answer:string }
export type Lesson = { name:string; steps:LessonStep[] }
export type StudyState =
  | { key:'lifeTree'; a:string; b:string; root:string; age:number }
  | { key:'techTree'; id:string }
  | { key:'parallel'; year:number; countries:string[]; mode?:string }
  | { key:'microZoom'; zoom:number; symbolic:boolean }
  | { key:'starRuler'|'lightSphere'; a:string; b:string; radius:number; cosmic?:string; observer:string; naked:boolean }
  | { key:'bridge'; exponent:number }
export type Snapshot = { study?:StudyState; table?:string } & (DepthView | { section: 'micro'; target: string; model?: never } | View & {
  section: Exclude<Section, 'micro' | 'depth'>
  parent?: string
  km?: boolean
  day?: number
  filters: string[]
  reference?: boolean
  region?: Bounds | null
  target?: string
  spread?: string
  model?: Model
})
export type SavedView = { name: string; view: Snapshot }

const base = 'scale-bookmarks'
const views = 'scale-views-v1'
const key = (name: string) => name ? base + ':' + name : base
const knownItem = (key: unknown) => typeof key === 'string' && !!itemByKey(key, catalogs.ru.eventById, catalogs.ru.byId, catalogs.ru.microById, catalogs.ru.depthById)
const known = (key: string) => knownItem(key) || !!cellByKey(key,'en')
const pendingKey = (id: string) => id.startsWith('solar/') && !catalogReady('distances') ||
  id.startsWith('history/') && !catalogReady('humanity')
const keys = (value: unknown): value is string[] => Array.isArray(value) && value.every(k => typeof k === 'string')

function validStudy(s:StudyState) {
  if (!s || typeof s!=='object') return false
  switch(s.key) {
    case 'lifeTree': return only(s,'key a b root age') && [s.a,s.b,s.root].every(id=>lifeById.has(id)) &&
      Number.isFinite(s.age) && s.age>=0 && s.age<=lifeById.get('luca')!.ma
    case 'techTree': return only(s,'key id') && techById.has(s.id)
    case 'bridge': return only(s,'key exponent') && Number.isFinite(s.exponent) && s.exponent>=-15 && s.exponent<=27
    case 'parallel': return only(s,'key year countries mode') && Number.isInteger(s.year) && s.year>=-3999 && s.year<=3000 && keys(s.countries) &&
      s.countries.length>0 && s.countries.length<=countries.length && s.countries.every(name=>countries.some(c=>c.en===name))
      && (s.mode===undefined || ['reigns','themes','regions'].includes(s.mode))
    case 'microZoom': return only(s,'key zoom symbolic') && typeof s.symbolic==='boolean' && Number.isFinite(s.zoom) && s.zoom>=0 && s.zoom<=10
    case 'starRuler': case 'lightSphere': {
      const byId=catalogs.ru.byId
      return only(s,'key a b radius cosmic observer naked') && [s.a,s.b].every(id=>byId.has(id) && measurable(byId.get(id)!)) && typeof s.naked==='boolean' &&
        ['','A','B','sun'].includes(s.observer) && Number.isFinite(s.radius) && s.radius>=0 && s.radius<=5e9 &&
        (!s.cosmic || !!byId.get(s.cosmic)?.redshift)
    }
    default: return false
  }
}

function only(value:object, fields:string) {
  const allowed=fields.split(' ')
  return Object.keys(value).every(k=>allowed.includes(k))
}
export function validView(v: Snapshot, today = 0) {
  if (v?.section==='depth') return only(v,'section target focus lat lon') &&
    Number.isInteger(v.focus) && v.focus>=bottom && v.focus<=top &&
    (v.target===undefined || typeof v.target==='string' && v.target.startsWith('depth/') &&
      catalogs.ru.depthById.get(v.target.slice(6))?.height===v.focus) &&
    (v.lat===undefined && v.lon===undefined || v.target===undefined && Number.isFinite(v.lat) && Number.isFinite(v.lon) &&
      Math.abs(v.lat!)<=90 && Math.abs(v.lon!)<=180)
  if (!v || typeof v!=='object' || !only(v,v.section==='micro'?'section target study table':
    'section target study table focus span parent km day filters region spread model reference')) return false
  if ('reference' in v && v.reference !== undefined && typeof v.reference !== 'boolean') return false
  if (v.table!==undefined && (typeof v.table!=='string' || !cellByKey(v.table,'en') || v.study!==undefined)) return false
  if (v.study!==undefined && !validStudy(v.study)) return false
  if (v?.section === 'micro') return v.model === undefined && knownItem(v.target) && v.target.startsWith('micro/')
  if (!v || !['history', 'humanity', 'distances'].includes(v.section) || !Number.isFinite(v.focus) ||
    !Number.isFinite(v.span) || v.span <= 0 || !keys(v.filters) || !v.filters.length) return false
  if (new Set(v.filters).size !== v.filters.length || (v.target !== undefined && !knownItem(v.target))) return false
  const catalog = catalogs.en
  const m = v.model
  if (m && (!only(m,'level example labels camera cut date') || m.camera && !only(m.camera,'yaw pitch zoom'))) return false
  if (m?.date!==undefined && (m.level!=='planets' || typeof m.date!=='string' || !/^\d{4}-\d\d-\d\d$/.test(m.date) ||
    m.date<'0001' || m.date>='3001' || !Number.isFinite(Date.parse(m.date)) || !new Date(m.date).toISOString().startsWith(m.date))) return false
  if (m?.labels !== undefined && typeof m.labels !== 'boolean') return false
  if (m?.camera !== undefined) {
    const c = m.camera
    if (!c || ![c.yaw,c.pitch,c.zoom].every(Number.isFinite) || Math.abs(c.pitch) > 1.55 || c.zoom < .35 || c.zoom > 5) return false
  }
  if (m !== undefined && (!m || v.section !== 'distances' || v.parent || !levels.includes(m.level) ||
    (m.example !== undefined && (m.level !== 'galaxy' || !examples.includes(m.example))) ||
    (m.cut !== undefined && (typeof m.cut !== 'boolean' || !['oort','web'].includes(m.level))))) return false
  if (v.section === 'distances') {
    if(v.day!==undefined || v.region!==undefined) return false
    if ((v.parent !== undefined && !hasSatellites.has(v.parent)) || typeof v.km !== 'boolean'
      || !v.filters.every(k => Object.hasOwn(catalog.kinds, k))) return false
    const { domain, objects } = catalog.system(v.parent)
    const f = frame(v, domain)
    const legacy = v.reference === undefined && previousCategories(v.filters)
    if (v.focus !== f.focus || (!legacy && v.filters.length !== Object.keys(catalog.kinds).length &&
      !v.filters.every(k => objects.some(b => b.kind === k)))) return false
    if (v.spread !== undefined && !objects.some(b => b.id === v.spread && b.id !== v.parent && orbitRange(b))) return false
    return v.target === undefined || objects.some(b => keyFor(b) === v.target && v.filters.includes(b.kind)
      && b.au <= f.end && (b.toAu ?? b.au) >= f.start)
  }
  if (v.parent!==undefined || v.km!==undefined || v.spread!==undefined) return false
  if (v.day !== undefined && (typeof v.day !== 'number' || !Number.isInteger(2 * v.day / DAY_MS)
    || v.day < firstCalendar[v.section] || v.day > today + 2 * DAY_MS)) return false
  const focus = v.day === undefined ? v.focus : Math.min(0, (v.day - today) / DAY_MS / YEAR)
  const human = v.section === 'humanity'
  const f = frame({focus, span:v.span}, human ? humanDomain : historyDomain)
  if (human && (v.span !== f.span || !v.filters.every(k => Object.hasOwn(catalog.humanFilters, k)))) return false
  const r = v.region
  if (r && !only(r,'label west east south north')) return false
  if (v.target !== undefined) {
    const item = catalog.eventById.get(v.target.slice('history/'.length))
    if (!v.target.startsWith('history/') || !item ||
      (human ? !inHumanity(item) || !v.filters.includes(humanTopic(item)) : item.humanOnly || !includesEvent(v.filters, item))
      || !intersects(normalizeDates(item, today), f.start, f.end)
      || (r && (item.lat == null || !contains(r, item.lat, item.lon!)))) return false
  }
  return focus === f.focus && (human || validTopics(v.filters))
    && (r == null || v.span <= MAP_LIMIT && (['customRegion', 'europe', 'asia', 'africa', 'northAmerica', 'southAmerica', 'oceania'].includes(r.label)
      && [r.north, r.south, r.east, r.west].every(Number.isFinite)
      && r.south >= -90 && r.north <= 90 && r.north > r.south && Math.abs(r.east) <= 180 && Math.abs(r.west) <= 180 && r.east !== r.west
      && !(r.west === 180 && r.east === -180)))
}

function previousCategories(filters: string[]) {
  return filters.length === 8 && ['star','planet','moon','dwarf','asteroid','comet','region','probe'].every(k=>filters.includes(k)) ||
    filters.length === 18 && !filters.includes('exoplanet')
}

// A fixed window can outlive a highlight tied to the device's current date.
export function resolveView(v: Snapshot, today: number) {
  if ((v?.section === 'history' || v?.section === 'humanity') && typeof v.target === 'string' && Array.isArray(v.filters)) {
    const item = catalogs.ru.eventById.get(v.target.slice(8))
    const old = item?.topic === 'lifeOrigins' ? 'cells' : item?.id === 'brunhes' ? 'formation' :
      item && aircraft.has(Number(item.id.slice(1))) ? item.id === 'Q1281954' ? 'eclipses' : 'satellites' : undefined
    if (item && old && v.filters.includes(old) && !includesEvent(v.filters,item)) v = {...v,filters:[...v.filters,item.topic]}
  }
  if (validView(v, today)) {
    if (v.section==='distances' && v.reference === undefined && previousCategories(v.filters)) v = {...v,filters:Object.keys(catalogs.ru.kinds)}
    if (v.section !== 'micro' && v.section !== 'depth' && v.target && v.reference === undefined) {
      const { byId, eventById } = catalogs.ru
      const detail = v.section === 'distances' ? !v.parent && !mainBody(byId.get(v.target.slice(6))!) :
        !mainEvent(eventById.get(v.target.slice(8))!)
      if (detail) return {...v,reference:true}
    }
    return v
  }
  if ((v?.section === 'history' || v?.section === 'humanity') && typeof v.target === 'string' && v.target.startsWith('history/')) {
    const item = catalogs.en.eventById.get(v.target.slice(8))
    const clean = { ...v, target: undefined }
    if (item && validView(clean, today)) {
      const focus = v.day === undefined ? v.focus : (v.day - today) / DAY_MS / YEAR
      const f = frame({focus,span:v.span},v.section==='humanity' ? humanDomain : historyDomain)
      if (!intersects(normalizeDates(item,today),f.start,f.end)) return clean
    }
  }
}

export function linkFor(view: Snapshot, item: string | undefined, lang: string, first?: string) {
  const url = new URL('/', location.origin)
  url.searchParams.set('lang', lang)
  url.searchParams.set('v', '2')
  url.searchParams.set('view', encodeView(item || view.section === 'micro' || view.section === 'depth' ? view : {...view,target:undefined}))
  if (item) url.searchParams.set('item', item)
  if (first && first !== item) url.searchParams.set('compare', first)
  url.hash = view.section==='micro' && view.target!=='micro/cell' ? view.target : view.section
  return url.href
}

function defaultView():Snapshot {
  const section=sectionFromHash()
  const {microById,kinds,categories,humanFilters}=catalogs.ru
  if (section==='depth') return startDepth
  if (section==='micro') return {section,target:'micro/'+(microById.get(location.hash.slice(7))?.id??'cell')}
  if (section==='distances') return {section,...startSolar,filters:Object.keys(kinds),km:false}
  if (section==='humanity') return {section,...startHumanity,filters:Object.keys(humanFilters)}
  return {section,...startHistory,filters:Object.keys(categories)}
}

export function readLink(today: number): { view: Snapshot; item?: string; first?: string } | undefined {
  const params = new URLSearchParams(location.search)
  if (!['1','2'].includes(params.get('v')??'')) return
  const item = params.get('item') ?? ''
  if (params.has('item') && !knownItem(item)) return
  const first = params.get('compare') ?? ''
  let view
  try { view = resolveView(decodeView(params), today) } catch { /* Keep the card. */ }
  if (view && (view.section!==sectionFromHash() || view.section==='micro' && location.hash!=='#micro' && location.hash!=='#'+view.target)) return
  if (!item) return view ? {view} : undefined
  return { view: view ?? defaultView(),
    item, first: first !== item && knownItem(first) ? first : undefined }
}

type Collection = { name: string; bookmarks: string[] }
type Lessons = { notes:Record<string,string>; tours:Lesson[] }
type Backup = Lessons & { version: 2; collections: Collection[]; views: SavedView[]; unavailable: string[] }
const validName = (n: unknown): n is string => typeof n === 'string' && !!n.trim() && n.length <= 70
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

function partitionViews(all: unknown[], today: number) {
  const snapshots: SavedView[] = []
  const unavailable: { name: string; index: number }[] = []
  const titles = new Set<string>()
  all.forEach((raw, index) => {
    const s = raw as SavedView | null
    const view = s && resolveView(s.view, today)
    if (s && validName(s.name) && !titles.has(s.name) && view) snapshots.push({ name:s.name, view })
    else unavailable.push({name: validName(s?.name) ? s.name : '—', index})
    if (validName(s?.name)) titles.add(s.name)
  })
  return { snapshots, unavailable, titles }
}

const lessonKey='scale-lessons'
function lessonData(raw:Partial<Lessons>,today?:number):Lessons {
  const {notes={},tours=[]}=raw
  if(!notes || typeof notes!=='object' || Array.isArray(notes) || Object.keys(notes).length>10000 ||
    !Object.entries(notes).every(([k,n])=>/^(collection|micro|history|solar|element|particle)\//.test(k) && typeof n==='string' && n.length<=500) ||
    !Array.isArray(tours) || tours.length>200 || !tours.every(l=>l && validName(l.name) && Array.isArray(l.steps) &&
      l.steps.length>=3 && l.steps.length<=10 && l.steps.every((s:LessonStep)=>s && typeof s.question==='string' && s.question.length<=500 &&
        typeof s.answer==='string' && s.answer.length<=500 && (today===undefined || (typeof s.target==='string'?known(s.target):validView(s.target,today)))))) throw Error()
  return {notes,tours}
}

function readData(today: number) {
  const collections = new Map<string, string[] | null>()
  let all: unknown[] | undefined
  try {
    const names = Object.keys(localStorage).filter(k => k.startsWith(base + ':')).map(k => k.slice(base.length + 1)).sort()
    for (const name of ['', ...names]) {
      try {
        const data = JSON.parse(localStorage.getItem(key(name)) ?? '[]')
        collections.set(name, keys(data) ? data : null)
      } catch { collections.set(name, null) }
    }
  } catch { collections.set('', null) }
  try {
    const data = JSON.parse(localStorage.getItem(views) ?? '[]')
    if (Array.isArray(data)) all = data
  } catch { /* Other collections are still accessible. */ }
  let lessons:Lessons|undefined
  try { lessons=lessonData(JSON.parse(localStorage.getItem(lessonKey)??'{}')) } catch { /* Keep malformed data intact. */ }
  const backup = lessons && all && ![...collections.values()].includes(null)
    ? { ...lessons, version: 2, collections: Array.from(collections, ([name, bookmarks]) => ({ name, bookmarks: bookmarks! })), views: all }
    : undefined
  return { lessons, collections, all, ...partitionViews(all ?? [], today), backup }
}

function parseImport(text: string, today: number): string[] | Backup {
  const data = JSON.parse(text)
  if (data?.version === 2) {
    const { collections, views } = data as Backup
    if (!Array.isArray(collections) || collections.length>250 || !Array.isArray(views) || views.length>500
      || !collections.every(c => c && (c.name === '' || validName(c.name)) && keys(c.bookmarks) && c.bookmarks.length<=150000)
      || new Set(collections.map(s => s.name)).size !== collections.length) throw Error()
    const { snapshots, unavailable } = partitionViews(views, today)
    return { ...lessonData(data,today), version: 2, collections, views: snapshots, unavailable: unavailable.map(v => v.name) }
  }
  const values = Array.isArray(data) ? data : data?.version === 1 && data.bookmarks
  if (!keys(values) || values.length>150000) throw Error()
  return values
}

function countKeys(values: string[], current: string[]) {
  const seen = new Set(current)
  const additions: string[] = []
  let duplicates = 0, unknown = 0
  for (const id of values) {
    if (seen.has(id)) duplicates++
    else if (!known(id)) unknown++
    else additions.push(id)
    seen.add(id)
  }
  return { additions, duplicates, unknown }
}

export function previewImport(text: string, current: string[]) {
  const data = parseImport(text, 0)
  if (!Array.isArray(data)) throw Error()
  return countKeys(data, current)
}

// Write the destination first. Roll back earlier keys if a later write fails.
function writeBatch(changes: [string, unknown][]) {
  const undo: [string, string | null][] = []
  try {
    for (const [k, data] of changes) {
      const previous = localStorage.getItem(k)
      if (data === null) localStorage.removeItem(k)
      else localStorage.setItem(k, JSON.stringify(data))
      undo.push([k, previous])
    }
  } catch (e) {
    for (const [k, data] of undo.reverse()) {
      if (data === null) localStorage.removeItem(k)
      else localStorage.setItem(k, data)
    }
    throw e
  }
}

const lastCollection = 'scale-active-collection'
type Removed = { name: string; raw: unknown; id: number }
type Data = ReturnType<typeof readData>
type Problem = 'duplicateName' | 'readError' | 'changed' | 'storageError'

export function useLibrary(today: number) {
  const [selected, setName] = useState(() => {
    try { return localStorage.getItem(lastCollection) ?? '' } catch { return '' }
  })
  const [data, setData] = useState(() => readData(today))
  const [problem, fail] = useState<Problem>()
  const [removed, setRemoved] = useState<Removed[]>([])
  const serial = useRef(0)
  const restoring=useRef(new Set<number>())
  const active = useRef(selected)
  const name = data.collections.has(selected) ? selected : ''
  active.current = name
  const saved = data.collections.get(name)
  useEffect(() => {
    if (name !== selected) setName(name)
  }, [name, selected])
  useEffect(() => {
    try { localStorage.setItem(lastCollection, name) } catch { /* Session only. */ }
  }, [name])
  useEffect(() => {
    const sync = () => setData(readData(today))
    sync()
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', sync)
    }
  }, [today, catalogs])

  async function commit(write: (latest: Data) => Problem | void, next?: string) {
    try {
      const run=()=>write(readData(today))
      const error = navigator.locks?.request ? await navigator.locks.request(base,run) : run()
      fail(error || undefined)
      if (!error && next !== undefined && active.current === name) setName(next)
      return !error
    } catch {
      fail('storageError')
      return false
    } finally { setData(readData(today)) }
  }
  function merge(ids: string[], remove = false, preview = false, destination = name) {
    return commit(({collections}) => {
      const current = collections.get(destination)
      if (!current) return 'readError'
      if (preview && !same(current, data.collections.get(destination))) return 'changed'
      const added = preview ? countKeys(ids, current).additions : ids
      writeBatch([[key(destination), remove ? current.filter(k => !ids.includes(k)) : [...new Set([...added, ...current])]]])
    })
  }
  function saveView(title: string, view: Snapshot) {
    return commit(({all, titles}) => {
      if (!all) return 'readError'
      if (titles.has(title)) return 'duplicateName'
      if (!validView(view, today)) return 'changed'
      writeBatch([[views, [{name: title, view}, ...all]]])
    })
  }
  function forget(id: number) {
    setRemoved(list => list.filter(x => x.id !== id))
  }
  function deleteView(name: string, index = data.all?.findIndex(s => (s as SavedView)?.name === name)) {
    return commit(({all}) => {
      if (!all || !data.all) return 'readError'
      if (!same(all, data.all) || index == null || index < 0) return 'changed'
      writeBatch([[views, all.filter((_, i) => i !== index)]])
      const id = ++serial.current
      setRemoved(list => [...list, { id, name, raw: all[index] }])
    })
  }
  async function undo(entry: Removed) {
    if(restoring.current.has(entry.id)) return
    restoring.current.add(entry.id)
    if (await commit(({all, titles}) => {
      if (!all) return 'readError'
      if (titles.has(entry.name)) return 'duplicateName'
      writeBatch([[views, [entry.raw, ...all]]])
    })) forget(entry.id)
    restoring.current.delete(entry.id)
  }
  function collection(title: string, rename = false) {
    return commit(({collections,lessons}) => {
      if (collections.has(title)) return 'duplicateName'
      const current = collections.get(name)
      if (rename && (!current || !name)) return 'changed'
      const changes:[string,unknown][]=[[key(title),rename?current:[]]]
      if(rename) {
        changes.push([key(name),null])
        if(lessons?.notes['collection/'+name]) {
          const notes={...lessons.notes,['collection/'+title]:lessons.notes['collection/'+name]}
          delete notes['collection/'+name]
          changes.push([lessonKey,{...lessons,notes}])
        }
      }
      writeBatch(changes)
    }, title)
  }
  function deleteEmpty() {
    return commit(({collections,lessons}) => {
      if (!name || collections.get(name)?.length !== 0) return 'changed'
      const changes:[string,unknown][]=[[key(name),null]]
      if(lessons?.notes['collection/'+name]) {
        delete lessons.notes['collection/'+name]
        changes.push([lessonKey,lessons])
      }
      writeBatch(changes)
    }, '')
  }
  function move(ids: string[], dest: string) {
    return commit(({collections}) => {
      const current = collections.get(name), to = collections.get(dest)
      if (!current || !to || dest === name || !ids.every(id => current.includes(id))) return 'changed'
      writeBatch([[key(dest), [...new Set([...ids, ...to])]], [key(name), current.filter(id => !ids.includes(id))]])
    })
  }
  function updateLessons(next:Lessons) {
    return commit(({lessons})=>{
      if(!lessons || !same(lessons,data.lessons)) return 'changed'
      writeBatch([[lessonKey,lessonData(next,today)]])
    })
  }
  function restoreBackup(file: Backup, choices: Record<string, string>,defaultName:string) {
    return commit(({backup, titles: currentTitles}) => {
      if (!backup || !same(backup, data.backup)) return 'changed'
      const changes: [string, unknown][] = []
      const titles = new Set([...currentTitles, ...file.views.map(s => s.name)])
      const names = new Set([...backup.collections, ...file.collections].map(c => c.name))
      function copyName(name: string, used: Set<string>) {
        let i = 2, next
        do { next = name.slice(0, 60) + ' (' + i++ + ')' } while (used.has(next))
        used.add(next)
        return next
      }
      const notes={...backup.notes}
      for(const [id,note] of Object.entries(file.notes)) if(!id.startsWith('collection/') && !Object.hasOwn(notes,id)) notes[id]=note
      for (const c of file.collections) {
        const existing = backup.collections.find(x => x.name === c.name)
        const choice = choices['c/' + c.name] ?? (existing?.bookmarks.length ? 'skip' : 'merge')
        if (existing && choice === 'skip') continue
        const copy = existing && choice === 'both'
        const dest = copy ? copyName(c.name || defaultName, names) : c.name
        const note=file.notes['collection/'+c.name]
        if(note && !notes['collection/'+dest]) notes['collection/'+dest]=note
        const current = copy ? [] : existing?.bookmarks ?? []
        changes.push([key(dest), [...new Set([...c.bookmarks, ...current])]])
      }
      const next = [...backup.views]
      for (const s of file.views) {
        const conflict = currentTitles.has(s.name)
        if (conflict && choices['v/' + s.name] !== 'both') continue
        next.push({name: conflict ? copyName(s.name, titles) : s.name, view: s.view})
      }
      if (next.length !== backup.views.length) changes.push([views, next])
      const tours=[...backup.tours]
      const used=new Set(tours.map(l=>l.name))
      for(const tour of file.tours) {
        if(tours.some(l=>same(l,tour))) continue
        const name=used.has(tour.name) ? copyName(tour.name,used) : tour.name
        used.add(name)
        tours.push({...tour,name})
      }
      if(file.tours.length || Object.keys(file.notes).length) changes.push([lessonKey,lessonData({tours,notes},today)])
      writeBatch(changes)
    })
  }
  const unique = useMemo(()=>[...new Set(saved)],[saved])
  const groups=useMemo(()=>({
    saved:unique.filter(known),missing:unique.filter(id=>!known(id)&&!pendingKey(id)),
    pending:unique.filter(id=>pendingKey(id)&&!knownItem(id)),
  }),[unique,catalogs])
  return { ...data,...groups,name,setName,
    raw: saved, readable: !!saved, merge, saveView, deleteView, collection, deleteEmpty, move, updateLessons, restoreBackup, removed, undo, forget,
    error: problem ?? (!saved || !data.all ? 'readError' : undefined), dismiss: () => fail(undefined), today }
}

export type Library = ReturnType<typeof useLibrary>

export function SaveView({ library, view, done }: { library: Library; view: Snapshot; done: () => void }) {
  const { t } = useLocale()
  const [title, setTitle] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const name = title.trim()
  const duplicate = library.titles.has(name)
  useEffect(() => {
    input.current?.setCustomValidity(duplicate ? t.duplicateName : name ? '' : t.viewName)
  }, [duplicate, name, t])
  return <form className="save-view" onSubmit={async e => {
    e.preventDefault()
    const form = e.currentTarget
    if (name && await library.saveView(name, view) && form.isConnected) done()
  }}>
    <input required ref={input} name="name" maxLength={70} aria-label={t.viewName} placeholder={t.viewName}
      value={title} onChange={e => setTitle(e.target.value)} />
    <button className="text-button" disabled={!library.all}>{t.saveView}</button>
  </form>
}

function Undo({entry,library}:{entry:Removed;library:Library}) {
  const {t}=useLocale()
  const ref=useRef<HTMLButtonElement>(null)
  const [focused,set]=useState(false)
  useEffect(()=>ref.current?.focus(),[])
  useEffect(()=>{
    if (focused) return
    const id=setTimeout(()=>library.forget(entry.id),15000)
    return ()=>clearTimeout(id)
  },[entry,focused])
  return <div role="status">{entry.name} <button className="text-button" ref={ref} onFocus={()=>set(true)}
    onBlur={()=>set(false)} onClick={()=>library.undo(entry)}>{t.undo}</button></div>
}

export function LibraryTools({ library, restore, start }: { start:(l:Lesson)=>void; library: Library; restore: (view: Snapshot) => void }) {
  const { t } = useLocale()
  const { name, saved, readable, snapshots } = library
  const counts = Array.from(library.collections, ([name, ids]) => ({ name, count: new Set(ids?.filter(known)).size }))
  const total = counts.reduce((n, c) => n + c.count, 0)
  return <>
    {!saved.length && total > 0 && <div className="quick">{counts.filter(c => c.count).map(c =>
      <button key={c.name} onClick={() => library.setName(c.name)}>{c.name || t.defaultCollection} · {c.count}</button>)}</div>}
    <details className="library" open={location.hash.startsWith('#collect=') || undefined}>
    <summary>{t.collections} · {name || '★ ' + t.defaultCollection + ' · ' + t.builtin} · <span>{readable ? saved.length : '—'} / {total}</span>{snapshots.length > 0 && ' · ' + t.view + ' × ' + snapshots.length}</summary>
    <LibraryContents key={name+location.hash} library={library} restore={restore} />
    <LessonEditor key={'lesson/'+name} library={library} start={start}/>
  </details></>
}

function LibraryContents({ library, restore }: { library: Library; restore: (view: Snapshot) => void }) {
  const { t, lang, byId, eventById, microById, depthById } = useLocale()
  const { name, collections, setName, saved, readable, merge, snapshots, backup } = library
  const [title, setTitle] = useState('')
  const [file,setFile]=useState<Backup|string[]|null|undefined>(()=>{
    if(!location.hash.startsWith('#collect=')) return
    try {
      const ids=JSON.parse(decodeURIComponent(location.hash.slice(9)))
      return keys(ids) && ids.length<=50 ? ids : null
    } catch {return null}
  })
  const [choices, setChoices] = useState<Record<string, string>>({})
  const [report, setReport] = useState('')
  const [selected, setIds] = useState<string[]>([])
  const ids = selected.filter(id=>saved.includes(id))
  const [shown,more]=useState(50)
  const [destination, setDest] = useState<string>()
  const dest=destination!==undefined && destination!==name && collections.get(destination)?destination:undefined
  const label = (n: string) => n || '★ ' + t.defaultCollection + ' · ' + t.builtin
  const option = (n: string) => <option value={n} key={n}>{label(n)}</option>
  const preview = Array.isArray(file) && countKeys(file, saved)
  const choice = (id: string) => choices[id] ?? (id.startsWith('c/') && !collections.get(id.slice(2))?.length ? 'merge' : 'skip')
  const totals = { added: 0, skipped: 0, duplicates: 0, unknown: 0, views: 0 }
  if (file && !Array.isArray(file)) {
    for (const c of file.collections) {
      const current = collections.get(c.name)
      const action = choice('c/' + c.name)
      if (current && action==='skip') { totals.skipped+=c.bookmarks.length; continue }
      const counts = countKeys(c.bookmarks, action === 'merge' && current || [])
      totals.duplicates += counts.duplicates
      totals.unknown += counts.unknown
      totals.added += counts.additions.length
      totals.skipped += counts.duplicates
    }
    totals.views = file.views.filter(s => !library.titles.has(s.name) || choice('v/' + s.name) === 'both').length
  }
  const summary = [t.newCount + ' ' + totals.added, t.skipped + ' ' + totals.skipped, t.duplicates + ' ' + totals.duplicates,
    t.unknown + ' ' + totals.unknown, t.view + ' × ' + totals.views].join(' · ')
  const conflicts = file && !Array.isArray(file) ? [
    ...file.collections.filter(c => collections.has(c.name)).map(c => ['c/' + c.name, label(c.name)] as const),
    ...file.views.filter(v => library.titles.has(v.name)).map(v => ['v/' + v.name, v.name] as const),
  ] : []
  return <>
    <select value={name} aria-label={t.collections} onChange={e => setName(e.target.value)}>
      {[...collections.keys()].map(option)}
    </select>
    <form onSubmit={e => { e.preventDefault(); if (title.trim()) void library.collection(title.trim()) }}>
      <input placeholder={t.collectionName} aria-label={t.collectionName} required maxLength={70} value={title} onChange={e => setTitle(e.target.value)} />
      <button className="text-button">{t.create}</button>
      {name && readable && <button type="button" className="text-button" disabled={!title.trim()} onClick={() => library.collection(title.trim(), true)}>{t.rename}</button>}
    </form>
    {readable && <>
      {name && !library.raw?.length && <button className="text-button" onClick={library.deleteEmpty}>{t.deleteEmpty}</button>}
      {!!library.pending.length && <p>{t.pendingKeys} · {library.pending.length}</p>}
      {!!library.missing.length && <details open><summary>{t.unknown} · {library.missing.length}</summary>
        {library.missing.length>shown && <button className="text-button" onClick={()=>more(shown+50)}>{t.more}</button>}
        {library.missing.slice(0,shown).map(id => <button className="row" key={id} onClick={() => merge([id], true)}>{t.removeBookmark} · {id} ×</button>)}
      </details>}
      {!!saved.length && collections.size > 1 && <details>
        <summary>{t.transfer}</summary>
        {saved.length>shown && <button className="text-button" onClick={()=>more(shown+50)}>{t.more}</button>}
        {saved.slice(0,shown).map(id => <label key={id}><span><input type="checkbox" checked={ids.includes(id)}
          onChange={e => setIds(e.target.checked ? [...ids, id] : ids.filter(k => k !== id))} />
          {itemByKey(id, eventById, byId, microById, depthById)?.title ?? cellByKey(id,lang)?.title ?? id}</span></label>)}
        <select value={dest === undefined ? '' : key(dest)} aria-label={t.destination} onChange={e => setDest(e.target.value.slice(base.length + 1))}>
          <option value="" disabled>{t.destination}</option>
          {[...collections.keys()].filter(n => n !== name && collections.get(n)).map(n => <option value={key(n)} key={n}>{label(n)}</option>)}
        </select>
        <button className="text-button" disabled={!ids.length || dest === undefined} onClick={async () => {
          if (await library.move(ids, dest!)) setIds([])
        }}>{t.transfer}</button>
      </details>}
      <a className="export-file" download="world-scale.json" href="#" onClick={e=>{
        const link=e.currentTarget
        link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,name,bookmarks:library.raw})],{type:'application/json'}))
        const url=link.href
        setTimeout(()=>{ URL.revokeObjectURL(url);link.href='#' },1000)
      }}>{t.export} · {t.onlyCollection}</a>
    </>}
    {backup && <button aria-label={t.backup} className="text-button export-file" onClick={() => {
      const a = document.createElement('a')
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type:'application/json'}))
      a.href = url
      a.download = 'world-scale-library.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }}>{t.backup} · {t.allCollections}</button>}
    {readable && <label>{t.import} <input type="file" disabled={!catalogReady('all')} accept=".json,application/json" onChange={async e => {
      const input = e.target, source = input.files?.[0]
      input.value = ''
      if (!source) return
      setChoices({})
      setReport('')
      try {
        if (source.size > 12_000_000) throw Error()
        setFile(parseImport(await source.text(), library.today))
      } catch { setFile(null) }
    }} /></label>}
    {report && <p role="status">{t.restored} · {report}</p>}
    {file === null && <p role="alert">{t.invalid}</p>}
    {Array.isArray(file) && preview && <p role="status">{t.newCount} {preview.additions.length} · {t.duplicates} {preview.duplicates} · {t.unknown} {preview.unknown}
      <button className="text-button" disabled={!preview.additions.length || !readable} onClick={async () => {
        if (await merge(file, false, true)) setFile(undefined)
      }}>{t.merge}</button></p>}
    {file && !Array.isArray(file) && <section>
      <strong>{t.newCount} · {t.collections}</strong>
      <p role="status">{summary}</p>
      {(!!file.tours.length || !!Object.keys(file.notes).length) && <p>{t.lessonImport} · {t.lesson} × {file.tours.length} · {t.noteLabel} × {Object.keys(file.notes).length}</p>}
      {!!totals.unknown && <p>{t.unknownKept}</p>}
      {!!file.unavailable.length && <p role="alert">{t.staleViews} · {t.skipped} · {file.unavailable.join(', ')}</p>}
      {file.collections.filter(c => !collections.has(c.name)).map(c => <p key={c.name}>{label(c.name)} · {countKeys(c.bookmarks, []).additions.length}</p>)}
      {file.views.filter(s => !library.titles.has(s.name)).map(s => <p key={s.name}>{t.view} · {s.name}</p>)}
      <p>{t.conflicts} · {conflicts.length}</p>
      {conflicts.map(([id, n]) => <label key={id}>{id.startsWith('v/') ? t.view : t.collectionName} · {n}
        <select value={choice(id)} onChange={e => setChoices({...choices, [id]:e.target.value})}>
          <option value="skip">{t.skip}</option>
          {id.startsWith('c/') && <option value="merge">{t.merge}</option>}
          <option value="both">{t.both}</option>
        </select>
      </label>)}
      {!backup && <p role="alert">{t.readError}</p>}
      <button className="text-button" disabled={!backup} onClick={async () => {
        if (await library.restoreBackup(file, choices,t.defaultCollection)) { setReport(summary); setFile(undefined) }
      }}>{t.restoreAll}</button>
    </section>}
    {!!library.unavailable.length && !catalogReady('all') && <p>{t.pendingKeys} · {library.unavailable.length}</p>}
    {!!library.unavailable.length && catalogReady('all') && <details><summary>{t.staleViews} · {library.unavailable.length}</summary>
      {library.unavailable.map(({name,index}) => <button key={index} className="row"
        onClick={() => library.deleteView(name, index)}>{t.removeBookmark} · {name} ×</button>)}
    </details>}
    {library.removed.map(entry => <Undo key={entry.id} entry={entry} library={library}/>)}
    {snapshots.map(s => <div key={s.name}>
      <button className="text-button" onClick={() => restore(s.view)}>{s.name}</button>
      <button aria-label={t.removeBookmark + ' · ' + s.name} onClick={() => library.deleteView(s.name)}>×</button>
    </div>)}
  </>
}

export function ViewActions({library,view}:{library:Library;view:Snapshot}) {
  const {lang,t}=useLocale()
  const [copy,set]=useState('')
  return <details className="view-actions">
    <summary>{t.linkView} · {t.saveView}</summary>
    <button className="text-button" onClick={async()=>{
      const url=linkFor(view,undefined,lang)
      try { await navigator.clipboard.writeText(url);set(t.copied) } catch { set(url) }
    }}>{t.linkView}</button>
    {copy && <small className="copy" role="status">{copy}</small>}
    <SaveView library={library} view={view} done={()=>set(t.localSaved)}/>
  </details>
}

function LessonEditor({library,start}:{library:Library;start:(l:Lesson)=>void}) {
  const {t,lang,eventById,byId,microById,depthById}=useLocale()
  const {saved,lessons,snapshots}=library
  const [key,choose]=useState('')
  const [note,setNote]=useState('')
  const [title,name]=useState('')
  const [steps,set]=useState<LessonStep[]>([])
  const [share,publish]=useState('')
  const [qr,image]=useState('')
  const [message,report]=useState('')
  const [limit,more]=useState(100)
  if(!lessons) return <p role="alert">{t.readError}</p>
  const id=key || saved[0] || ''
  const target=key.startsWith('collection/')?undefined:key.startsWith('view:') ? snapshots[+key.slice(5)]?.view : id
  const label=(k:string)=>itemByKey(k,eventById,byId,microById,depthById)?.title??cellByKey(k,lang)?.title??k
  return <details className="lesson-editor">
    <summary>{t.lesson} · {t.noteLabel} · {t.shareCollection}</summary>
    {lessons.tours.map(l=><button key={l.name} className="row" onClick={()=>start(l)}>{t.startLesson} · {l.name}</button>)}
    <p>{t.lessonHelp}</p>
    <select aria-label={t.lessonStep} value={key} onChange={e=>{choose(e.target.value); setNote(lessons.notes[e.target.value]??''); report('')}}>
      <option value="" disabled>—</option>
      <option value={'collection/'+library.name}>{t.noteLabel} · {library.name||t.defaultCollection}</option>
      {saved.slice(0,limit).map(k=><option key={k} value={k}>{label(k)}</option>)}
      {snapshots.map((s,i)=><option key={'v'+i} value={'view:'+i}>{t.view} · {s.name}</option>)}
    </select>
    {saved.length>limit && <button className="text-button" onClick={()=>more(limit+100)}>{t.more}</button>}
    {key && !key.startsWith('view:') && <>
      <textarea maxLength={500} aria-label={t.noteLabel} placeholder={t.noteLabel} value={note} onChange={e=>setNote(e.target.value)}/>
      <button className="text-button" onClick={async()=>{
        if(await library.updateLessons({...lessons,notes:{...lessons.notes,[key]:note}})) report(t.localSaved)
      }}>{t.noteLabel} ✓</button></>}
    <button className="text-button" disabled={!key || !target || steps.length>=10} onClick={()=>{
      if(target) set([...steps,{target,question:'',answer:''}])
    }}>+ {t.lessonStep}</button>
    {steps.map((s,i)=><div key={i}>
      <b>{i+1} · {typeof s.target==='string'?label(s.target):snapshots.find(v=>same(v.view,s.target))?.name}</b>
      <button className="text-button" onClick={()=>set(steps.filter(x=>x!==s))}>×</button>
      {(['question','answer'] as const).map(k=><input key={k} placeholder={k==='question'?t.questionText:t.answerText} maxLength={500}
        value={s[k]} onChange={e=>set(steps.map(x=>s===x?{...x,[k]:e.target.value}:x))}/>)}
    </div>)}
    <input value={title} aria-label={t.lesson} maxLength={70} placeholder={t.lesson} onChange={e=>name(e.target.value)}/>
    <button className="text-button" disabled={steps.length<3 || !title.trim() || lessons.tours.some(l=>l.name===title.trim())} onClick={async()=>{
      if(await library.updateLessons({...lessons,tours:[...lessons.tours,{name:title.trim(),steps}]})){ set([]); name('');report(t.localSaved) }
    }}>{t.saveLesson} · {steps.length}/10</button>
    {message && <small role="status">{message}</small>}
    <button className="text-button" onClick={()=>{
      const rows=[[t.csvTitle,t.noteLabel],...[('collection/'+library.name),...saved].map(k=>[
        k.startsWith('collection/')?library.name||t.defaultCollection:label(k),lessons.notes[k]??''
      ])]
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
      a.download='world-scale-notes.csv'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    }}>CSV · {t.noteLabel}</button>
    <p>{t.shareHint}</p>
    <button className="text-button" disabled={!saved.length || saved.length>50} onClick={async()=>{
      const url=location.origin+'/?lang='+lang+'#collect='+encodeURIComponent(JSON.stringify(saved))
      publish(url)
      try {image(await (await import('qrcode')).toDataURL(url,{errorCorrectionLevel:'L',width:320}))} catch {image('')}
    }}>{t.shareCollection}</button>
    {share && <div><input readOnly value={share} onFocus={e=>e.target.select()}/>{qr && <img alt="QR" src={qr}/>}</div>}
  </details>
}
