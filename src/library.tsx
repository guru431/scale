import { useEffect, useState, useRef } from 'react'
import { cellByKey } from './search'
import { catalogs, catalogReady, orbitRange, hasSatellites, itemByKey, keyFor, type Section } from './catalog'
import { frame, historyDomain, firstCalendar, intersects, normalizeDates, DAY_MS, YEAR, type View } from './scale'
import { contains, type Bounds } from './map/bounds'
import { MAP_LIMIT } from './data/periods'
import { includesEvent, validTopics, inHumanity, humanTopic } from './topics'
import { humanDomain } from './data/humanity'
import { useLocale } from './locale'
import { examples, levels, type Model } from './space/scene'

export type Snapshot = { section: 'micro'; target: string; model?: never } | View & {
  section: Exclude<Section, 'micro'>
  parent?: string
  km?: boolean
  day?: number
  filters: string[]
  region?: Bounds | null
  target?: string
  spread?: string
  model?: Model
}
export type SavedView = { name: string; view: Snapshot }

const base = 'scale-bookmarks'
const views = 'scale-views-v1'
const key = (name: string) => name ? base + ':' + name : base
const knownItem = (key: unknown) => typeof key === 'string' && !!itemByKey(key, catalogs.ru.eventById, catalogs.ru.byId, catalogs.ru.microById)
const known = (key: string) => knownItem(key) || !!cellByKey(key,'en')
const pendingKey = (id: string) => id.startsWith('solar/') && !catalogReady('distances') ||
  id.startsWith('history/') && !catalogReady('humanity')
const keys = (value: unknown): value is string[] => Array.isArray(value) && value.every(k => typeof k === 'string')

export function validView(v: Snapshot, today = 0) {
  if (v?.section === 'micro') return v.model === undefined && knownItem(v.target) && v.target.startsWith('micro/')
  if (!v || !['history', 'humanity', 'distances'].includes(v.section) || !Number.isFinite(v.focus) ||
    !Number.isFinite(v.span) || v.span <= 0 || !keys(v.filters) || !v.filters.length) return false
  if (new Set(v.filters).size !== v.filters.length || (v.target !== undefined && !knownItem(v.target))) return false
  const catalog = catalogs.en
  const m = v.model
  if (m?.labels !== undefined && typeof m.labels !== 'boolean') return false
  if (m?.camera !== undefined) {
    const c = m.camera
    if (!c || ![c.yaw,c.pitch,c.zoom].every(Number.isFinite) || Math.abs(c.pitch) > 1.55 || c.zoom < .35 || c.zoom > 5) return false
  }
  if (m !== undefined && (!m || v.section !== 'distances' || v.parent || !levels.includes(m.level) ||
    (m.example !== undefined && (m.level !== 'galaxy' || !examples.includes(m.example))) ||
    (m.cut !== undefined && (typeof m.cut !== 'boolean' || !['oort','web'].includes(m.level))))) return false
  if (v.section === 'distances') {
    if ((v.parent !== undefined && !hasSatellites.has(v.parent)) || typeof v.km !== 'boolean'
      || !v.filters.every(k => Object.hasOwn(catalog.kinds, k))) return false
    const { domain, objects } = catalog.system(v.parent)
    const f = frame(v, domain)
    const legacy = v.filters.length === 8 && ['star','planet','moon','dwarf','asteroid','comet','region','probe'].every(k=>v.filters.includes(k))
    if (v.focus !== f.focus || (!legacy && v.filters.length !== Object.keys(catalog.kinds).length &&
      !v.filters.every(k => objects.some(b => b.kind === k)))) return false
    if (v.spread !== undefined && !objects.some(b => b.id === v.spread && b.id !== v.parent && orbitRange(b))) return false
    return v.target === undefined || objects.some(b => keyFor(b) === v.target && v.filters.includes(b.kind)
      && b.au <= f.end && (b.toAu ?? b.au) >= f.start)
  }
  if (v.day !== undefined && (typeof v.day !== 'number' || !Number.isInteger(2 * v.day / DAY_MS)
    || v.day < firstCalendar[v.section] || v.day > today + 2 * DAY_MS)) return false
  const focus = v.day === undefined ? v.focus : Math.min(0, (v.day - today) / DAY_MS / YEAR)
  const human = v.section === 'humanity'
  const f = frame({focus, span:v.span}, human ? humanDomain : historyDomain)
  if (human && (v.span !== f.span || !v.filters.every(k => Object.hasOwn(catalog.humanFilters, k)))) return false
  const r = v.region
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

// A fixed window can outlive a highlight tied to the device's current date.
export function resolveView(v: Snapshot, today: number) {
  if (validView(v, today)) return v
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
  url.searchParams.set('v', '1')
  url.searchParams.set('view', JSON.stringify(item || view.section === 'micro' ? view : {...view,target:undefined}))
  if (item) url.searchParams.set('item', item)
  if (first && first !== item) url.searchParams.set('compare', first)
  url.hash = view.section
  return url.href
}

export function readLink(today: number): { view: Snapshot; item?: string; first?: string } | undefined {
  const params = new URLSearchParams(location.search)
  if (params.get('v') !== '1') return
  const item = params.get('item') ?? ''
  if (params.has('item') && !knownItem(item)) return
  const first = params.get('compare') ?? ''
  let view
  try { view = resolveView(JSON.parse(params.get('view') ?? 'null'), today) } catch { /* Keep the card. */ }
  if (!item) return view && view.section === location.hash.slice(1) ? { view } : undefined
  return { view: view ?? { section: 'history', focus: 0, span: 150, filters: Object.keys(catalogs.en.categories) },
    item, first: first !== item && knownItem(first) ? first : undefined }
}

type Collection = { name: string; bookmarks: string[] }
type Backup = { version: 2; collections: Collection[]; views: SavedView[]; unavailable: string[] }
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
  const backup = all && ![...collections.values()].includes(null)
    ? { version: 2, collections: Array.from(collections, ([name, bookmarks]) => ({ name, bookmarks: bookmarks! })), views: all }
    : undefined
  return { collections, all, ...partitionViews(all ?? [], today), backup }
}

