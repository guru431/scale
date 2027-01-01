import { readFileSync, readdirSync } from 'node:fs'
import { it, expect } from 'vitest'
import { catalogs } from './catalog'
import { article } from './data/edition'
import { events } from './data/history'
import { categories, expandTopics, humanTopics, includesEvent, packTopics, parentOf, sections } from './topics'
import { validView } from './library'
import { absoluteTime } from './scale'

const all = Array.from(catalogs.en.eventById.values())
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
const blocks = Array.from({length: 64}, (_, i) => String(i))
const today = Date.UTC(2026, 11, 29)

it('covers every event in both editions with direct links and local readings', () => {
  expect(all.length).toBeGreaterThanOrEqual(23405)
  expect(events).toHaveLength(338)
  for (const lang of ['ru', 'en'] as const) {
    const pages = new Map([...blocks, 'original'].map(b => [b, read('public/history/' + lang + '/' + b + '.json')]))
    const human = blocks.map(b => read('public/humanity/' + lang + '/' + b + '.json'))
    const urls = new Set<string>()
    const missing: string[] = []
    for (const event of catalogs[lang].eventById.values()) {
      const url = new URL(article(event, lang))
      const block = Number(event.id.slice(1)) % 64
      const page = event.humanOnly ? human[block] : pages.get(event.action ? String(block) : 'original')
      const [text, revision] = page[event.id] ?? []
      const facts = event.humanOnly && revision === undefined && event.source === 'https://www.wikidata.org/wiki/' + event.id
      if (!text?.trim() || /\[\[|\]\]|\{\{|\}\}|\|s=|\|Германии/.test(text) || !facts && (!Number.isInteger(revision) || revision <= 0) ||
          url.origin !== 'https://' + lang + '.wikipedia.org' || !url.pathname.startsWith('/wiki/') ||
          !event.wiki.every(v => !!v.trim()) || url.search || event.action && urls.has(url.href)) missing.push(event.id)
      urls.add(url.href)
    }
    expect(missing).toEqual([])
  }
})

it('checks single-year election, uprising and diplomacy titles and reviewed dates against both readings', () => {
  const reviewed: Record<string,string> = { Q11730:'1881', Q44061:'1905', Q49344:'1940', Q3586576:'1993', Q2115098:'2011',
    Q58391:'1996', Q627617:'2005', Q110157843:'2016', Q685916:'1601',
    Q122701:'1824', Q153248:'1914', Q230412:'1893', Q310618:'1964', Q768755:'1832', Q500395:'1497', Q1753858:'1943', Q5684272:'1954' }
  for (const e of all) {
    const year = e.date?.slice(0,4) ?? String(e.year)
    if (e.topic === 'politics' && /выбор/i.test(e.wiki[0]) || e.action === 'startEvent' && ['uprisings','diplomacy'].includes(e.topic)) {
      const years = new Set(e.wiki.join(' ').match(/\b[12]\d{3}\b/g))
      if (years.size === 1 && !e.endDate && !e.endYear) expect(years.has(year) || !!(e.datingSource && e.description?.includes([...years][0]!)), e.id).toBe(true)
    }
    if (e.id === 'Q233943') {
      expect(e.date).toBe('1898-08-24')
      expect(e.uncertain).toBe(true)
      for (const c of Object.values(catalogs)) expect(c.eventById.get(e.id)?.description).toMatch(/1898.*1899/)
    }
    if (!reviewed[e.id]) continue
    expect(year).toBe(reviewed[e.id])
    for (const lang of ['ru','en']) {
      const text = read((e.humanOnly ? 'public/humanity/' : 'public/history/') + lang + '/' + Number(e.id.slice(1))%64 + '.json')[e.id][0]
      expect(text, e.id).toContain(year)
    }
  }
})

it('assigns each photo to just one event and keeps original images offline', () => {
  const local = read('src/data/media.json')
  const photos = new Map(Object.entries(local))
  for (const block of blocks) {
    for (const [id, info] of Object.entries(read('public/history/media/' + block + '.json'))) {
      if (photos.has(id) || Number(id.slice(1)) % 64 !== Number(block)) throw Error(id)
      photos.set(id, info)
    }
  }
  const names = new Set<string>(), files: string[] = []
  for (const [id, data] of photos) {
    const [path, author, license, url, extension] = data as [string,string,string,string,string?]
    const name = decodeURIComponent(path.split('/')[path.startsWith('thumb/') ? 3 : 2]!)
    if (!name || names.has(name) || !catalogs.en.eventById.has(id) ||
        !url.startsWith('https://creativecommons.org/') || !license || license.startsWith('CC BY') && !author) throw Error(id)
    names.add(name)
    if (extension) files.push(id + extension)
  }
  expect(files.sort()).toEqual(readdirSync('public/history/images').sort())
  expect(events.filter(e => !e.image && !local[e.id]?.[4])).toEqual([])
  const originals = all.flatMap(e => e.image ? [e.image + '.webp'] : [])
  expect(originals.sort()).toEqual(readdirSync('public/events').sort())
})

it('retains parent filters and validates mixed selections against their targets', () => {
  expect(packTopics(expandTopics(categories))).toEqual(categories)
  expect(categories.every(k => sections[k].length > 1)).toBe(true)
  expect(all.filter(e => parentOf[e.topic] !== e.category).map(e => e.id)).toEqual([])
  expect(new Set(all.map(e => e.topic))).toEqual(new Set([...expandTopics(categories), ...humanTopics]))
  const e = catalogs.en.eventById.get('kamchatka')!
  expect(includesEvent(['earth'], e)).toBe(true)
  expect(includesEvent(['quakes', 'storms'], e)).toBe(true)
  const view = { section: 'history' as const, filters: ['quakes','storms'], target: 'history/kamchatka', focus: 0, span: 5 }
  expect(validView(view, today)).toBe(true)
  for (const filters of [['earth','quakes'], ['storms'], ['unknown']]) expect(validView({ ...view, filters }, today)).toBe(false)
})

it('preserves astronomical year conversion and order across the two eras', () => {
  const events = catalogs.en.chronology(today)
  const war = events.find(e => e.id === 'Q6271')!
  expect(war.era).toBe('BCE')
  expect(war.year).toBe(218)
  expect(new Date(absoluteTime(war.age, today)).getUTCFullYear()).toBe(-217)
  expect(events.every((e, i) => !i || e.age <= events[i-1]!.age)).toBe(true)
})
