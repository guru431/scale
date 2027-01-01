import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { historyDomain, frame, position, zoom, ruler, startHistory, DAY_MS, YEAR, absoluteTime, eventTime, AU_KM } from './scale'
import { catalogs, links, solarDomain, artwork } from './catalog'
import { photos } from './data/photos'
import { charts, MA, ORIGIN, periods, periodFor, periodsFor, sceneFor } from './data/periods'
import { arrange } from './History'
import { bandView, subdivisions } from './bands'

const { chronology, satellites, byId, bodies, system, solarViews, related } = catalogs.ru
const today = Date.UTC(2026, 11, 29)
const records = chronology(today)

describe('Линейная шкала', () => {
  it('показывает каждый эон, эру и период при переходе и делит шкалу без разрывов', () => {
    for (const lang of ['ru', 'en'] as const) {
      const { menu } = charts[lang]
      expect(menu.filter(p => p.level === 'eon')).toHaveLength(4)
      expect(menu.filter(p => p.level === 'era')).toHaveLength(10)
      expect(menu.filter(p => p.level === 'period')).toHaveLength(22)
      for (const p of menu) {
        const f = frame(bandView(p.start, p.end), historyDomain)
        const scale = periodsFor(lang, f.span)
        expect(scale.find(row => -f.focus > row.end), p.title).toBe(p)
        for (const bands of [scale, subdivisions(f, today, lang)]) {
          expect(bands[0]!.start).toBe(ORIGIN)
          expect(bands.at(-1)!.end).toBe(0)
          expect(bands.every((b, i) => b.start > b.end && (!i || bands[i - 1]!.end === b.start))).toBe(true)
        }
        expect(existsSync('public/scenes/' + p.image + '.webp')).toBe(true)
        if (lang === 'en') expect([p.title,p.story,p.era].join(' ')).not.toMatch(/[а-яё]/i)
      }
    }
    expect(periodFor(3200 * MA)).toMatchObject({ title: 'Мезоархей', era: 'Архей', end: 2800 * MA })
    expect(periodFor(2800 * MA).title).toBe('Неоархей')
    expect(periodFor(635 * MA, 'en')).toMatchObject({ title: 'Ediacaran Period', era: 'Neoproterozoic Era', end: 538.8 * MA })
  })
  it('ограничивает число делений при максимальном увеличении за облаком Оорта', () => {
    const f = frame({ focus: solarDomain.max, span: solarDomain.minSpan }, solarDomain)
    for (const width of [3840, 8192]) for (const unit of [1, 1 / AU_KM]) {
      const { ticks } = ruler(f, width, today, unit)
      expect(ticks.length).toBeLessThan(550)
      expect(ticks.every((t, i) => !i || t.at > ticks[i - 1]!.at)).toBe(true)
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
    const vesuvius = records.find(e => e.id === 'vesuvius')!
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
      expect(ticks.every((t, i) => !i || t.at > ticks[i - 1]!.at)).toBe(true)
    }
  })
})

describe('Каталоги', () => {
  it('переходы между историей и космосом доступны в обе стороны', () => {
    for (const [event, objects] of Object.entries(links)) {
      const source = records.find(e => e.id === event)!
      expect(related(source, records).filter(b => 'kind' in b).map(b => b.id)).toEqual(objects)
      for (const id of objects) expect(related(byId.get(id)!, records)).toContain(source)
    }
  })
  it('все записи истории доступны локально и имеют источник и допустимую дату', () => {
    expect(new Set(records.map(e => e.id)).size).toBe(records.length)
    const invalid = records.filter(e => !(e.age >= (e.endAge ?? 0) && e.age <= ORIGIN && e.source.startsWith('https://')
      && (e.lat == null && e.lon == null || Math.abs(e.lat!) <= 90 && Math.abs(e.lon!) <= 180)))
    expect(invalid.map(e => e.id)).toEqual([])
    for (const e of records) if (e.image) expect(existsSync('public/events/' + e.image + '.webp')).toBe(true)
  })
  it('все спутники имеют родительскую шкалу, не входят в гелиоцентрический ряд и расположены внутри диапазона', () => {
    expect(byId.size).toBe(bodies.length)
    expect(bodies.filter(b => b.kind === 'planet')).toHaveLength(8)
    expect(satellites('earth').find(b => b.id === 'moon')!.au * AU_KM).toBeCloseTo(384400, -3)
    expect(system().objects.every(b => !b.parent)).toBe(true)
    const invalid = bodies.filter(b => {
      const picture = artwork(b)
      return (picture && !existsSync('public' + picture)) || (photos[b.id] && !existsSync('public/photos/' + b.id + '.webp'))
        || !b.source.startsWith('https://') || b.parent && !byId.has(b.parent) || b.kind === 'moon' && !b.parent
        || !(b.au >= 0 && (b.toAu ?? b.au) <= system(b.parent).domain.max) || b.toAu !== undefined && b.toAu <= b.au
    })
    expect(invalid.map(b => b.id)).toEqual([])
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
