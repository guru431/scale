import { greatCircle } from './map/bounds'
import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, MapPin, Orbit, Search, X } from 'lucide-react'
import { probeEpoch } from './data/solar'
import { modelFor, type Model } from './space/scene'
import { measurable, separation } from './space/stellar'
import { eventYear, reignStart, reignEnd } from './data/reigns'
import type { Study } from './App'
import { catalogReady, readingConnections, measure, orbitRange, distance, hasSatellites, keyFor, lightTime, orbit, type Item } from './catalog'
import { useLocale } from './locale'
import { CardNav, IconButton, colorVar, type CardPages } from './Controls'
import { periodFor } from './data/periods'
import { datePrecision, YEAR, eventTime, number, years } from './scale'
import { inHumanity } from './topics'
import { Artwork } from './Artwork'
import { chapters, lengths } from './data/micro'
import { Reading, WikiLinks } from './Reading'
import { useConnection } from './offline'
import { photos } from './data/photos'
import { spaceWiki } from './data/spaceWiki'
import { hubble, openNGC } from './data/universe'
import { SpaceFacts } from './SpaceFacts'
import { LY } from './scale'
import { Result, topicLabel } from './Results'
import { PoleTrack } from './PoleTrack'
import { elevation } from './data/depth'
import { life, techById } from './data/trees'

