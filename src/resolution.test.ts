import {it,expect} from 'vitest'
import {catalogs,keyFor,solarDomain,type Item} from './catalog'
import {catalogueCsv} from './csv'
import {area,surfaceArea,greatCircle,box,world} from './map/bounds'
import {LY,DAY_MS,YEAR,focusDate,frame,historyDomain,intervalIndex,intersects,limit,logAxis,zoom,stepFor,years,normalizeDates,absoluteTime,yearView} from './scale'
import {spaceWiki,wikiTitles} from './data/spaceWiki'
import {cosmology} from './data/landmarks'
import {guided} from './data/tours'
import {cellByKey,queryDate,search,simplify} from './search'
import {linkScope,encodeView,decodeView,pageURL,transition} from './route'
import {resolveView,validView,type Snapshot} from './library'
import {scaleBar} from './MicroZoom'
import {skyPoint} from './space/scene'
import {orbitPoint,planetPosition} from './orbits'
import {magnitude,stellarIndex} from './space/stellar'

const today=Date.UTC(2026,11,30)
const events=catalogs.en.chronology(today,true)
const at=(id:string)=>events.find(e=>e.id===id)!
const body=(id:string)=>catalogs.en.byId.get(id)!
const hits=(items:Item[])=>items.map(item=>({item,key:keyFor(item),title:item.title,rank:0}))

it('keeps the first 3D quadrant right handed and advances Earth by half a revolution',()=>{
  expect(orbitPoint(1,[0,0,90,0,0])[2]).toBeCloseTo(-1)
  expect(skyPoint(90,0,1)[2]).toBeCloseTo(-1)
  const p=planetPosition('earth','2000-01-01'),q=planetPosition('earth','2000-07-02')
  expect(p[0]).toBeLessThan(0)
  expect(p[2]).toBeLessThan(0)
  expect(q[2]).toBeGreaterThan(0)
  for(const year of ['1610','1977','2100']) expect(planetPosition('jupiter',year+'-09-05').every(Number.isFinite)).toBe(true)
  const sky=stellarIndex([body('sun'),body('hip-32349'),body('hip-97649')])
  expect(sky.count(10)).toBe(1)
  expect(sky.visible(1,body('hip-32349'))[0]?.distance).toBeCloseTo(25.05764,4)
  expect(magnitude(body('sun'),10*648000/Math.PI/LY)).toBeCloseTo(4.83,6)
  expect(cosmology(1).lookback/1e9).toBeCloseTo(7.95,1)
  expect(cosmology(1).age/1e9).toBeCloseTo(5.85,1)
})

it('clamps the current year, indexes long intervals and handles the two present-day keys',()=>{
  const index=intervalIndex(events,e=>-e.age,e=>-(e.endAge??e.age))
  expect(events.every(e=>e.endAge==null || e.endAge>=0)).toBe(true)
  expect(normalizeDates({...at('today'),year:2026},today).endAge).toBe(0)
  for(const age of [0,1,100,10000,7e8]) {
    const f=frame({span:10,focus:-age},historyDomain)
    expect(index(f).map(e=>e.id)).toEqual(events.filter(e=>intersects(e,f.start,f.end)).map(e=>e.id))
  }
  const both=[at('today'),at('Q11188')]
  expect(search(both,'2026-12-30','en',false,undefined,today)).toHaveLength(2)
  const csv=catalogueCsv(hits([...both,at('gagarin')]),'en',today,undefined,{'history/today':'=SUM(A1)'})
  expect(csv.match(/2026-12-30/g)).toHaveLength(2)
  expect(csv).toContain("'=SUM(A1)")
  expect(csv).toContain('1961-04-12')
})

it('preserves deep time, plural forms and calendar precision across both eras',()=>{
  expect(focusDate(4567890123.25,.1,today,'en')).toContain('4,567,890,123')
  expect([1,1.3,1.999999,11,21,24,111].map(n=>years(n).split(' ').at(-1))).toEqual(['год','года','года','лет','год','года','лет'])
  for(let n=1;n<3999;n+=47) for(const bce of [true,false]) {
    if(!bce && n>2026) continue
    const v=yearView(n,bce,today)
    expect(Math.abs(absoluteTime(-v.focus,today)-v.day)).toBeLessThanOrEqual(.51*DAY_MS)
    expect(new Date(v.day).getUTCFullYear()).toBe(bce?1-n:n)
    expect(v.span*YEAR).toBeGreaterThan(360)
  }
})

