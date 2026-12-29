import { events, type HistoryCategory, type HistoryEvent } from './data/history'
import { additionalEvents } from './data/edition'
import { earlyEN } from './data/early.en'
import { lateEN } from './data/late.en'
import { bodies as originalBodies, type SolarKind, type SolarObject } from './data/solar'
import { translateBody } from './data/solar.en'
import { periodsFor } from './data/periods'
import { words, type Language } from './language'
import { normalizeDates, AU_KM, number } from './scale'

export type Item = HistoryEvent | SolarObject
export const keyFor = (item: Item) => ('kind' in item ? 'solar/' : 'history/') + item.id
export type Section = 'history' | 'distances'

// Each pair can be followed in both directions. IDs are local to a section.
export const links: Record<string, string[]> = {
  disk: ['sun'], chondrules: ['asteroid-belt'], earth: ['earth'], moon: ['moon'], today: ['earth'],
  galileo: ['jupiter', 'io', 'europa', 'ganymede', 'callisto'], 'bent-light': ['sun'],
  pluto: ['pluto'], apollo11: ['moon'], 'blue-marble': ['earth'], viking: ['mars'], spirit: ['mars'],
  voyager: ['voyager-1'], heliopause: ['heliopause', 'voyager-1'],
  philae: ['67p'], 'new-horizons': ['pluto', 'new-horizons'], hayabusa: ['ryugu'],
  dart: ['dimorphos', 'didymos'], juice: ['jupiter', 'europa', 'ganymede', 'callisto'],
  bennu: ['bennu'], change6: ['moon'], parker: ['sun'], 'blue-ghost': ['moon'],
  artemis2: ['moon'], eclipse: ['moon', 'sun'],
}

export const hasSatellites = new Set(originalBodies.map(b => b.parent).filter(Boolean))
export const solarDomain = { min: 0, max: 300_000, minSpan: 1 / AU_KM }
export const startSolar = { focus: 1, span: 2.08 }

const eventText = { ...earlyEN, ...lateEN }
function translateEvent(event: HistoryEvent): HistoryEvent {
  const [title, description, location] = eventText[event.id]
  return { ...event, title, description, location }
}

// Keep positions, IDs and source data identical when switching languages.
function createCatalog(lang: Language) {
  const t = words[lang]
  const entries = [...(lang === 'ru' ? events : events.map(translateEvent)), ...additionalEvents(lang)]
  const bodies = lang === 'ru' ? originalBodies : originalBodies.map(translateBody)
  const byId = new Map(bodies.map(b => [b.id, b]))
  const eventById = new Map(entries.map(e => [e.id, e]))
  const chronology = (today: number) => entries.map(e => normalizeDates(e, today)).sort((a, b) => b.age - a.age)
  const satellites = (parent: string) => bodies.filter(b => b.parent === parent)

  const categories: Record<HistoryCategory, { title: string; color: string }> = {
    earth: { title: t.earth, color: '#ffc073' },
    life: { title: t.life, color: '#67e2aa' },
    climate: { title: t.climate, color: '#72caff' },
    extinction: { title: t.extinction, color: '#ff8177' },
    human: { title: t.human, color: '#e6a1e8' },
    space: { title: t.space, color: '#ac9bff' },
  }
  const kinds: Record<SolarKind, { title: string; color: string }> = {
    star: { title: t.star, color: '#ffbf54' },
    planet: { title: t.planet, color: '#65e5cf' },
    moon: { title: t.moon, color: '#b7c9e6' },
    dwarf: { title: t.dwarf, color: '#aa9cec' },
    asteroid: { title: t.asteroid, color: '#da9e76' },
    comet: { title: t.comet, color: '#7dd0ed' },
    region: { title: t.region, color: '#6f9fdc' },
    probe: { title: t.probe, color: '#f392b5' },
  }
  const solarViews = [
    { title: t.rockyPlanets, ...startSolar },
    { title: t.asteroidBelt, focus: 2.7, span: 1.65 },
    { title: t.allPlanets, focus: 16.5, span: 33 },
    { title: t.kuiper, focus: 40, span: 36 },
    { title: t.heliopause, focus: 90, span: 180 },
    { title: t.oort, focus: 55_000, span: 110_000 },
    { title: t.proxima, focus: 150_000, span: 300_000 },
  ]
  function system(parent?: string) {
    if (!parent) return { objects: bodies.filter(b => !b.parent), domain: solarDomain, initial: startSolar }
    const center = byId.get(parent)!
    const moons = satellites(parent)
    const max = Math.max(...moons.map(b => orbitRange(b)?.[1] ?? b.toAu ?? b.au)) * 1.1
    const domain = { min: 0, max, minSpan: Math.min(solarDomain.minSpan, max / 20) }
    const major = moons.filter(b => b.kind === 'moon' && b.rank <= 2)
    const span = major.length && moons.length > 10 ? Math.max(...major.map(b => b.au)) * 1.1 : max
    return { objects: [{ ...center, au: 0 }, ...moons], domain, initial: { span, focus: span / 2 } }
  }

  function related(item: Item, history: HistoryEvent[]): Item[] {
    if ('age' in item) return (links[item.id] ?? []).map(id => byId.get(id)!)
    return history.filter(e => links[e.id]?.includes(item.id))
  }

  return { lang, t, categories, kinds, solarViews, periods: periodsFor(lang), chronology, eventById, bodies, byId, satellites, system, related }
}

