import { expect, it } from 'vitest'
import { preferredLanguage, words } from './language'
import { catalogs, distance, keyFor, lightTime } from './catalog'
import { eventTime, frame, historyDomain, periodDates, years } from './scale'
import { subdivisions } from './bands'
import { namesEN } from './map/names.en'
import earth from './map/earth.json'
import { earlyEN } from './data/early.en'
import { lateEN } from './data/late.en'

const today = Date.UTC(2026, 11, 29)
const { ru, en } = catalogs
const cyrillic = /\p{Script=Cyrillic}/u

it('выбирает язык ссылки, сохранённый язык или первый поддерживаемый язык браузера', () => {
  expect(preferredLanguage('en', 'ru', ['ru-RU'])).toBe('en')
  expect(preferredLanguage(null, 'ru', ['en-US'])).toBe('ru')
  expect(preferredLanguage('xx', null, ['fr', 'en-GB', 'ru'])).toBe('en')
  expect(preferredLanguage(null, 'x', ['zh'])).toBe('ru')
})

it('сохраняет хронологию, координаты и ключи закладок для каждого перевода', () => {
  const all = ru.chronology(today)
  const translatedAll = en.chronology(today)
  expect(translatedAll.map(keyFor)).toEqual(all.map(keyFor))
  const events = all.filter(e => !e.action)
  const translated = translatedAll.filter(e => !e.action)
  expect([...Object.keys(earlyEN), ...Object.keys(lateEN)].sort()).toEqual(events.map(e => e.id).sort())
  expect(translated.map(keyFor)).toEqual(events.map(keyFor))
  for (const [index, e] of translated.entries()) {
    const original = events[index]!
    expect(Boolean(e.location)).toBe(Boolean(original.location))
    expect(e.title.trim() && e.description?.trim()).toBeTruthy()
    expect([e.title, e.description, e.location, eventTime(e, 'en')].join(' ')).not.toMatch(cyrillic)
    expect(e).toEqual({ ...original, title: e.title, description: e.description, location: e.location })
  }
})

it('переводит каждый объект без изменения орбитальных данных и связей', () => {
  expect(en.bodies.map(keyFor)).toEqual(ru.bodies.map(keyFor))
  const mismatches = en.bodies.filter(b => {
    const original = ru.byId.get(b.id)!
    const description = b.description
    return !b.title.trim() || !description.trim() || cyrillic.test(b.title + description) ||
      b.parent && !en.byId.has(b.parent) || b.source !== original.source ||
      JSON.stringify({...b, description, title:b.title}) !== JSON.stringify({...original, description, title:b.title})
  })
  expect(mismatches.map(b => b.id)).toEqual([])
  expect(en.byId.get('ganymede')?.title).toBe('Ganymede')
  expect(en.byId.get('titan')?.title).toBe('Titan')
})

it('переводит страны, периоды и единицы, включая календарные месяцы', () => {
  const terms = earth.labels.map(l => namesEN[l.name])
  expect(terms.every(s => s?.trim())).toBe(true)
  expect(new Set(terms).size).toBe(earth.labels.length)
  expect([...terms, ...Object.values(words.en)].join(' ')).not.toMatch(cyrillic)
  for (const p of en.periods) {
    expect([p.title, p.short, p.era, p.story, periodDates(p, 'en')].join(' ')).not.toMatch(cyrillic)
  }
  expect(periodDates(en.periods.find(p => p.image === 'jurassic')!, 'en')).toBe('201.4–143.1 million years ago')
  expect(years(1, 'en')).toBe('1 year')
  expect(years(1e6, 'en')).toBe('1 million years')
  expect(distance(1, true, 'en')).toBe('149,597,870.7 km')
  expect(lightTime(1, 'en')).toBe('8 min 19 s')
  const labels = (span: number, focus = 0) => subdivisions(frame({ span, focus }, historyDomain), today, 'en').map(p => p.title)
  expect(labels(0.01)).toContain('December 2026')
  expect(labels(100)).toContain('21st century')
  expect(labels(5e6, -170e6)).toContain('Bajocian Age')
})
