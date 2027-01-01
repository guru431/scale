import { events, type HistoryCategory, type HistoryEvent } from './data/history'
import { additionalEvents } from './data/edition'
import { humanMilestones } from './data/humanity'
import { humanTopics, parentOf } from './topics'
import { earlyEN } from './data/early.en'
import { lateEN } from './data/late.en'
import { bodies as originalBodies, type SolarKind, type SolarObject } from './data/solar'
import { translateBody } from './data/solar.en'
import { additionalBodies } from './data/universe'
import { discardUnpublished, fetchIndexes, ready, type Scope } from './data/indexes'
import { refreshNames } from './data/spaceWiki'
import { microFor, type MicroTopic } from './data/micro'
import { depthPoints, type DepthPoint } from './data/depth'
import { LY, horizon, unitName } from './scale'
import { periodsFor } from './data/periods'
import { illustrations } from './data/illustrations'
import { words, type Language } from './language'
import { normalizeDates, AU_KM, number } from './scale'

export type Item = HistoryEvent | SolarObject | MicroTopic | DepthPoint
export const keyFor = (item: Item) => ('height' in item ? 'depth/' : 'kind' in item ? 'solar/' : 'chapter' in item ? 'micro/' : 'history/') + item.id
export function itemByKey(key: string, history: Map<string,HistoryEvent>, space: Map<string,SolarObject>, micro: Map<string,MicroTopic>, depth?: Map<string,DepthPoint>) {
  if (key.startsWith('depth/')) return depth?.get(key.slice(6))
  if (key.startsWith('solar/')) return space.get(key.slice(6))
  if (key.startsWith('history/')) return history.get(key.slice(8))
  if (key.startsWith('micro/')) return micro.get(key.slice(6))
}
export type Timeline = 'history' | 'humanity'
export type Section = Timeline | 'distances' | 'micro' | 'depth'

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
  Q26692445: ['proxima-b'],
  'kepler-binary': ['kepler-16b'],
  Q28822659: ['trappist-1e'],
  Q242309: ['51-peg-b'],
  Q16389397: ['kepler-186f'],
  Q272085: ['hd209458b'],
  Q22905924: ['k2-18b'],
  Q81306020: ['tess-d'],
  Q47304: ['kepler-22b'],
  Q50668: ['55cnc-e'],
}
const readingLinks = [
  ['Q3335','Q208460','bookAuthor','literaryWork'],
  ['Q892','Q74287','bookAuthor','literaryWork'],
  ['Q74287','Q80379','literaryWork','filmAdaptation'],
] as const

export function readingConnections(id: string) {
  return readingLinks.flatMap(([a,b,left,right]): {id:string; label:typeof left|typeof right}[] =>
    id === a ? [{id:b,label:right}] : id === b ? [{id:a,label:left}] : [])
}

const microLinks: Record<string, string[]> = {
  eukaryotes: ['eukaryote', 'cell', 'nucleus'], dna: ['dna', 'nucleotide', 'replication'],
  luca: ['rna-world', 'protocell', 'bacteria', 'archaea'], 'prebiotic-water': ['water', 'protocell'],
  'prebiotic-organics': ['amino-acid', 'nucleotide'], 'oxygen-photosynthesis': ['photosynthesis'],
  methane: ['archaea'], mitochondria: ['endosymbiosis', 'mitochondrion'], plastids: ['chloroplast', 'plant'],
  microscope: ['plant', 'cell'], transistor: ['electron'],
}

export const hasSatellites = new Set(originalBodies.map(b => b.parent).filter(Boolean))
export const solarDomain = { min: 0, max: horizon, minSpan: 1 / AU_KM }
export const startSolar = { focus: 1, span: 2.08 }

const eventText = { ...earlyEN, ...lateEN }
function translateEvent(event: HistoryEvent): HistoryEvent {
  const [title, description, location] = eventText[event.id]!
  return { ...event, title, description, location }
}

