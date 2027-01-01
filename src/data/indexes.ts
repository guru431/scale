import { parentOf } from '../topics'
import timeline from './timeline.json?url'
import humanity from './humanity.json?url'
import stars from './stars.json?url'
import asteroids from './asteroids.json?url'
import deep from './deep.json?url'
import wiki from './space-wiki.json?url'

const urls = {timeline,humanity,stars,asteroids,deep,wiki}
type Index = keyof typeof urls
export type Scope = 'micro' | 'depth' | 'history' | 'humanity' | 'distances' | 'all'
const groups: Record<Scope,Index[]> = {
  micro: [], depth: [], history:['timeline'], humanity:['timeline','humanity'],
  distances:['stars','asteroids','deep','wiki'], all:Object.keys(urls) as Index[],
}
const loaded = new Map<Index,unknown>()
const pending = new Map<Index,Promise<void>>()

// Counts belong to this edition. A truncated, but valid JSON document is not a catalogue.
const counts = { timeline:23067, humanity:27633, stars:45429, asteroids:9961, deep:3986, wiki:17511 }
function validated(id: Index, data: unknown) {
  if (!data || typeof data !== 'object' || Array.isArray(data) === (id === 'wiki')) throw Error(id)
  const rows = Array.isArray(data) ? data : Object.values(data)
  if (rows.length !== counts[id]) throw Error(id)
  const ids = new Set()
  for (const row of rows) {
    if (!Array.isArray(row)) throw Error(id)
    if (id === 'wiki') {
      if (row.length !== 2 || row.some(s => typeof s !== 'string')) throw Error(id)
      continue
    }
    if (ids.has(row[0]) || (id === 'deep' ? typeof row[0] !== 'string' : !Number.isInteger(row[0]))) throw Error(id)
    ids.add(row[0])
    if (id === 'timeline' || id === 'humanity') {
      if (![6,8].includes(row.length) || [1,2,4,5].some(i => typeof row[i] !== 'string' || !row[i]) ||
        !Object.hasOwn(parentOf,row[1]) || (row.length === 8 && (!row.slice(6).every(Number.isFinite) ||
          Math.abs(row[6]) > 90 || Math.abs(row[7]) > 180))) throw Error(id)
      const date = row[3]
      if (typeof date === 'string') {
        if (!/^~?-?\d{1,4}(-\d\d(-\d\d)?)?$/.test(date) || (date.length >= 7 && !Number.isFinite(Date.parse(date)))) throw Error(id)
      } else if (!Array.isArray(date) || date.length !== 5 || !date.slice(0,3).every(Number.isFinite) ||
        typeof date[3] !== 'string' || typeof date[4] !== 'string') throw Error(id)
    } else if (row.length !== (id === 'stars' ? 15 : 14) ||
      !Number.isFinite(row[id === 'asteroids' ? 3 : 5]) || typeof row[id === 'deep' ? 4 : 2] !== 'string') throw Error(id)
  }
  return data
}

export function discardUnpublished(published: Set<Scope>) {
  const keep = new Set([...published].flatMap(scope => groups[scope]))
  for (const key of loaded.keys()) if (!keep.has(key)) loaded.delete(key)
}

// Vitest imports the same snapshots without starting an HTTP server.
if (import.meta.env.MODE === 'test') {
  const { readFileSync } = await import('node:fs')
  for (const id of groups.all) {
    const name = id === 'wiki' ? 'space-wiki' : id
    loaded.set(id,validated(id,JSON.parse(readFileSync('src/data/'+name+'.json','utf8'))))
  }
}

export function indexRows<T>(key: Index): T[] {
  return (loaded.get(key) as T[] | undefined) ?? []
}

export function ready(scope: Scope) {
  return groups[scope].every(id => loaded.has(id))
}

export async function fetchIndexes(scope: Scope) {
  const results = await Promise.allSettled(groups[scope].map(id => {
    if (loaded.has(id)) return
    if (!pending.has(id)) pending.set(id,fetch(urls[id], {
      signal: AbortSignal.timeout(20000),
    }).then(async response => {
      if (!response.ok) throw Error(id)
      loaded.set(id, validated(id, await response.json()))
    }).finally(() => pending.delete(id)))
    return pending.get(id)
  }))
  const failure = results.find(r => r.status === 'rejected')
  if (failure) throw failure.reason
}

export function spaceNames() {
  return (loaded.get('wiki') ?? {}) as Record<string,[string,string]>
}
