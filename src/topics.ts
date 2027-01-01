import type { HistoryCategory, HistoryEvent } from './data/history'

export const sections = {
  earth: ['formation', 'tectonics', 'earthAxis', 'magneticPoles', 'oceans', 'volcanism', 'quakes', 'landslides'],
  life: ['lifeOrigins', 'cells', 'flora', 'invertebrates', 'fish', 'reptiles', 'mammals', 'genetics', 'reserves', 'gardens'],
  climate: ['glaciers', 'warming', 'atmospheric', 'floods', 'storms', 'drought'],
  extinction: ['mass', 'ecosystems', 'lostSpecies'],
  human: ['hominins', 'prehistory', 'states', 'society', 'politics', 'diplomacy', 'uprisings', 'wars', 'battles', 'health', 'disasters', 'education', 'art', 'writing', 'buildings', 'engineering', 'transport', 'aviation'],
  space: ['origins', 'impacts', 'astronomy', 'eclipses', 'people', 'satellites', 'missions'],
} as const satisfies Record<HistoryCategory, readonly string[]>

const extraTopics = ['cities', 'religion', 'parties', 'press', 'literature', 'fineArts', 'biographies', 'sport'] as const
export const humanTopics = [
  ...sections.human, ...extraTopics, 'genetics', 'reserves', 'gardens', 'astronomy', 'people', 'satellites', 'missions',
] as const
export type Topic = typeof sections[HistoryCategory][number] | typeof extraTopics[number]
export const categories = Object.keys(sections) as HistoryCategory[]
export const parentOf = Object.fromEntries([
  ...categories.flatMap(k => sections[k].map(t => [t, k])), ...extraTopics.map(t => [t, 'human']),
]) as Record<Topic, HistoryCategory>

const evolution = new Set(['apes', 'morotopithecus', 'neanderthal-loss'])
export const humanTopic = (e: HistoryEvent) => evolution.has(e.id) ? 'hominins' : e.topic

const included = new Set<string>(humanTopics)
export function inHumanity(e: HistoryEvent) {
  if (e.topic === 'genetics') return !!(e.year || e.date)
  // The Earth catalogue also records a conflict between chimpanzee groups at Ngogo.
  return e.id !== 'Q139236054' && included.has(humanTopic(e))
}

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
    Object.hasOwn(parentOf, k) && !(extraTopics as readonly string[]).includes(k) && !keys.includes(parentOf[k as Topic]))
}

export function includesEvent(keys: string[], e: HistoryEvent) {
  return keys.includes(e.category) || keys.includes(e.topic)
}
