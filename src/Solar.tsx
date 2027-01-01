import { preloadStudy } from './lazy'
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, Box, ChevronDown, ChevronRight, CircleDashed, Info, Orbit, Satellite, Sparkles } from 'lucide-react'
import type { SolarObject } from './data/solar'
import { photos } from './data/photos'
import { artwork, catalogs, compactDistance, scaleDistance, keyFor, orbitRange } from './catalog'
import { useLocale } from './locale'
import { colorVar, Ruler, Toolbar, type PairMarks } from './Controls'
import { useNavigation } from './navigation'
import { logAxis, lowerBound, AU_KM, LY, clamp, stellar, distanceUnit, position, ruler, unitName, wholeSystem, type Domain, type Frame, type View } from './scale'
import { tint } from './space/scene'
import { morphology } from './data/universe'

const diameters: Record<string, number> = {
  sun: 237, mercury: 61, venus: 91, earth: 96, mars: 74, jupiter: 145,
  saturn: 223, uranus: 102, neptune: 102, moon: 72, ceres: 50, haumea: 54, eris: 55, makemake: 54,
}

export const photoGlobe = (body: SolarObject) => !!photos[body.id] && !['ariel', 'miranda', 'deimos', 'phobos'].includes(body.id)

export function Globe({ body }: { body: SolarObject }) {
  if (body.kind === 'exoplanet') return <img className="globe hubble" src={artwork(body)} draggable={false} loading="lazy" alt="" />
  if (body.deep?.[1]) return <img className="globe hubble" src={'/hubble/' + body.id + '.webp'} draggable={false} loading="lazy" alt="" />
  if (photoGlobe(body))
    return <img className="globe photo-body" src={'/photos/' + body.id + '.webp'} draggable={false} alt="" />
  if (diameters[body.id]) return <img className={'globe ' + body.id} src={'/planets/' + body.id + '.webp'} draggable={false} alt="" />
  if (body.kind === 'probe') return <Satellite className="globe glyph" />
  if (body.kind === 'region') return <CircleDashed className="globe glyph" />
  if (body.kind === 'comet') return <Sparkles className="globe glyph" />
  if (body.au > 240_000 && !body.parent) return <i className={'globe distant ' + (body.kind === 'cluster' ? 'galaxy-cluster' : body.kind) + ' ' + morphology(body.deep?.[10] ?? '')}
    style={{ color: tint(body), transform: 'rotate(' + (body.deep?.[9] ?? -25) + 'deg)' }} />
  return <i className={'globe stone ' + body.kind} />
}

export function visibleBodies(items: SolarObject[], f: Frame) {
  return items.filter(b => b.au <= f.end && (b.toAu ?? b.au) >= f.start)
}