function parseImport(text: string, today: number): string[] | Backup {
  const data = JSON.parse(text)
  if (data?.version === 2) {
    const { collections, views } = data as Backup
    if (!Array.isArray(collections) || !Array.isArray(views)
      || !collections.every(c => c && (c.name === '' || validName(c.name)) && keys(c.bookmarks))
      || new Set(collections.map(s => s.name)).size !== collections.length) throw Error()
    const { snapshots, unavailable } = partitionViews(views, today)
    return { version: 2, collections, views: snapshots, unavailable: unavailable.map(v => v.name) }
  }
  const values = Array.isArray(data) ? data : data?.version === 1 && data.bookmarks
  if (!keys(values)) throw Error()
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
  }, [today, catalogs.en])

  async function commit(write: (latest: Data) => Problem | void, next?: string) {
    try {
      const error = await navigator.locks.request(base, () => write(readData(today)))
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
      setTimeout(() => forget(id), 15000)
    })
  }
  async function undo(entry: Removed) {
    if (await commit(({all, titles}) => {
      if (!all) return 'readError'
      if (titles.has(entry.name)) return 'duplicateName'
      writeBatch([[views, [entry.raw, ...all]]])
    })) forget(entry.id)
  }
  function collection(title: string, rename = false) {
    return commit(({collections}) => {
      if (collections.has(title)) return 'duplicateName'
      const current = collections.get(name)
      if (rename && (!current || !name)) return 'changed'
      writeBatch(rename ? [[key(title), current], [key(name), null]] : [[key(title), []]])
    }, title)
  }
  function deleteEmpty() {
    return commit(({collections}) => {
      if (!name || collections.get(name)?.length !== 0) return 'changed'
      writeBatch([[key(name), null]])
    }, '')
  }
  function move(ids: string[], dest: string) {
    return commit(({collections}) => {
      const current = collections.get(name), to = collections.get(dest)
      if (!current || !to || dest === name || !ids.every(id => current.includes(id))) return 'changed'
      writeBatch([[key(dest), [...new Set([...ids, ...to])]], [key(name), current.filter(id => !ids.includes(id))]])
    })
  }
  function restoreBackup(file: Backup, choices: Record<string, string>) {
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
      for (const c of file.collections) {
        const existing = backup.collections.find(x => x.name === c.name)
        const choice = choices['c/' + c.name] ?? (existing?.bookmarks.length ? 'skip' : 'merge')
        if (existing && choice === 'skip') continue
        const copy = existing && choice === 'both'
        const dest = copy ? copyName(c.name || 'Default', names) : c.name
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
      writeBatch(changes)
    })
  }
  const unique = [...new Set(saved)]
  return { ...data, name, setName, saved: unique.filter(known), missing: unique.filter(id => !known(id) && !pendingKey(id)),
    pending: unique.filter(id => pendingKey(id) && !knownItem(id)),
    raw: saved, readable: !!saved, merge, saveView, deleteView, collection, deleteEmpty, move, restoreBackup, removed, undo,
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

function download(data: unknown) {
  return 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data))
}

export function LibraryTools({ library, restore }: { library: Library; restore: (view: Snapshot) => void }) {
  const { t } = useLocale()
  const { name, saved, readable, snapshots } = library
  const counts = Array.from(library.collections, ([name, ids]) => ({ name, count: new Set(ids?.filter(known)).size }))
  const total = counts.reduce((n, c) => n + c.count, 0)
  return <>
    {!saved.length && total > 0 && <div className="quick">{counts.filter(c => c.count).map(c =>
      <button key={c.name} onClick={() => library.setName(c.name)}>{c.name || t.defaultCollection} · {c.count}</button>)}</div>}
    <details className="library">
    <summary>{t.collections} · {name || '★ ' + t.defaultCollection + ' · ' + t.builtin} · <span>{readable ? saved.length : '—'} / {total}</span>{snapshots.length > 0 && ' · ' + t.view + ' × ' + snapshots.length}</summary>
    <LibraryContents key={name} library={library} restore={restore} />
  </details></>
}