it('normalizes catalogue aliases and parses date ranges and terms across fields',()=>{
  expect(simplify('М-31')).toBe('m31')
  expect(simplify('---')).toBe('')
  expect(queryDate('12 апр. 1961')).toBe('1961-04-12')
  expect(queryDate('7 нояб. 1917')).toBe('1917-11-07')
  const bce={...at('today'),year:384,era:'BCE' as const}
  for(const q of ['384 BCE','384 до н. э.','-384','400-300 BCE']) expect(search([bce],q,'ru')).toHaveLength(1)
  expect(search([at('galileo')],'юпитер 1610','en')).toHaveLength(1)
  expect(search([at('borodino')],'1812-1815','ru')).toHaveLength(1)
  expect(search([{...at('today'),title:'Derby Silk Mill'}],'Silk Mill','en')).toHaveLength(1)
})

it('keeps logarithmic and linear rulers finite and stationary at the resolution limit',()=>{
  const axis=logAxis(solarDomain.max,1)
  for(let e=-15;e<=15;e+=.125) {
    const n=10**e
    const bar=scaleBar(4*n)
    expect(bar/n).toBeGreaterThan(.39)
    expect(bar/n).toBeLessThanOrEqual(1+1e-12)
    if(Number.isInteger(e)) {
      expect(bar/n).toBeCloseTo(1,9)
      expect(stepFor(n*1.1)/n).toBeCloseTo(2,9)
    }
    expect(axis.value(axis.at(n))/n).toBeCloseTo(1,9)
    const v=limit({focus:n,span:0},solarDomain)
    for(const a of [0,.5,1]) expect(zoom(v,solarDomain,.35,a)).toEqual(v)
  }
})

it('handles the antimeridian and antipodal points',()=>{
  const b=box(world,{x:.9,y:0},{x:1,y:1})
  expect(b.east).toBe(180)
  expect(area(b)/surfaceArea).toBeCloseTo(.1,10)
  expect(greatCircle(0,0,0,180)).toBeCloseTo(Math.PI*6371)
  expect(greatCircle(0,-179,0,179)).toBeCloseTo(222.39,1)
})

it('falls back to a search link with missing wiki lists',()=>{
  const fake={...body('ganymede'),id:'missing',parent:'unloaded'}
  expect(wikiTitles.unloaded).toBeUndefined()
  for(const b of [fake,{...fake,parent:undefined}]) expect(spaceWiki(b,'ru').href).toContain('Special:Search')
})

it('keeps v1 compatible and loads only the required indexes for v2 views',()=>{
  const v:Snapshot={section:'micro',target:'micro/atom',table:'element/C'}
  const url=pageURL('https://example.test/?v=1&view=bad','micro','atom')
  expect(url.hash).toBe('#micro/atom')
  expect(url.search).toBe('')
  for(const version of ['1','2']) {
    url.searchParams.set('v',version)
    url.searchParams.set('view',version==='2'?encodeView(v):JSON.stringify(v))
    expect(resolveView(decodeView(url.searchParams),today)).toEqual(v)
  }
  expect(validView({...v,extra:1} as Snapshot)).toBe(false)
  expect(linkScope(url)).toBe('micro')
  url.searchParams.set('item','solar/earth')
  expect(linkScope(url)).toBe('distances')
  url.searchParams.set('compare','history/earth')
  expect(linkScope(url)).toBe('all')
  expect(transition(false,false,true,false)).toBe('capture')
  for(const l of guided('ru')) for(const {target} of l.steps) {
    const [kind,id]=String(target).split('/')
    expect(kind==='history'?at(id!):kind==='solar'?body(id!):kind==='micro'?catalogs.en.microById.get(id!):cellByKey(String(target),'ru')).toBeDefined()
  }
})
