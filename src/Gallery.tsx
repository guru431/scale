import { useState, useMemo, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale } from './locale'
import { artwork, keyFor, type Item } from './catalog'
import { media, EventImage } from './Artwork'
import { photos } from './data/photos'
import { modelFor } from './space/scene'
import { spaceWiki } from './data/spaceWiki'
import { Globe } from './Solar'
import { useConnection } from './offline'

const historic = new Set('Q12551 Q6534 Q8094772 Q8676 borodino catherine darwin emancipation moscow un-charter vesuvius waterloo'.split(' '))
const photographs = new Set(('Q130754 Q178275 Q243 Q361 Q362 Q486 Q7350 Q899 acasta antarctic-treaty apes apollo11 archaeopteryx artemis2 ashfall bent-light blue-marble burgess caral chelyabinsk crew13 denny dmanisi flute gobekli grassland himalayas hubble indus iron iss kalambo laetoli lucy manicouagan mir misliya oldowan panama pelee pinatubo pluto sahul samalas st-helens tambora teotihuacan tereshkova thylacine toba today tohoku tonga tunguska valdivia vinland white-sands yellowstone').split(' '))
const mediaTypes = ['galleryPhoto','galleryHubble','galleryHistoric','galleryArt','galleryDiagram','galleryCommons'] as const
const filters = ['galleryArticle','galleryBoth','galleryReading','gallery3d','galleryLocal'] as const
type Filter = typeof filters[number]

function kind(item:Item, flags:number) {
  if ('chapter' in item) return 'galleryArt'
  if ('kind' in item) return item.deep?.[1] ? 'galleryHubble' : photos[item.id] ? 'galleryPhoto' : artwork(item) ? 'galleryArt' : 'galleryDiagram'
  if (item.image) return 'galleryArt'
  if (!media[item.id] && !(flags&4)) return 'galleryDiagram'
  return historic.has(item.id) ? 'galleryHistoric' : photographs.has(item.id) ? 'galleryPhoto' : 'galleryCommons'
}

function Tile({item}:{item:Item}) {
  if ('chapter' in item) return <img loading="lazy" src={item.image} alt=""/>
  if ('age' in item) return <EventImage event={item}/>
  const src = photos[item.id] ? '/photos/'+item.id+'.webp' : artwork(item)
  return src ? <img loading="lazy" src={src} alt=""/> : <Globe body={item}/>
}

