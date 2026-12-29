import { PawPrint, Telescope, Satellite, Orbit, Rocket } from 'lucide-react'
import type { HistoryEvent } from './data/history'
import { artwork, type Item } from './catalog'
import { photos } from './data/photos'
import { useLocale } from './locale'
import { Globe, photoGlobe } from './Solar'

function symbol(event: HistoryEvent) {
  if (event.id === 'galileo' || event.id === 'hubble') return Telescope
  if (['thylacine', 'whales', 'early-primates'].includes(event.id)) return PawPrint
  if (event.image === 'space') return Satellite
  if (['dart', 'bennu', 'hayabusa'].includes(event.id)) return Rocket
  if (event.image === 'asteroid' && event.category === 'space') return Orbit
}

export function ThumbnailLabel({ item }: {item: Item}) {
  const { t } = useLocale()
  const label = 'age' in item ? symbol(item) ? t.diagram : t.reconstruction : photoGlobe(item) ? t.nasaPhoto : t.diagram
  return <span className="thumb-type" aria-label={label} title={label}>{label === t.nasaPhoto ? 'NASA' : label === t.diagram ? '◇' : '✧'}</span>
}

export function EventImage({ event }: { event: HistoryEvent }) {
  const Glyph = symbol(event)
  return Glyph ? <span className="symbol"><Glyph /></span> :
    <img src={'/events/' + event.image + '.webp'} loading="lazy" alt="" draggable={false} />
}

export function Artwork({ item, large, enlarge }: { item: Item; large?: boolean; enlarge: () => void }) {
  const { t } = useLocale()
  const event = 'age' in item
  const photo = event ? undefined : photos[item.id]
  const scene = !event && !photo && artwork(item)
  const reconstruction = event ? !symbol(item) : !!scene
  const kind = photo ? t.nasaPhoto : reconstruction ? t.reconstruction : t.diagram
  return <>
    <button className={'detail-art ' + (event ? '' : 'cosmos ') + (large ? 'large' : '')}
      onClick={enlarge} aria-expanded={large} aria-label={kind}>
      {event ? <EventImage event={item} /> : scene ? <img src={scene} alt="" /> :
        photo ? <img className="nasa" alt={item.title} src={'/photos/' + item.id + '.webp'} /> : <Globe body={item} />}
      <span className="image-type">{kind}</span>
    </button>
    {large && <div className="art-credit">
      {photo ? <>{t.processing} {photo[0] === 'PIA19968' && t.enhanced + ' · '}<a href={'https://images.nasa.gov/details/' + photo[0]} target="_blank" rel="noreferrer">{photo[0]} · {photo[1]}</a></>
        : reconstruction ? <>{t.illustration} · ImageGen · {t.brand} · <a target="_blank" rel="noreferrer" href={event ? '/events/' + item.image + '.webp' : scene || undefined}>{t.artFile}</a></>
        : <>{t.symbolic} · Lucide / {t.brand}. {t.textures} <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">INOVE · Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></>}
    </div>}
  </>
}
