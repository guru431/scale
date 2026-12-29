// A rectangle crossing the antimeridian has west > east.
export interface Bounds {
  west: number
  east: number
  north: number
  south: number
  label: 'europe' | 'asia' | 'africa' | 'northAmerica' | 'southAmerica' | 'oceania' | 'customRegion'
}

export interface View { lon: number; lat: number; zoom: number }
export interface Position { x: number; y: number }

export const world: View = { lon: 0, lat: 0, zoom: 1 }
export const maxZoom = 48

export function contains(bounds: Bounds, lat: number, lon: number) {
  const { north, south, west, east } = bounds
  if (lat > north || lat < south) return false
  if (west > east) return lon >= west || lon <= east
  return (lon >= west && lon <= east)
    || (lon === -180 && east === 180) || (lon === 180 && west === -180)
}

export function span(bounds: Bounds) {
  return bounds.east - bounds.west + (bounds.west > bounds.east ? 360 : 0)
}

function wrap(lon: number) {
  return lon - 360 * Math.floor((lon + 180) / 360)
}

function viewport(lon: number, lat: number, zoom: number): View {
  const limit = 90 - 90 / zoom
  return { lon: wrap(lon), lat: Math.max(-limit, Math.min(limit, lat)), zoom }
}

export function fit(bounds: Bounds | null): View {
  if (!bounds) return world
  const width = span(bounds)
  const zoom = 0.84 * Math.min(360 / width, 180 / (bounds.north - bounds.south))
  return viewport(bounds.west + width / 2, (bounds.south + bounds.north) / 2,
    Math.min(maxZoom, Math.max(1, zoom)))
}

// Positions are fractions of the map element, measured from its top left.
export function project(view: View, lon: number, lat: number): Position {
  return {
    x: 0.5 + wrap(lon - view.lon) * view.zoom / 360,
    y: 0.5 + (view.lat - lat) * view.zoom / 180,
  }
}

export function transform(view: View, start: Position, end: Position, scale = 1): View {
  const zoom = Math.max(1, Math.min(maxZoom, view.zoom * scale))
  return viewport(
    view.lon + 360 * ((start.x - 0.5) / view.zoom - (end.x - 0.5) / zoom),
    view.lat - 180 * ((start.y - 0.5) / view.zoom - (end.y - 0.5) / zoom),
    zoom,
  )
}

export function box(view: View, a: Position, b: Position): Bounds {
  const west = wrap(view.lon + 360 * (Math.min(a.x, b.x) - 0.5) / view.zoom)
  const width = Math.abs(b.x - a.x) * 360 / view.zoom
  return {
    west: width === 360 ? -180 : west,
    east: width === 360 || west + width === 180 ? 180 : wrap(west + width),
    north: view.lat - 180 * (Math.min(a.y, b.y) - 0.5) / view.zoom,
    south: view.lat - 180 * (Math.max(a.y, b.y) - 0.5) / view.zoom,
    label: 'customRegion',
  }
}

const rad=Math.PI/180
const radius=6371
export const surfaceArea=4*Math.PI*radius**2
export const area=(b:Bounds)=>radius**2*span(b)*rad*(Math.sin(b.north*rad)-Math.sin(b.south*rad))
export function greatCircle(lat:number,lon:number,lat2:number,lon2:number) {
  const h=Math.sin((lat2-lat)*rad/2)**2 + Math.cos(lat*rad)*Math.cos(lat2*rad)*Math.sin((lon2-lon)*rad/2)**2
  return 2*radius*Math.asin(Math.sqrt(Math.min(1,h)))
}

export const presets: Bounds[] = [
  { label: 'europe', west: -25, east: 60, north: 72, south: 35 },
  { label: 'asia', west: 25, east: -170, north: 80, south: -10 },
  { label: 'africa', west: -18, east: 52, north: 38, south: -35 },
  { label: 'northAmerica', west: -169, east: -45, north: 75, south: 7 },
  { label: 'southAmerica', west: -83, east: -33, north: 14, south: -56 },
  { label: 'oceania', west: 110, east: -130, north: 10, south: -49 },
]
