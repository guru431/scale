import { expect, it } from 'vitest'
import { catalogs } from './catalog'
import { conflicts, countries, within } from './data/reigns'
import { LY, absoluteTime } from './scale'
import { lightAge, measurable, radiusOn, separation } from './space/stellar'
import { fieldAt, optics, physicalLength } from './MicroZoom'
import packed from 'virtual:gallery'
import { readFileSync } from 'node:fs'

it('includes co-rulers, conflicts and sovereign changes at the selected year',()=>{
  const at=(year:number)=>countries.map(c=>c.rulers.filter(s=>within(s,year)).map(s=>s[2]))
  expect(at(1709)).toEqual([['Пётр I'],['Карл XII'],['Людовик XIV'],['Анна']])
  expect(at(1690)[0]).toEqual(['Иван V','Пётр I'])
  expect(at(1812)[2]).toEqual(['Наполеон I'])
  expect(conflicts.filter(s=>within(s,1709)).map(s=>s[3])).toEqual(['Great Northern War','War of the Spanish Succession'])
  for (const c of countries) {
    expect(c.source).toMatch(/^https:/)
    for (const [from,to,ru,en] of [...c.regimes,...c.rulers]) expect(from<=to && !!ru && !!en).toBe(true)
  }
})

it('measures a three-dimensional chord, excluding cosmological markers',()=>{
  const {byId}=catalogs.en
  const sirius=byId.get('hip-32349')!, altair=byId.get('hip-97649')!, sun=byId.get('sun')!
  expect(separation(sirius,altair)).toBeCloseTo(25.05764,4)
  expect(separation(altair,sirius)).toBeCloseTo(separation(sirius,altair),8)
  expect(separation(sirius,sun)).toBeCloseTo(sirius.au/LY,9)
  expect(measurable(byId.get('earendel')!)).toBe(false)
  expect(measurable(byId.get('m31')!)).toBe(false)
})

it('preserves the historical day when converting through a Julian light-year',()=>{
  const today=Date.UTC(2026,11,29)
  const day=Date.UTC(1961,3,12)
  const r=radiusOn(day,today)
  expect(r).toBeCloseTo(65.713895,5)
  expect(absoluteTime(lightAge(r),today)).toBe(day)
  expect(radiusOn(today,today)).toBe(0)
})

it('orders physical zoom by field width and changes ruler units without rounding small fields to zero',()=>{
  expect(fieldAt(3)).toBe(44)
  expect(physicalLength(.000003,'en')).toBe('3 fm')
  for (const [i,s] of optics.entries()) {
    expect(catalogs.en.microById.has(s.id)).toBe(true)
    if(i) expect(s.field).toBeLessThan(optics[i-1]!.field)
  }
})

it('classifies readings by language and distinguishes online images from local files',()=>{
  const flags=JSON.parse(packed)
  const read=(file:string)=>JSON.parse(readFileSync(file,'utf8'))
  for (const lang of ['ru','en']) {
    const rows=read('public/history/'+lang+'/original.json')
    for (const id of Object.keys(rows)) expect(Boolean(flags[id] & (lang==='ru'?1:2))).toBe(rows[id][0].length>=300)
  }
  expect(flags.borodino&4).toBe(0)
  for(const id of Object.keys(read('public/history/media/0.json'))) expect(flags[id]&4).toBe(4)
})