function Comparison({ a, b, both }: { a: Item; b: Item; both: () => void }) {
  const { t, lang, byId } = useLocale()
  const [log,setLog]=useState(false)
  let numbers:number[]=[]
  let text = t.incomparable
  let compatible = false
  if ('height' in a && 'height' in b) {
    text = t.depthDelta + ' · ' + elevation(Math.abs(a.height-b.height),lang).replace('+','') + '. ' + t.depthReference
  } else if ('age' in a && 'age' in b) {
    numbers=[a.age,a.endAge??a.age,b.age,b.endAge??b.age]
    compatible = (!a.humanOnly && !b.humanOnly) || (inHumanity(a) && inHumanity(b))
    const gap = Math.max(a.endAge ?? a.age, b.endAge ?? b.age) - Math.min(a.age, b.age)
    const estimated = [a,b].some(e => e.uncertain || e.approximate || (!e.date && e.age > 0))
    if (estimated) {
      const rounded = Number(gap.toPrecision(2))
      text = gap <= 0 ? t.possibleOverlap : t.minGap + ' · ' + (gap < 1 ? t.lessYear : years(Math.round(rounded), lang))
    } else text = gap <= 0 ? t.intersection : t.gap + ' · ' + number(gap * YEAR, 0, lang) + ' ' + t.days
  } else if ('chapter' in a && 'chapter' in b && lengths[a.id] && lengths[b.id]) {
    numbers=[lengths[a.id]![1],lengths[b.id]![1]]
    text = [a,b].map(item => {
      const [type,lo,hi] = lengths[item.id]!
      const range = number(lo,9,lang) + (hi ? '–'+number(hi,9,lang) : '')
      return item.title+' · '+t[type]+' ≈ '+range+' '+t.nanometre
    }).join(' · ')
    if (lengths[a.id]![0] !== lengths[b.id]![0]) text += '. '+t.unlikeLengths
    else if (lengths[a.id]![0] === 'lengthDiameter') {
      const [x,y] = lengths[a.id]![1] >= lengths[b.id]![1] ? [a,b] : [b,a]
      const [,big,bigEnd=big] = lengths[x.id]!, [,small,smallEnd=small] = lengths[y.id]!
      const ratios = [big/smallEnd,bigEnd/small]
      text += '. '+t.diameterRatio+' ('+x.title+' / '+y.title+') ≈ '+[...new Set(ratios)].map(v=>number(v,2,lang)).join('–')
    }
  } else if ('kind' in a && 'kind' in b && measure(a) === 'distance' && measure(b) === 'distance' &&
    !a.parent && !b.parent && !a.toAu && !b.toAu) {
    compatible = true
    const gap = Math.abs(a.au-b.au)
    text = t.distanceDifference + ' ≈ ' + (Math.max(a.au,b.au) >= 4*LY ?
      (gap/LY).toLocaleString(lang,{maximumSignificantDigits:4})+' '+t.ly : distance(gap,false,lang)) + '. ' +
      (measurable(a) && measurable(b) ? t.starChord+' ≈ '+number(separation(a,b),4,lang)+' '+t.ly : t.distanceGap)
  } else if ('kind' in a && 'kind' in b && measure(a) === measure(b) && a.parent === b.parent &&
    ['axis', 'barycenter'].includes(measure(a))) {
    compatible = true
    text = t.difference + ' · ' + distance(Math.abs(a.au - b.au), true, lang) + ' · ' +
      t.ratio + ' × ' + number(Math.max(a.au, b.au) / Math.min(a.au, b.au), 4, lang) + '. ' + t.orbitCaution
  } else if (!('kind' in a && 'kind' in b) || measure(a) === measure(b) && a.parent === b.parent) text = t.compareText
  if (compatible && 'kind' in a && 'kind' in b) numbers=[a.au,b.au]
  const min=numbers.length>2 ? Math.min(...numbers) : 0
  const factor=Math.min(...numbers.filter(n=>n>min).map(n=>n-min)) || 1
  const transform=(n:number)=>log ? Math.log1p((n-min)/factor) : n-min
  const scale=(n:number)=>transform(n)/(transform(Math.max(...numbers))||1)
  return <section className="comparison">
    {[a, b].map(item => <p key={keyFor(item)}>{item.title} · {'height' in item ? elevation(item.height,lang) : 'chapter' in item ? item.fact : 'age' in item ? eventTime(item, lang) :
      [byId.get(item.parent ?? 'sun')!.title, t[measure(item)], orbit(item, lang)].join(' · ')}</p>)}
    <strong>{text}</strong>
    {'age' in a && 'age' in b && a.lat!=null && b.lat!=null && <p>{t.directArc} ≈ {number(greatCircle(a.lat,a.lon!,b.lat,b.lon!),1,lang)} {t.km}</p>}
    {!!numbers.length && <div>
      <svg viewBox="0 0 300 80" className="proportions" role="img" aria-label={a.title+' / '+b.title}>
        {['#68ead2','#ffbc80'].map((color,i)=>numbers.length===2 ?
          <circle key={i} cx={75+150*i} cy="40" r={36*scale(numbers[i]!)} fill="none" stroke={color} strokeWidth="2"/> :
          <line key={i} x1={290-280*scale(numbers[2*i]!)} x2={290-280*scale(numbers[2*i+1]!)} y1={25+i*30} y2={25+i*30} stroke={color} strokeWidth="10" strokeLinecap="round"/>)}
      </svg>
      <button className="text-button" aria-pressed={log} onClick={()=>setLog(!log)}>{log?t.logMode:t.linearMode} ↔</button>
    </div>}
    {compatible && <div><button className="text-button" onClick={both}>{t.showBoth}</button></div>}
  </section>
}

