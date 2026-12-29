import { describe, expect, it } from 'vitest'
import { catalogs, keyFor } from './catalog'
import { humanDomain, humanPeriods, startHumanity } from './data/humanity'
import { validView } from './library'
import { frame, intersects, periodDates, ruler } from './scale'
import { humanTopic, humanTopics, inHumanity } from './topics'
import { search } from './search'

const today = Date.UTC(2026, 11, 29)
const all = catalogs.ru.chronology(today, true)
const humans = all.filter(inHumanity)

describe('Human history', () => {
  it('covers the entire timeline exactly once and preserves the Earth catalogue', () => {
    const view = frame(startHumanity, humanDomain)
    expect(humans).toHaveLength(50_010)
    expect(humans[0]!.id).toBe('apes')
    expect(humans.at(-1)?.title).toBe('Человечество сегодня')
    expect(all.filter(e => !e.humanOnly)).toHaveLength(23_300)
    expect(new Set(all.map(keyFor)).size).toBe(all.length)
    expect(new Set(humans.map(humanTopic))).toEqual(new Set(humanTopics))
    const invalid = humans.filter(e => !intersects(e, view.start, view.end) || !e.source.startsWith('https://') ||
      e.age < (e.endAge ?? 0) || (e.lat !== undefined && (!e.location || !e.placeType || Math.abs(e.lat) > 90 || !(Math.abs(e.lon!) <= 180))))
    expect(invalid.map(keyFor)).toEqual([])
    expect(catalogs.en.chronology(today, true).filter(inHumanity).map(keyFor)).toEqual(humans.map(keyFor))
  })

  it('keeps calendar boundaries fixed, includes discoveries and searches eras in both languages', () => {
    for (const day of [today, Date.UTC(2031, 0, 1)]) {
      const eras = humanPeriods(day, 'en')
      expect(eras[0]!.start).toBe(-humanDomain.min)
      expect(eras.at(-1)?.end).toBe(0)
      for (const [i, era] of eras.entries()) {
        expect(era.start).toBeGreaterThan(era.end)
        expect(era.end).toBe(eras[i + 1]?.start ?? 0)
        expect(humans.some(e => intersects(e, -era.start, -era.end, true))).toBe(true)
      }
      const hit = search([], 'Средние века', 'en', false, day)[0]!
      expect(hit.band?.humanity).toBe(true)
      expect(hit.title).toBe('Middle Ages')
      expect(periodDates(hit.band!, 'en')).toBe('500 – 1500')
      const wars = eras.find(e => e.title === 'World wars')!
      const war = catalogs.en.chronology(day).find(e => e.id === 'Q361')!
      expect(intersects(war, -wars.start, -wars.end, true)).toBe(true)
    }
  })

  it('keeps shared bookmark keys and rejects views targeting another timeline or filter', () => {
    const view = { section: 'humanity' as const, ...startHumanity, filters: ['hominins'], target: 'history/apes' }
    expect(validView(view, today)).toBe(true)
    expect(validView({...view, target:'history/Q40400'}, today)).toBe(true)
    expect(validView({...view, target:'history/Q40400', section:'history'}, today)).toBe(false)
    expect(validView({...view, target:'history/holocene'}, today)).toBe(false)
    expect(validView({...view, filters:['wars']}, today)).toBe(false)
    expect(validView({...view, filters:['hominins','tectonics']}, today)).toBe(false)
    expect(validView({...view, focus: -30e6}, today)).toBe(false)
  })

  it('uses the recorded year before calendar conversion and searches given names first', () => {
    const ancient = frame({focus: -3500, span: 4000}, humanDomain)
    const ticks = ruler(ancient, 1440, today, undefined, 'en', true).ticks
    expect(ticks.some(t => t.label?.endsWith('BCE'))).toBe(true)
    expect(ticks.some(t => t.label === '0')).toBe(false)
    expect(catalogs.en.eventById.get('Q1541')).toMatchObject({era:'BCE', year:106})
    expect(catalogs.en.eventById.get('Q8963')).toMatchObject({year:1571})
    const einstein = humans.find(e => e.id === 'Q937')!
    expect(search([einstein], 'Альберт Эйнштейн', 'ru')[0]?.key).toBe('history/Q937')
  })
})