export const catalogs = { ru: createCatalog('ru'), en: createCatalog('en') }

export function measure(b: SolarObject) {
  if (b.id === 'mk2') return 'projection'
  if (b.id === 's-2009-s1') return 'observation'
  if (b.relative) return 'relative'
  if (b.parent === 'pluto') return 'barycenter'
  if (b.kind === 'probe' || b.kind === 'star' || b.kind === 'region') return 'distance'
  return 'axis'
}

export function orbitRange(b: SolarObject) {
  if (b.eccentricity == null || !['axis', 'barycenter', 'relative'].includes(measure(b))) return
  return [b.au * (1 - b.eccentricity), b.au * (1 + b.eccentricity)]
}

export function compactDistance(au: number, km: boolean, lang: Language) {
  const n = au * (km ? AU_KM : 1)
  const unit = km ? words[lang].km : words[lang].au
  const scientific = n >= 1e7 || (n > 0 && n < 0.0001)
  return n.toLocaleString(lang, { maximumSignificantDigits: scientific ? 3 : 6,
    notation: scientific ? 'scientific' : 'standard' }) + ' ' + unit
}

export function scaleDistance(au: number, step: number, km: boolean, lang: Language) {
  const factor = km ? AU_KM : 1
  const digits = Math.min(16, Math.max(km ? 1 : 4, 1 + Math.ceil(-Math.log10(step * factor))))
  return number(au * factor, digits, lang) + ' ' + (km ? words[lang].km : words[lang].au)
}

export function distance(au: number, km: boolean, lang: Language) {
  if (au && au * (km ? AU_KM : 1) < .001) return compactDistance(au, km, lang)
  if (km) return number(au * AU_KM, 2, lang) + ' ' + words[lang].km
  return number(au, au > 1e4 ? 0 : au < .01 ? 10 : 4, lang) + ' ' + words[lang].au
}

export function lightTime(au: number, lang: Language) {
  const seconds = au * AU_KM / 299792.458
  const YEAR_SECONDS = 365.25 * 86400
  const en = lang === 'en'
  if (seconds >= YEAR_SECONDS) return number(seconds / YEAR_SECONDS, 2, lang) + (en ? ' yr' : ' г.')
  if (seconds >= 86400) return number(seconds / 86400, 2, lang) + (en ? ' d' : ' сут.')
  if (seconds >= 3600) return number(seconds / 3600, 2, lang) + (en ? ' h' : ' ч')
  if (seconds >= 60) return Math.floor(seconds / 60) + (en ? ' min ' : ' мин ') + Math.floor(seconds % 60) + (en ? ' s' : ' с')
  return number(seconds, seconds < 1 ? 6 : 1, lang) + (en ? ' s' : ' с')
}

export function artwork(b: SolarObject) {
  if (b.id.startsWith('voyager-')) return '/events/voyager.webp'
  if (b.kind === 'comet') return '/scenes/oort.webp'
  if (b.kind === 'asteroid') return '/scenes/asteroids.webp'
  if (b.kind !== 'region') return
  if (b.parent) return b.parent === 'saturn' ? '/scenes/rings.webp' : undefined
  if (['kuiper-belt', 'oort-cloud', 'scattered-disk', 'hill-sphere'].includes(b.id)) return '/scenes/oort.webp'
  if (['asteroid-belt', 'trojans'].includes(b.id)) return '/scenes/asteroids.webp'
  return b.id === 'habitable-zone' ? '/scenes/earth.webp' : '/events/deep.webp'
}

export function orbit(b: SolarObject, lang: Language, km = !!b.parent) {
  return distance(b.au, km, lang) + (b.toAu == null ? '' : ' – ' + distance(b.toAu, km, lang))
}
