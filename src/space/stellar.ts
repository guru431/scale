import type { SolarObject } from '../data/solar'
import type { Point } from '../orbits'
import { lowerBound, DAY_MS, LY, PC, YEAR } from '../scale'
import { skyPoint } from './scene'

export function measurable(b:SolarObject) {
  return !!b.star || b.id==='proxima' || b.id==='sun'
}

// Positions are in light-years relative to the Sun.
export function positionOf(b:SolarObject):Point {
  if (b.star) return skyPoint(b.star[3],b.star[4],b.au/LY)
  if (b.id==='proxima') return skyPoint(217.44,-62.68,b.au/LY)
  if (b.id==='sun') return [0,0,0]
  throw Error('No stellar coordinates')
}

export function offset(a:Point,b:Point):Point {
  return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
}

export function separation(a:SolarObject,b:SolarObject) {
  return Math.hypot(...offset(positionOf(a), positionOf(b)))
}

export function radiusOn(day:number,today:number) {
  return (today-day)/DAY_MS/365.25
}
export function lightAge(ly:number) {
  return ly*365.25/YEAR
}

export function magnitude(body:SolarObject,distance:number) {
  const absolute=body.id==='sun' ? 4.83 : body.star?.[7] ?? 15.6
  return distance>0 ? absolute+5*Math.log10(distance*LY/PC)-5 : Infinity
}

// Distance-sorted columns let the travelling wave count stars without materialising the sky.
export function stellarIndex(bodies:SolarObject[]) {
  const rows=bodies.filter(b=>measurable(b) && b.id!=='sun').sort((a,b)=>a.au-b.au)
  const distance=Float64Array.from(rows,b=>b.au/LY)
  const ra=Float64Array.from(rows,b=>b.star?.[3]??217.44)
  const dec=Float64Array.from(rows,b=>b.star?.[4]??-62.68)
  const rank=Int16Array.from(rows,b=>b.rank)
  const count=(radius:number)=>lowerBound(rows.length,i=>distance[i]!<=radius)
  function visible(extent:number,eye?:SolarObject,naked=false) {
    const origin=eye && positionOf(eye)
    const end=origin ? rows.length : count(extent)
    const points=[]
    for(let i=0;i<end;i++) {
      const body=rows[i]!
      if(body===eye) continue
      const p=skyPoint(ra[i]!,dec[i]!,distance[i]!)
      const d=origin ? Math.hypot(...offset(p,origin)) : distance[i]!
      const mag=magnitude(body,d)
      if(!naked || mag<=6.5) points.push({body,p,distance:d,rank:rank[i]!,mag})
    }
    return origin ? points.sort((a,b)=>a.distance-b.distance || a.rank-b.rank) : points
  }
  return {rows,count,visible}
}
