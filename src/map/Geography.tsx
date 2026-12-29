import { memo, useId } from 'react'
import { project, span, type Bounds, type Position, type View } from './bounds'
import earth from './earth.json'
import { useLocale } from '../locale'
import { namesEN } from './names.en'

export interface MapPoint { id: string; title: string; caption: string; location?: string; source?: string; reference?: string; lat: number; lon: number }
export interface Size { width: number; height: number }
interface Group extends Position { points: MapPoint[] }

export function groupPoints(view: View, size: Size, points: MapPoint[]) {
  const groups: Group[] = []
  const radius = Math.max(27, String(points.length).length * 8 + 14)
  for (const point of points) {
    const { x, y } = project(view, point.lon, point.lat)
    if (x < 0 || y < 0 || x > 1 || y > 1) continue
    const group = groups.find(item =>
      ((x - item.x) * size.width) ** 2 + ((y - item.y) * size.height) ** 2 < radius ** 2)
    if (group) group.points.push(point)
    else groups.push({ x, y, points: [point] })
  }
  return groups
}

const continentCenters = [
  { lon: -109, lat: 51, name: 'northAmerica', level: 0 },
  { lon: -59, lat: -14, name: 'southAmerica', level: 0 },
  { lon: 18, lat: 7, name: 'africa', level: 0 },
  { lon: 18, lat: 54, name: 'europe', level: 0 },
  { lon: 91, lat: 48, name: 'asia', level: 0 },
  { lon: 134, lat: -25, name: 'australia', level: 0 },
  { lon: 0, lat: -77, name: 'antarctica', level: 0 },
] as const
const labelsEN = earth.labels.map(label => ({ ...label, name: namesEN[label.name] }))

export function mapLabels(lang: 'ru'|'en', t: ReturnType<typeof useLocale>['t']) {
  return [...continentCenters.map(c=>({...c,name:t[c.name]})), ...(lang === 'en' ? labelsEN : earth.labels)]
}

interface LayerProps { view: View; size: Size; groups: Group[] }

export const Geography = memo(function Geography({ view, size, groups }: LayerProps) {
  const id = useId()
  const { t, lang } = useLocale()
  const { lon, lat, zoom } = view
  const viewBox = [
    100 * (lon - 180 / zoom), 100 * (-lat - 90 / zoom), 36000 / zoom, 18000 / zoom,
  ].join(' ')
  const step = zoom < 2 ? 3000 : zoom < 7 ? 1000 : zoom < 16 ? 500 : 100
  const level = Math.log2(size.width * zoom / 256)
  const labels = level < 2.4
    ? continentCenters.map(c => ({ ...c, name: t[c.name] }))
    : lang === 'en' ? labelsEN : earth.labels
  const used = groups.map(group => ({ x: group.x, y: group.y, half: group.points.length > 99 ? 20 : 13 }))

  return (
    <>
      <svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={id + 'land'} x2="0" y2="1">
            <stop stopColor="#365765" />
            <stop offset=".5" stopColor="#28554f" />
            <stop offset="1" stopColor="#284350" />
          </linearGradient>
          <pattern id={id + 'grid'} width={step} height={step} patternUnits="userSpaceOnUse">
            <path d={'M0 ' + step + 'V0H' + step} fill="none" stroke="#c4e5f729" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
          </pattern>
          <g id={id + 'map'} strokeLinejoin="round">
            <path d={earth.land} fill={'url(#' + id + 'land)'} fillRule="evenodd" stroke="#80c7cf8a" strokeWidth=".75" vectorEffect="non-scaling-stroke" />
            <path d={earth.lakes} fillRule="evenodd" fill="#122636" />
            <path d={earth.borders} fill="none" stroke="#c1dfe044" strokeWidth=".7" vectorEffect="non-scaling-stroke" />
          </g>
        </defs>
        <use href={'#' + id + 'map'} />
        {lon + 180 / zoom > 180 && <use href={'#' + id + 'map'} x="36000" />}
        {lon - 180 / zoom < -180 && <use href={'#' + id + 'map'} x="-36000" />}
        <rect x="-36000" y="-9000" width="72000" height="18000" fill={'url(#' + id + 'grid)'} />
      </svg>
      {labels.map(label => {
        if (label.level > level) return null
        const { x, y: center } = project(view, label.lon, label.lat)
        const half = label.name.length * 3.6
        if (Math.min(x, 1 - x) * size.width < half || center < 0 || center > 1) return null
        const y = [center, center - 23 / size.height, center + 23 / size.height].find(at =>
          Math.min(at, 1 - at) * size.height >= 10 && !used.some(other =>
            Math.abs(x - other.x) * size.width < half + other.half + 6 && Math.abs(at - other.y) * size.height < 21))
        if (y === undefined) return null
        used.push({ x, y, half })
        return <span key={label.name} className="region-map-label" style={{ left: 100 * x + '%', top: 100 * y + '%' }}>{label.name}</span>
      })}
    </>
  )
})

export function Frame({ view, bounds }: { view: View; bounds: Bounds }) {
  const width = span(bounds)
  const mid = project(view, bounds.west + width / 2, bounds.north)
  const w = width * view.zoom / 360
  const h = (bounds.north - bounds.south) * view.zoom / 180
  // The chosen rectangle can straddle the left and right edges of the viewport.
  return [-1, 0, 1].map(offset => {
    const left = mid.x + offset * view.zoom - w / 2
    if (left + w < 0 || left > 1) return null
    return <span key={offset} className="region-map-frame" style={{
      left: left * 100 + '%', top: mid.y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%',
    }} />
  })
}
