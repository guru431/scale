import { ViewActions } from './library'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { elements } from './data/elements'
import { families } from './data/particles'
import { useLocale } from './locale'
import { WikiLinks } from './Reading'
import { simplify } from './search'
import type { Library } from './library'
import { colorVar } from './Controls'

type Actions = { library: Library; visit: (id:string) => void }

function CellActions({ id, topic, library, visit }: Actions & { id:string; topic:string }) {
  const { t, microById } = useLocale()
  const saved = library.saved.includes(id)
  const actions=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    // A lazily loaded table can arrive after the parent dialog has opened.
    const selected=actions.current?.closest('dialog[open]')?.querySelector<HTMLElement>('[data-cell-focus] [aria-pressed=true]')
    selected?.focus({preventScroll:true})
    selected?.scrollIntoView({block:'nearest',inline:'nearest'})
  },[])
  return <div className="quick" ref={actions}>
    <button onClick={() => visit(topic)}>{t.goTopic} · {microById.get(topic)?.title}</button>
    <button disabled={!library.readable} aria-pressed={saved} onClick={() => library.merge([id],saved)}>
      {saved ? t.removeBookmark : t.addBookmark}</button>
    <ViewActions library={library} view={{section:'micro',target:'micro/'+topic,table:id}}/>
    {library.error && <small role="alert">{t[library.error]}</small>}
  </div>
}

const shellColors = ['#67d9ff', '#61e6cc', '#ffc973', '#ffa1bd', '#c4a4ff', '#8baaff', '#fdf6a3']

function ShellDiagram({ element }: { element: typeof elements[number] }) {
  const { t } = useLocale()
  return <svg viewBox="-80 -80 160 160" className="shells" role="img" aria-label={t.shellHint}>
    <title>{t.shellHint}</title>
    <text textAnchor="middle" y="6" fill="white" fontSize="18" fontWeight="650">{element.symbol}</text>
    {element.shells.map((count, i) => {
      const radius = 19 + (i + 1) * 55 / element.shells.length
      return <g key={i} fill={shellColors[i]}>
        <circle r={radius} stroke={shellColors[i]} opacity=".4" fill="none" />
        {Array.from({ length: count }, (_, n) =>
          <circle key={n} r={element.shells.length > 4 ? 2.8 : 4} cy={-radius} transform={'rotate(' + (360 * n / count + 17 * i) + ')'} />)}
      </g>
    })}
  </svg>
}

