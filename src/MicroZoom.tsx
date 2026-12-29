import { ViewActions, type Library, type StudyState } from './library'
import { memo, useEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { clamp } from './scale'
import { useLocale } from './locale'
import type { Language } from './language'

// Field widths in nm. The molecular and atomic examples are separate reference
// objects. Their dimensions are not inferred from the artwork.
export const optics = [
  {id:'cell',field:44000, size:15000, color:'#54e4c4', fact:'microDiameter'},
  {id:'nucleus',field:14200,size:5000,color:'#91bbff'},
  {id:'chromosome',field:4200,size:700,color:'#cd91ff',fact:'microChromatid',source:'https://opengenetics.pressbooks.tru.ca/chapter/cytogenetic-map/'},
  {id:'nucleosome',field:32,size:11,color:'#ffb473',fact:'microHistone',source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3899872/'},
  {id:'dna',field:7.6,size:2,color:'#76e6fa'},
  {id:'water',field:.68,size:.09584,color:'#ff9984',fact:'microWater',source:'https://www.cmu.edu/biolphys/smsl/teaching/IntroBiolPhys/graphics/graphics%20ch%201-2.pdf#page=16'},
  {id:'atom',field:.31,size:.106,color:'#7babff'},
  {id:'atomic-nucleus',field:.000018,size:.000006,color:'#ffba78',fact:'microNucleus'},
  {id:'proton',field:.0000048,size:.00000168,color:'#ff809c'},
] as const
const steps=optics.map(s=>Math.log10(optics[0].field/s.field))
const end=steps.at(-1)!
export function fieldAt(zoom:number) { return optics[0].field/10**zoom }
export function physicalLength(nm:number,lang:Language) {
  const [unit,scale]=nm>=1000?[lang==='ru'?'мкм':'µm',1000]:nm>=1?[lang==='ru'?'нм':'nm',1]:
    nm>=.001?[lang==='ru'?'пм':'pm',.001]:[lang==='ru'?'фм':'fm',.000001]
  return (nm/Number(scale)).toLocaleString(lang,{maximumSignificantDigits:3})+' '+unit
}

function seq(count:number) { return Array.from({length:count},(_,i)=>i) }

export function OpticalGradients(){
  return <defs>
    {optics.slice(0,2).map(s=><radialGradient id={'shell-'+s.id} key={s.id}>
      <stop stopColor={s.color} stopOpacity=".06"/><stop offset=".94" stopColor={s.color} stopOpacity=".34"/>
      <stop offset="1" stopColor={s.color} stopOpacity=".9"/>
    </radialGradient>)}
    {Object.entries({peach:'#ffbd6d',blue:'#73b9ff',coral:'#ff7258',lavender:'#b298ff',mint:'#56deaa'}).map(([key,color])=>
      <radialGradient key={key} id={key} cx=".35" cy=".29" r=".74">
        <stop stopColor="#fff"/><stop offset=".45" stopColor={color}/><stop offset="1" stopColor="#19253b"/>
      </radialGradient>)}
    {['electron','charge'].map((key,i)=><radialGradient key={key} id={key+'-cloud'}>
      <stop stopColor="white" stopOpacity=".9"/><stop offset=".25" stopColor={i?'#ff697d':'#659aff'} stopOpacity=".7"/>
      <stop offset="1" stopColor={i?'#ff7450':'#347cef'} stopOpacity=".02"/>
    </radialGradient>)}
  </defs>
}

// Each glyph is drawn around the optical axis. 100 units equals the indicated
// diameter (chromatid width or O–H bond length for those two examples).
export const Structure=memo(function Structure({id}:{id:string}) {
  if (id==='cell' || id==='nucleus') return <>
    <circle r="50" fill={'url(#shell-'+id+')'} stroke="currentColor" strokeWidth="1.2"/>
    <circle r="47" fill="none" stroke="currentColor" strokeWidth=".25" strokeDasharray=".5 .7"/>
    {seq(88).map(i=><circle key={i} cx={Math.cos(i*2.4)*(22+i%23)} cy={Math.sin(i*2.4)*(22+i%23)}
      r={.25+i%4*.16} fill="currentColor" opacity={.35+i%3*.22}/>)}
    {id==='cell' ? seq(10).map(i=><g key={i} transform={'rotate('+i*36+') translate('+(27+6*(i%3))+' 0) rotate('+i*22+')'}>
      <ellipse rx="2.8" ry="5.8" stroke="#ffd199" fill="#ec885b66" strokeWidth=".6"/>
      <path d="M1 -4 Q-4 -2 1 -1 T1 2 L-1 4" stroke="#ffcb80" strokeWidth=".55" fill="none"/>
    </g>) : seq(27).map(i=><path key={i} transform={'rotate('+i*13+')'} d="M12 5 Q28 15 37 2 T14 -3"
      stroke={i%2?'#9ba6ff':'#8de6ed'} strokeWidth=".8" opacity=".58" fill="none"/>)}
  </>
  if (id==='chromosome') return <>
    {[-1,1].map(side=><g key={side} transform={'rotate('+side*17+')'}>
      <rect x="-50" y="-330" width="100" height="660" rx="50" fill="#644799" stroke="currentColor" strokeWidth="2"/>
      {seq(63).map(i=><path key={i} d={'M-43 '+(i*9-279)+' q41 '+(i%4*10-15)+' 86 0'} stroke="currentColor"
        fill="none" opacity={.22+i%4*.14} strokeWidth={3+i%3}/>)}
    </g>)}
    {seq(240).map(i=><circle key={i} cx={Math.cos(i*2.39)*Math.sqrt(i)*3} cy={Math.sin(i*2.39)*Math.sqrt(i)*3}
      r=".78" fill={i%2?'#ffc588':'#977cde'} opacity=".8"/>)}
  </>
  if (id==='nucleosome') return <>
    {seq(8).map(i=><circle key={i} cx={Math.sin(i*.785)*26} cy={Math.cos(i*.785)*26} r="18" fill={i%2?'url(#peach)':'url(#lavender)'}/>)}
    {[-14,14].map(angle=><ellipse key={angle} transform={'rotate('+angle+')'} rx="48" ry="23" stroke="#71e2ef" fill="none" strokeWidth="4"/>)}
  </>
  if (id==='dna') return <>
    {seq(41).map(i=>{
      const y=(i-20)*17,x=Math.cos(y*Math.PI/85)*45
      return <g key={i}>
        <line x1={-x} x2={x} y1={y} y2={y} stroke={i%2?'#8fbaf4':'#e5c27c'} strokeWidth="6"/>
        {[-1,1].map(sign=><circle key={sign} cx={sign*x} cy={y} r="6" fill={sign===1?'#8bf7ed':'#ba99ff'}/>)}
      </g>
    })}
    {[-1,1].map(sign=><polyline key={sign} fill="none" stroke={sign===1?'#7ce4ea':'#b09df4'} strokeWidth="7" strokeLinecap="round"
      points={seq(201).map(i=>sign*Math.cos((i-100)*Math.PI/25)*45+','+(i-100)*3.4).join(' ')}/>)}
  </>
  if (id==='water') return <>
    {[-1,1].map(sign=><g key={sign} transform={'rotate('+sign*52.225+')'}>
      <path d="M0 0 V100" stroke="#7ab5e0" strokeWidth="11"/>
      <circle cy="100" r="31" fill="url(#blue)"/>
    </g>)}
    <circle r="55" fill="url(#coral)"/>
  </>
  if (id==='atom') return <>
    <circle r="135" fill="url(#electron-cloud)"/>
    <circle r="50" stroke="currentColor" fill="none" strokeWidth=".6" strokeDasharray="1 3"/>
    {seq(420).map(i=><circle key={i} cx={Math.cos(i*12)*((i*37)%95)} cy={Math.sin(i*12)*((i*37)%95)}
      r=".4" fill="#b9ebff" opacity=".62"/>)}
  </>
  if (id==='atomic-nucleus') return <>
    {seq(15).map(i=><circle key={i} cx={Math.cos(i*2.4)*(i<10?34:20)} cy={Math.sin(i*2.4)*(i<10?34:20)}
      r="14" fill={i%2?'url(#coral)':'url(#blue)'}/>)}
  </>
  return <circle r="50" fill="url(#charge-cloud)" stroke="currentColor" strokeWidth=".7" strokeDasharray="2 2"/>
})

export function scaleBar(field:number) {
  const power=10**Math.floor(Math.log10(field/4))
  return ([5,2,1].find(n=>n*power<=field/4*(1+1e-12))??.5)*power
}

export function MicroZoom({id,visit,library,state}:{id:string; library:Library; state?:StudyState; visit:(id:string)=>void}) {
  const {t,lang,microById}=useLocale()
  const [zoom,set]=useState(state?.key==='microZoom'?state.zoom:steps[Math.max(0,optics.findIndex(s=>s.id===id))]!)
  const [symbolic,showSymbolic]=useState(state?.key==='microZoom'?state.symbolic:id==='quarks')
  const surface=useRef<SVGSVGElement>(null)
  const pointers=useRef(new Map<number,{x:number;y:number}>())
  const field=fieldAt(zoom)
  const index=steps.reduce((best,n,i)=>Math.abs(n-zoom)<Math.abs(steps[best]!-zoom)?i:best,0)
  const current=optics[index]!
  const previous=optics[index-1]
  const topic=microById.get(symbolic?'quarks':current.id)!
  const gap=field<.055 && field>.00012
  const side=previous ? 96*field/previous.field : 0
  const bar=scaleBar(field)
  function move(delta:number) {
    showSymbolic(false)
    set(z=>clamp(z+delta,0,end))
  }
  useEffect(()=>{
    const svg=surface.current!
    function wheel(event:WheelEvent) { event.preventDefault();move(-clamp(event.deltaY,-150,150)/650) }
    svg.addEventListener('wheel',wheel,{passive:false})
    return ()=>svg.removeEventListener('wheel',wheel)
  },[])
  return <div className="pad study optics">
    <h2>{t.microZoom}</h2>
    <div className="optical-stage">
      <svg ref={surface} viewBox="-320 -170 640 340" role="img" aria-label={topic.title+' · '+(symbolic?t.microSchematic:physicalLength(field,lang))}
        onPointerDown={e=>{ e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY}) }}
        onLostPointerCapture={e=>pointers.current.delete(e.pointerId)}
        onPointerMove={e=>{
          const before=pointers.current.get(e.pointerId)
          if (!before) return
          const other=[...pointers.current.values()].find(p=>p!==before)
          const next={x:e.clientX,y:e.clientY}
          const distance=(p:typeof next)=>Math.max(1,Math.hypot(p.x-other!.x,p.y-other!.y))
          move(other ? Math.log10(distance(next)/distance(before)) : (before.y-next.y)/115)
          pointers.current.set(e.pointerId,next)
        }}>
        <OpticalGradients/>
        {symbolic ? <g>
          <path d="M0 -87 L-85 58 H85 Z" fill="none" stroke="#65e5c2" strokeWidth="7" strokeDasharray="1 6"/>
          {['u','d','u'].map((letter,i)=><g key={i} transform={'translate('+[0,-85,85][i]+' '+(i?58:-87)+')'}>
            <circle r="36" fill={'url(#'+['blue','coral','mint'][i]+')'}/>
            <text textAnchor="middle" y="9" fontSize="30" fill="#112031">{letter}</text>
          </g>)}
        </g> : <>
          {optics.map((o,i)=>{
            const size=o.size/field*640
            if (size<.22 || size>2600) return null
            const progress=zoom<steps[i]! ? (steps[i]!-zoom)/(steps[i]!-steps[i-1]!) :
              i===steps.length-1 ? 0 : (zoom-steps[i]!)/(steps[i+1]!-steps[i]!)
            const base=o.id==='nucleus' && zoom<steps[i]! || o.id==='proton' && index===i-1 ? .85 : 0
            const opacity=Math.max(base,clamp((1-progress)*1.45,0,1))
            if (!opacity) return null
            return <g key={o.id} transform={'scale('+size/100+')'} color={o.color}
              opacity={Math.min(opacity,size/12,(2600-size)/1100)}><Structure id={o.id}/></g>
          })}
          <circle r="14" stroke="#ffffff70" fill="none" strokeDasharray="2 5"/>
          {gap && <g>
            {[-1,0,1].map(n=><circle key={n} r={32*10**(zoom%1+n)} fill="none" stroke="#91c5ff57" strokeDasharray="2 4"/>)}
            <path d="M-67 0h46M21 0h46M0 -67v46M0 21v46" stroke="#aaddff80"/>
            <text textAnchor="middle" y="115" fontSize="18" fill="#a3d8fc">{t.microToNucleus} ×{Math.round(field/optics[7].field).toLocaleString(lang)}</text>
          </g>}
        </>}
      </svg>
      {!symbolic && <>
        <strong className="optic-power">×{(10**zoom).toLocaleString(lang,{maximumSignificantDigits:3})}</strong>
        <span className="optic-ruler" aria-label={t.referenceScale} style={{width:100*bar/field+'%'}}>{physicalLength(bar,lang)}</span>
        {previous && <button className="optic-overview" aria-label={t.microPrevious+' · '+microById.get(previous.id)!.title}
          onClick={()=>set(steps[index-1]!)}>
          <img alt="" src={microById.get(previous.id)!.image}/>
          <i style={{width:Math.max(2,side)+'%'}}/>
        </button>}
      </>}
    </div>
    {!symbolic && <div className="study-tools">
      <button aria-label={t.zoomOut} disabled={!zoom} onClick={()=>move(-.25)}><Minus/></button>
      <input type="range" min="0" max={end} step="any" value={zoom} aria-label={t.relativeZoom} aria-valuetext={physicalLength(field,lang)}
        onChange={e=>set(+e.target.value)}/>
      <button aria-label={t.zoomIn} disabled={zoom===end} onClick={()=>move(.25)}><Plus/></button>
      <strong>{t.microWidth} · {physicalLength(field,lang)}</strong>
    </div>}
    <div className="quick">
      {optics.map((s,i)=><button key={s.id} aria-pressed={!symbolic && i===index} onClick={()=>{set(steps[i]!);showSymbolic(false)}}>
        {microById.get(s.id)!.title}</button>)}
      <button aria-pressed={symbolic} onClick={()=>{set(end);showSymbolic(!symbolic)}}>{symbolic?t.microBackScale:t.microQuarks}</button>
    </div>
    <strong>{topic.title} · {symbolic?t.microSchematic:'fact' in current?t[current.fact]:topic.fact}</strong>
    {gap && <p>{t.microGap}</p>}
    <p>{topic.lead}</p>
    <div className="study-tools">
      <button onClick={()=>visit(topic.id)}>{t.goTopic} ↗</button>
      <a target="_blank" rel="noreferrer" href={!symbolic && 'source' in current?current.source:topic.source}>{t.source} ↗</a>
    </div>
    {!symbolic && <p>{lang==='ru'?'Если протон имеет диаметр 1 см, ширина поля':'With a 1 cm proton, field width'} ≈ {(field/.00000168*.01).toLocaleString(lang,{maximumSignificantDigits:3})} {t.metresUnit}</p>}
    <ViewActions library={library} view={{section:'micro',target:'micro/'+topic.id,study:{key:'microZoom',zoom,symbolic}}}/>
    <details><summary>{t.dataTable}</summary><table><caption>{t.microWidth}</caption><tbody>
      {optics.map(o=><tr key={o.id}><th>{microById.get(o.id)?.title}</th><td>{physicalLength(o.field,lang)}</td></tr>)}
    </tbody></table></details>
    <small>{t.microZoomHint}</small>
  </div>
}
