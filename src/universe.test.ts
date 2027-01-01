import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { artwork, catalogs, measure } from './catalog'
import { photos } from './data/photos'
import { hubble } from './data/universe'
import { spaceWiki } from './data/spaceWiki'
import { comoving } from './data/landmarks'
import { frame, horizon, LY, position, distanceUnit, ruler } from './scale'
import { elements, orbitPoint } from './orbits'
import { levels, sceneFor, project } from './space/scene'
import { validView } from './library'

const { en, ru } = catalogs

it('preserves older satellite views and accepts only known 3D scenes', () => {
  const view = { section:'distances' as const, filters:['star','planet','moon','dwarf','asteroid','comet','region','probe'], focus:1, span:2, km:false }
  expect(validView({...view, parent:'jupiter', focus:0})).toBe(true)
  expect(validView({...view, model:{level:'galaxy',example:'m31'}})).toBe(true)
  expect(validView({...view, model:{level:'galaxy',example:'unknown'}})).toBe(false)
  expect(validView({...view, model:{level:'group',cut:true}})).toBe(false)
})

it('covers the entire hundredfold catalogue with stable bilingual Wikipedia destinations', () => {
  for (const cat of [en,ru]) {
    expect(cat.byId.size).toBe(60_010)
    const bad = cat.bodies.filter(b=>{
      const wiki=spaceWiki(b,cat.lang)
      return !wiki.href.startsWith('https://' + cat.lang + '.wikipedia.org/wiki/')
        || /undefined|\/wiki\/(#|$)/.test(wiki.href) || (wiki.label !== 'wikiLink' && !wiki.search)
    })
    expect(bad.map(b=>b.id)).toEqual([])
    expect(cat.bodies.filter(b=>b.minor).length).toBe(9961)
    expect(cat.bodies.filter(b=>b.star).length).toBe(45429)
    expect(new Set(cat.bodies.filter(b=>b.deep).map(b=>b.deep![0])).size).toBe(3986)
  }
  expect(decodeURIComponent(spaceWiki(ru.byId.get('earth')!,'ru').href)).toContain('/Земля')
  expect(spaceWiki(en.byId.get('earth')!,'en').href).toContain('/Earth')
})

it('assigns each photo to a single object and keeps credits attached', () => {
  const sources = new Set<string>()
  const digests = new Set<string>()
  for (const b of en.bodies) {
    const url = photos[b.id] ? '/photos/' + b.id + '.webp' : artwork(b)
    if (!url) continue
    const hash = createHash('sha256').update(readFileSync('public' + url)).digest('hex')
    expect(digests.has(hash), url).toBe(false)
    digests.add(hash)
    if (b.deep) {
      expect(hubble[b.deep[1]]).toBeTruthy()
      sources.add(b.source)
    }
  }
  expect(sources.size).toBe(85)
  expect(Object.keys(hubble)).toHaveLength(sources.size)
})

it('keeps the light-year ruler resolvable up to the observable horizon', () => {
  const {domain}=ru.system()
  expect(ru.byId.get('horizon')!.au).toBe(horizon)
  expect(ru.byId.get('m31')!.au/LY).toBeCloseTo(2.5e6)
  expect(ru.byId.get('hip-32349')!.au/LY).toBeCloseTo(8.6,1)
  expect(measure(ru.byId.get('m31')!)).toBe('distance')
  expect(measure(ru.byId.get('gn-z11')!)).toBe('comoving')
  expect(comoving(1)/LY/1e9).toBeCloseTo(11.09,1)
  for (const span of [horizon, 1e6*LY, domain.minSpan]) {
    const f=frame({focus:horizon,span},domain)
    expect(position(horizon,f)).toBeCloseTo(1,4)
    const ticks=ruler(f,1440,0,distanceUnit(f,false),'en').ticks
    const labels=ticks.flatMap(t=>t.label ?? [])
    expect(new Set(labels).size).toBe(labels.length)
    expect(labels.length).toBeGreaterThan(1)
  }
})

it('solves inclined orbits and projects all scene anchors in three dimensions', () => {
  for (const [id,el] of Object.entries(elements)) {
    const b=en.byId.get(id)!
    expect(Math.hypot(...orbitPoint(b.au,el,0))).toBeCloseTo(b.au*(1-el[0]))
    expect(Math.hypot(...orbitPoint(b.au,el,Math.PI))).toBeCloseTo(b.au*(1+el[0]))
  }
  const front=project({yaw:0,pitch:0,zoom:1},800,500)
  const side=project({yaw:1,pitch:.7,zoom:1},800,500)
  for (const level of levels) {
    const scene=sceneFor(level,en.bodies)
    expect(scene.labels.every(l=>en.byId.has(l.id))).toBe(true)
    expect(scene.dots.every(d=>front(d.p).every(Number.isFinite))).toBe(true)
    expect(scene.dots.some(d=>front(d.p)[0]!==side(d.p)[0])).toBe(true)
  }
})
