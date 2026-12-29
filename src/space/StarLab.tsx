import { reducedMotion } from '../motion'
import { ViewActions, type Library, type StudyState } from '../library'
import { useMemo, useState, useEffect } from 'react'
import { Play, Pause } from 'lucide-react'
import { useLocale } from '../locale'
import { catalogs } from '../catalog'
import type { HistoryEvent } from '../data/history'
import type { SolarObject } from '../data/solar'
import { LY, YEAR, absoluteTime, eventTime, focusDate, intersects, number } from '../scale'
import { simplify } from '../search'
import { cosmology } from '../data/landmarks'
import { magnitude, lightAge, measurable, stellarIndex, radiusOn, separation } from './stellar'
import { StellarCanvas } from './StellarCanvas'

export function StarLab({ library,state,initial, second, event, events, today, light, jump, open, withHistory }: {
  library:Library;state?:StudyState;initial?:SolarObject; second?:SolarObject; event?:HistoryEvent; events:HistoryEvent[]; today:number; light:boolean
  jump:(age:number, human:boolean)=>void; open:(i:HistoryEvent|SolarObject)=>void; withHistory:(done:()=>void)=>void
}) {
  const {t,lang,byId,bodies}=useLocale()
  const saved=state?.key==='starRuler' || state?.key==='lightSphere'?state:undefined
  const sun=byId.get('sun')!
  const start=initial && measurable(initial) ? initial : byId.get('hip-32349')!
  const other=second && measurable(second) && second!==start ? second : byId.get(start.id==='hip-97649'?'hip-32349':'hip-97649')!
  const [aId,setA]=useState(saved?.a??start.id)
  const [bId,setB]=useState(saved?.b??other.id)
  const a=byId.get(aId)!, b=byId.get(bId)!
  const [slot,target]=useState('A')
  const [observer,observe]=useState(saved?.observer??'')
  const [query,search]=useState('')
  const [wave,waveMode]=useState(light)
  const origin=event ?? (!initial && light ? events.find(e=>e.id==='gagarin') : undefined)
  const originalRadius=origin ? Math.max(0,origin.age*YEAR/365.25) : start.au/LY
  const [radius,setRadius]=useState(saved?.radius??originalRadius)
  const [naked,toggle]=useState(saved?.naked??false)
  const [cosmic,setCosmic]=useState(saved?.cosmic??(initial?.redshift ? initial.id : ''))
  const [reach,setReach]=useState(Math.max(radius,25))
  const [playing,play]=useState(false)
  const stars=useMemo(()=>stellarIndex(bodies),[bodies])
  const landmarks=useMemo(()=>bodies.filter(b=>b.redshift && (!b.deep || b.id===initial?.id)),[bodies,initial])
  const universe=cosmic ? cosmology(byId.get(cosmic)!.redshift!) : undefined
  const populated=!!query
  const names=useMemo(()=>{
    if(!populated) return []
    const all=wave ? stars.rows : [sun,...stars.rows]
    const other=catalogs[lang==='ru'?'en':'ru']
    return all.map(body=>{
      const terms=simplify([body.title,other.byId.get(body.id)?.title,body.star?.[1],(body.star?.[0]??0)>0 && 'HIP '+body.star![0],
        body.star?.[12] && 'HD '+body.star[12],body.star?.[13] && 'HR '+body.star[13]].filter(Boolean).join('\n'))
      return {body,distance:body.au/LY,terms}
    })
  },[populated,stars,wave,lang,sun])
  const results=useMemo(()=>{
    const text=simplify(query)
    if (!text) return []
    const exact:typeof names=[],near:typeof names=[]
    for(const row of names) if(row.terms.includes(text)) {
      if(row.terms.split('\n').includes(text)) exact.push(row)
      else if(near.length<12) near.push(row)
    }
    return [...exact,...near].slice(0,12)
  },[names,query])
  const eye=observer==='A'?a:observer==='B'?b:observer==='sun'?sun:undefined
  const extent=wave ? reach*1.14 : Math.max(8,Math.max(a.au,b.au)/LY*1.18)
  const visible=useMemo(()=>stars.visible(extent*1.12,eye,!wave && naked),[stars,extent,eye,naked,wave])
  const [tablePage,page]=useState(0)
  const offset=Math.min(tablePage,Math.max(0,Math.floor((visible.length-1)/100)))*100
  const total=stars.count(radius)
  const near=stars.rows[total-1],next=stars.rows[total]
  const age=lightAge(radius)
  const day=absoluteTime(age,today)
  const estimated=origin && origin.age>0 && radius===originalRadius && (!origin.date || origin.endDate)
  const date = !estimated && age<=20000 && new Date(day).getUTCFullYear()>0 ? new Date(day).toISOString().slice(0,10) : ''
  const ly=(value:number)=>number(value,value>=1?2:6,lang)+' '+t.ly
  const when=estimated ? eventTime(origin,lang) : focusDate(age,Math.max(1,age*.01),today,lang,true)
  const then=useMemo(()=>{
    if (!wave || playing) return []
    const width=Math.max(1,age*.015)
    return events.filter(e=>intersects(e,-age-width,-age+width))
      .sort((a,b)=>a.rank-b.rank || Math.abs(a.age-age)-Math.abs(b.age-age)).slice(0,6)
  },[wave,playing,events,age])
  function adjust(value:number) {
    play(false)
    setRadius(value)
    if (value>reach || value<reach/6) setReach(Math.max(value,25))
  }
  function choose(body:SolarObject) {
    if (wave && body===sun) return
    observe('')
    search('')
    if (wave) {
      setA(body.id)
      adjust(body.au/LY)
    } else if (slot==='A') {
      if (body===b) setB(a.id)
      setA(body.id)
      target('B')
    } else {
      if (body===a) setA(b.id)
      setB(body.id)
      target('A')
    }
  }
  useEffect(()=>{
    if (!playing) return
    const timer=setInterval(()=>setRadius(r=>Math.min(reach,r+reach/180)),reducedMotion()?200:55)
    return ()=>clearInterval(timer)
  },[playing,reach])
  useEffect(()=>{ if (radius>=reach) play(false) },[radius,reach])
  function changeMode(value:boolean) {
    play(false)
    observe('')
    if (value) {
      const star=a===sun?b:a
      setA(star.id)
      adjust(star.au/LY)
    } else if (a===b) setB(a===start?other.id:start.id)
    waveMode(value)
  }
  return <div className="pad study stars-study">
    <h2>{wave?t.lightSphere:t.starRuler}</h2>
    <div className="quick">
      <button aria-pressed={!wave} onClick={()=>changeMode(false)}>{t.starRuler}</button>
      <button aria-pressed={wave} onClick={()=>{if (!wave) withHistory(()=>changeMode(true))}}>{t.lightSphere}</button>
    </div>
    {wave && <div className="cosmic"><label>ΛCDM · {t.redshift} <select value={cosmic} onChange={e=>setCosmic(e.target.value)}>
      <option value="">—</option>
      {landmarks.map(b=><option key={b.id} value={b.id}>{b.title} · z={b.redshift}</option>)}
    </select></label>
    {universe && <p>{t.flight} ≈ {number(universe.lookback/1e9,3,lang)} {lang==='ru'?'млрд лет':'Gyr'} · {t.emitted} ≈ {number(universe.age/1e9,3,lang)} {lang==='ru'?'млрд лет':'Gyr'} · {ly(byId.get(cosmic)!.au/LY)}
      <button className="text-button" onClick={()=>open(byId.get(cosmic)!)}>{t.detail}</button></p>}</div>}
    {!wave ? <div className="star-pair">
      {[a,b].map((body,i)=><button key={i} aria-pressed={slot===(i?'B':'A')} onClick={()=>target(i?'B':'A')}>
        <b>{i?'B':'A'} · {body.title}</b><small>{ly(body.au/LY)}</small>
      </button>)}
      <div><small>{t.starChord}</small><strong>≈ {ly(separation(a,b))}</strong></div>
    </div> : <div className="wave-readout">
      <div><small>{t.waveRadius}</small><strong>≈ {ly(radius)}</strong></div>
      <div><small>{t.waveEmission}</small><b>{when}</b></div>
      <div><small>{t.waveNow}</small><b>{total.toLocaleString(lang)} {lang==='ru' ? ({one:'звезда каталога',few:'звезды каталога'} as Record<string,string>)[new Intl.PluralRules(lang).select(total)]??t.waveStars : total===1?'catalogue star':t.waveStars}</b></div>
    </div>}
    <div className="stellar-search">
      <input value={query} aria-label={t.starSearch} placeholder={t.starSearch} onChange={e=>search(e.target.value)}
        onKeyDown={e=>{ if (e.key==='Enter' && results.length) choose(results[0]!.body) }}/>
      {query && <div>
        {results.map(s=><button key={s.body.id} onClick={()=>choose(s.body)}>{s.body.title} · {ly(s.distance)}</button>)}
        {!results.length && <small>{t.noResults}</small>}
      </div>}
    </div>
    <StellarCanvas stars={visible} a={wave && radius!==a.au/LY ? near ?? sun : a} b={wave ? sun : b} extent={extent}
      observer={eye} radius={wave?radius:undefined} pick={choose}/>
    {wave ? <>
      <div className="study-tools wave-controls">
        <button aria-label={playing?t.pauseEvents:t.playEvents} onClick={()=>{
          if (!playing && radius>=reach) setRadius(0)
          play(!playing)
        }}>{playing?<Pause/>:<Play/>}</button>
        <input type="range" min="0" max={reach} step="any" value={radius} aria-label={t.waveScale} aria-valuetext={when+' · '+ly(radius)}
          onChange={e=>{play(false);setRadius(+e.target.value)}}/>
        <input type="date" min="0001-01-01" max={new Date(today).toISOString().slice(0,10)} value={date}
          aria-label={t.waveLaunch} onChange={e=>{if (e.target.validity.valid && e.target.value) adjust(radiusOn(e.target.valueAsNumber,today))}}/>
      </div>
      <div className="quick">
        {origin && <button onClick={()=>adjust(originalRadius)}>{origin.title} · {eventTime(origin,lang)}</button>}
        <button onClick={()=>adjust(a.au/LY)}>{a.title} · {ly(a.au/LY)}</button>
        {[25,100,1000,3300].map(n=><button key={n} onClick={()=>{play(false);setReach(n);setRadius(Math.min(radius,n))}} aria-pressed={reach===n}>0–{ly(n)}</button>)}
      </div>
      {estimated && <small>{t.waveEstimate}</small>}
      <div className="wave-near">
        {near && <button onClick={()=>choose(near)}>{t.waveLess} · {near.title} · {ly(near.au/LY)}</button>}
        {next ? <button onClick={()=>choose(next)}>{t.waveMore} · {next.title} · {ly(next.au/LY)}</button> : <small>{t.waveAll}</small>}
      </div>
      <small>{t.waveSim}</small>
      <h3>{t.waveEarth} · {when}</h3>
      <small>{t.wavePeriod} ± {number(Math.max(1,age*.015),1,lang)} {lang==='ru'?'г.':'yr'}</small>
      <div className="quick">
        <button onClick={()=>jump(age,false)}>{t.onTimeline} · {t.history}</button>
        {age<=25.2e6 && <button onClick={()=>jump(age,true)}>{t.onTimeline} · {t.humanity}</button>}
      </div>
      {then.map(e=><button className="row" key={e.id} onClick={()=>open(e)}>{e.title}<small>{eventTime(e,lang)}</small></button>)}
      {!then.length && !playing && <small>{t.noResults}</small>}
    </> : <>
      <div className="study-tools" role="group" aria-label={t.starFrame}>
        <small>{t.starFrame}</small>
        {['','A','B',...(a===sun || b===sun ? [] : ['sun'])].map(k=><button key={k} aria-pressed={observer===k} onClick={()=>observe(k)}>
          {k==='A'?a.title:k==='B'?b.title:k==='sun'?sun.title:t.starExternal}
        </button>)}
      </div>
      <small>{t.starSelect}</small>
      <div className="study-tools">{[a,b].map(body=><button key={body.id} onClick={()=>open(body)}>{body.title} ↗</button>)}</div>
    </>}
    {!wave && <label><input type="checkbox" checked={naked} onChange={()=>toggle(!naked)}/>{t.naked}</label>}
    {eye && eye!==sun && <p>{t.sunBrightness} ≈ {number(magnitude(sun,eye.au/LY),2,lang)} · {t.skyApprox}</p>}
    <details><summary>{t.dataTable} · {visible.length}</summary>
      <table><thead><tr><th>{t.star}</th><th>{t.ly}</th><th>m</th></tr></thead>
      <tbody>{visible.slice(offset,offset+100).map(s=><tr key={s.body.id}><th>{s.body.title}</th><td>{number(s.distance,3,lang)}</td><td>{number(s.mag,2,lang)}</td></tr>)}</tbody></table>
      <div className="quick"><button disabled={!offset} onClick={()=>page(offset/100-1)}>{t.previousResult}</button>
        {visible.length?offset+1:0}–{Math.min(offset+100,visible.length)}
        <button disabled={offset+100>=visible.length} onClick={()=>page(offset/100+1)}>{t.nextResult}</button></div>
    </details>
    <ViewActions library={library} view={{section:'distances',focus:1,span:2.08,km:false,filters:Object.keys(catalogs[lang].kinds),
      study:{key:wave?'lightSphere':'starRuler',a:aId,b:bId,radius,observer,naked,cosmic}}}/>
    <small>{t.starModel} {t.starScopeNote}</small>
  </div>
}
