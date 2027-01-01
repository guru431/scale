import { preloadStudy } from './lazy'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Atom, BookOpen, Bookmark, CircleDot, Dna, Focus, Grid3X3,
  List, Maximize2, Microscope, Network, Orbit, Sparkles, Waves } from 'lucide-react'
import { chapters, type Chapter, type MicroTopic } from './data/micro'
import { colorVar, IconButton } from './Controls'
import { Modal } from './Panels'
import { WikiLinks } from './Reading'
import { ImageCredit } from './Artwork'
import { illustrations } from './data/illustrations'
import { useLocale } from './locale'
import type { Table } from './search'
import './micro.css'

const icons = { cell: Microscope, genes: Dna, bonds: Network, atoms: Atom, nuclei: CircleDot, quanta: Waves, matter: Orbit, bosons: Sparkles }
const chapterIds = Object.keys(chapters) as Chapter[]

// Percentages in the uncropped illustrations. Each marker opens another topic.
const pins: Record<string, [id: string, x: number, y: number][]> = {
  cell: [['nucleus', 31, 33], ['mitochondrion', 66, 17], ['golgi', 79, 48], ['reticulum', 40, 65], ['membrane', 27, 88]],
  nucleus: [['chromosome', 42, 33]],
  reticulum: [['ribosome', 34, 30]],
  mitochondrion: [['atp', 69, 34]],
  membrane: [['protein', 49, 40]],
  chromosome: [['nucleosome', 43, 36]],
  nucleosome: [['dna', 26, 29], ['protein', 58, 62]],
  dna: [['nucleotide', 39, 43], ['hydrogen-bond', 63, 23]],
  ribosome: [['rna', 26, 56], ['protein', 67, 16]],
  protein: [['amino-acid', 48, 38]],
  water: [['atom', 50, 30], ['covalent-bond', 33, 54]],
  'hydrogen-bond': [['water', 73, 51]],
  atom: [['proton', 50, 48], ['orbital', 31, 24]],
  isotopes: [['proton', 20, 51], ['neutron', 81, 57]],
  'atomic-nucleus': [['proton', 40, 35], ['neutron', 62, 56]],
  proton: [['quarks', 50, 18], ['gluons', 62, 56]],
  neutron: [['quarks', 51, 17], ['gluons', 37, 55]],
  gluons: [['quarks', 52, 16]],
}

function centreActive(strip: HTMLDivElement | null) {
  const active = strip?.querySelector('button[aria-current]') as HTMLButtonElement | null
  if (strip && active) strip.scrollLeft = active.offsetLeft + (active.offsetWidth - strip.clientWidth) / 2
}

export type MicroDialog = 'art' | 'allTopics'
type Props = {
  zoom:()=>void
  dialog?: MicroDialog
  show: (dialog?: MicroDialog) => void
  topic: MicroTopic
  blocked: boolean
  change: (id: string) => void
  detail: () => void
  bookmark: () => void
  saved: boolean
  readable: boolean
  openTable: (table: Table) => void
}

