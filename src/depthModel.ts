import { bottom, top, type DepthPoint } from './data/depth'
import { clamp } from './scale'

// Linear interpolation in asinh(height) gives every named stop its own row.
// The signed coordinate is in metres. Only the navigator compresses distances.
const axis = (h:number) => Math.asinh(h/500)
export function rowAt(h:number, points:DepthPoint[]) {
  const i = points.findIndex(p=>p.height>=h)
  if (i<0) return points.length-1
  if (i===0) return 0
  const lo = axis(points[i-1]!.height)
  return i-1+(axis(h)-lo)/(axis(points[i]!.height)-lo)
}
export function heightAt(row:number,points:DepthPoint[]) {
  if (row<=0) return bottom
  if (row>=points.length-1) return top
  const i=Math.floor(row), a=axis(points[i]!.height), b=axis(points[i+1]!.height)
  return Math.round(500*Math.sinh(a+(b-a)*(row-i)))
}

export function terrainIndex(lat:number, lon:number) {
  const x = Math.floor((lon+180)*4)%1440
  const y = clamp(Math.floor((lat+90)*4),0,719)
  return y*1440+(x+1440)%1440
}

export function terrainAt(grid:Int16Array,lat:number,lon:number) {
  return grid[terrainIndex(lat,lon)]!
}

// NASA Glenn's metric curve fits for dry air, used only up to the stratopause.
function air(h:number) {
  const temp=h<11000?15.04-.00649*h:h<25000?-56.46:-131.21+.00299*h
  const pressure=h<11000?101.29*((temp+273.1)/288.08)**5.256:
    h<25000?22.65*Math.exp(1.73-.000157*h):2.488*((temp+273.1)/216.6)**-11.388
  return {temp,pressure,density:pressure/(.2869*(temp+273.1))}
}

// Approximate PREM pressure anchors in km and GPa. No site-specific geotherm.
const anchors = [[0,0],[400,13.4],[2891,136],[5150,329],[6371,364]] as const
function lithostatic(km:number) {
  const i=anchors.findIndex(a=>a[0]>=km)
  if(i<1) return 0
  const [a,p]=anchors[i-1]!,[b,q]=anchors[i]!
  return (p+(q-p)*(km-a)/(b-a))*1e6
}

export type Conditions = {layer:string; light:'sun'|'dim'|'dark'; temp?:number; pressure?:number; density?:number}
export function conditions(h:number, ground:number):Conditions {
  const water=ground<0
  if (h>=Math.max(0,ground)) {
    const layer=h>=10000000?'space':h>=700000?'exosphere':h>=85000?'thermosphere':h>=50000?'mesosphere':
      h>=12000?'stratosphere':'troposphere'
    return {layer,light:'sun',...h<=50000?air(h):{}}
  }
  if (water && h>=ground) {
    const depth=-h
    return {layer:depth>=6000?'hadal':depth>=4000?'abyss':depth>=1000?'midnight':depth>=200?'twilight':'surface',
      light:depth>=1000?'dark':depth>=200?'dim':'sun',pressure:101.325+depth*9.81*1.025,density:1025}
  }
  const buried=ground-h
  const layer=h<=-5150000?'inner-core':h<=-2891000?'outer-core':h<=-660000?'lower-mantle':
    h<=-410000?'transition':buried>=(water?6000:30000)?'mantle':'crust'
  const shallow=layer==='crust'
  return {layer,light:'dark',pressure:shallow ?
    (water?101.325-ground*9.81*1.025:air(ground).pressure)+buried*9.81*2.7 : lithostatic(-h/1000),
    density:shallow?2700:undefined}
}
