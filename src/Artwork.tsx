import { useState } from 'react'
import { Atom, Bird, BookOpen, CloudRain, Dna, Earth, Eclipse, Fish, Footprints, Landmark, Leaf, Mountain, Orbit, PawPrint,
  Plane, Rocket, Satellite, Shell, Snowflake, Telescope, TreePine, Waves, Wind } from 'lucide-react'
import type { HistoryEvent } from './data/history'
import { artwork, type Item } from './catalog'
import { photos } from './data/photos'
import files from './data/media.json?raw'
import { useRecord } from './edition'
import { eventTime } from './scale'
import { useLocale } from './locale'
import { Globe, photoGlobe } from './Solar'
import type { Topic } from './topics'

type Picture = [path: string, author: string, license: string, terms: string, local?: string]
const media: Record<string, Picture> = JSON.parse(files)
const icons: Partial<Record<Topic, typeof Leaf>> = {
  astronomy: Telescope, impacts: Orbit, missions: Rocket, people: Rocket, satellites: Satellite,
  eclipses: Eclipse, flora: Leaf, fish: Fish, mammals: PawPrint, reptiles: Bird, invertebrates: Shell,
  cells: Dna, genetics: Dna, aviation: Plane, prehistory: Footprints, writing: BookOpen,
  glaciers: Snowflake, storms: Wind, oceans: Waves, floods: CloudRain, reserves: TreePine, education: Atom,
}
const defaults = { space: Orbit, human: Landmark, earth: Mountain, climate: Earth, life: Leaf, extinction: Shell }

function Diagram({ event: e }: { event: HistoryEvent }) {
  const { lang, categories, t } = useLocale()
  const Glyph = icons[e.topic] ?? defaults[e.category]
  return <span aria-hidden="true" className="symbol" style={{ color: categories[e.category].color }}>
    {e.lat !== undefined && e.lon !== undefined ?
      <span className="event-map">
        <i style={{ left: (e.lon + 180) / 3.6 + '%', top: (90 - e.lat) / 1.8 + '%' }} />
      </span> :
      <span className="event-emblem">
        <Glyph /><b>{t[e.topic]}</b><span>{eventTime(e, lang)}</span>
      </span>}
  </span>
}

export function ThumbnailLabel({ item }: {item: Item}) {
  const { t } = useLocale()
  if ('age' in item && !item.image) return null
  const label = 'age' in item ? item.image ? t.reconstruction : t.diagram : photoGlobe(item) ? t.nasaPhoto : t.diagram
  return <span className="thumb-type" aria-label={label} title={label}>{label === t.nasaPhoto ? 'NASA' : label === t.diagram ? '◇' : '✧'}</span>
}

export function EventImage({ event, onReady }: { event: HistoryEvent; onReady?: (photo: Picture) => void }) {
  const [loaded, setLoaded] = useState(false)
  const { record } = useRecord<Picture>('media', event.action && !media[event.id] ? event : undefined)
  if (event.image) return <img src={'/events/' + event.image + '.webp'} loading="lazy" alt="" draggable={false} />
  const photo = media[event.id] ?? record
  if (!photo || (!photo[4] && !navigator.onLine)) return <Diagram event={event} />
  const src = photo[4] ? '/history/images/' + event.id + photo[4] : 'https://upload.wikimedia.org/wikipedia/commons/' + photo[0]
  return <>
    {!loaded && <Diagram event={event} />}
    <img className="commons" src={src}
      loading="lazy" referrerPolicy="no-referrer" decoding="async" alt="" draggable={false}
      style={{ opacity: loaded ? 1 : 0 }} onLoad={() => { setLoaded(true); onReady?.(photo) }} />
  </>
}

export function Artwork({ item, large, enlarge }: { item: Item; large?: boolean; enlarge: () => void }) {
  const { t } = useLocale()
  const [image, setImage] = useState<Picture>()
  const event = 'age' in item
  const photo = event ? undefined : photos[item.id]
  const scene = !event && !photo && artwork(item)
  const reconstruction = event ? !!item.image : !!scene
  const path = image?.[0]
  const file = path && path.split('/')[path.startsWith('thumb/') ? 3 : 2]
  const kind = image ? 'Wikimedia Commons' : photo ? t.nasaPhoto : reconstruction ? t.reconstruction : t.diagram
  return <>
    <button className={'detail-art ' + (event ? '' : 'cosmos ') + (large ? 'large' : '')}
      onClick={enlarge} aria-expanded={large} aria-label={kind}>
      {event ? <EventImage event={item} onReady={setImage} /> : scene ? <img src={scene} alt="" /> :
        photo ? <img className="nasa" alt={item.title} src={'/photos/' + item.id + '.webp'} /> : <Globe body={item} />}
      <span className="image-type">{kind}</span>
    </button>
    {file && image && <div className="art-credit">
      <a target="_blank" rel="noreferrer" href={'https://commons.wikimedia.org/wiki/File:' + file}>
        {t.mediaPage}
      </a>
      {image[1] && <> · {image[1]}</>}
      {' · '}<a target="_blank" rel="noreferrer" href={image[3]}>{image[2]}</a>
    </div>}
    {large && !file && <div className="art-credit">
      {photo ? <>{t.processing} {photo[0] === 'PIA19968' && t.enhanced + ' · '}<a href={'https://images.nasa.gov/details/' + photo[0]} target="_blank" rel="noreferrer">{photo[0]} · {photo[1]}</a></>
        : reconstruction ? <>{t.illustration} · ImageGen · {t.brand} · <a target="_blank" rel="noreferrer" href={event ? '/events/' + item.image + '.webp' : scene || undefined}>{t.artFile}</a></>
        : event ? <>{t.symbolic} · {item.lat !== undefined ? 'Natural Earth' : 'Lucide'} / {t.brand}</>
        : <>{t.symbolic} · Lucide / {t.brand}. {t.textures} <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">INOVE · Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></>}
    </div>}
  </>
}