// Label boxes are tested for collisions. Only the vertical coordinate can change.
type Group = { members: SolarObject[]; x: number; d: number; y: number; compact?: boolean }
function layout(items: SolarObject[], f: Frame, width: number, height: number, parent?: string, target?: string) {
  const size = clamp(Math.min(width / 1210, height / 420), 0.46, 1)
  const groups: Group[] = []
  const planets = items.filter(b => b.kind !== 'region')
  const far = stellar(f)
  const compact = width >= 920 && f.start === 0 && !parent && f.span >= 12 && f.span <= 36
  const labelWidth = width < 680 ? 101 : 133
  const priority = (b: SolarObject) => {
    if (target && keyFor(b) === target) return -4
    if (b.id === parent || b.id === 'sun') return -3
    if (far && b.id === 'horizon') return -2
    if (far && (b.id === 'milky-way' || b.id === 'm31' || b.id === 'm42' || b.id === 'hip-32349') && b.au > f.span * .06) return -1
    if (far && b.au < f.span * .01 && f.start === 0) return 6
    if (far && b.au <= 240_000) return 5
    if (far && b.marker && !b.deep) return 0
    if (Math.abs(b.au - f.focus) < f.span * 1e-8) return -2
    if (b.kind === 'planet') return -1
    return b.rank
  }
  const candidates: SolarObject[] = [], extra: SolarObject[] = []
  const buckets = new Set<number>()
  for (const b of planets) {
    const bucket = Math.floor(position(b.au, f) * width / 24)
    if (planets.length < 200 || priority(b) < 3 || !buckets.has(bucket)) candidates.push(b)
    else extra.push(b)
    buckets.add(bucket)
  }
  candidates.sort((a, b) => priority(a) - priority(b) || (b.radiusKm ?? 0) - (a.radiusKm ?? 0))
  const inner = ['mercury', 'venus', 'earth', 'mars']
  const ready = (x: number) => clamp(x, labelWidth / 2, width - labelWidth / 2)
  function group(body: SolarObject, x: number) {
    let nearest: Group | undefined
    for (const g of groups) if (!g.compact && (!nearest || Math.abs(g.x - x) < Math.abs(nearest.x - x))) nearest = g
    const destination = nearest ?? groups[0]!
    destination.members.push(body)
  }
  for (const body of candidates) {
    const x = position(body.au, f) * width
    const base = (far && body.id === 'sun' ? 34 : diameters[body.id] || (body.deep?.[1] ? 116 : body.au > 240000 && body.kind !== 'star' ? 87 : photos[body.id] ? 82 : body.kind === 'moon' ? 50 : 39)) * size
    const slot = inner.indexOf(body.id)
    if (compact && slot >= 0) {
      groups.push({ members: [body], x, d: 24, y: height * [0.11, 0.23, 0.76, 0.88][slot]!, compact: true })
      continue
    }
    const scaled = !parent && f.span > 3 && f.span <= 65 ? base * .8 : base
    const d = body.id === 'sun' && compact ? Math.min(115, height * .23) : Math.min(height * (far ? .29 : .53), scaled)
    const neighbors = groups.filter(g => Math.abs(ready(g.x) - ready(x)) < Math.max(labelWidth, (d + g.d) / 2 + 14))
    const primary = height * .46
    const choices = [{ y: primary, diameter: d }]
    const small = Math.min(d, height * .12)
    if (body.rank < 3 || planets.length < 10) {
      choices.push({ y: 42 + small / 2, diameter: small }, { y: height - 52 - small / 2, diameter: small })
    }
    const crowded = compact && x < 155 && body.kind !== 'planet' && body.id !== 'sun'
    const found = choices.find(({ y, diameter }) => !crowded && neighbors.every(g => {
      const room = (diameter + g.d) / 2 + (width < 700 ? 48 : 64)
      return Math.abs(y - g.y) > room && Math.abs(x - g.x) > (far ? 4 : 16)
    }))
    if (found || !groups.length) groups.push({ members: [body], x, d: found?.diameter ?? d, y: found?.y ?? primary })
    else group(body, x)
  }
  const sorted = groups.filter(g=>!g.compact).sort((a,b)=>a.x-b.x)
  for (const body of extra) {
    const x=position(body.au,f)*width
    const i=lowerBound(sorted.length,i=>sorted[i]!.x<x)
    const left=sorted[i-1], right=sorted[i]
    const group=left && (!right || x-left.x<=right.x-x) ? left : right ?? groups[0]!
    group.members.push(body)
  }
  return groups
}

function zoneLabels(items: SolarObject[], f: Frame, width: number, target?: string) {
  const labels = new Map<string, number>()
  const used: { left: number; right: number }[] = []
  const priority = (r: SolarObject) => keyFor(r) === target ? 0 : r.rank
  for (const r of [...items].sort((a, b) => priority(a) - priority(b))) {
    const x1 = Math.max(0, position(r.au, f) * width)
    const x2 = Math.min(width, position(r.toAu ?? r.au, f) * width)
    const half = r.title.length * 4.1 + 27
    if (keyFor(r) !== target && (x2 - x1 < 4 || (x2 - x1 < half && r.rank > 1))) continue
    const center = clamp((x1 + x2) / 2, half, width - half)
    if (used.some(u => u.left < center + half && u.right > center - half)) continue
    used.push({ left: center - half, right: center + half })
    labels.set(r.id, center - x1)
  }
  return labels
}

const dust = Array.from({ length: 240 }, (_, n) => ({
  left: (n * 0.61803398875 % 1) * 100 + '%',
  top: (n * 0.14159 % 1) * 100 + '%',
  opacity: 0.18 + (n % 11) / 17,
  width: 1 + (n % 4), height: 1 + (n % 3),
}))