// Keep positions, IDs and source data identical when switching languages.
function createCatalog(lang: Language) {
  const t = words[lang]
  const entries = [...(lang === 'ru' ? events : events.map(translateEvent)), ...additionalEvents(lang)]
  const solar = lang === 'ru' ? originalBodies : originalBodies.map(translateBody)
  const bodies = [...solar, ...additionalBodies(lang)]
  const main = bodies.filter(b => !b.parent).sort((a,b) => a.au - b.au)
  const byId = new Map(bodies.map(b => [b.id, b]))
  const micro = microFor(lang)
  const depths = depthPoints(lang)
  const depthById = new Map(depths.map(entry => [entry.id, entry]))
  const microById = new Map(micro.map(entry => [entry.id, entry]))
  const allEvents = [...entries, ...humanMilestones(lang), ...(ready('humanity') ? additionalEvents(lang, true) : [])]
  const eventById = new Map(allEvents.map(e => [e.id, e]))
  const chronology = (today: number, all = false) => (all ? allEvents : entries)
    .map(e => normalizeDates(e, today)).sort((a, b) => b.age - a.age)
  const satellites = (parent: string) => solar.filter(b => b.parent === parent)

  const categories: Record<HistoryCategory, { title: string; color: string }> = {
    earth: { title: t.earth, color: '#ffc073' },
    life: { title: t.life, color: '#67e2aa' },
    climate: { title: t.climate, color: '#72caff' },
    extinction: { title: t.extinction, color: '#ff8177' },
    human: { title: t.human, color: '#e6a1e8' },
    space: { title: t.space, color: '#ac9bff' },
  }
  const humanFilters = Object.fromEntries(humanTopics.map(key => [key, { title: t[key], color: categories[parentOf[key]].color }]))
  const kinds: Record<SolarKind, { title: string; color: string }> = {
    star: { title: t.star, color: '#ffbf54' },
    planet: { title: t.planet, color: '#65e5cf' },
    moon: { title: t.moon, color: '#b7c9e6' },
    dwarf: { title: t.dwarf, color: '#aa9cec' },
    asteroid: { title: t.asteroid, color: '#da9e76' },
    comet: { title: t.comet, color: '#7dd0ed' },
    region: { title: t.region, color: '#6f9fdc' },
    probe: { title: t.probe, color: '#f392b5' },
    galaxy: { title: t.galaxy, color: '#86bbff' },
    nebula: { title: t.nebula, color: '#ffa3d8' },
    starCluster: { title: t.starCluster, color: '#fff1aa' },
    group: { title: t.group, color: '#63ecd2' },
    cluster: { title: t.cluster, color: '#a5baff' },
    filament: { title: t.filament, color: '#be99ff' },
    void: { title: t.void, color: '#7de2ff' },
    cosmos: { title: t.cosmos, color: '#ffac72' },
    quasar: { title: t.quasar, color: '#f0a3ff' },
    blackHole: { title: t.blackHole, color: '#ffc984' },
    exoplanet: { title: t.exoplanet, color: '#91d9ef' },
  }
  const solarViews = [
    { title: t.rockyPlanets, ...startSolar },
    { title: t.asteroidBelt, focus: 2.7, span: 1.65 },
    { title: t.allPlanets, focus: 16.5, span: 33 },
    { title: t.kuiper, focus: 40, span: 36 },
    { title: t.heliopause, focus: 90, span: 180 },
    { title: t.oort, focus: 55_000, span: 110_000 },
    { title: t.proxima, focus: 150_000, span: 300_000 },
    { title: t.nearbyStars, focus: 8 * LY, span: 16 * LY },
    { title: t.starlight, focus: 1100 * LY, span: 2200 * LY },
    { title: t.milkyWay, focus: 28_000 * LY, span: 56_000 * LY },
    { title: t.localGroup, focus: 1.65e6 * LY, span: 3.3e6 * LY },
    { title: t.clusters, focus: 180e6 * LY, span: 360e6 * LY },
    { title: t.web, focus: 550e6 * LY, span: 1.1e9 * LY },
    { title: t.universe, focus: horizon / 2, span: horizon },
  ]
  function system(parent?: string) {
    if (!parent) return { objects: main, domain: solarDomain, initial: startSolar }
    const center = byId.get(parent)!
    const moons = satellites(parent).sort((a,b)=>a.au-b.au)
    const max = Math.max(...moons.map(b => orbitRange(b)?.[1] ?? b.toAu ?? b.au)) * 1.1
    const domain = { min: 0, max, minSpan: Math.min(solarDomain.minSpan, max / 20) }
    const major = moons.filter(b => b.kind === 'moon' && b.rank <= 2)
    const span = major.length && moons.length > 10 ? Math.max(...major.map(b => b.au)) * 1.1 : max
    return { objects: [{ ...center, au: 0 }, ...moons], domain, initial: { span, focus: span / 2 } }
  }

  function related(item: Item, history: HistoryEvent[]): Item[] {
    if ('height' in item) return history.filter(e => e.id === item.event)
    if ('chapter' in item) return history.filter(e => microLinks[e.id]?.includes(item.id))
    if ('age' in item) return [
      ...(links[item.id] ?? []).flatMap(id => byId.get(id) ?? []),
      ...(microLinks[item.id] ?? []).map(id => microById.get(id)!),
      ...depths.filter(d => d.event === item.id),
    ]
    return history.filter(e => links[e.id]?.includes(item.id))
  }

  return { lang, t, categories, humanFilters, kinds, solarViews, periods: periodsFor(lang), chronology, eventById, bodies, byId, micro, microById, depths, depthById, satellites, system, related }
}

