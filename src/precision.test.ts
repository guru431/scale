import { sourceRows } from '../scripts/source-rows'
import { expect, it } from 'vitest'
import { catalogs, keyFor, orbitRange } from './catalog'
import { absoluteTime, DAY_MS, YEAR, eventTime, frame, historyDomain, ruler, focusDate } from './scale'
import { subdivisions } from './bands'
import { search } from './search'
import { validView } from './library'
import { contains } from './map/bounds'

const today = Date.UTC(2026, 11, 29)
it('rejects duplicate or inapplicable filters, unrelated targets and layers', () => {
  const view = { section:'history' as const, filters:['human'], focus:-170e6, span:144e6 }
  expect(validView({...view, filters:Array(6).fill('human')}, today)).toBe(false)
  expect(validView({...view, target:'history/gutenberg'}, today)).toBe(false)
  expect(validView({...view, target:'solar/jupiter'}, today)).toBe(false)
  const local = { section:'distances' as const, filters:['moon'], km:true, parent:'jupiter', focus:0, span:.02 }
  expect(validView({...local, spread:'io', target:'solar/io'}, today)).toBe(true)
  expect(validView({...local, filters:['probe']}, today)).toBe(false)
  expect(validView({...local, spread:'titan'}, today)).toBe(false)
})

it('fits every modeled orbit into the parent domain', () => {
  for (const b of catalogs.en.bodies) {
    const range = orbitRange(b)
    if (!range) continue
    const { domain } = catalogs.en.system(b.parent)
    expect(range[0], b.id).toBeGreaterThanOrEqual(domain.min)
    expect(range[1], b.id).toBeLessThanOrEqual(domain.max)
  }
})

for (const lang of ['ru','en'] as const) {
  const c = catalogs[lang]
  const entries = c.chronology(today)
  it('finds quick terms and both date endpoints · ' + lang, () => {
    const items = [...entries, ...c.bodies]
    for (const term of lang === 'ru' ? ['Пангея','Человек','Земля','Юпитер','Оорта','Спутник-1','первый искусственный спутник','штат Вашингтон','округ Колумбия'] :
      ['Pangaea','Human','Earth','Jupiter','Oort']) expect(search(items,term,lang).length, term).toBeGreaterThan(0)
    for (const [q,id] of [['1050','sophia'],['1600','timbuktu'],['1796-11-17','catherine'],['1492-10','atlantic-crossing']] as const)
      expect(search(items,q,lang).map(h => h.key)).toContain('history/' + id)
  })
  it('keeps BCE positions fixed, labels both eras and resolves small steps · ' + lang, () => {
    for (const day of [today,Date.UTC(2036,11,29)]) {
      for (const [id,y] of [['hittites',1198],['athens',508],['great-wall',220]] as const) {
        const event = c.chronology(day).find(e => e.id === id)!
        expect(new Date(absoluteTime(event.age, day)).getUTCFullYear()).toBe(1 - y)
        expect(eventTime(event,lang)).toContain(String(y))
      }
      const focus = (Date.parse('0001-01-01') - day) / DAY_MS / YEAR
      const f = frame({focus,span:1000},historyDomain)
      expect(ruler(f,1440,day,undefined,lang).ticks.filter(t => t.label && t.at < focus).length).toBeGreaterThan(1)
      const bands = subdivisions(f,day,lang)
      expect(bands.every(b => /век|century/.test(b.title))).toBe(true)
      expect(bands.filter(b => /до н. э.|BCE/.test(b.title)).length).toBeGreaterThanOrEqual(5)
      const steps = [0,1,2].map(n => focusDate(4567e6 - n * 0.7 / YEAR, 7/YEAR,day,lang))
      expect(new Set(steps).size).toBe(3)
    }
  })
  it('separates Laetoli from Olduvai · ' + lang, () => {
    for (const [id,south,west] of [['laetoli',-3.25,35.17],['habilis',-3.01,35.33]] as const) {
      const area = { label:'customRegion' as const, south, west, north:south+.05, east:west+.05 }
      expect(entries.filter(e => ['habilis','laetoli'].includes(e.id) && contains(area,e.lat!,e.lon!)).map(keyFor)).toEqual(['history/' + id])
    }
  })
}

it('requires map provenance and review of shared coordinates with different labels', () => {
  const reviewed = new Set(['kenyanthropus/lomekwi']) // Same representative point in the Lomekwi area of West Turkana.
  for (const lang of ['ru','en'] as const) {
    const points = catalogs[lang].chronology(today).filter(e => e.lat !== undefined)
    const collisions = []
    const seen = new Map<string, typeof points>()
    const invalid = points.filter(p => !p.placeType || !p.location || p.coordinateSource &&
      (!p.coordinateSource.startsWith('https://') || !(p.coordinateStep! > 0)))
    expect(invalid.map(e => e.id)).toEqual([])
    for (const a of points) {
      const key = a.lat + '/' + a.lon
      const earlier = seen.get(key) ?? []
      for (const b of earlier) {
        // Different events at the same regional landmark have independent Wikidata sources.
        if (a.location === b.location || (a.action || b.action) && (a.coordinateSource || b.coordinateSource)) continue
        const pair = [a.id,b.id].sort().join('/')
        if (!reviewed.has(pair)) collisions.push([pair,a.location,b.location])
      }
      earlier.push(a)
      seen.set(key, earlier)
    }
    expect(collisions).toEqual([])
  }
})

it('selects URA184 independently of order and flags duplicate discovery rows', () => {
  const puck = ['425','Uranus','Puck','715','URA184','Laplace','2025-01-01.0','86007','','','','','','0.7618']
  const old = [...puck]
  old[4] = 'URA182'
  old[7] = '86004'
  const records = [['1','Io','','1610',''],['2','Io','','1640','']]
  for (const order of [[old,puck],[puck,old]]) {
    const result = sourceRows(order, records.reverse())
    expect(result.remote.get('puck')).toEqual(puck)
    expect(result.changes).toEqual([['io','ambiguous discovery',2]])
    expect(result.years.has('io')).toBe(false)
  }
})
