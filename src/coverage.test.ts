import { expect, it } from 'vitest'
import { catalogs, keyFor } from './catalog'
import { climateAt } from './Climate'
import { annualClimate, climateSlices } from './data/climate'
import { guides, guideKeys } from './data/guides'
import { mainBody, mainEvent, selectedEvents } from './data/priorities'
import { MA, ORIGIN } from './data/periods'
import { firstPoleYear, polePositions } from './data/poles'
import { apparentPoles, chrons } from './data/paleoPoles'
import { resolveView } from './library'
import { rocks } from './data/rocks'
import { arrange, cardSlots, neighbors } from './History'
import { frame, historyDomain, nearest, timeWindow, yearView } from './scale'
import { search } from './search'
import { inHumanity } from './topics'

const today = Date.UTC(2026, 11, 29)
const earth = catalogs.ru.chronology(today).filter(mainEvent)

it('keeps the reviewed timelines, guide stops and former bookmarks available in both languages', () => {
  for (const cat of Object.values(catalogs)) {
    const all = cat.chronology(today, true)
    const active = all.filter(mainEvent)
    expect(active.filter(e => !e.humanOnly)).toHaveLength(602)
    expect(active.filter(inHumanity)).toHaveLength(452)
    expect(active.filter(e => e.topic === 'aviation')).toHaveLength(14)
    expect(cat.eventById.get('Q223365')).toMatchObject({topic:'aviation',date:'1947-10-14',action:'datedEvent'})
    expect(cat.eventById.get('Q5830')?.topic).toBe('aviation')
    expect(active.some(e => e.id === 'Q5830')).toBe(false)
    for (const [topic, keys] of Object.entries(selectedEvents)) {
      for (const id of keys) expect(cat.eventById.get('Q' + id)?.topic, String(id)).toBe(topic)
    }
    const bodies = cat.bodies.filter(mainBody)
    expect(bodies).toHaveLength(727)
    expect(bodies.filter(b => b.kind === 'exoplanet' && b.hostAxis && b.au > 240000)).toHaveLength(10)
    for (const b of bodies.filter(b => b.kind === 'exoplanet')) expect(cat.related(b, active)).toHaveLength(1)
    expect(cat.eventById.get('Q28822659')).toMatchObject({year:2017,month:2})
    expect(cat.eventById.get('Q81306020')).toMatchObject({year:2020,month:1})
    const keys = new Set([...active, ...bodies, ...cat.micro].map(keyFor))
    for (const guide of guides) {
      const stops = guideKeys(guide)
      expect(stops.filter(k => !keys.has(k)), guide.id).toEqual([])
      expect(new Set(stops).size, guide.id).toBe(stops.length)
    }
    for (const [query, id] of [['LUCA','luca'],['ЛУКА','luca'],['Гондвана','gondwana'],['Laurasia','laurasia'],['Планетезимали','planetesimals']]) {
      expect(search(active, query!, cat.lang, true)[0]?.item?.id, query).toBe(id)
    }
  }
})

it('lists every filtered match in time order at full span, even with multiple dates at one pixel', () => {
  const view = frame({focus: -ORIGIN / 2, span: ORIGIN}, historyDomain)
  const climate = earth.filter(e => ['warming','glaciers'].includes(e.topic))
  expect(climate).toHaveLength(33)
  for (const width of [320, 1440]) {
    const ids: string[] = []
    for (let start=0; start<climate.length; start+=cardSlots(width)) {
      const { cards, gap } = arrange(climate, view, width, undefined, start)
      expect(cards.every((c,i) => c.center >= gap/2-.01 && c.center <= width-gap/2+.01 &&
        (!i || c.center - cards[i-1]!.center >= gap-.01))).toBe(true)
      ids.push(...cards.map(c => c.e.id))
    }
    expect(ids).toEqual(climate.map(e=>e.id))
  }
  const empty = frame({focus:-1500*MA,span:100*MA}, historyDomain)
  const {before,after} = neighbors(climate,empty)
  expect(before?.at).toBe(-2100*MA)
  expect(after?.at).toBe(-717*MA)
  expect(nearest(climate,empty.focus)).toEqual(before)
  expect(timeWindow(frame(yearView(2000,false,today),historyDomain),today,'en',false)).toMatch(/Jan 1, 2000.*Dec 31, 2000/)
})