function LibraryContents({ library, restore }: { library: Library; restore: (view: Snapshot) => void }) {
  const { t, lang, byId, eventById, microById } = useLocale()
  const { name, collections, setName, saved, readable, merge, snapshots, backup } = library
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<Backup | string[] | null>()
  const [choices, setChoices] = useState<Record<string, string>>({})
  const [report, setReport] = useState('')
  const [ids, setIds] = useState<string[]>([])
  const [dest, setDest] = useState<string>()
  const label = (n: string) => n || '★ ' + t.defaultCollection + ' · ' + t.builtin
  const option = (n: string) => <option value={n} key={n}>{label(n)}</option>
  const preview = Array.isArray(file) && countKeys(file, saved)
  const choice = (id: string) => choices[id] ?? (id.startsWith('c/') && !collections.get(id.slice(2))?.length ? 'merge' : 'skip')
  const totals = { added: 0, skipped: 0, duplicates: 0, unknown: 0, views: 0 }
  if (file && !Array.isArray(file)) {
    for (const c of file.collections) {
      const current = collections.get(c.name)
      const action = choice('c/' + c.name)
      const counts = countKeys(c.bookmarks, action === 'merge' && current || [])
      totals.duplicates += counts.duplicates
      totals.unknown += counts.unknown
      if (current && action === 'skip') totals.skipped += c.bookmarks.length
      else {
        totals.added += counts.additions.length
        totals.skipped += counts.duplicates
      }
    }
    totals.views = file.views.filter(s => !library.titles.has(s.name) || choice('v/' + s.name) === 'both').length
  }
  const summary = [t.newCount + ' ' + totals.added, t.skipped + ' ' + totals.skipped, t.duplicates + ' ' + totals.duplicates,
    t.unknown + ' ' + totals.unknown, t.view + ' × ' + totals.views].join(' · ')
  const conflicts = file && !Array.isArray(file) ? [
    ...file.collections.filter(c => collections.has(c.name)).map(c => ['c/' + c.name, label(c.name)]),
    ...file.views.filter(v => library.titles.has(v.name)).map(v => ['v/' + v.name, v.name]),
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
        {library.missing.map(id => <button className="row" key={id} onClick={() => merge([id], true)}>{t.removeBookmark} · {id} ×</button>)}
      </details>}
      {!!saved.length && collections.size > 1 && <details>
        <summary>{t.transfer}</summary>
        {saved.map(id => <label key={id}><span><input type="checkbox" checked={ids.includes(id)}
          onChange={e => setIds(e.target.checked ? [...ids, id] : ids.filter(k => k !== id))} />
          {itemByKey(id, eventById, byId, microById)?.title ?? cellByKey(id,lang)?.title ?? id}</span></label>)}
        <select value={dest === undefined ? '' : key(dest)} aria-label={t.destination} onChange={e => setDest(e.target.value.slice(base.length + 1))}>
          <option value="" disabled>{t.destination}</option>
          {[...collections.keys()].filter(n => n !== name && collections.get(n)).map(n => <option value={key(n)} key={n}>{label(n)}</option>)}
        </select>
        <button className="text-button" disabled={!ids.length || dest === undefined} onClick={async () => {
          if (await library.move(ids, dest!)) setIds([])
        }}>{t.transfer}</button>
      </details>}
      <a className="export-file" download="world-scale.json" href={download({version: 1, name, bookmarks: library.raw})}>{t.export} · {t.onlyCollection}</a>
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
        if (await library.restoreBackup(file, choices)) { setReport(summary); setFile(undefined) }
      }}>{t.restoreAll}</button>
    </section>}
    {!!library.unavailable.length && !catalogReady('all') && <p>{t.pendingKeys} · {library.unavailable.length}</p>}
    {!!library.unavailable.length && catalogReady('all') && <details><summary>{t.staleViews} · {library.unavailable.length}</summary>
      {library.unavailable.map(({name,index}) => <button key={index} className="row"
        onClick={() => library.deleteView(name, index)}>{t.removeBookmark} · {name} ×</button>)}
    </details>}
    {library.removed.map(entry => <div key={entry.id}>{entry.name}
      <button className="text-button" onClick={() => library.undo(entry)}>{t.undo}</button></div>)}
    {snapshots.map(s => <div key={s.name}>
      <button className="text-button" onClick={() => restore(s.view)}>{s.name}</button>
      <button aria-label={t.removeBookmark + ' · ' + s.name} onClick={() => library.deleteView(s.name)}>×</button>
    </div>)}
  </>
}