export function Info({ study, explore, both, openRelated, item: it, connections, locate, bookmark, saved, system, back, close, place, compare, first, link, pair, collection, readable, page, spread, toggle }: {
  study: (tool:Study)=>void
  explore: (m:Model) => void; both: (a:Item,b:Item) => void; openRelated: (id:string) => void
  item: Item; connections: Item[]; locate: (item: Item, whole?: boolean) => void; bookmark: () => void; saved: boolean; system: (id: string) => void
  back?: () => void; close: () => void; place: () => void; compare: () => void; first?: Item; link: string; collection: string
  readable: boolean; pair?: string; page?: CardPages
  spread: boolean; toggle: () => void
}) {
  const { lang, t, categories, kinds, byId, periods, eventById } = useLocale()
  const [large, enlarge] = useState(false)
  const online = useConnection()
  const [copy, setCopy] = useState('')
  async function share(url: string) {
    try { await navigator.clipboard.writeText(url); setCopy(t.copied) } catch { setCopy(url) }
  }
  const event = 'age' in it
  const micro = 'chapter' in it
  const depth = 'height' in it
  const space = 'kind' in it
  const theme = depth ? {title:t.depth+' · '+t[it.realm],color:'#69e0db'} :
    micro ? { title: t.micro + ' · ' + t[it.chapter], color: chapters[it.chapter] } : event ? categories[it.category] : kinds[it.kind]
  const parent = space && it.parent ? byId.get(it.parent) : undefined
  const photo = space ? photos[it.id] : undefined
  const wiki = space && catalogReady('distances') ? spaceWiki(it, lang) : undefined
  const scene = space && catalogReady('distances') ? modelFor(it) : undefined
  const year = event && eventYear(it)
  const boundary = event ? periods.find(p => p.end === it.age && p.end) : undefined
  const range = space && orbitRange(it)
  return <>
    <div className="detail-bar">
      {copy && <p className="copy" role="status">{copy}</p>}
      {back && <button className="text-button" aria-label={t.backResults} title={t.backResults} onClick={back}>← <span>{t.backResults}</span></button>}
      {page && <CardNav page={page} previous={back ? t.previousResult : t.previousCard} next={back ? t.nextResult : t.nextCard} />}
      <small title={collection}>{collection}</small>
      <IconButton label={saved ? t.removeBookmark : t.addBookmark} action={bookmark} disabled={!readable} active={saved} className="save">
        <Bookmark fill={saved ? 'currentColor' : 'none'} />
      </IconButton>
      <IconButton label={t.close} className="close" action={close}><X /></IconButton>
    </div>
    <div onClick={e => {
        const link = (e.target as Element).closest('a')
        if (online || !link || link.origin === location.origin) return
        e.preventDefault()
        void share(link.href)
      }}>
    <Artwork item={it} large={large} enlarge={() => enlarge(!large)} />
    <div className="pad detail" style={colorVar(theme.color)} data-network={online ? undefined : t.needsNetwork}>
      <div className="section-name">◆ {theme.title}{event && ' · ' + topicLabel(it,t)}</div>
      <h2>{it.title}</h2>
      {!online && <small>{t.localReading}</small>}
      <div className="detail-time">{depth ? elevation(it.height,lang) : micro ? it.fact : event ? (it.action && it.action !== 'datedEvent' ? t[it.action] + ' · ' : '') + eventTime(it, lang) : (parent ? parent.title + ' · ' : '') + orbit(it, lang)}</div>
      {depth && <small>{it.realm==='belowGround' || it.id==='burj' ? t.depthReference : t.seaLevel}</small>}
      {event ? <small>{datePrecision(it,t)}</small> :
        space && <small>{it.kind === 'exoplanet' ? t.stellarDistance : t[measure(it)]}</small>}
      {event && boundary && <p>{t.boundary} · {boundary.short} / {periodFor(it.age, lang).short}</p>}
      {event && it.action === 'cityDate' && <p>{t.cityNote}</p>}
      {event && it.location && <button className="place" onClick={place}><MapPin />{it.location} · {t.place}</button>}
      {event && it.topic === 'magneticPoles' && it.year && <PoleTrack year={it.year} />}
      {first && keyFor(first) !== keyFor(it) && <Comparison a={first} b={it} both={()=>both(first,it)} />}
      <div className="quick study-launch">
        {event && life.some(n=>n.event===it.id) && <button onClick={()=>study('lifeTree')}>{t.lifeTree}</button>}
        {event && techById.has(it.id) && <button onClick={()=>study('techTree')}>{t.techTree}</button>}
        {year && year>=reignStart && year<=reignEnd && <button onClick={()=>study('parallel')}>{t.parallel} · {year}</button>}
        {event && it.date && it.date>='0001' && it.date<'3001' && <button onClick={()=>explore({level:'planets',date:it.date})}>{t.orbitDate} · 3D</button>}
        {space && !!it.redshift && <button onClick={()=>study('lightSphere')}>ΛCDM · {t.lightSphere}</button>}
        {event && <button onClick={()=>study('lightSphere')}>{t.waveAction}</button>}
        {space && measurable(it) && <>
          <button onClick={()=>study('starRuler')}>{t.starRuler}</button>
          {it.id!=='sun' && <button onClick={()=>study('lightSphere')}>{t.starLight}</button>}
        </>}
        {micro && <button onClick={()=>study('microZoom')}>{t.microZoom}</button>}
      </div>
      {micro ? <><p>{it.lead}</p><p>{it.detail}</p><WikiLinks titles={it.wiki} /></> :
        event ? <Reading key={lang + it.id} event={it} /> : <p>{it.description}</p>}
      {space && it.marker === 'comoving' && <p><small>{it.redshift && t.redshiftNote + ' '}{t.cosmologyNote}</small></p>}
      {wiki && <div className="reading-links space-wiki">
        <a href={wiki.href} target="_blank" rel="noreferrer">{t[wiki.label]} <ArrowUpRight /></a>
        {wiki.search && <a href={wiki.search} target="_blank" rel="noreferrer">{t.wikiSearch} <Search /></a>}
        {wiki.label === 'wikiStars' && <small>{t.wikiCaution}</small>}
      </div>}
      {space && <dl className="facts">
        {it.au > 0 && <><dt>{parent ? t.center : it.marker === 'comoving' ? t.comoving : t.fromSun}</dt>
          <dd>{parent ? parent.title : distance(it.au, true, lang) + (it.toAu ? ' – ' + distance(it.toAu, true, lang) : '')}</dd></>}
        {it.radiusKm !== undefined && <><dt>{t.radius}</dt><dd>{number(it.radiusKm, 4, lang)} {t.km}</dd></>}
        {it.periodDays !== undefined && <><dt>{t.orbitalPeriod}</dt><dd>{number(Math.abs(it.periodDays), 5, lang)} {t.days}
          {['io', 'europa', 'ganymede', 'callisto'].includes(it.id) && <><br/><a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html" target="_blank" rel="noreferrer">{t.periodSource} · NASA</a></>}</dd></>}
        {it.discoveryYear && <><dt>{t.discovered}</dt><dd><a href="https://ssd.jpl.nasa.gov/sats/discovery.html" target="_blank" rel="noreferrer">{it.discoveryYear} · JPL</a></dd></>}
        {it.au > 0 && it.marker !== 'comoving' && <><dt>{t.lightTravel}</dt><dd>{it.id === 'mk2' && '≥ '}{lightTime(it.au, lang)}{it.toAu ? ' – ' + lightTime(it.toAu, lang) : ''}</dd></>}
        <SpaceFacts body={it} />
      </dl>}
      {space && it.discoveryYear && <p><small>{t.observed}</small></p>}
      {space && it.circular && <p>
        <a href="https://www.iau.org/IAU/IAU/News/Ann2026/MPC-New-Moons-Saturn-Jupiter.aspx" target="_blank" rel="noreferrer">{t.announced} · 2026-03-26</a>
        {' · '}<a href={'https://' + (it.circular === '14' ? '' : 'www.') + 'minorplanetcenter.net/mpec/K26/K26F' + it.circular + '.html'} target="_blank" rel="noreferrer">MPEC 2026-F{it.circular}</a>
      </p>}
      {space && it.horizons && <details>
        <summary>{t.probeMethod}</summary>
        <p>{probeEpoch} TDB · {t.center} · {byId.get('sun')!.title} (500@10)<br/>
          {t.probeCode} · {it.horizons} · VECTORS 6 · RG ({t.au})</p>
        <a href={'https://ssd.jpl.nasa.gov/api/horizons.api?' + new URLSearchParams({
          format: 'text', COMMAND: String(it.horizons), CENTER: '500@10', EPHEM_TYPE: 'VECTORS',
          TIME_TYPE: 'TDB', TLIST: "'" + probeEpoch + "'", OUT_UNITS: 'AU-D', VEC_TABLE: '6',
        })} target="_blank" rel="noreferrer">{t.request} <ArrowUpRight /></a>
      </details>}
      {space && range && <>
        <button className="text-button" aria-pressed={spread} onClick={toggle}>{t.spread} · {spread ? '✓' : '+'}</button>
        {spread && <div className="range-note">
          <p>a × (1 ± e) · e = {number(it.eccentricity!, 6, lang)}</p>
          <div className="orbit-line"><i /></div>
          {distance(range[0], true, lang)} – {distance(range[1], true, lang)}
        </div>}
      </>}
      <div className="source-row">
        {(event || !it.source.includes('wikipedia.org')) && <a href={it.source} target="_blank" rel="noreferrer">{range ? t.orbitSource : t.source} <ArrowUpRight /></a>}
        {space && it.deep?.[1] ? <>
          <a href={openNGC} target="_blank" rel="noreferrer">OpenNGC <ArrowUpRight /></a>
          <a className="credit" href={it.source} target="_blank" rel="noreferrer">{t.photo} · {hubble[it.deep[1]]} <ArrowUpRight /></a>
        </> : null}
        {space && (it.deep || it.star) && <a href={'https://simbad.cds.unistra.fr/simbad/sim-id?Ident=' +
          encodeURIComponent(it.deep?.[0] ?? (it.star![0] > 0 ? 'HIP ' + it.star![0] : it.title))} target="_blank" rel="noreferrer">SIMBAD <ArrowUpRight /></a>}
        {space && it.redshift && <a href="https://arxiv.org/abs/1807.06209" target="_blank" rel="noreferrer">ΛCDM · Planck <ArrowUpRight /></a>}
        {photo && <a className="credit" href={'https://images.nasa.gov/details/' + photo[0]} target="_blank" rel="noreferrer">{t.photo} · {photo[1]} <ArrowUpRight /></a>}
      </div>
      <div className="panel-actions">
        {scene && <button className="text-button" onClick={() => explore(scene)}>{t.modelView}</button>}
        {space && hasSatellites.has(it.id) && <button className="text-button" onClick={() => system(it.id)}><Orbit />{t.openSystem}</button>}
        {event && it.endAge !== undefined && <button className="text-button" onClick={() => locate(it, true)}>{t.wholeInterval}</button>}
        <button className="primary" onClick={() => locate(it)}>{depth ? t.depthGlobe : micro ? t.inMicro : event ? t.onTimeline : t.onScale} <ArrowRight /></button>
      </div>
      <div className="panel-actions">
        <button className="text-button" onClick={compare}>{pair ? t.compareAgain : t.compare}</button>
        {pair && <button className="text-button" onClick={close}>{t.finishPair}</button>}
        <button className="text-button" onClick={() => share(link)}>{t.copy}</button>
        {pair && <button className="text-button" onClick={() => share(pair)}>{t.sharePair}</button>}
      </div>
      {event && readingConnections(it.id).map(({id,label}) => <button key={id} className="row" onClick={() => openRelated(id)}>
        {t[label]} · {eventById.get(id)?.title}</button>)}
      {connections.length > 0 && <>
        {connections.map((entry,i) => <div key={keyFor(entry)}>
          {(!i || keyFor(entry).split('/')[0]!==keyFor(connections[i-1]!).split('/')[0]) &&
            <h3>{'height' in entry ? t.depth : 'chapter' in entry ? t.micro : 'kind' in entry ? t.inSpace : t.inHistory}</h3>}
          <Result item={entry} select={locate} />
        </div>)}
      </>}
    </div>
    </div>
  </>
}
