import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { catalogs, keyFor } from './catalog'
import { catalogueCsv } from './csv'
import { bottom, startDepth, top } from './data/depth'
import { alive, animals, commonAncestor, connectionsFor, crises, life, lifeById, tech, techById } from './data/trees'
import { conditions, heightAt, rowAt, terrainAt } from './depthModel'
import { validView } from './library'
import { decodeView, encodeView, linkScope, sectionFromHash } from './route'
import { startHistory } from './scale'
import { search } from './search'
import { inHumanity } from './topics'

it('keeps reference heights and keys on the same nonlinear ruler in both languages',()=>{
  const {depths}=catalogs.ru
  expect(catalogs.en.depths.map(keyFor)).toEqual(depths.map(keyFor))
  expect(new Set(depths.map(keyFor)).size).toBe(depths.length)
  for(const [i,p] of depths.entries()) {
    if(i>0) expect(p.height).toBeGreaterThan(depths[i-1]!.height)
    expect(rowAt(p.height,depths)).toBe(i)
    expect(heightAt(i,depths)).toBe(p.height)
    expect(p.source).toMatch(/^https:\/\//)
    const en=catalogs.en.depthById.get(p.id)!
    expect(en.height).toBe(p.height)
    expect(en.title+en.description).not.toMatch(/[а-яё]/i)
    if(p.event) {
      const e=catalogs.ru.eventById.get(p.event)!
      expect(catalogs.ru.related(e,[e])).toContain(p)
      expect(catalogs.ru.related(p,[e])).toContain(e)
    }
  }
  for(const h of [bottom,-637000,-12,0,500,637000,top]) expect(heightAt(rowAt(h,depths),depths)).toBe(h)
  const hits=search(depths,'Challenger Deep','ru')
  expect(hits[0]?.key).toBe('depth/challenger')
  expect(catalogueCsv(hits,'ru',0)).toContain('"-10935"')
})

it('distinguishes rock, water, air and unmodelled conditions at the same height',()=>{
  const data=readFileSync('src/data/relief.bin')
  const grid=new Int16Array(data.buffer,data.byteOffset,data.byteLength/2)
  expect(grid.length).toBe(1440*720)
  expect(terrainAt(grid,0,180)).toBe(terrainAt(grid,0,-180))
  expect(terrainAt(grid,0,-140)).toBeLessThan(-2000)
  expect(terrainAt(grid,32,88)).toBeGreaterThan(3000)
  expect(conditions(-1000,-5000)).toMatchObject({light:'dark',layer:'midnight'})
  expect(conditions(-1000,0).layer).toBe('crust')
  expect(conditions(-1000,-50).layer).toBe('crust')
  expect(conditions(0,0).pressure).toBeCloseTo(101.3,0)
  expect(conditions(100000,0).pressure).toBeUndefined()
  expect(conditions(-2891000,0)).toMatchObject({layer:'outer-core',pressure:136e6})
  expect(conditions(bottom,0).layer).toBe('inner-core')
})

it('round trips a local section, rejecting invalid coordinates and broken branch links',()=>{
  const view={...startDepth,focus:-100,lat:12.5,lon:180,target:undefined}
  expect(sectionFromHash('#depth')).toBe('depth')
  expect(linkScope(new URL('https://example.org/#depth'))).toBe('depth')
  expect(validView(startDepth)).toBe(true)
  expect(validView(decodeView(new URLSearchParams({v:'2',view:encodeView(view)})))).toBe(true)
  expect(validView({...view,lat:-91})).toBe(false)
  expect(validView({...view,lon:undefined})).toBe(false)
  expect(validView({...startDepth,focus:0})).toBe(false)
  const tree={section:'history',...startHistory,filters:Object.keys(catalogs.en.categories),
    study:{key:'lifeTree',a:'baleen',b:'hippos',root:'luca',age:66}} as const
  expect(validView(tree)).toBe(true)
  expect(validView({...tree,study:{...tree.study,b:'missing'}})).toBe(false)
})

it('preserves lineage order, common branches and extinction boundaries',()=>{
  expect(lifeById.size).toBe(life.length)
  for(const [i,n] of life.entries()) {
    if(i>0) {
      const parent=lifeById.get(n.parent)!
      expect(life.indexOf(parent)).toBeLessThan(i)
      expect(parent.ma).toBeGreaterThanOrEqual(n.ma)
    }
    expect(catalogs.en.eventById.has(n.event),n.id).toBe(true)
    if(n.cell) expect(catalogs.en.microById.has(n.cell)).toBe(true)
    if(n.end) expect(n.ma).toBeGreaterThan(n.end)
  }
  for(const [id,animal] of Object.entries(animals)) {
    expect(lifeById.has(id)).toBe(true)
    expect(new Set(animal.sites.map(p=>p.join('/'))).size).toBe(animal.sites.length)
  }
  for(const [event,age] of crises) {
    expect(catalogs.ru.eventById.get(event)?.category).toBe('extinction')
    expect(life.some(n=>n.end===age && alive(n,age+.001) && !alive(n,age))).toBe(true)
  }
  expect(commonAncestor('baleen','hippos').id).toBe('whippomorpha')
  expect(commonAncestor('baleen','sharks').id).toBe('jaws')
  expect(commonAncestor('birds','rex').id).toBe('theropods')
  expect(alive(lifeById.get('birds')!,0)).toBe(true)
})

it('makes each technology reachable in both directions with a source or a Humanity card',()=>{
  expect(techById.size).toBe(tech.length)
  for(const [i,n] of tech.entries()) {
    if(n.source) expect(n.source).toMatch(/^https:\/\//)
    else expect(inHumanity(catalogs.en.eventById.get(n.id)!),n.id).toBe(true)
    const {earlier,later}=connectionsFor(n.id)
    expect(earlier.length+later.length,n.id).toBeGreaterThan(0)
    for(const before of earlier){
      expect(tech.indexOf(before)).toBeLessThan(i)
      expect(connectionsFor(before.id).later).toContain(n)
    }
  }
})