function edition() {
  let ru: ReturnType<typeof createCatalog>, en: ReturnType<typeof createCatalog>
  return Object.freeze({
    get ru() { return ru ??= createCatalog('ru') },
    get en() { return en ??= createCatalog('en') },
  })
}
export let catalogs = edition()
const listeners = new Set<() => void>()
export function subscribeCatalog(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
export const getCatalogs = () => catalogs

const published = new Set<Scope>(['micro','depth'])
export function catalogReady(scope: Scope) {
  return published.has(scope)
}

export async function loadCatalog(scope: Scope) {
  if (catalogReady(scope)) return
  const failure=await fetchIndexes(scope).then(()=>null,reason=>({reason}))
  // Publish complete sections even if a different section failed in a global search.
  const next = (['history','humanity','distances','all'] as const).filter(key => ready(key) && !published.has(key))
  if (next.length) {
    try {
      refreshNames()
      catalogs = edition()
      next.forEach(key => published.add(key))
      listeners.forEach(fn => fn())
    } catch (error) {
      discardUnpublished(published)
      refreshNames()
      throw error
    }
  }
  if(failure) throw failure.reason
}

export function measure(b: SolarObject) {
  if (b.marker) return b.marker
  if (b.id === 'mk2') return 'projection'
  if (b.id === 's-2009-s1') return 'observation'
  if (b.relative) return 'relative'
  if (b.parent === 'pluto') return 'barycenter'
  if (!['planet','moon','asteroid','comet','dwarf'].includes(b.kind)) return 'distance'
  return 'axis'
}

export function orbitRange(b: SolarObject) {
  if (b.eccentricity == null || !['axis', 'barycenter', 'relative'].includes(measure(b))) return
  return [b.au * (1 - b.eccentricity), b.au * (1 + b.eccentricity)] as const
}

export function compactDistance(au: number, km: boolean, lang: Language) {
  if (!km && au >= 4 * LY) return skyDistance(au, lang)
  const n = au * (km ? AU_KM : 1)
  const unit = km ? words[lang].km : words[lang].au
  const scientific = n >= 1e7 || (n > 0 && n < 0.0001)
  return n.toLocaleString(lang, { maximumSignificantDigits: scientific ? 3 : 6,
    notation: scientific ? 'scientific' : 'standard' }) + ' ' + unit
}

function skyDistance(au: number, lang: Language) {
  const unit = au >= 1e9 * LY ? 1e9 * LY : au >= 1e6 * LY ? 1e6 * LY : LY
  return (au / unit).toLocaleString(lang, {maximumSignificantDigits: 4}) + ' ' + unitName(unit, lang)
}

export function scaleDistance(au: number, step: number, km: boolean, lang: Language, base = km ? 1 / AU_KM : 1) {
  if (base > 1 || km && au > 300_000) {
    const digits = Math.max(4, Math.min(15, 2 + Math.ceil(Math.log10(Math.max(au, step) / step))))
    return (au / base).toLocaleString(lang, {maximumSignificantDigits: digits, notation: km ? 'scientific' : 'standard'}) + ' ' + unitName(base, lang)
  }
  const factor = km ? AU_KM : 1
  const digits = Math.min(16, Math.max(km ? 1 : 4, 1 + Math.ceil(-Math.log10(step * factor))))
  return number(au * factor, digits, lang) + ' ' + (km ? words[lang].km : words[lang].au)
}

export function distance(au: number, km: boolean, lang: Language) {
  if (au >= 4 * LY) return compactDistance(au, km, lang)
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
  if (b.kind === 'exoplanet') return '/exoplanets/' + b.id + illustrations[b.id]![0]
  if (b.deep?.[1]) return '/hubble/' + b.id + '.webp'
  if (b.id === 'voyager-1') return '/events/voyager.webp'
  if (b.id === 'asteroid-belt') return '/scenes/asteroids.webp'
  if (b.id === 'oort-cloud') return '/scenes/oort.webp'
  if (b.id === 'saturn-ring-b') return '/scenes/rings.webp'
  if (b.id === 'habitable-zone') return '/scenes/earth.webp'
  if (b.id === 'heliopause') return '/events/deep.webp'
}

export function orbit(b: SolarObject, lang: Language, km = !!b.parent) {
  return distance(b.au, km, lang) + (b.toAu == null ? '' : ' – ' + distance(b.toAu, km, lang))
}
