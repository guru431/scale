import type { SolarObject } from '../data/solar'
import type { Point } from '../orbits'
import { DAY_MS, LY, YEAR } from '../scale'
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