type SolarProps = {
  pair?: PairMarks
  width: number; view: Frame; domain: Domain; parent?: string; filtered: boolean; blocked: boolean
  visible: SolarObject[]; change: (v: View) => void; preset: (v: View) => void; reset: () => void
  conditions: string; km: boolean; setKm: (km: boolean) => void; target?: string; spread?: string
  open: (id: 'filters' | 'scale' | 'system' | 'help' | 'go' | 'list') => void; detail: (b: SolarObject, order: string[]) => void
  list: (members: SolarObject[], title: string) => void; clear: () => void; exit: () => void; explore: () => void; fit: () => void
}

export function Solar({ pair, width, view: f, domain, change, preset, reset, parent, filtered, blocked, open, visible, detail, list, clear, exit, target, spread, km, setKm, conditions, explore, fit }: SolarProps) {
  const { t, lang, byId, kinds, solarViews } = useLocale()
  const nav = useNavigation(f, domain, change, blocked)
  const center = byId.get(parent ?? 'sun')!
  const diagram = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(340)
  const [available, setAvailable] = useState(340)
  const [highlight, setHighlight] = useState<string>()
  const tap = useRef<string>(undefined)
  const [lineStart, setLineStart] = useState({ x:0, y:0 })
  useLayoutEffect(() => {
    const node = diagram.current!
    const resize = () => {
      setHeight(node.clientHeight)
      const row = node.parentElement!.querySelector('.planet-strip')
      setAvailable(node.clientHeight + (row?.clientHeight ?? 0))
    }
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    resize()
    return () => observer.disconnect()
  }, [])
  const allPlanets = !parent && f.start === 0 && f.span === 33
  const planets = visible.filter(b => b.kind === 'planet').sort((a,b) => a.au - b.au)
  const strip = allPlanets && planets.length > 0 && (width < 1250 || available < 400)
  const active = strip && planets.find(b => b.id === highlight)
  useLayoutEffect(() => {
    const node = diagram.current!
    const button = node.parentElement!.querySelector('.planet-strip .linked')
    if (!button) return
    const box = button.getBoundingClientRect()
    setLineStart({ x: box.x + box.width / 2, y: box.bottom - node.getBoundingClientRect().top })
  }, [active, width, height])
  const groups = useMemo(() => layout(strip ? visible.filter(b => b.kind !== 'planet') : visible, f, width, height, parent, target),
    [visible, strip, f.focus, f.span, width, height, parent, target])
  const projections = useMemo(() => {
    if (visible.length < 300) return visible
    const bins = new Map<number, SolarObject>()
    for (const b of visible) {
      const bin = Math.round(position(b.au, f) * width / 3)
      if ((bins.get(bin)?.rank ?? 5) > b.rank) bins.set(bin, b)
    }
    return [...bins.values()]
  }, [visible, f.span, width])
  const rangeBody = spread ? byId.get(spread) : undefined
  const range = rangeBody && orbitRange(rangeBody)
  const regions = visible.filter(b => b.kind === 'region')
  const labels = zoneLabels(regions, f, width, target)
  const showRegion = (r: SolarObject) => labels.has(r.id) && !(allPlanets && (!strip || height < 215) && r.au < 4)
  function showBody(body: SolarObject) {
    const markers = groups.map(g => g.members[0]!)
    const rows = [...markers, ...regions.filter(showRegion)].sort((a,b) => a.au - b.au)
    detail(body, rows.map(keyFor))
  }
  const base = distanceUnit(f, km)
  const divisions = ruler(f, width, 0, base, lang)
  const far = stellar(f)
  const present = solarViews.find(v => v.span === f.span && v.focus === f.focus)
  const selected = parent ? t.moon : present?.title ?? t.customScale
  const backdrop = parent || far ? undefined : f.focus >= 1e3 ? 'oort' : f.focus >= 2.1 && f.focus <= 3.3 && f.span <= 3 ? 'asteroids' : undefined
  const focusLabel = scaleDistance(f.focus, divisions.step, km, lang, base)
  const [log,toggleLog]=useState(false)
  const axis=logAxis(domain.max,1)
  const analogy=f.focus*AU_KM*.1/1391400
  return <main className="solar" {...nav}>
    <section className={'space' + (far ? ' beyond' : '')}>
      <div className="sky" />
      {backdrop && <img className="sky-art" draggable={false} src={'/scenes/' + backdrop + '.webp'} alt="" />}
      <div className="system-head" data-controls>
        <div>
          {parent ? <button className="eyebrow" onClick={exit}><ArrowLeft /> {t.toSun}</button>
            : null}
          <h1 tabIndex={-1}>{parent ? (lang === 'en' ? center.title + ' system' : 'Система · ' + center.title) : far ? t.universe : t.solarSystem}</h1>
          <button className="note" onClick={() => open('help')}><Info /> {t.solarNote}</button>
        </div>
        <div className="space-actions">
        {!parent && <>
          <button className="space-jump" onClick={() => far ? reset() : preset(solarViews[7]!)}>
            {far ? t.toSun : t.universe}<ChevronRight />
          </button>
          <button className="explore" onPointerEnter={preloadStudy.cosmos} onClick={explore} aria-label={t.mode3d}><Box />3D</button>
        </>}
        <div className="units">
          <button className={!km ? 'on' : ''} aria-pressed={!km} onClick={() => setKm(false)}>{far ? unitName(LY, lang) : t.au}</button>
          <button className={km ? 'on' : ''} aria-pressed={km} onClick={() => setKm(true)}>{t.km}</button>
        </div>
        </div>
      </div>
      {strip && <div className="planet-strip" data-controls>{planets.map(b =>
        <button key={b.id} className={'planet' + (active === b ? ' linked' : '')}
          aria-label={b.title + ' · ' + (b.au * (km ? AU_KM : 1)).toLocaleString(lang, {maximumSignificantDigits: 12}) + ' ' + (km ? t.km : t.au)}
          onFocus={() => setHighlight(b.id)} onPointerEnter={e => { if (e.pointerType === 'mouse') setHighlight(b.id) }}
          onPointerDown={e => { tap.current = e.pointerType === 'touch' && highlight !== b.id ? b.id : undefined }}
          onClick={e => {
            if (e.detail && tap.current === b.id) { setHighlight(b.id); tap.current = undefined }
            else detail(b, planets.map(keyFor))
          }}><Globe body={b}/><b>{b.title}</b></button>)}</div>}
      <div className="diagram" ref={diagram} aria-label={t.linearScale}>
        {active && <>
          <svg className="planet-link" aria-hidden="true">
            <line x1={lineStart.x} y1={lineStart.y} x2={position(active.au, f) * width} y2={height}/>
          </svg>
          <span className="planet-reading" role="status">{active.title} · {(active.au * (km ? AU_KM : 1)).toLocaleString(lang, {maximumSignificantDigits: 12})} {km ? t.km : t.au}</span>
        </>}
        {regions.map(r => {
          const left = Math.max(0, position(r.au, f))
          const right = Math.min(1, position(r.toAu ?? r.au, f))
          const w = Math.max(2, (right - left) * width)
          const isBelt = /belt|ring|oort/.test(r.id)
          return <div key={r.id} className={'zone ' + (isBelt ? 'belt' : '')} style={{ left: left * width, width: w }}>
            {isBelt && w > 15 && <div className="dust">{dust.map((s, j) => <i key={j} style={s} />)}</div>}
            {showRegion(r) && <button className="zone-name" style={{ left: labels.get(r.id) }} onClick={() => showBody(r)}>{r.title}<ChevronRight /></button>}
          </div>
        })}
        <div className="beam" />
        {range && rangeBody && range[0] <= f.end && range[1] >= f.start &&
          <div className="orbit-line" role="img" aria-label={t.spread + ' · ' + rangeBody.title}
            style={{ left: position(range[0], f) * width, width: Math.max(2, (range[1] - range[0]) / f.span * width) }}><i /></div>}
        {projections.map(b => <i className={'projection' + (active === b ? ' linked' : '')} key={b.id} title={b.title}
          style={{ ...colorVar(kinds[b.kind].color), left: position(b.au, f) * width }} />)}
        {groups.map(({ members, x, d, y, compact }) => {
          const b = members[0]!
          const inset = width < 680 ? 50 : 64
          const offset = clamp(x, inset, width - inset) - x
          const exact = b.id === parent ? byId.get(parent)! : b
          const label = b.au === 0 ? t.reference : compactDistance(b.au, km, lang)
          const style = { left: x, top: y, width: d, height: d, '--offset': offset + 'px' } as CSSProperties
          return <div key={b.id} className={'marker' + (compact ? ' compact' : '')} style={style}>
            <button className="planet" title={[b.title, label, photoGlobe(b) || b.deep?.[1] ? t.nasaPhoto : t.diagram].join(' · ')} onClick={() => showBody(exact)}>
              <Globe body={b} />
              <span className="body-title"><b>{b.title}</b><small>{label}</small></span>
            </button>
            {members.length > 1 && <button className="cluster" aria-label={t.moreNear + ' ' + b.title + ' · ' + (members.length - 1)} style={{ left: clamp(d * .78, d / 2 - x + 5, width - x + d / 2 - 46) }}
              onClick={() => list(members, t.nearby)}>+{members.length - 1}</button>}
          </div>
        })}
        {!visible.length && <div className="space-empty">
          <span>{t.emptySpace}</span>
          {filtered && <button className="text-button" onClick={fit}>{t.fitSelection}</button>}
          {filtered ? <button onClick={clear}>{t.clearFilters}</button> : <button onClick={() => open('scale')}>{t.changeScale}</button>}
        </div>}
      </div>
    </section>
    <section className="timeline">
      <Toolbar view={f} domain={domain} change={change} reset={reset} showFilters={() => open('filters')}
        showList={() => open('list')} filtered={filtered} conditions={conditions} count={visible.length} go={() => open('go')}
        focus={focusLabel} description={(f.focus / base).toLocaleString(lang, {maximumSignificantDigits: 16}) + ' ' + divisions.unit}
        scaleLabel={base > 1 && divisions.step < 4*LY ? scaleDistance(divisions.step, divisions.step, false, lang, LY) : compactDistance(divisions.step, km, lang)} showScale={() => open('scale')}>
        <button className="tool systems" onClick={() => open('system')} aria-label={t.system} title={t.system}><Orbit /><span>{t.system}</span><ChevronDown /></button>
      </Toolbar>
      <Ruler pair={pair} view={f} change={change} divisions={divisions} />
    </section>
    <div className="distance-nav" data-controls>
      {!parent && <button className="log-toggle" aria-label={t.logMode} title={t.logMode} aria-pressed={log} onClick={()=>toggleLog(!log)}>log</button>}
      {log && !parent && <div className="log-panel">
        <small>{t.analogySun} ≈ {analogy.toLocaleString(lang,{maximumSignificantDigits:3})} {t.metresUnit}</small>
        <input type="range" min="0" max="1" step="any" value={axis.at(f.focus)} aria-label={t.logMode}
          aria-valuetext={compactDistance(f.focus,km,lang)} onChange={e=>{
            const focus=axis.value(+e.target.value)
            change({focus,span:Math.max(.1,focus*.8)})
          }}/>
        <i style={{left:axis.at(f.start)*100+'%',width:(axis.at(f.end)-axis.at(f.start))*100+'%'}}/>
        <small>0 · 1 {t.au} · 10³ {t.au} · 1 {t.ly} · 10³ {t.ly} · 10⁶ {t.ly} · 10⁹ {t.ly}</small>
      </div>}
      <button className="tool distance-menu" onClick={() => open('scale')}>{selected}<ChevronDown /></button>
      {parent && <nav className="local-nav" aria-label={t.systemScales}>
        {catalogs[lang].system(parent).initial.span < domain.max && <button onClick={reset}>{t.innerOrbits}</button>}
        <button onClick={() => change(wholeSystem(domain))}>{t.wholeSystem}</button>
      </nav>}
      {!parent && <nav aria-label={t.distanceScales}>
        {far && <button onClick={reset}><ArrowLeft />{t.solarSystem}</button>}
        {solarViews.filter(v => stellar(v) === far).map(v => <button key={v.title} onClick={() => preset(v)} className={v === present ? 'active' : ''}>
          {v === solarViews[0] ? t.innerPlanets : v.title}
        </button>)}
        {!far && <button className="beyond-link" title={t.beyond} onClick={() => preset(solarViews[7]!)}>{t.universe}<ChevronRight /></button>}
      </nav>}
    </div>
  </main>
}
