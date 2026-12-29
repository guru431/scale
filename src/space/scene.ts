import type { SolarObject } from '../data/solar'
import { morphology } from '../data/universe'
import { elements, orbitPoint, type Point } from '../orbits'
import { LY } from '../scale'

export const levels = ['planets', 'oort', 'stars', 'galaxy', 'group', 'cluster', 'web'] as const
export type Level = typeof levels[number]
export const examples = ['milky-way','m31','m87','m104']
export function modelFor(body: SolarObject): Model | undefined {
  const {id} = body
  if (examples.includes(id)) return {level:'galaxy',example:id}
  if (body.kind === 'planet' || id === 'sun') return {level:'planets'}
  if (['kuiper-belt','oort-cloud'].includes(id)) return {level:'oort'}
  if (id === 'proxima' || body.star && body.au <= 25*LY) return {level:'stars'}
  if (id === 'sagittarius-a') return {level:'galaxy'}
  if (['local-group','lmc','smc','m32','m33','m110'].includes(id)) return {level:'group'}
  if (['virgo-cluster','m49','m86','m100','m60'].includes(id)) return {level:'cluster'}
  if (['bootes-void','perseus-pisces','shapley','sloan-wall','laniakea'].includes(id)) return {level:'web'}
}

export type Model = { level: Level; date?:string; example?: string; cut?: boolean; labels?: boolean; camera?: Camera }
type Dot = { p: Point; color: string; size: number; alpha: number }
type Line = { path: Point[]; color: string }
type Label = { p: Point; id: string; diameter?: number }
export type Scene = { dots: Dot[]; lines: Line[]; labels: Label[]; members: Set<string> }
export type Camera = { yaw: number; pitch: number; zoom: number }
export const tau = 2 * Math.PI
const rad = Math.PI / 180

export function randomSeed(id: string) {
  let n = 7919
  for (const c of id) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return () => {
    n = (Math.imul(1664525,n) + 1013904223) >>> 0
    return n / 4294967296
  }
}

export function tint(b: SolarObject) {
  if (b.id === 'proxima') return '#ff845d'
  if (b.star) {
    const bv = b.star[9] ?? .5
    return bv < -.12 ? '#89afff' : bv < .12 ? '#b7d5ff' : bv < .5 ? '#e5f3ff' :
      bv < .8 ? '#fff1be' : bv < 1.3 ? '#ffba78' : '#ff8158'
  }
  return ({ galaxy: '#91bdff', cluster: '#87deff', group: '#ffd7a3', filament: '#b88dff',
    cosmos: '#ffac62', void: '#a678ff', quasar: '#81eefb', blackHole: '#ffb578', star: '#ff9891' } as Record<string,string>)[b.kind] ?? '#ffdaae'
}

export function skyPoint(ra: number, dec: number, distance: number): Point {
  const ring = Math.cos(dec * rad) * distance
  return [ring * Math.cos(ra * rad), distance * Math.sin(dec * rad), -ring * Math.sin(ra * rad)]
}

export function project(camera: Camera, w: number, h: number) {
  const a = Math.cos(camera.yaw), b = Math.sin(camera.yaw)
  const c = Math.cos(camera.pitch), d = Math.sin(camera.pitch)
  const scale = Math.min(w * .43, h * .53) * camera.zoom
  return ([x,y,z]: Point): Point => {
    const depth = b * x + a * z
    const perspective = 3.8 / Math.max(.4, 3.8 - depth * c - y * d)
    return [w / 2 + (x * a - z * b) * scale * perspective, h / 2 + (depth * d - y * c) * scale * perspective, perspective]
  }
}

const cold = ['#89adff','#6ed2ff','#868bff','#b3dcff','#ffadde','#ffe8d4']
const warm = ['#ff8b57','#f8b06d','#ffcd88','#fff1ce','#fffbed']
const violet = ['#65ecff','#5565ff','#b67aff','#ff7fb9','#adadff']