export function PeriodicTable({ symbol, ...actions }: Actions & { symbol?: string }) {
  const { t, lang } = useLocale()
  const [picked, pick] = useState(elements.find(el => el.symbol === symbol) ?? elements[5])
  const [query, setQuery] = useState('')
  const q = simplify(query)
  const matches = elements.filter(el => !q || String(el.z) === q || [el.symbol, el.ru, el.en].some(s => simplify(s).startsWith(q)))
  const selected = q ? matches.find(el => simplify(el.symbol) === q) ?? matches[0] : picked
  const grid = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = grid.current!
    const active = node.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if (!active) return
    function center() {
      node.scrollLeft = active!.offsetLeft + (active!.offsetWidth - node.clientWidth) / 2
      node.scrollTop = active!.offsetTop + (active!.offsetHeight - node.clientHeight) / 2
    }
    center()
    const observer = new ResizeObserver(center)
    observer.observe(node)
    return () => observer.disconnect()
  }, [selected])
  return <div className="pad">
    <h2>{t.periodicTable}</h2>
    <p>{t.tableHint}</p>
    <input type="search" className="element-search" aria-label={t.search} placeholder="C, 6, Au…" value={query} onChange={e => setQuery(e.target.value)} />
    <div className="element-selection" aria-live="polite">
      {selected ? <>
        <ShellDiagram element={selected} />
        <div className="table-selection">
          <strong>{selected.symbol} · {selected[lang]}</strong>
          <span>{t.elementPeriod} {selected.period} · {selected.row === 8 ? t.lanthanoids : selected.row === 9 ? t.actinoids : t.elementGroup + ' ' + selected.column}</span>
          <span>{t.neutralAtom} · {selected.block} · {t.protons} {selected.z} · {t.electrons} {selected.z}</span>
          <span className="shell-counts">{t.shells}{selected.z >= 103 && ' (' + t.predicted + ')'}
            <span>{selected.shells.map((n, i) => <b style={{color:shellColors[i]}} key={i}>{n}</b>)}</span>
          </span>
          <WikiLinks titles={[selected.ruWiki, selected.enWiki]} />
          {selected.z === 103 ?
            <a href="https://physics.nist.gov/cgi-bin/Elements/elInfo.pl?element=103" target="_blank" rel="noreferrer">NIST</a> :
            <a href={'https://pubchem.ncbi.nlm.nih.gov/element/' + selected.z} target="_blank" rel="noreferrer">PubChem</a>}
        </div>
      </> : t.noResults}
    </div>
    {selected && <CellActions {...actions} id={'element/'+selected.symbol} topic="atom" />}
    <div className="element-scroll" ref={grid}>
      <div className="element-grid" data-cell-focus={symbol ? true : undefined}>
        {elements.map(el => <button key={el.symbol} aria-pressed={el === selected} data-block={el.block}
          title={el[lang]} aria-label={el.z + ' ' + el.symbol + ' · ' + el[lang]} className={q && !matches.includes(el) ? 'dim' : ''}
          style={{ gridRow: el.row, gridColumn: el.column }}
          onClick={() => { pick(el); setQuery('') }}>
          <small>{el.z}</small>{el.symbol}
        </button>)}
        <span style={{ gridColumn: 3, gridRow: 6 }}>57–71</span>
        <span style={{ gridColumn: 3, gridRow: 7 }}>89–103</span>
      </div>
    </div>
  </div>
}

export function ParticleTable({ initial, ...actions }: Actions & { initial?: string }) {
  const { t, lang } = useLocale()
  const [particle, pick] = useState(families.flatMap(f => f.particles).find(p => p[0] === initial) ?? families[0]!.particles[0]!)
  const name = lang === 'ru' ? 2 : 3
  const spin = particle[0] === 'H' ? '0' : families[2]!.particles.includes(particle) ? '1' : '½'
  const [symbol, , ru, en] = particle
  const topics: Record<string,string> = {e:'electron',γ:'photon',g:'gluons',H:'higgs',W:'weak',Z:'weak'}
  const topic = topics[symbol] ?? (symbol.startsWith('ν') ? 'neutrino' : families[0]!.particles.includes(particle) ? 'quarks' : 'fermions')
  const wiki: [string, string] = symbol === 'W' || symbol === 'Z' ? ['W- и Z-бозоны', 'W and Z bosons'] :
    [families[0]!.particles.includes(particle) ? symbol.toUpperCase() + '-кварк' : ru, symbol === 'τ' ? 'Tau (particle)' : en]
  return <div className="pad">
    <h2>{t.particleTable}</h2>
    <p>{t.modelHint}</p>
    <div className="table-selection" aria-live="polite">
      <strong>{particle[0]} · {particle[name]}</strong>
      <span>{t.particleCharge} {particle[1]} · {t.particleSpin} {spin}</span>
      <WikiLinks titles={wiki} />
    </div>
    <CellActions {...actions} id={'particle/'+symbol} topic={topic} />
    <div className="particle-grid" data-cell-focus={initial ? true : undefined}>
      {families.map(f => <section key={f.name} style={colorVar(f.color)}>
        <h3>{t[f.name]}</h3>
        {f.particles.map(p => <button key={p[0]} aria-pressed={p === particle} onClick={() => pick(p)}>
          <b>{p[0]}</b>{p[name]}
        </button>)}
      </section>)}
    </div>
  </div>
}
