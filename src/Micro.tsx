import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Atom, BookOpen, Bookmark, CircleDot, Dna, Focus, Grid3X3,
  List, Maximize2, Microscope, Network, Orbit, Sparkles, Waves } from 'lucide-react'
import { chapters, type Chapter, type MicroTopic } from './data/micro'
import { colorVar, IconButton } from './Controls'
import { Modal } from './Panels'
import { WikiLinks } from './Reading'
import { useLocale } from './locale'
import { ParticleTable, PeriodicTable } from './MicroTables'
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

type Props = {
  topic: MicroTopic
  blocked: boolean
  change: (id: string) => void
  detail: () => void
  bookmark: () => void
  saved: boolean
  readable: boolean
}

export function Micro({ topic, blocked, change, detail, bookmark, saved, readable }: Props) {
  const { t, lang, micro, microById } = useLocale()
  const { id, chapter, index } = topic
  const [dialog, show] = useState<'art' | 'periodicTable' | 'particleTable' | 'allTopics'>()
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
    show(undefined)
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
        <h1 aria-live="polite" tabIndex={-1}>{topic.title}</h1>
        <div className="micro-fact"><Focus />{topic.fact}</div>
        <div className="micro-text">
          <p>{topic.lead}</p>
          <p>{topic.detail}</p>
        </div>
        <div className="micro-links">
          <WikiLinks titles={topic.wiki} />
          <a href={topic.source} target="_blank" rel="noreferrer">{t.source} <ArrowUpRight /></a>
        </div>
        <div className="micro-actions">
          <IconButton label={t.previousTopic} disabled={!index} action={() => change(micro[index - 1].id)}><ArrowLeft /></IconButton>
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
        start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
      }} onTouchEnd={e => {
        if (!start.current || e.touches.length) return
        const touch = e.changedTouches[0]
        const dx = start.current.x - touch.clientX, dy = start.current.y - touch.clientY
        start.current = null
        const target = micro[index + Math.sign(dx)]
        if (target && Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) change(target.id)
      }}>
        <div className="micro-plate" key={id}>
          <img src={topic.image} alt={topic.title} draggable={false} />
          {pins[id]?.map(([target, x, y]) => {
            const label = microById.get(target)!.title
            return <button className={'micro-pin' + (x > 50 ? ' leftward' : '')} key={target} title={label} aria-label={label}
              style={{ left: x + '%', top: y + '%' }} onClick={() => change(target)}>
              <i /><span>{target === 'reticulum' ? t.reticulumShort : label}</span>
            </button>
          })}
        </div>
        <IconButton label={t.enlargeArt} className="micro-expand" action={() => show('art')}><Maximize2 /></IconButton>
        <figcaption>{table && <button onClick={() => show(table)}><Grid3X3 />{t[table]}</button>}{t.microArt}</figcaption>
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
        <img src={topic.image} alt={topic.title} />
        <div className="art-credit">{topic.title} · {t.microArt} · ImageGen · {t.brand}</div>
      </> : dialog === 'allTopics' ? <div className="pad">
        <h2>{t.allTopics} · {micro.length}</h2>
        {chapterIds.map(group => <section key={group} style={colorVar(chapters[group])}>
          <h3>{t[group]}</h3>
          {micro.filter(p => p.chapter === group).map(p =>
            <button key={p.id} aria-current={id === p.id ? 'step' : undefined} onClick={() => { show(undefined); change(p.id) }}>
              <img src={p.image} alt="" loading="lazy" />{p.title}
            </button>)}
        </section>)}
      </div> : dialog === 'periodicTable' ? <PeriodicTable /> : <ParticleTable />}
    </Modal>}
  </main>
}
