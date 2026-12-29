import type { HistoryCategory, HistoryEvent } from './data/history'

export const sections = {
  earth: ['formation', 'tectonics', 'oceans', 'volcanism', 'quakes', 'landslides'],
  life: ['cells', 'flora', 'invertebrates', 'fish', 'reptiles', 'mammals', 'genetics', 'reserves', 'gardens'],
  climate: ['glaciers', 'warming', 'atmospheric', 'floods', 'storms', 'drought'],
  extinction: ['mass', 'ecosystems', 'lostSpecies'],
  human: ['hominins', 'prehistory', 'states', 'society', 'politics', 'diplomacy', 'uprisings', 'wars', 'battles', 'health', 'disasters', 'education', 'art', 'writing', 'buildings', 'engineering', 'transport', 'aviation'],
  space: ['origins', 'impacts', 'astronomy', 'eclipses', 'people', 'satellites', 'missions'],
} as const satisfies Record<HistoryCategory, readonly string[]>

export type Topic = typeof sections[HistoryCategory][number]
export const categories = Object.keys(sections) as HistoryCategory[]
export const parentOf = Object.fromEntries(categories.flatMap(k => sections[k].map(t => [t, k]))) as Record<Topic, HistoryCategory>

// Keep old links compact. A parent means every current and future child.
export function expandTopics(keys: string[]): string[] {
  return keys.flatMap(k => Object.hasOwn(sections, k) ? [...sections[k as HistoryCategory]] : [k])
}

export function packTopics(values: string[]): string[] {
  return categories.flatMap(k => {
    const children = sections[k].filter(id => values.includes(id))
    return children.length === sections[k].length ? [k] : children
  })
}

export function validTopics(keys: string[]) {
  return keys.every(k => Object.hasOwn(sections, k) ||
    Object.hasOwn(parentOf, k) && !keys.includes(parentOf[k as Topic]))
}

export function includesEvent(keys: string[], e: HistoryEvent) {
  return keys.includes(e.category) || keys.includes(e.topic)
}
