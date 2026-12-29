import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { historyDomain, frame, position, zoom, ruler, startHistory, DAY_MS, YEAR, absoluteTime, eventTime, AU_KM } from './scale'
import { catalogs, links, solarDomain, artwork } from './catalog'
import { photos } from './data/photos'
import { ORIGIN, periods, periodFor, sceneFor } from './data/periods'
import { bodies } from './data/solar'
import { arrange } from './History'
import { subdivisions } from './bands'

const { chronology, satellites, byId, system, solarViews, related } = catalogs.ru
const today = Date.UTC(2026, 11, 29)
const records = chronology(today)

describe('Линейная шкала', () => {
  it('ограничивает число делений при максимальном увеличении за облаком Оорта', () => {
    const f = frame({ focus: solarDomain.max, span: solarDomain.minSpan }, solarDomain)
    for (const width of [3840, 8192]) for (const unit of [1, 1 / AU_KM]) {
      const { ticks } = ruler(f, width, today, unit)
      expect(ticks.length).toBeLessThan(550)
      expect(ticks.every((t, i) => !i || t.at > ticks[i - 1].at)).toBe(true)
      const labels = ticks.map(t => t.label).filter(Boolean)
      expect(new Set(labels).size).toBe(labels.length)
    }
  })
  it('показывает более мелкие деления вплоть до календарного месяца', () => {
    const zoomed = frame({ ...startHistory, span: 8e6 }, historyDomain)
    expect(subdivisions(zoomed, today).find(p => p.start >= 170e6 && p.end <= 170e6)?.title).toBe('Байосский век')
    const months = subdivisions(frame({ focus: 0, span: 30 / YEAR }, historyDomain), today)
    expect(months.map(m => m.title)).toEqual(['Ноябрь 2026', 'Декабрь 2026'])
  })
  it('сохраняет точку под курсором при увеличении вдали от границы', () => {
    const before = frame(startHistory, historyDomain)
    for (const x of [0, .13, .52, .91, 1]) {
      const after = frame(zoom(before, historyDomain, .18, x), historyDomain)
      expect(position(before.start + x * before.span, after)).toBeCloseTo(x)
    }
  })
  it('сохраняет оба предела и выделяет крайнее событие', () => {
    for (const [focus, id] of [[-ORIGIN, 'disk'], [0, 'today']] as const) {
      const f = frame({ focus, span: 144e6 }, historyDomain)
      expect(f.start).toBeGreaterThanOrEqual(-ORIGIN)
      expect(f.end).toBeLessThanOrEqual(0)
      const visible = records.filter(e => -e.age <= f.end && -e.age >= f.start)
      expect(arrange(visible, f, 1280).cards.some(c => c.e.id === id)).toBe(true)
    }
  })
  it('поддерживает точный день, границы правления и календарные годы раньше 100', () => {
    const reign = records.find(e => e.id === 'catherine')!
    expect(absoluteTime(reign.age, today)).toBe(Date.UTC(1762, 6, 9))
    expect(absoluteTime(reign.endAge!, today)).toBe(Date.UTC(1796, 10, 17))
    expect(eventTime(reign)).toContain('1796')
    const vesuvius = records.find(e => e.year === 79)!
    expect(new Date(absoluteTime(vesuvius.age, today)).getUTCFullYear()).toBe(79)
    const tomorrow = chronology(today + DAY_MS).find(e => e.id === 'catherine')!
    expect((tomorrow.age - reign.age) * YEAR).toBeCloseTo(1)
  })
  it('не теряет границы периодов и соблюдает порядок делений при любом масштабе', () => {
    for (const p of periods) {
      expect(periodFor(p.start)).toEqual(p)
      expect(existsSync('public/scenes/' + sceneFor(p.start) + '.webp')).toBe(true)
    }
    for (const span of [ORIGIN, 265e6, 5e6, 10200, 1850, 187, 1, 7 / YEAR]) {
      const ticks = ruler(frame({ focus: 0, span }, historyDomain), 1440, today).ticks
      expect(ticks.length).toBeLessThan(220)
      expect(ticks.some(t => !!t.label)).toBe(true)
      expect(ticks.every((t, i) => !i || t.at > ticks[i - 1].at)).toBe(true)
    }
  })
})