let web:Scene|undefined
export function sceneFor(level: Level, bodies: SolarObject[], cut = false, focus?: SolarObject): Scene {
  if (level==='web' && !focus && !cut && web) return web
  const dots: Dot[] = [], lines: Line[] = [], labels: Label[] = []
  const rnd = randomSeed(focus?.id ?? level)
  const pick = (palette: string[]) => palette[Math.floor(rnd() * palette.length)]!
  const normal = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73
  const dot = (p: Point, color: string, size: number, alpha: number) => dots.push({p,color,size,alpha})
  const members = new Set<string>()
  const mark = (p: Point, id: string, diameter?: number) => {
    members.add(id)
    labels.push({ p, id, diameter })
  }
  const zero: Point = [0,0,0]
  function circle(r: number, color: string, tilt = 0) {
    lines.push({ color, path: Array.from({length: 181}, (_,j) => {
      const t = tau * j / 180
      return [r * Math.cos(t), r * Math.sin(t) * Math.sin(tilt), r * Math.sin(t) * Math.cos(tilt)]
    }) })
  }

  // Tilt each disk independently before applying the common camera transform.
  function galaxy([x,y,z]: Point, radius: number, angle: number, tilt: number, count: number, family = 'spiral') {
    const elliptical = family === 'elliptical'
    const arms = family === 'barred' ? 2 : 3 + Math.floor(rnd() * 2)
    const s = Math.sin(angle), c = Math.cos(angle), st = Math.sin(tilt), ct = Math.cos(tilt)
    const at = (u: number, v: number, h: number): Point => [
      x + radius * (c * u - s * v), y + radius * (h * ct - (s * u + c * v) * st),
      z + radius * (h * st + (s * u + c * v) * ct),
    ]
    const strength = Math.min(1, radius * 2 + .05)
    for (let j = 0; j < count; j++) {
      const core = elliptical || rnd() < .21
      let p: Point, color: string
      if (core) {
        const d = (elliptical ? .41 : .13) * (.2 + rnd())
        p = at(normal() * d * (family === 'barred' ? 1.8 : 1), normal() * d * .73, normal() * d * .63)
        color = pick(warm)
      } else {
        const r = .09 + rnd() ** 1.32
        const a = j % arms * tau / arms + 3.7 * Math.log(1 + r * 2.9) + normal() * (.13 + .04 / r)
        const theta = family === 'lens' || rnd() < .24 ? rnd() * tau : a
        p = at(r * Math.cos(theta),r * Math.sin(theta),normal() * .028)
        color = r < .24 || family === 'lens' ? pick(warm) : pick(cold)
      }
      const flare = rnd()
      dot(p,color,(flare > .996 ? 12 : flare > .92 ? 4.2 : 1.15 + rnd() * 1.6) * (.54 + .46 * strength), .34 + rnd() * .64)
      if (j % 7 === 0) dot(p,color,3 + strength * 29,.045)
    }
    const p: Point = [x,y,z]
    dot(p,'#ffb673',14 + 153 * strength,.55)
    dot(p,'#fff0c7',6 + 46 * strength,.95)
  }

  if (level === 'planets') {
    mark(zero,'sun',47)
    for (const body of bodies) {
      if (body.kind === 'planet') {
        const el = elements[body.id]!
        const radius = Math.pow(body.au / 31,.425)
        const path = Array.from({length:241}, (_,j) => orbitPoint(radius,el,tau*j/240))
        lines.push({path, color:body.au < 2 ? '#f3c08288' : '#85dafa77'})
        const size: Record<string,number> = {mercury:13,venus:21,earth:23,mars:18,jupiter:45,saturn:68,uranus:32,neptune:32}
        mark(orbitPoint(radius,el),body.id,size[body.id])
      }
      if (body.minor && ['IMB','MBA','OMB'].includes(body.minor[2]) && body.au >= 2.1 && body.au < 3.35 && rnd() < .36) {
        members.add(body.id)
        const [, , ,a,e,i, , , , , ,node,w,m] = body.minor
        const p=orbitPoint(a,[e,i,node+w+m,node+w,node])
        const r=Math.hypot(...p)
        dot(p.map(x=>x/r*(r/31)**.425) as Point, pick(warm),rnd()*1.7+.5,rnd()*.46+.22)
      }
    }
    for (let j=0; j<2800; j++) {
      const a = rnd()*tau, r = 1.02 + rnd()*.20
      dot([r*Math.cos(a),normal()*.056,r*Math.sin(a)],pick(cold),.5+rnd()*1.5,.36)
    }
  } else if (level === 'oort') {
    mark(zero,'sun',29)
    mark([.75,.46,.24],'oort-cloud')
    mark([-.17,0,.03],'kuiper-belt')
    for (let j = 0; j < 16500; j++) {
      const inner = j < 4300
      const r = inner ? .05 + rnd() * .28 : .23 + rnd() ** .68 * .77
      const v = inner ? normal() * .14 : rnd() * 2 - 1
      const h = Math.sqrt(1 - v * v) * r
      const a = rnd() * tau
      const p: Point = [h*Math.cos(a),v*r,h*Math.sin(a)]
      if (cut && p[0] > 0 && p[2] > 0) continue
      const color = inner ? pick(warm) : pick(cold)
      dot(p,color, .65 + rnd() ** 3 * 2.6,.4 + rnd()*.58)
      if (j % 13 === 0) dot(p,color,18,.065)
    }
    circle(.17,'#ffcd8299')
    for (let j=0;j<6;j++) circle(1,'#93cdff39',Math.PI*j/6)
  } else if (level === 'stars') {
    mark(zero,'sun',19)
    mark(skyPoint(217.44,-62.68,.17),'proxima',12)
    for (const b of bodies) {
      if (!b.star || b.au > LY * 25) continue
      members.add(b.id)
      const p = skyPoint(b.star[3], b.star[4], b.au / LY / 25)
      const size = Math.max(4, 16 - b.star[6])
      dot(p,tint(b),size*2,.68)
      dot(p,'#ffffff',size*.46,.96)
      if (['hip-71683','hip-87937','hip-32349','hip-16537','hip-8102','hip-37279','hyg-118720','hip-97649','hip-91262'].includes(b.id)) {
        mark(p,b.id)
        lines.push({path:[zero,p],color:'#92c4fa36'})
      }
    }
    for (let i=1;i<=5;i++) circle(.2*i,'#8dcff337')
  } else if (level === 'galaxy') {
    members.add(focus?.id ?? 'milky-way')
    const code = focus?.deep?.[10] ?? ''
    galaxy(zero,1,0,0,19500,focus ? morphology(code) : 'barred')
    if (!focus) {
      mark(zero,'sagittarius-a')
      mark([-.47,.015,.22],'sun',13)
      mark([.36,0,-.55],'milky-way')
      for (let j=0;j<1000;j++) dot([normal()*.45,normal()*.23,normal()*.45],pick(cold),1.4,.48)
    }
  } else if (level === 'group') {
    const members: [Point,string,number,number,number,string][] = [
      [[-.61,.03,.17],'milky-way',.38,0,.24,'barred'], [[.57,0,-.13],'m31',.47,.5,1.66,'spiral'],
      [[.88,-.36,.27],'m33',.21,.7,.44,'spiral'], [[.48,.20,.16],'m32',.07,0,.2,'elliptical'],
      [[.36,-.23,-.27],'m110',.084,1,.6,'elliptical'], [[-.88,-.15,.42],'lmc',.10,1,1.4,'barred'],
      [[-.72,-.34,.33],'smc',.06,1,.45,'elliptical'],
    ]
    for (const [p,id,r,a,i,f] of members) {
      mark(p,id)
      galaxy(p,r,a,i,Math.floor(12100*r),f)
    }
    for (let j=0;j<90;j++) {
      const p: Point = [normal()*.24 + (j%2 ? .6 : -.6), normal()*.23, normal()*.3]
      dot(p,pick(cold),10,.62)
      dot(p,'#ffffff',2.4,.9)
    }
    mark(zero,'local-group')
  } else if (level === 'cluster') {
    const knots: [Point,string,number][] = [
      [[-.14,.13,.06],'m87',.47],[[.40,-.26,.17],'m49',.29],[[-.61,-.18,.36],'m86',.22],
      [[.30,.52,-.30],'m100',.17],[[.68,.02,-.40],'m60',.16],
    ]
    for (const [p,id,r] of knots) {
      mark(p,id)
      galaxy(p,.12,0,1.3,510,id==='m100'?'spiral':'elliptical')
      dot(p,'#ab83ff',r*470,.26)
      for (let j=0; j<r*1050;j++) {
        const q: Point = [p[0]+normal()*r,p[1]+normal()*r*.63,p[2]+normal()*r*.8]
        const size = 6 + rnd()**3*16
        const color = pick(rnd()<.48?cold:warm)
        dot(q,color,size*1.65,.4)
        dot(q,color,size*.5,.92)
        dot(q,'#fff7dd',size*.23,.85)
        if (j%18===0) galaxy(q,size*.0022,0,rnd()*tau,48)
      }
    }
    mark([0,-.53,0],'virgo-cluster')
  } else {
    // Voronoi edges of irregular 3D cells form a connected network around empty interiors.
    const sites: Point[] = []
    for (let x=-2;x<=2;x++) for (let y=-1;y<=1;y++) for (let z=-1;z<=1;z++)
      sites.push([(x + rnd()*.76-.38)*.7,(y + rnd()*.7-.35)*.77,(z+rnd()*.8-.4)*.83])
    for (let j=0;j<145000;j++) {
      const p: Point = [rnd()*3.5-1.75,rnd()*2.2-1.1,rnd()*2.4-1.2]
      let a=10,b=10,c=10,d=10
      for (const s of sites) {
        const r = (p[0]-s[0])**2 + (p[1]-s[1])**2 + (p[2]-s[2])**2
        if (r<a) { d=c; c=b; b=a; a=r }
        else if (r<b) { d=c; c=b; b=r }
        else if (r<c) { d=c; c=r }
        else if (r<d) d=r
      }
      if (c-a>.15 || (cut && p[2]>.2)) continue
      const knot = d-a < .115
      const opacity = 1-(c-a)/.15
      const color = pick(knot ? warm : violet)
      dot(p,color,knot ? 4.4 : 2,opacity*.9)
      dot(p,color,knot ? 28 : 19,opacity*(knot ? .23 : .12))
    }
    mark(sites[22]!,'bootes-void')
    mark([-.62,.39,-.22],'perseus-pisces')
    mark([.65,.28,-.45],'shapley')
    mark([-.43,-.46,.17],'sloan-wall')
    mark([.6,-.41,.2],'laniakea')
  }
  const scene={dots,lines,labels,members}
  if(level==='web' && !focus && !cut) web=scene
  return scene
}

const angles: Record<Level,[number,number,number]> = {
  planets: [.07,.78,1.02], oort: [.33,.36,.86], stars: [.42,.42,.98], galaxy: [-.7,.58,1.08],
  group: [.03,.34,.96], cluster: [-.4,.57,1.12], web: [.08,.17,1.03],
}

export function initialScene(view: import('../scale').Frame): Level {
  const d = view.end
  return d < 5000 ? 'planets' : d <= 300000 && view.focus < 4*LY ? 'oort' : d <= 100*LY ? 'stars' : d <= 1e5*LY ? 'galaxy' :
    d <= 1e7*LY ? 'group' : d <= 4e8*LY ? 'cluster' : 'web'
}
export function initialCamera({level, example}: Model): Camera {
  const [yaw,pitch,zoom] = angles[level]
  return {yaw,pitch: example === 'm104' ? .17 : example === 'm31' ? .31 : pitch,zoom}
}