it('fills four cards when several events share a timeline slot', () => {
  const view = frame({focus: -ORIGIN / 2, span: ORIGIN}, historyDomain)
  const recent = earth.filter(e => e.age < MA).slice(0, 5)
  const target = keyFor(recent[4]!)
  const {cards, gap} = arrange(recent, view, 390, target)
  expect(new Set(cards.map(({e}) => keyFor(e))).size).toBe(4)
  expect(cards.map(({e}) => keyFor(e))).toContain(target)
  expect(cards.map(({center}) => center)).toEqual([.5, 1.5, 2.5, 3.5].map(slot => slot * gap))
})

it('keeps estimates at source resolution and reports data gaps for deep time', () => {
  expect(climateSlices).toHaveLength(85)
  expect(climateSlices.every(([end,m,l,h,c,a,b],i) =>
    end > (climateSlices[i-1]?.[0] ?? 0) && l<=m && m<=h && a<=c && c<=b)).toBe(true)
  expect(annualClimate.every(([m,e,c,d])=>m>0 && e>0 && c>0 && Math.abs(d)<=2)).toBe(true)
  expect(climateAt(0,today)).toMatchObject({kind:'annual', sample:2025, temp:15.05, co2:425.6})
  expect(climateAt(170*MA,today)).toMatchObject({kind:'fossil',temp:21.4,co2:899})
  expect(climateAt(510*MA,today).temp).toBeUndefined()
  expect(climateAt(3000*MA,today)).toEqual({kind:'early',era:'archean'})
  expect(climateAt(ORIGIN,today)).toEqual({kind:'early',era:'hadean'})
})

it('anchors the polar tracks and rock ages to their source data', () => {
  expect(apparentPoles).toHaveLength(65)
  expect(apparentPoles.every(([a,lat,lon,p],i)=>a===5*i && lat<0 && lat>=-90 && Math.abs(lon)<=180 && p>0)).toBe(true)
  expect(chrons).toHaveLength(188)
  expect(chrons.every(([name,end],i) => end > (chrons[i-1]?.[1]??0) && name.endsWith(i%2 ? 'r' : 'n'))).toBe(true)
  expect(chrons.at(-1)).toEqual(['C33r',83.64])
  expect(polePositions).toHaveLength(2025 - firstPoleYear + 1)
  for (const e of earth.filter(e => e.topic === 'magneticPoles' && e.lat != null)) {
    const record = polePositions[e.year! - firstPoleYear]!
    expect(e.lat! > 0 ? record.slice(0,2) : record.slice(2)).toEqual([e.lat,e.lon])
  }
  expect(rocks.every((r,i) => Math.abs(r.lat)<=90 && Math.abs(r.lon)<=180 && r.source.startsWith('https://') &&
    r.ma>0 && (!i || r.ma<=rocks[i-1]!.ma) && r.detail.every(Boolean))).toBe(true)
  expect(new Set(rocks.map(r=>r.kind))).toEqual(new Set(['rock','disputed','mineral']))
})

it('reopens previous targets after changing categories or moving a record into the reference edition', () => {
  const view = { section:'history' as const, focus:-3000*MA,span:ORIGIN }
  expect(resolveView({...view,filters:['cells'],target:'history/life'},today)).toMatchObject({filters:['cells','lifeOrigins']})
  expect(resolveView({...view,filters:['formation'],target:'history/brunhes'},today)).toMatchObject({filters:['formation','magneticPoles']})
  expect(resolveView({...view,filters:['aviation'],target:'history/Q5830'},today)).toMatchObject({reference:true})
})