describe('Каталоги', () => {
  it('переходы между историей и космосом доступны в обе стороны', () => {
    for (const [event, objects] of Object.entries(links)) {
      const source = records.find(e => e.id === event)!
      expect(related(source, records).map(b => b.id)).toEqual(objects)
      for (const id of objects) expect(related(byId.get(id)!, records)).toContain(source)
    }
  })
  it('все записи истории доступны локально и имеют источник и допустимую дату', () => {
    expect(new Set(records.map(e => e.id)).size).toBe(records.length)
    for (const e of records) {
      expect(e.age).toBeGreaterThanOrEqual(e.endAge ?? 0)
      expect(e.age).toBeLessThanOrEqual(ORIGIN)
      expect(e.source).toMatch(/^https:\/\//)
      expect(existsSync('public/events/' + e.image + '.webp')).toBe(true)
      if (e.lat !== undefined || e.lon !== undefined) {
        expect(Math.abs(e.lat!)).toBeLessThanOrEqual(90)
        expect(Math.abs(e.lon!)).toBeLessThanOrEqual(180)
      }
    }
  })
  it('все спутники имеют родительскую шкалу, не входят в гелиоцентрический ряд и расположены внутри диапазона', () => {
    expect(byId.size).toBe(bodies.length)
    expect(bodies.filter(b => b.kind === 'planet')).toHaveLength(8)
    expect(satellites('earth').find(b => b.id === 'moon')!.au * AU_KM).toBeCloseTo(384400, -3)
    expect(system().objects.every(b => !b.parent)).toBe(true)
    for (const b of bodies) {
      const picture = artwork(b)
      if (picture) expect(existsSync('public' + picture)).toBe(true)
      if (photos[b.id]) expect(existsSync('public/photos/' + b.id + '.webp')).toBe(true)
      expect(b.source).toMatch(/^https:\/\//)
      if (b.parent) expect(byId.has(b.parent)).toBe(true)
      if (b.kind === 'moon') expect(b.parent).toBeTruthy()
      expect(b.au).toBeGreaterThanOrEqual(0)
      if (b.toAu !== undefined) expect(b.toAu).toBeGreaterThan(b.au)
      expect(b.toAu ?? b.au).toBeLessThanOrEqual(system(b.parent).domain.max)
    }
  })
  it('покрывает границы и отдалённые ориентиры', () => {
    for (const id of ['asteroid-belt', 'kuiper-belt', 'heliopause', 'oort-cloud', 'proxima']) {
      const body = byId.get(id)!
      expect(solarViews.some(v => Math.abs(body.au - v.focus) <= v.span / 2)).toBe(true)
    }
  })
})

it('сохраняет календарную точность без дрейфа, включает год целиком', () => {
  for (const day of [today, Date.UTC(2036, 11, 29)]) {
    const dated = chronology(day)
    const book = dated.find(e => e.id === 'gutenberg')!
    expect(eventTime(book)).toMatch(/около 1455/)
    const voyage = dated.find(e => e.id === 'atlantic-crossing')!
    const october = (day - Date.parse('1492-10-12')) / DAY_MS / YEAR
    expect(eventTime(voyage,'en')).toBe('October 1492')
    expect(absoluteTime(voyage.age, day)).toBe(Date.parse('1492-10-01'))
    expect(absoluteTime(voyage.endAge!, day)).toBe(Date.parse('1492-10-31'))
    expect(voyage.age).toBeGreaterThan(october)
    expect(voyage.endAge).toBeLessThan(october)
    for (const year of ['0001', '0026', '0027', '0079']) {
      const f = frame({focus: (Date.parse(year + '-01-01') - day) / DAY_MS / YEAR, span: 30 / YEAR}, historyDomain)
      expect(subdivisions(f, day).some(b => b.title.includes('Январь'))).toBe(true)
      expect(ruler(f, 720, day).unit).toBe('сут.')
    }
  }
})