export function Micro({ dialog, show, zoom, topic, blocked, change, detail, bookmark, saved, readable, openTable }: Props) {
  const { t, lang, micro, microById } = useLocale()
  const { id, chapter, index } = topic
  const [trail, setTrail] = useState<string[]>([])
  const strip = useRef<HTMLDivElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const next = micro[index + 1]
  const table = chapter === 'atoms' ? 'periodicTable' : chapter === 'matter' || chapter === 'bosons' ? 'particleTable' : undefined
  const Glyph = icons[chapter]

  useLayoutEffect(() => {
    centreActive(strip.current)
    centreActive(tabs.current)
    const resize = () => { centreActive(strip.current); centreActive(tabs.current) }
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [id, lang])
  useLayoutEffect(() => {
    setTrail(path => path.includes(id) ? path.slice(0,path.indexOf(id)) : path)
    window.scrollTo(0, 0)
  }, [id])
  useEffect(() => {
    if (blocked || dialog) return
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
      const step = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: micro.length - 1 }
      if (!Object.hasOwn(step, e.key)) return
      e.preventDefault()
      const target = micro[step[e.key as keyof typeof step]]
      if (target) change(target.id)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [blocked, dialog, index, change, micro])

  return <main className="micro" style={colorVar(chapters[chapter])}>
    <section className="micro-stage">
      <article className="micro-copy">
        <div className="micro-step"><Glyph />{t[chapter]} <span>{String(index + 1).padStart(2, '0')} / {micro.length}</span>
          <button onClick={() => show('allTopics')}><List />{t.allTopics}</button>
        </div>
        {!!trail.length && <div className="pin-trail" role="group" aria-label={t.pinTrail}>
          {trail.map((key,i) => <button key={i} onClick={() => { setTrail(trail.slice(0,i)); change(key) }}>← {microById.get(key)!.title}</button>)}
        </div>}
        <h1 aria-live="polite" tabIndex={-1}>{topic.title}</h1>
        <div className="micro-fact"><Focus />{topic.fact}</div>
        <div className="micro-text">
          <p>{topic.lead}</p>
          <p>{topic.detail}</p>
        </div>
        <div className="micro-links">
          <WikiLinks titles={topic.wiki} />
          <a href={topic.source} target="_blank" rel="noreferrer">{t.source} <ArrowUpRight /></a>
          {illustrations[id] && <a href={illustrations[id][1]} target="_blank" rel="noreferrer">{t.mediaPage} <ArrowUpRight /></a>}
        </div>
        <div className="micro-actions">
          <IconButton label={t.previousTopic} disabled={!index} action={() => change(micro[index - 1]!.id)}><ArrowLeft /></IconButton>
          <button className="dive" onClick={() => change(next?.id ?? 'cell')} title={next?.title ?? t.toCell}>
            {next ? t.dive : t.toCell}<ArrowRight />
          </button>
          <button className="micro-details" onClick={detail}><BookOpen />{t.microCard}</button>
          <IconButton label={saved ? t.removeBookmark : t.addBookmark} action={bookmark} disabled={!readable} active={saved}>
            <Bookmark fill={saved ? 'currentColor' : 'none'} />
          </IconButton>
        </div>
      </article>
      <figure className="micro-figure" onTouchStart={e => {
        const touch = e.touches[0]
        if(!touch) return
        start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
      }} onTouchEnd={e => {
        if (!start.current || e.touches.length) return
        const touch = e.changedTouches[0]
        if(!touch) return
        const dx = start.current.x - touch.clientX, dy = start.current.y - touch.clientY
        start.current = null
        const target = micro[index + Math.sign(dx)]
        if (target && Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) change(target.id)
      }}>
        <div className="micro-plate" data-topic={id} key={id}>
          <img src={topic.image} alt={topic.title} draggable={false} />
          {pins[id]?.map(([target, x, y]) => {
            const label = microById.get(target)!.title
            return <button className={'micro-pin' + (x > 50 ? ' leftward' : '')} key={target} title={label} aria-label={label}
              style={{ left: x + '%', top: y + '%' }} onClick={() => { setTrail([...trail.slice(-2),id]); change(target) }}>
              <i /><span>{target === 'reticulum' ? t.reticulumShort : label}</span>
            </button>
          })}
        </div>
        <IconButton label={t.enlargeArt} className="micro-expand" action={() => show('art')}><Maximize2 /></IconButton>
        <button className="optics-launch" onPointerEnter={preloadStudy.microZoom} onClick={zoom}><Focus />{t.microZoom}</button>
        <figcaption>{table && <button onPointerEnter={preloadStudy.tables} onClick={() => openTable({type:table})}><Grid3X3 />{t[table]}</button>}{t.microArt}</figcaption>
      </figure>
    </section>
    <nav className="micro-route" aria-label={t.chapters}>
      <div className="micro-tabs" ref={tabs}>
        {chapterIds.map(group => {
          const Icon = icons[group]
          return <button key={group} style={colorVar(chapters[group])} aria-current={group === chapter ? 'step' : undefined}
            onClick={() => change(micro.find(p => p.chapter === group)!.id)}>
            <Icon />{t[group]}
          </button>
        })}
      </div>
      <div className="micro-strip" ref={strip}>
        {micro.filter(p => p.chapter === chapter).map(p =>
          <button key={p.id} title={p.title} aria-label={p.title} aria-current={id === p.id ? 'step' : undefined} onClick={() => change(p.id)}>
            <img src={p.image} alt="" draggable={false} />
            <span>{p.id === 'reticulum' && lang === 'ru' ? t.reticulumShort : p.title}</span>
          </button>)}
      </div>
    </nav>
    {dialog && <Modal label={dialog === 'art' ? topic.title : t[dialog]} close={() => show(undefined)} variant={'micro-dialog ' + dialog}>
      {dialog === 'art' ? <>
        <ZoomArt topic={topic} />
        <ImageCredit id={topic.id} src={topic.image} />
      </> : <div className="pad">
        <h2>{t.allTopics} · {micro.length}</h2>
        {chapterIds.map(group => <section key={group} style={colorVar(chapters[group])}>
          <h3>{t[group]}</h3>
          {micro.filter(p => p.chapter === group).map(p =>
            <button key={p.id} aria-current={id === p.id ? 'step' : undefined} onClick={() => change(p.id)}>
              <img src={p.image} alt="" loading="lazy" />{p.title}
            </button>)}
        </section>)}
      </div>}
    </Modal>}
  </main>
}

function ZoomArt({ topic }: { topic: MicroTopic }) {
  const { t } = useLocale()
  const [pose, set] = useState({scale:1,x:0,y:0})
  const fingers = useRef(new Map<number, [number,number]>())
  const tap = useRef({time:0,x:0,y:0})
  const moved = useRef(false)
  const box = useRef<HTMLDivElement>(null)
  function move(factor: number, dx = 0, dy = 0) {
    const { clientWidth:w, clientHeight:h } = box.current!
    set(p => {
      const scale = Math.min(6, Math.max(1,p.scale*factor))
      const limit = (v:number, extent:number) => Math.sign(v) * Math.min(Math.abs(v),extent*(scale-1)/2)
      return {scale, x:limit(p.x+dx,w), y:limit(p.y+dy,h)}
    })
  }
  return <>
    <div className="art-pan" ref={box} tabIndex={0} role="group" aria-label={t.pan}
      onKeyDown={e=>{
        if(e.key==='+' || e.key==='=') move(1.5)
        else if(e.key==='-') move(.67)
        else if(e.key==='Home') move(0)
        else if(e.key.startsWith('Arrow')) move(1,e.key==='ArrowRight'?-32:e.key==='ArrowLeft'?32:0,e.key==='ArrowUp'?32:e.key==='ArrowDown'?-32:0)
        else return
        e.preventDefault()
      }} onPointerDown={e => {
      e.currentTarget.setPointerCapture(e.pointerId)
      fingers.current.set(e.pointerId,[e.clientX,e.clientY])
      moved.current = fingers.current.size > 1
    }} onPointerMove={e => {
      const pts = fingers.current
      const prev = pts.get(e.pointerId)
      if (!prev) return
      const dx = e.clientX-prev[0], dy = e.clientY-prev[1]
      if (!moved.current && Math.hypot(dx,dy) < 4) return
      moved.current = true
      const other = [...pts].find(([id]) => id !== e.pointerId)?.[1]
      if (other) {
        const distance = (x:number,y:number) => Math.max(1, Math.hypot(x-other[0],y-other[1]))
        move(distance(e.clientX,e.clientY)/distance(...prev),dx/2,dy/2)
      } else move(1,dx,dy)
      pts.set(e.pointerId,[e.clientX,e.clientY])
    }} onLostPointerCapture={e => fingers.current.delete(e.pointerId)} onPointerUp={e => {
      if (moved.current) return
      const prev = tap.current
      if (prev.time && e.timeStamp-prev.time < 350 && Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<32) {
        move(pose.scale>1?0:2.5)
        tap.current.time=0
      } else tap.current = {time:e.timeStamp,x:e.clientX,y:e.clientY}
    }}>
      <img src={topic.image} alt={topic.title} draggable={false}
        style={{transform:'translate('+pose.x+'px,'+pose.y+'px) scale('+pose.scale+')'}} />
    </div>
    <div className="quick">
      <button aria-label={t.zoomOut} disabled={pose.scale<=1} onClick={() => move(.67)}>−</button>
      <button aria-label={t.resetView} onClick={() => move(0)}>{Math.round(pose.scale*100)}% · {t.resetView}</button>
      <button aria-label={t.zoomIn} disabled={pose.scale>=6} onClick={() => move(1.5)}>+</button>
    </div>
  </>
}
