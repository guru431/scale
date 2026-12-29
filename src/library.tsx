import { useEffect, useState } from 'react'
import { catalogs, hasSatellites, keyFor, type Section } from './catalog'
import type { View } from './scale'
import type { Bounds } from './map/bounds'
import { useLocale } from './locale'

export type Snapshot = View & {
  section: Section
  parent?: string
  km?: boolean
  day?: number
  filters: string[]
  region?: Bounds | null
  target?: string
}
export type SavedView = { name: string; view: Snapshot }

const base = 'scale-bookmarks'
const views = 'scale-views-v1'
const key = (name: string) => name ? base + ':' + name : base
const known = new Set([...catalogs.ru.bodies, ...catalogs.ru.eventById.values()].map(keyFor))
const keys = (value: unknown): value is string[] => Array.isArray(value) && value.every(k => typeof k === 'string')

export function validView(v: Snapshot) {
  if (!v || !['history', 'distances'].includes(v.section) || !Number.isFinite(v.focus) ||
    !Number.isFinite(v.span) || v.span <= 0 || !keys(v.filters) || !v.filters.length) return false
  if (v.target !== undefined && !known.has(v.target)) return false
  if (v.section === 'distances') return (v.parent === undefined || hasSatellites.has(v.parent))
    && typeof v.km === 'boolean' && v.filters.every(k => Object.hasOwn(catalogs.en.kinds, k))
  const r = v.region
  return (v.day === undefined || (Number.isFinite(v.day) && Math.abs(v.day) < 8.64e15))
    && v.filters.every(k => Object.hasOwn(catalogs.en.categories, k))
    && (!r || (['customRegion', 'europe', 'asia', 'africa', 'northAmerica', 'southAmerica', 'oceania'].includes(r.label)
      && [r.north, r.south, r.east, r.west].every(Number.isFinite)
      && r.south >= -90 && r.north <= 90 && r.north > r.south && Math.abs(r.east) <= 180 && Math.abs(r.west) <= 180 && r.east !== r.west))
}

export function linkFor(view: Snapshot, item: string, lang: string) {
  const url = new URL('/', location.origin)
  url.searchParams.set('lang', lang)
  url.searchParams.set('v', '1')
  url.searchParams.set('view', JSON.stringify(view))
  url.searchParams.set('item', item)
  url.hash = view.section
  return url.href
}

export function readLink(): { view: Snapshot; item: string } | undefined {
  const params = new URLSearchParams(location.search)
  if (params.get('v') !== '1') return
  try {
    const view = JSON.parse(params.get('view') ?? 'null')
    const item = params.get('item') ?? ''
    if (known.has(item) && validView(view)) return { view, item }
  } catch { /* Invalid links open the default section. */ }
}

function readKeys(name: string) {
  const values = JSON.parse(localStorage.getItem(key(name)) ?? '[]')
  if (!keys(values)) throw Error()
  return values
}

function readViews(): SavedView[] {
  const values = JSON.parse(localStorage.getItem(views) ?? '[]')
  if (!Array.isArray(values) || !values.every(v => v && typeof v.name === 'string' && validView(v.view))) throw Error()
  return values
}

export function previewImport(text: string, current: string[]) {
  const data = JSON.parse(text)
  const values = Array.isArray(data) ? data : data?.version === 1 && data.bookmarks
  if (!keys(values)) throw Error()
  const seen = new Set(current)
  const additions: string[] = []
  let duplicates = 0, unknown = 0
  for (const id of values) {
    if (!known.has(id)) unknown++
    else if (seen.has(id)) duplicates++
    else { additions.push(id); seen.add(id) }
  }
  return { additions, duplicates, unknown }
}

export function useLibrary() {
  const [name, setName] = useState('')
  const [names, setNames] = useState<string[]>([])
  const [saved, setSaved] = useState<string[]>([])
  const [snapshots, setSnapshots] = useState<SavedView[]>([])
  const [error, fail] = useState(false)
  function refresh(active: string) {
    try {
      setSaved(readKeys(active))
      setNames(Object.keys(localStorage).filter(k => k.startsWith(base + ':')).map(k => k.slice(base.length + 1)).sort())
      setSnapshots(readViews())
    } catch { fail(true) }
  }
  useEffect(() => {
    const sync = () => refresh(name)
    sync()
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', sync)
    }
  }, [name])

  async function commit(write: () => void) {
    try {
      // Read and apply the requested operation inside the same cross-tab lock.
      await navigator.locks.request(base, write)
      fail(false)
      refresh(name)
      return true
    } catch {
      fail(true)
      return false
    }
  }

  function merge(ids: string[], remove = false, collection = name) {
    return commit(() => {
      const current = readKeys(collection)
      const next = remove ? current.filter(k => !ids.includes(k)) : [...new Set([...ids, ...current])]
      localStorage.setItem(key(collection), JSON.stringify(next))
    })
  }
  function saveView(title: string, view?: Snapshot) {
    return commit(() => {
      const current = readViews().filter(s => s.name !== title)
      if (view) current.unshift({ name: title, view })
      localStorage.setItem(views, JSON.stringify(current))
    })
  }
  return { name, names, setName, saved, merge, snapshots, saveView, error, dismiss: () => fail(false) }
}

export function LibraryTools({ library, restore }: { library: ReturnType<typeof useLibrary>; restore: (view: Snapshot) => void }) {
  const { t } = useLocale()
  const { name, names, setName, saved, merge, snapshots, saveView } = library
  const [title, setTitle] = useState('')
  const [preview, setPreview] = useState<ReturnType<typeof previewImport> | null>()
  return <details className="library">
    <summary>{t.collections} · {name || t.defaultCollection} · {saved.length}{snapshots.length > 0 && ' · ' + t.view + ' × ' + snapshots.length}</summary>
    <select value={name} aria-label={t.collections} onChange={e => setName(e.target.value)}>
      <option value="">{t.defaultCollection}</option>
      {names.map(n => <option key={n}>{n}</option>)}
    </select>
    <form onSubmit={async e => {
      e.preventDefault()
      const n = title.trim()
      if (n && await merge([], false, n)) { setName(n); setTitle('') }
    }}>
      <input placeholder={t.collectionName} aria-label={t.collectionName} required maxLength={70} value={title} onChange={e => setTitle(e.target.value)} />
      <button className="text-button">{t.create}</button>
    </form>
    <a download="world-scale.json" href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({version: 1, name, bookmarks: saved}))}>{t.export}</a>
    <label>{t.import} <input type="file" accept=".json,application/json" onChange={async e => {
      const file = e.target.files?.[0]
      e.target.value = ''
      if (!file) return
      try {
        if (file.size > 2_000_000) throw Error()
        setPreview(previewImport(await file.text(), saved))
      } catch { setPreview(null) }
    }} /></label>
    {preview === null && <p role="alert">{t.invalid}</p>}
    {preview && <p role="status">{t.newCount} {preview.additions.length} · {t.duplicates} {preview.duplicates} · {t.unknown} {preview.unknown}
      <button className="text-button" disabled={!preview.additions.length} onClick={async () => {
        if (await merge(preview.additions)) setPreview(undefined)
      }}>{t.merge}</button></p>}
    {snapshots.map(s => <div key={s.name}>
      <button className="text-button" onClick={() => restore(s.view)}>{s.name}</button>
      <button aria-label={t.removeBookmark + ' · ' + s.name} onClick={() => saveView(s.name)}>×</button>
    </div>)}
  </details>
}