const pageSize = 24
export function Gallery({items, windowItems, select, returning}:{
  items: Item[]; windowItems?:Item[]; select:(item:Item,keys:string[])=>void; returning?:string
}) {
  const {t,lang,kinds} = useLocale()
  const online = useConnection()
  const [whole, setWhole] = useState(true)
  const [mediaType, setMedia] = useState('')
  const [theme, setTheme] = useState('')
  const [active, setActive] = useState<Filter[]>([])
  const [page, setPage] = useState(0)
  const [index, setIndex] = useState<Record<string,number>|null>()
  const [attempt, retry] = useState(0)
  const grid = useRef<HTMLDivElement>(null)
  const last = useRef<string>(undefined)
  const source = whole ? items : windowItems!
  const needsIndex = source.some(i=>'age' in i)
  useEffect(()=>{
    if (!needsIndex) return
    let alive = true
    import('virtual:gallery').then(data=>{ if (alive) setIndex(data.default) },()=>{ if (alive) setIndex(null) })
    return ()=>{alive=false}
  },[needsIndex,attempt])
  const topics = useMemo(()=>{
    const map = new Map<string,string>()
    for (const i of source) {
      if ('kind' in i) map.set(i.kind,kinds[i.kind].title)
      else if ('age' in i) map.set(i.topic,t[i.topic])
      else map.set(i.chapter,t[i.chapter])
    }
    return [...map].sort((a,b)=>a[1].localeCompare(b[1],lang))
  },[source,t,kinds,lang])
  const matches = useMemo(()=>{
    if (needsIndex && !index) return []
    return source.filter(i=>{
      if (theme && theme!==('kind' in i ? i.kind : 'age' in i ? i.topic : i.chapter)) return false
      const flags = index?.[i.id] ?? 0
      if (mediaType) {
        const image = kind(i,flags)
        if (image!==mediaType && !(mediaType==='galleryPhoto' && image==='galleryHubble')) return false
      }
      if (active.includes('galleryLocal') && 'age' in i && (flags&4)) return false
      if (active.includes('gallery3d') && (!('kind' in i) || !modelFor(i))) return false
      if (active.includes('galleryReading')) {
        const long = 'age' in i ? flags & (lang==='ru'?1:2) :
          ('chapter' in i ? i.lead+i.detail : i.description??'').length >= 300
        if (!long) return false
      }
      if ('kind' in i) {
        if (active.includes('galleryBoth')) return spaceWiki(i,'ru').label==='wikiLink' && spaceWiki(i,'en').label==='wikiLink'
        if (active.includes('galleryArticle')) return spaceWiki(i,lang).label==='wikiLink'
      }
      return true
    })
  },[source,needsIndex,index,theme,mediaType,active,lang])
  const pages = Math.ceil(matches.length/pageSize)
  const current = Math.max(0,Math.min(page,pages-1))
  useEffect(()=>{
    if (returning) { last.current=returning; return }
    if (!last.current) return
    const n = matches.findIndex(item=>keyFor(item)===last.current)
    if (n<0) return
    if (Math.floor(n/pageSize)!==current) { setPage(Math.floor(n/pageSize)); return }
    grid.current?.querySelectorAll('button')[n%pageSize]?.focus()
    last.current=undefined
  },[returning,current,matches])
  function reset() { setMedia('');setTheme('');setActive([]);setPage(0) }
  return <section className="gallery" aria-label={t.gallery}>
    {windowItems && <div className="quick">
      {[false,true].map(value=><button key={String(value)} aria-pressed={whole===value} onClick={()=>{setWhole(value);reset()}}>
        {value?t.galleryArea:t.window} · {(value?items:windowItems).length}</button>)}
    </div>}
    <div className="study-tools">
      <select aria-label={t.galleryKind} value={theme} onChange={e=>{setTheme(e.target.value); setPage(0)}}>
        <option value="">{t.all}</option>
        {theme && !topics.some(([key])=>key===theme) && <option value={theme}>{t.noResults}</option>}
        {topics.map(([key,title])=><option key={key} value={key}>{title}</option>)}
      </select>
      <select aria-label={t.galleryMedia} value={mediaType} onChange={e=>{setMedia(e.target.value); setPage(0)}}>
        <option value="">{t.allImages}</option>
        {mediaTypes.map(key=><option key={key} value={key}>{t[key]}</option>)}
      </select>
    </div>
    <div className="quick">{filters.map(f=><button key={f} aria-pressed={active.includes(f)} onClick={()=>{
      setActive(active.includes(f)?active.filter(k=>k!==f):[...active,f])
      setPage(0)
    }}>{t[f]}{f==='galleryArticle' && ' · '+lang.toUpperCase()}</button>)}
      <button onClick={reset}>{t.reset}</button>
    </div>
    <small>{t.galleryGuide}</small>
    {needsIndex && !index ? index===null ? <p role="alert">{t.galleryMissing} <button className="text-button" onClick={()=>{setIndex(undefined);retry(attempt+1)}}>{t.retry}</button></p> :
      <p role="status">{t.loadingCatalog}</p> : <>
      <div className="study-tools">
        <strong role="status">{matches.length ? t.total+' · '+matches.length : t.noResults}</strong>
        {pages>1 && <>
          <button disabled={!current} aria-label={t.previousResult} onClick={()=>setPage(current-1)}><ChevronLeft/></button>
          <input type="number" aria-label={t.galleryOrder} min={1} max={pages} value={current+1} onChange={e=>{
            const n = +e.target.value
            if (Number.isInteger(n) && n>=1 && n<=pages) setPage(n-1)
          }}/> / {pages}
          <button disabled={current>=pages-1} aria-label={t.nextResult} onClick={()=>setPage(current+1)}><ChevronRight/></button>
        </>}
      </div>
      <div className="gallery-grid" ref={grid}>
        {matches.slice(current*pageSize,(current+1)*pageSize).map(item=>{
          const flags = index?.[item.id]??0
          const remote = 'age' in item && !!(flags&4)
          return <button key={keyFor(item)} onClick={()=>select(item,matches.map(keyFor))}>
            <span className="body-thumb gallery-preview"><Tile item={item}/></span>
            <b>{item.title}</b><small>{remote && !online ? t.galleryWeb : t[kind(item,flags)]}
              {remote && online && ' ↗'}{'kind' in item && modelFor(item) && ' · 3D'}</small>
          </button>
        })}
      </div>
    </>}
  </section>
}
