import { expect, it } from 'vitest'
import { humanPeriods, humanDomain } from './data/humanity'
import { subdivisions } from './bands'
import { catalogs, solarDomain, hasSatellites } from './catalog'
import { resolveView, validView, type Snapshot } from './library'
import { queryDate, search, tableHits } from './search'
import { humanTopics } from './topics'
import { DAY_MS, YEAR, LY, absoluteTime, distanceUnit, frame, intersects, yearView, zoom } from './scale'

const today = Date.UTC(2026,11,29)
const c = catalogs.ru
const events = c.chronology(today,true)

it('retains the calendar window when a relative highlight has left it', () => {
  for (const id of ['Q11188','giza']) {
    const item = c.eventById.get(id)!
    const old: Snapshot = {section:'humanity',focus:-item.age,day:absoluteTime(item.age,today),
      span:7/YEAR,filters:[...humanTopics],target:'history/'+id}
    expect(validView(old,today)).toBe(true)
    expect(resolveView(old,today+7*DAY_MS)).toEqual({...old,target:undefined})
    expect(resolveView({...old,day:today,target:undefined},today-DAY_MS)).toBeDefined()
    expect(resolveView({...old,day:today,target:undefined},today-3*DAY_MS)).toBeUndefined()
  }
})

it('supports whole years across the era boundary and continues wars past their first day', () => {
  for (const [year,bce,expected] of [[384,true,-383],[1,true,0],[1,false,1],[1961,false,1961]] as const) {
    const v = yearView(year,bce,today)
    expect(new Date(absoluteTime(-v.focus,today)).getUTCFullYear()).toBe(expected)
  }
  for (const [id,y] of [['Q361',1916],['Q362',1941]] as const) {
    const v = yearView(y,false,today)
    const event = events.find(e => e.id===id)!
    expect(intersects(event,v.focus-v.span/2,v.focus+v.span/2)).toBe(true)
    expect(intersects(event,-event.endAge!+1,-event.endAge!+2)).toBe(false)
  }
})

it('normalizes dates, catalogue numbers, punctuation, and bilingual personal names', () => {
  for (const q of ['12.04.1961','12 апреля 1961','12 Apr 1961','April 12, 1961','1961-04-12']) expect(queryDate(q)).toBe('1961-04-12')
  expect(queryDate('31.02.1961')).toBeUndefined()
  const subset = events.filter(e => ['Q7327','Q58720','Q196161','Q319618','Q8479','Q160227','Q174044','Q118976','Q7200','Q656'].includes(e.id))
  for (const [q,id] of [['Юрий Гагарин','Q7327'],['Александр Пушкин','Q7200'],['Михаил Ломоносов','Q58720'],['Пётр I','Q8479'],['Александр Невский','Q174044'],['Q196161','Q196161']] as const)
    expect(search(subset,q,'en')[0]?.key,q).toBe('history/'+id)
  expect(search(subset,'Пётр I','ru').some(x => x.key==='history/Q160227')).toBe(false)
  expect(search(subset,'1961','ru').some(x => ['history/Q196161','history/Q319618'].includes(x.key))).toBe(false)
  expect(search(c.micro,'H2O','ru')[0]!.key).toBe('micro/water')
  const objects = [c.byId.get('m31')!,c.byId.get('jupiter')!,c.bodies.find(b=>b.star?.[2]==='UMa')!]
  for (const q of ['М31','M 31','Андромеда']) expect(search(objects,q,'ru')[0]!.key).toBe('solar/m31')
  expect(search(objects,'Большая Медведица','ru').length).toBeGreaterThan(0)
  expect(search(objects,'Спутники Юпитера','en')[0]!.system).toBe('jupiter')
  for (const q of ['Калий','K','19','Potassium']) expect(tableHits(q,'en').some(hit=>hit.table?.symbol==='K')).toBe(true)
  expect(tableHits('Мюон','ru')[0]!.table).toEqual({type:'particleTable',symbol:'μ'})
})

it('respects the zoom floor and rejects invalid scene cameras', () => {
  const f = frame({focus:solarDomain.max,span:0},solarDomain)
  expect(zoom(f,solarDomain,.5).span).toBe(f.span)
  expect(distanceUnit({focus:4.246*LY,span:0.1},false)).toBe(LY)
  const view: Snapshot = {section:'distances',focus:1,span:2,filters:['planet'],km:false}
  const model = {level:'galaxy' as const,example:'m31',labels:false,camera:{pitch:.31,zoom:2,yaw:-.7}}
  expect(validView({...view,model})).toBe(true)
  expect(validView({...view,model:{...model,camera:{...model.camera,zoom:0}}})).toBe(false)
})

it('includes both ends of a leap year without admitting either adjacent day', () => {
  const view = frame(yearView(2000,false,today),humanDomain)
  for (const [month,day,expected] of [[0,0,false],[0,1,true],[11,31,true],[11,32,false]] as const) {
    const age = (today - Date.UTC(2000,month,day))/DAY_MS/YEAR
    expect(intersects({...events[0]!,age,endAge:undefined},view.start,view.end)).toBe(expected)
  }
  const bce = frame(yearView(3000,true,today),humanDomain)
  expect(subdivisions(bce,today,'en',humanPeriods(today,'en')).some(p => p.title.includes('May'))).toBe(true)
})

it('searches today and the interior of uncertain ranges without upgrading precision', () => {
  const items = events.filter(e=>['angkor','today'].includes(e.id))
  expect(search(items,'1150-06-15','en',false,today)[0]).toMatchObject({key:'history/angkor',rank:3})
  expect(search(items,'2026-12-29','ru',false,today)[0]?.key).toBe('history/today')
  expect(search(items,'2026-12-29','ru',false,today+DAY_MS)).toEqual([])
})

it('distinguishes case-sensitive symbols and recognizes the complete stellar number', () => {
  expect(tableHits('u','ru')[0]!.key).toBe('particle/u')
  expect(tableHits('U','en')[0]!.key).toBe('element/U')
  const stars = c.bodies.filter(b=>b.star && [32349,71683].includes(b.star[0]))
  for (const q of ['HIP 71683','HD 48915','HR 2491']) {
    const a = search(stars,q,'ru')
    expect(a[0]!.rank).toBe(0)
    expect(search(stars,q.replace(' ',''),'ru')).toEqual(a)
  }
  expect(hasSatellites.size).toBe(28)
  for (const id of hasSatellites) {
    const b = c.byId.get(id!)!
    const name = search([b],'Moons of '+catalogs.en.byId.get(id!)!.title,'ru')[0]!.title
    expect(search([b],name.replace('Спутники','Луны'),'en')[0]?.system).toBe(id)
    if (!['haumea','makemake','chariklo'].includes(id!)) expect(name).not.toBe('Спутники '+b.title)
  }
})
