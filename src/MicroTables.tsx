import { useLayoutEffect, useRef, useState } from 'react'
import { elements } from './data/elements'
import { useLocale } from './locale'
import { WikiLinks } from './Reading'
import { simplify } from './search'
import { colorVar } from './Controls'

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

export function PeriodicTable() {
  const { t, lang } = useLocale()
  const [picked, pick] = useState(elements[5])
  const [query, setQuery] = useState('')
  const q = simplify(query)
  const matches = elements.filter(el => !q || String(el.z) === q || [el.symbol, el.ru, el.en].some(s => simplify(s).startsWith(q)))
  const selected = q ? matches.find(el => simplify(el.symbol) === q) ?? matches[0] : picked
  const grid = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const active = grid.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if (active && grid.current) grid.current.scrollLeft = active.offsetLeft + (active.offsetWidth - grid.current.clientWidth) / 2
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
          <span>{t.neutralAtom} · {t.protons} {selected.z} · {t.electrons} {selected.z}</span>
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
    <div className="element-scroll" ref={grid}>
      <div className="element-grid">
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

// The chart groups the two W charges and all eight gluon colour states.
// https://home.cern/science/physics/standard-model/
type Particle = [symbol: string, charge: string, ru: string, en: string]
const families: {name: 'quarkGroup' | 'leptons' | 'bosons'; color: string; particles: Particle[]}[] = [
  { name: 'quarkGroup', color: '#b99bff', particles: [
    ['u', '+⅔', 'Верхний кварк', 'Up quark'], ['c', '+⅔', 'Очарованный кварк', 'Charm quark'], ['t', '+⅔', 'Истинный кварк', 'Top quark'],
    ['d', '−⅓', 'Нижний кварк', 'Down quark'], ['s', '−⅓', 'Странный кварк', 'Strange quark'], ['b', '−⅓', 'Прелестный кварк', 'Bottom quark'],
  ] },
  { name: 'leptons', color: '#65e6cf', particles: [
    ['e', '−1', 'Электрон', 'Electron'], ['μ', '−1', 'Мюон', 'Muon'], ['τ', '−1', 'Тау-лептон', 'Tau'],
    ['νₑ', '0', 'Электронное нейтрино', 'Electron neutrino'], ['νμ', '0', 'Мюонное нейтрино', 'Muon neutrino'], ['ντ', '0', 'Тау-нейтрино', 'Tau neutrino'],
  ] },
  { name: 'bosons', color: '#ffb56f', particles: [
    ['γ', '0', 'Фотон', 'Photon'], ['g', '0', 'Глюон', 'Gluon'], ['H', '0', 'Бозон Хиггса', 'Higgs boson'],
    ['W', '±1', 'W-бозон', 'W boson'], ['Z', '0', 'Z-бозон', 'Z boson'],
  ] },
]

export function ParticleTable() {
  const { t, lang } = useLocale()
  const [particle, pick] = useState(families[0].particles[0])
  const name = lang === 'ru' ? 2 : 3
  const spin = particle[0] === 'H' ? '0' : families[2].particles.includes(particle) ? '1' : '½'
  const [symbol, , ru, en] = particle
  const wiki: [string, string] = symbol === 'W' || symbol === 'Z' ? ['W- и Z-бозоны', 'W and Z bosons'] :
    [families[0].particles.includes(particle) ? symbol.toUpperCase() + '-кварк' : ru, symbol === 'τ' ? 'Tau (particle)' : en]
  return <div className="pad">
    <h2>{t.particleTable}</h2>
    <p>{t.modelHint}</p>
    <div className="table-selection" aria-live="polite">
      <strong>{particle[0]} · {particle[name]}</strong>
      <span>{t.particleCharge} {particle[1]} · {t.particleSpin} {spin}</span>
      <WikiLinks titles={wiki} />
    </div>
    <div className="particle-grid">
      {families.map(f => <section key={f.name} style={colorVar(f.color)}>
        <h3>{t[f.name]}</h3>
        {f.particles.map(p => <button key={p[0]} aria-pressed={p === particle} onClick={() => pick(p)}>
          <b>{p[0]}</b>{p[name]}
        </button>)}
      </section>)}
    </div>
  </div>
}
