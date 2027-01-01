import { useState, useRef, useEffect } from 'react'
import { Atom, Bird, BookOpen, CloudRain, Dna, Earth, Eclipse, Fish, Footprints, Landmark, Leaf, Mountain, Newspaper, Orbit, Palette, PawPrint, UserRound,
  Plane, Rocket, Satellite, Shell, Snowflake, Telescope, TreePine, Waves, Wind } from 'lucide-react'
import type { HistoryEvent } from './data/history'
import type { DepthPoint } from './data/depth'
import { artwork, type Item } from './catalog'
import { photos } from './data/photos'
import { illustrations } from './data/illustrations'
import { hubble } from './data/universe'
import { Portrait } from './space/Portrait'
import files from './data/media.json?raw'
import { useRecord } from './edition'
import { eventTime } from './scale'
import { useLocale } from './locale'
import { Globe, photoGlobe } from './Solar'
import type { Topic } from './topics'

type Picture = [path: string, author: string, license: string, terms: string, local?: string]
export const media: Record<string, Picture> = JSON.parse(files)
const icons: Partial<Record<Topic, typeof Leaf>> = {
  astronomy: Telescope, impacts: Orbit, missions: Rocket, people: Rocket, satellites: Satellite,
  eclipses: Eclipse, flora: Leaf, fish: Fish, mammals: PawPrint, reptiles: Bird, invertebrates: Shell,
  cells: Dna, genetics: Dna, aviation: Plane, prehistory: Footprints, writing: BookOpen,
  biographies: UserRound, fineArts: Palette, literature: BookOpen, press: Newspaper, hominins: Footprints,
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
  if ('height' in item) return null
  if ('chapter' in item) return <span className="thumb-type" aria-label={t.illustration} title={t.illustration}>✧</span>
  if ('age' in item && !item.image) return null
  const label = 'age' in item ? item.image ? t.reconstruction : t.diagram : photoGlobe(item) || item.deep?.[1] ? t.nasaPhoto : t.diagram
  return <span className="thumb-type" aria-label={label} title={label}>{label === t.nasaPhoto ? 'NASA' : label === t.diagram ? '◇' : '✧'}</span>
}

export function EventImage({ event, onReady }: { event: HistoryEvent; onReady?: (photo: Picture) => void }) {
  const [loaded, setLoaded] = useState(false)
  const marker = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)
  const remote = event.action && !event.humanOnly && !event.image && !media[event.id] && !onReady
  useEffect(() => {
    if (!remote || visible || !marker.current) return
    const observer = new IntersectionObserver(rows => {
      if (rows.some(row => row.isIntersecting)) setVisible(true)
    })
    observer.observe(marker.current)
    return () => observer.disconnect()
  },[visible,remote])
  const { record } = useRecord<Picture>('media', (!remote || visible) && event.action && !event.humanOnly && !media[event.id] ? event : undefined)
  if (remote && !visible) return <span ref={marker}><Diagram event={event}/></span>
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

export function ImageCredit({ id, src }: { id: string; src: string }) {
  const { t } = useLocale()
  const credit = illustrations[id]
  return <div className="art-credit">
    {credit ? <><a target="_blank" rel="noreferrer" href={credit[1]}>{t.mediaPage}</a> · {credit[2]} · <a target="_blank" rel="noreferrer" href={credit[4]}>{credit[3]}</a></>
      : <>ImageGen · {t.brand}</>} · <a target="_blank" rel="noreferrer" href={src}>{t.artFile}</a>
  </div>
}

