import { useState } from 'react'
import { firstPoleYear, polePositions } from './data/poles'
import { useLocale } from './locale'
import { clamp, number } from './scale'
import { apparentPoles, chrons, polaritySource, polePathSource } from './data/paleoPoles'
import { MA } from './data/periods'
import { CardNav } from './Controls'

// Azimuthal equidistant projections. Each grid circle spans another ten degrees of latitude.
function point(lat: number, lon: number) {
  const angle = lon * Math.PI / 180
  const r = (90 - Math.abs(lat)) * 2
  return [r * Math.sin(angle), Math.sign(lat) * r * Math.cos(angle)] as const
}
const tracks = [0, 2].map(n => polePositions.map(row => point(row[n]!, row[n+1]!)))
const ancient = apparentPoles.map(([,lat,lon]) => point(lat,lon))

export function PoleHistory({ age, visit }: { age: number; visit: (age: number) => void }) {
  const { t, lang } = useLocale()
  const [tab, setTab] = useState<'wander' | 'polarity' | 'modernPoles'>('wander')
  const [i, select] = useState(Math.min(ancient.length-1, Math.round(age / MA / 5)))
  const [chron, setChron] = useState(() => {
    const index = chrons.findIndex(([,limit]) => age / MA <= limit)
    return index < 0 ? chrons.length - 1 : index
  })
  const [ma,lat,lon,p95] = apparentPoles[i]!
  const [x,y] = ancient[i]!
  const [name, older] = chrons[chron]!
  const younger = chrons[chron-1]?.[1] ?? 0
  const fmt = (n: number) => number(n, 3, lang)
  return <div className="pad">
    <h2>{t.poles}</h2>
    <div className="quick">{(['wander','polarity','modernPoles'] as const).map(key =>
      <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{t[key]}</button>)}</div>
    {tab === 'modernPoles' ? <PoleTrack /> : tab === 'wander' ? <>
      <strong>{ma ? fmt(ma)+' '+t.millionAgo : t.today} · {t.southPole}</strong>
      <svg className="ancient-path" viewBox="-163 -159 326 318" role="img" aria-label={t.wander}>
        {[30,60,90,120,150].map(r=><circle key={r} r={r} stroke="#426277" fill="none" />)}
        <path d="M-150 0H150 M0 -150V150 M-106 -106L106 106 M106 -106L-106 106" stroke="#426277" />
        <g textAnchor="middle" fill="#c6d9e3" fontSize="11">
          <text y="-135">0°</text><text x="137" y="-4">90°</text><text y="143">180°</text><text x="-135" y="-4">−90°</text>
        </g>
        <polyline points={ancient.join(' ')} stroke="#68e8d2" strokeWidth="2" fill="none" />
        {ancient.map(([cx,cy],j) => <circle key={j} cx={cx} cy={cy} r={j%10 ? 1.6 : 3.2} fill="#bafbf1"/>)}
        <circle cx={x} cy={y} r={p95*2} fill="#ffb36544" stroke="#ffb365" />
        <circle cx={x} cy={y} r="4" fill="#ffb365" stroke="#091b24" />
      </svg>
      <label>{t.maLabel} · {ma}
        <input aria-label={t.maLabel} className="pole-slider" type="range" min={0} step={5} max={320}
          value={ma} onChange={e => select(+e.target.value/5)} />
      </label>
      <p aria-live="polite">{t.latLon} · {fmt(lat)}°, {fmt(lon)}° · P95 {fmt(p95)}°</p>
      <small>{t.wanderHelp} <a href={polePathSource} target="_blank" rel="noreferrer">Vaes et al. (2023) ↗</a></small>
      <button className="row" onClick={() => visit(ma * MA)}>{t.onTimeline} →</button>
    </> : <>
      <strong>{t.polarityHelp}</strong>
      <div className="chron-strip" aria-hidden="true">
        {chrons.map(([key,end],j) => <i key={key} className={key.endsWith('n')?'normal':''}
          style={{flexGrow:end-(chrons[j-1]?.[1]??0)}} />)}
        <b style={{left: (younger+older)/2 / chrons.at(-1)![1] * 100+'%'}} />
      </div>
      <div className="quick">
        <CardNav previous={t.youngerChron} next={t.olderChron} page={{position:chron,count:chrons.length,turn:d=>setChron(chron+d)}} />
        <select aria-label={t.polarity} value={chron} onChange={e=>setChron(+e.target.value)}>
          {chrons.map(([key,end],j) => <option value={j} key={key}>{key} · {fmt(end)} {t.millionAgo}</option>)}
        </select>
      </div>
      <p aria-live="polite">{name} · {name.endsWith('n')?t.normalField:t.reversedField} · {fmt(older)}–{fmt(younger)} {t.millionAgo}</p>
      <small>{t.chronNote} <a href={polaritySource} target="_blank" rel="noreferrer">IODP 342 · T7 ↗</a></small>
      <button className="row" onClick={()=>visit((older+younger)*MA/2)}>{t.onTimeline} →</button>
    </>}
  </div>
}

export function PoleTrack({ year = 2025 }: { year?: number }) {
  const { t, lang } = useLocale()
  const last = firstPoleYear + polePositions.length - 1
  const [selected, setYear] = useState(clamp(year, firstPoleYear, last))
  const index = selected - firstPoleYear
  const row = polePositions[index]!
  return <section className="pole-track">
    <strong>{t.poleTrack}</strong>
    <div className="pole-charts">
      {tracks.map((points,i) => {
        const [x,y] = points[index]!
        const label = i ? t.southPole : t.northPole
        return <div key={label}>
          {label}
          <svg viewBox="-74 -74 148 148" role="img" aria-label={label + ' · ' + selected}>
            {[20,40,60].map(radius => <circle key={radius} r={radius} stroke="#54717c" strokeWidth=".6" fill="none" />)}
            <path d="M-60 0H60 M0 -60V60" stroke="#54717c" strokeWidth=".6" />
            <text y={i ? -64 : 70} fill="#b9c9d2" fontSize="9" textAnchor="middle">0°</text>
            <circle r="2" fill="#fff" />
            <polyline points={points.join(' ')} stroke="#7d97ac" strokeWidth="1.5" fill="none" />
            <polyline points={points.slice(0,index+1).join(' ')} stroke="#65e7d0" strokeWidth="2" fill="none" />
            <circle cx={x} cy={y} r="4" fill="#ffbe72" stroke="#151b29" />
          </svg>
          <span>{number(row[i*2]!, 2, lang)}° · {number(row[i*2+1]!, 2, lang)}°</span>
        </div>
      })}
    </div>
    <label>{selected}
      <input type="range" min={firstPoleYear} max={last} value={selected} aria-label={t.poleYear}
        onChange={e => setYear(+e.target.value)} />
    </label>
    <small>{t.poleGuide} <a href="https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles" target="_blank" rel="noreferrer">NOAA ↗</a></small>
  </section>
}
