import { readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { catalogs, keyFor, itemByKey } from './catalog'
import { chapters, wikiURL } from './data/micro'
import { elements } from './data/elements'
import { previewImport, validView } from './library'
import { search } from './search'

const { ru, en } = catalogs

it('matches every stop with one local illustration, two readings and two article URLs', () => {
  expect([...new Set(ru.micro.map(p => p.chapter))]).toEqual(Object.keys(chapters))
  expect(ru.microById.size).toBe(61)
  expect(en.micro.map(keyFor)).toEqual(ru.micro.map(keyFor))
  expect(readdirSync('public/micro').sort()).toEqual(ru.micro.map(p => p.image.slice('/micro/'.length)).sort())
  for (const [i, topic] of ru.micro.entries()) {
    const english = en.micro[i]!
    expect(english.title + english.fact + english.description).not.toMatch(/\p{Script=Cyrillic}/u)
    expect(english.wiki).toEqual(topic.wiki)
    expect(english.image).toBe(topic.image)
    expect(topic.source).toMatch(/^https:\/\//)
    for (const {lang, micro} of [ru, en]) {
      const current = micro[i]!
      expect(current.lead.length).toBeGreaterThan(70)
      expect(current.detail.length).toBeGreaterThan(95)
      const title = current.wiki[lang === 'ru' ? 0 : 1]
      expect(decodeURIComponent(wikiURL(title, lang))).toBe('https://' + lang + '.wikipedia.org/wiki/' + title.replaceAll(' ', '_'))
      expect(search(micro, lang === 'ru' ? english.title : topic.title, lang)[0]?.item).toBe(current)
    }
  }
})

it('keeps history and microworld keys distinct in search, collections and saved views', () => {
  const events = en.chronology(Date.UTC(2026, 11, 29))
  const dna = en.microById.get('dna')!
  const discovery = events.find(e => e.id === 'dna')!
  expect(en.related(dna, events)).toContain(discovery)
  expect(en.related(discovery, events)).toContain(dna)
  const keys = [keyFor(dna), keyFor(discovery)]
  expect(keys.map(key => itemByKey(key, en.eventById, en.byId, en.microById)?.title)).toEqual([dna.title, discovery.title])
  expect(previewImport(JSON.stringify(keys), [])).toEqual({additions:keys, duplicates:0, unknown:0})
  expect(validView({ section: 'micro', target: keys[0]! })).toBe(true)
  for (const target of [keys[1]!, 'micro/missing', 'solar/earth']) expect(validView({ section: 'micro', target })).toBe(false)
})

it('places all 118 elements in distinct table cells and preserves atomic numbers', () => {
  expect(new Set(elements.map(e => e.symbol)).size).toBe(118)
  expect(new Set(elements.map(e => e.row + '/' + e.column)).size).toBe(118)
  expect(elements.filter(e => e.row > 7)).toHaveLength(30)
  expect(elements.filter(e => e.column === 18).map(e => e.symbol)).toEqual(['He','Ne','Ar','Kr','Xe','Rn','Og'])
  expect(elements[78]).toMatchObject({symbol: 'Au', ru: 'Золото', en: 'Gold', z: 79, period: 6, column: 11})
  for (const { z, shells } of elements) {
    expect(shells.reduce((sum, n) => sum + n, 0)).toBe(z)
    expect(shells.every((n, i) => n > 0 && n <= 2 * (i+1) ** 2)).toBe(true)
  }
  expect(elements[45]!.shells).toEqual([2, 8, 18, 18])
  expect(elements[102]!.shells).toEqual([2, 8, 18, 32, 32, 8, 3])
  expect(elements[117]!.symbol).toBe('Og')
})
