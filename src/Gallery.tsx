import { useState, useMemo, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale } from './locale'
import galleryURL from 'virtual:gallery'
import { humanTopic } from './topics'
import { catalogReady, artwork, keyFor, type Item } from './catalog'
import { EventImage, DepthArt } from './Artwork'
import { media } from './EventPhoto'
import { photos } from './data/photos'
import { illustrations } from './data/illustrations'
import { modelFor } from './space/scene'
import { hasDirectArticle } from './data/spaceWiki'
import { Globe } from './Solar'
import { useConnection } from './offline'

const historic = new Set('Q12551 Q6534 Q8094772 Q8676 borodino catherine darwin emancipation moscow un-charter vesuvius waterloo'.split(' '))
const photographs = new Set(('Q130754 Q178275 Q243 Q361 Q362 Q486 Q7350 Q899 acasta antarctic-treaty apes apollo11 archaeopteryx artemis2 ashfall bent-light blue-marble burgess caral chelyabinsk crew13 denny dmanisi flute gobekli grassland himalayas hubble indus iron iss kalambo laetoli lucy manicouagan mir misliya oldowan panama pelee pinatubo pluto sahul samalas st-helens tambora teotihuacan tereshkova thylacine toba today tohoku tonga tunguska valdivia vinland white-sands yellowstone').split(' '))
const mediaTypes = ['galleryPhoto','galleryHubble','galleryHistoric','galleryArt','galleryDiagram','galleryCommons'] as const
const filters = ['galleryArticle','galleryBoth','galleryReading','gallery3d','galleryLocal'] as const
type Filter = typeof filters[number]

function kind(item:Item, flags:number) {
  if ('height' in item) return 'galleryDiagram'
  if (!('age' in item) && illustrations[item.id]) return 'galleryCommons'
  if ('chapter' in item) return 'galleryArt'
  if ('kind' in item) return item.deep?.[1] ? 'galleryHubble' : photos[item.id] ? 'galleryPhoto' : artwork(item) ? 'galleryArt' : 'galleryDiagram'
  if (item.image) return 'galleryArt'
  if (!media[item.id] && !(flags&4)) return 'galleryDiagram'
  return historic.has(item.id) ? 'galleryHistoric' : photographs.has(item.id) ? 'galleryPhoto' : 'galleryCommons'
}

function Tile({item}:{item:Item}) {
  if ('height' in item) return <DepthArt point={item}/>
  if ('chapter' in item) return <img loading="lazy" src={item.image} alt=""/>
  if ('age' in item) return <EventImage event={item}/>
  const src = photos[item.id] ? '/photos/'+item.id+'.webp' : artwork(item)
  return src ? <img loading="lazy" src={src} alt=""/> : <Globe body={item}/>
}

const pageSize = 24
export function Gallery({items, windowItems, select, returning, humanity, example}:{
  items: Item[]; humanity?: boolean; example?:boolean; windowItems?:Item[]; select:(item:Item,keys:string[])=>void; returning?:string
}) {
  const {t,lang,kinds} = useLocale()
  const online = useConnection()
  const [whole, setWhole] = useState(true)
  const [mediaType, setMedia] = useState(example?'galleryHubble':'')
  const [theme, setTheme] = useState(example?'galaxy':'')
  const [active, setActive] = useState<Filter[]>([])
  const [page, setPage] = useState(0)
  const [index, setIndex] = useState<Record<string,number>|null>()
  const [attempt, retry] = useState(0)
  const grid = useRef<HTMLDivElement>(null)
  const last = useRef<string>(undefined)
  const source = whole ? items : windowItems!
  const needsIndex = useMemo(()=>source.some(i=>'age' in i),[source])
  useEffect(()=>{
    if (!needsIndex) return
    let alive = true
    fetch(galleryURL, {signal:AbortSignal.timeout(20000)}).then(r=>{
      if (!r.ok) throw Error()
      return r.json()
    }).then(data=>{ if (alive) setIndex(data) },()=>{ if (alive) setIndex(null) })
    return ()=>{alive=false}
  },[needsIndex,attempt])
  const {topics,counts,rows} = useMemo(()=>{
    const map = new Map<string,string>()
    const counts:Record<string,number> = {}
    const rows = source.map(i=>{
      const topic = 'height' in i ? i.realm : 'kind' in i ? i.kind : 'age' in i ? humanity ? humanTopic(i) : i.topic : i.chapter
      map.set(topic,'kind' in i ? kinds[i.kind].title : t[topic as keyof typeof t])
      const flags = index?.[i.id] ?? 0
      const image = kind(i,flags)
      const space = 'kind' in i
      const article = !('height' in i) && (!space || catalogReady('distances') && hasDirectArticle(i,lang))
      const attributes = {
        gallery3d: space && !!modelFor(i),
        galleryArticle: article,
        galleryBoth: article && (!space || hasDirectArticle(i,lang==='ru'?'en':'ru')),
        galleryLocal: 'height' in i || image!=='galleryDiagram' && !('age' in i && (flags&4)),
        galleryReading: 'age' in i ? !!(flags & (lang==='ru'?1:2)) :
          ('chapter' in i ? i.lead.length+i.detail.length : i.description?.length??0) >= 300,
      }
      for(const key of filters) if(attributes[key]) counts[key]=(counts[key]??0)+1
      counts[image]=(counts[image]??0)+1
      return {i,topic,image,attributes}
    })
    counts.galleryPhoto=(counts.galleryPhoto??0)+(counts.galleryHubble??0)
    return {topics:[...map].sort((a,b)=>a[1].localeCompare(b[1],lang)),counts,rows}
  },[source,index,kinds,t,lang,humanity])
  const matches = useMemo(()=> needsIndex && !index ? [] : rows.filter(({topic,image,attributes})=>
    (!theme || theme===topic) && (!mediaType || mediaType===image || mediaType==='galleryPhoto' && image==='galleryHubble')
    && active.every(key=>attributes[key])).map(row=>row.i),[needsIndex,index,rows,theme,mediaType,active])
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
        {mediaTypes.map(key=><option key={key} disabled={!counts[key]} value={key}>{t[key]} · {counts[key]??0}</option>)}
      </select>
    </div>
    <div className="quick">{filters.filter(f=>active.includes(f) || !!counts[f] && counts[f]<source.length).map(f=><button key={f} aria-pressed={active.includes(f)} onClick={()=>{
      setActive(active.includes(f)?active.filter(k=>k!==f):[...active,f])
      setPage(0)
    }}><span>{t[f]}</span>{f==='galleryArticle' && ' · '+lang.toUpperCase()} · {counts[f]??0}</button>)}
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
