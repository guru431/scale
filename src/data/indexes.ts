import timeline from './timeline.json?url'
import humanity from './humanity.json?url'
import stars from './stars.json?url'
import asteroids from './asteroids.json?url'
import deep from './deep.json?url'
import wiki from './space-wiki.json?url'

const urls = {timeline,humanity,stars,asteroids,deep,wiki}
type Index = keyof typeof urls
export type Scope = 'micro' | 'history' | 'humanity' | 'distances' | 'all'
const groups: Record<Scope,Index[]> = {
  micro: [], history:['timeline'], humanity:['timeline','humanity'],
  distances:['stars','asteroids','deep','wiki'], all:Object.keys(urls) as Index[],
}
const loaded = new Map<Index,unknown>()
const pending = new Map<Index,Promise<void>>()

// Vitest imports the same snapshots without starting an HTTP server.
if (import.meta.env.MODE === 'test') {
  const { readFileSync } = await import('node:fs')
  for (const id of groups.all) {
    const name = id === 'wiki' ? 'space-wiki' : id
    loaded.set(id,JSON.parse(readFileSync('src/data/'+name+'.json','utf8')))
  }
}

export function indexRows<T>(key: Index): T[] {
  return (loaded.get(key) as T[] | undefined) ?? []
}

export function ready(scope: Scope) {
  return groups[scope].every(id => loaded.has(id))
}

export async function fetchIndexes(scope: Scope) {
  await Promise.all(groups[scope].map(id => {
    if (loaded.has(id)) return
    if (!pending.has(id)) pending.set(id,fetch(urls[id]).then(async response => {
      if (!response.ok) throw Error(id)
      const data = await response.json()
      if (!data || Array.isArray(data) !== (id !== 'wiki')) throw Error(id)
      loaded.set(id, data)
    }).finally(() => pending.delete(id)))
    return pending.get(id)
  }))
}

export function spaceNames() {
  return (loaded.get('wiki') ?? {}) as Record<string,[string,string]>
}