export function DepthArt({point}: {point: DepthPoint}) {
  const {height, realm, id} = point
  const Glyph = id==='snailfish' ? Fish : id==='jet' ? Plane : id==='karman' ? Rocket :
    {interior:Earth,depths:Waves,belowGround:Landmark,aboveGround:Mountain,sky:Wind,orbits:Satellite}[realm]
  const y = 52 - Math.asinh(height/500)*3.6
  return <svg className="depth-art" viewBox="0 0 120 100" aria-hidden="true">
    {['#121f38','#23456b','#437e9d','#107491','#114564','#1a2c41','#714237','#b34926','#f7953d','#ffdc7f'].map((fill,i)=>
      <rect key={fill} x="-220" y={[0,26,38,52,58,63,69,76,82,87][i]} width="560" height="100" fill={fill}/>)}
    <path d="M-50 52H38L62 43L68 45L81 35L114 47L135 42L175 52V69H35L17 62L-50 65Z" fill="#354541"/>
    <path d="M-100 52H230" stroke="#fff9" strokeWidth=".7" strokeDasharray="3 3"/>
    <path d={'M-100 '+y+'H230'} stroke="#74ffe0" strokeWidth="1.5"/>
    <circle cx="60" cy={y} r="11" fill="#071624" stroke="#74ffe0"/>
    <Glyph x="53" y={y-7} size="14" color="#abffec"/>
  </svg>
}

export function Artwork({ item, large, enlarge }: { item: Item; large?: boolean; enlarge: () => void }) {
  const { t, lang } = useLocale()
  const [image, setImage] = useState<Picture>()
  if ('height' in item) return <div className="detail-art"><DepthArt point={item}/><span className="image-type">{t.diagram}</span></div>
  if ('chapter' in item) return <>
    <button className={'detail-art micro-art' + (large ? ' large' : '')} onClick={enlarge} aria-expanded={large} aria-label={t.illustration}>
      <img src={item.image} alt={item.title} />
      <span className="image-type">{t.microArt}</span>
    </button>
    {(large || illustrations[item.id]) && <ImageCredit id={item.id} src={item.image} />}
  </>
  const event = 'age' in item
  const photo = event ? undefined : photos[item.id]
  const scene = !event && !photo && artwork(item)
  const messier = !event && item.deep?.[1]
  const reconstruction = event ? !!item.image : !!scene && !messier
  const path = image?.[0]
  const file = path && path.split('/')[path.startsWith('thumb/') ? 3 : 2]
  const telescope = lang==='ru' ? 'Хаббл' : 'Hubble'
  const kind = image ? (lang==='ru' ? 'Викисклад' : 'Wikimedia Commons') : messier ? telescope+' · M' + messier : photo ? t.nasaPhoto : reconstruction ? t.reconstruction : t.diagram
  return <>
    <button className={'detail-art ' + (event ? '' : 'cosmos ') + (large ? 'large' : '')}
      onClick={enlarge} aria-expanded={large} aria-label={kind}>
      {event ? <EventImage event={item} onReady={setImage} /> : scene ? <img className={messier ? 'nasa' : ''} src={scene} alt={item.title} /> :
        photo ? <img className="nasa" alt={item.title} src={'/photos/' + item.id + '.webp'} /> :
        item.kind === 'planet' || item.kind === 'dwarf' || ['sun','moon'].includes(item.id) ? <Globe body={item} /> : <Portrait body={item} />}
      <span className="image-type">{kind}</span>
    </button>
    {file && image && <div className="art-credit">
      <a target="_blank" rel="noreferrer" href={'https://commons.wikimedia.org/wiki/File:' + file}>
        {t.mediaPage}
      </a>
      {image[1] && <> · {image[1]}</>}
      {' · '}<a target="_blank" rel="noreferrer" href={image[3]}>{image[2]}</a>
    </div>}
    {scene && illustrations[item.id] ? <ImageCredit id={item.id} src={scene} /> : large && !file && <div className="art-credit">
      {photo ? <>{t.processing} {photo[0] === 'PIA19968' && t.enhanced + ' · '}<a href={'https://images.nasa.gov/details/' + photo[0]} target="_blank" rel="noreferrer">{photo[0]} · {photo[1]}</a></>
        : messier ? <a href={item.source} target="_blank" rel="noreferrer">{telescope} · {hubble[messier]}</a>
        : reconstruction ? <>{t.illustration} · ImageGen · {t.brand} · <a target="_blank" rel="noreferrer" href={event ? '/events/' + item.image + '.webp' : scene || undefined}>{t.artFile}</a></>
        : event ? <>{t.symbolic} · {item.lat !== undefined ? 'Natural Earth' : 'Lucide'} / {t.brand}</>
        : <>{t.modelCredit} · {t.brand}. {t.textures} <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">INOVE · Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></>}
    </div>}
  </>
}
