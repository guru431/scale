import { humanTopic, humanTopics } from './topics'
import { contains,presets } from './map/bounds'
import { ViewActions, type Library, type StudyState } from './library'
import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { conflicts, countries, eventYear, reignEnd, reignStart, within, type Span } from './data/reigns'
import type { HistoryEvent } from './data/history'
import { clamp, eventTime,yearView } from './scale'
import { colorVar } from './Controls'
import { useLocale } from './locale'
import { simplify } from './search'
import { wikiURL } from './data/spaceWiki'

export function Parallel({ library,state,events, initial, selected, visit, openYear }: {
  library:Library; state?:StudyState; events:HistoryEvent[]; initial?:number; selected?:HistoryEvent; visit:(e:HistoryEvent)=>void; openYear:(year:number)=>void
}) {
  const {lang,t} = useLocale()
  const restored=state?.key==='parallel'?state:undefined
  const [mode,show]=useState(restored?.mode??'reigns')
  const [year, setYear] = useState(restored?.year??initial ?? 1709)
  const max=new Date(library.today).getUTCFullYear()
  const [chosen,choose]=useState<string[]>(['astronomy','fineArts','wars'])
  const [loupe,lift]=useState(false)
  const [lane,setLane]=useState('')
  const monarchs=mode==='reigns'
  const start=monarchs?reignStart:-3999, end=monarchs?reignEnd:max
  const showYear=(n:number)=>n>0?String(n):String(1-n)+' '+(lang==='ru'?'до н. э.':'BCE')
  const [draft, setDraft] = useState(String(year<=0?year-1:year))
  const [enabled, select] = useState(restored?countries.filter(c=>restored.countries.includes(c.en)):countries)
  const [period, setPeriod] = useState<Span>()
  const [width, setWidth] = useState(60)
  const [query, search] = useState('')
  const [page, setPage] = useState(0)
  const left = clamp(year-Math.floor(width/2),start,end-width+1)
  const right = left+width-1
  const label = (s: Span) => s[lang==='ru'?2:3]
  const caption = (s:Span) => label(s)+' · '+s[0]+(s[0]===s[1]?'':'–'+s[1])
  const pct = (y:number) => (y-left)/width*100+'%'
  function go(y:number, span?:Span) {
    const next = clamp(y,start,end)
    setYear(next)
    setDraft(String(next<=0?next-1:next))
    setPeriod(span)
    setPage(0)
    search('')
  }
  const years = useMemo(() => {
    const index = new Map<number,HistoryEvent[]>()
    for (const e of events) {
      const y = e.era==='BCE' && e.year ? 1-e.year : eventYear(e)
      if (y===undefined) continue
      if (!index.has(y)) index.set(y,[])
      index.get(y)!.push(e)
    }
    return index
  },[events])
  const normalized=useMemo(()=>new Map<HistoryEvent,string>(),[events])
  function matches(e:HistoryEvent,key:string) {
    if(mode==='themes') return humanTopic(e)===key
    const box=presets.find(b=>b.label===key)
    return !!box && e.lat!=null && contains(box,e.lat,e.lon!)
  }
  const list = useMemo(() => {
    const term = simplify(query)
    const result:HistoryEvent[] = []
    for (let y=period?.[0] ?? year; y<=(period?.[1] ?? year); y++) {
      for (const e of years.get(y) ?? []) {
        if(lane && !matches(e,lane)) continue
        if(term && !normalized.has(e)) normalized.set(e,simplify(e.wiki.join(' ')+' '+e.title))
        if(!term || normalized.get(e)?.includes(term)) result.push(e)
      }
    }
    return period ? result : result.sort((a,b)=>a.rank-b.rank || b.age-a.age)
  },[years,year,period,query,lane,mode])
  function tracks(spans:Span[], name:string) {
    const ends:number[] = []
    const bars = spans.filter(([a,b])=>b>=left && a<=right).map(s=>{
      const [a,b] = s
      // Share a boundary year visually while retaining both rulers in the caption.
      const start=a+(a!==b && spans.some(other=>other[1]===a) ? .5 : 0)
      const end=b+(a!==b && spans.some(other=>other[0]===b) ? .5 : 1)
      let row = ends.findIndex(finish=>finish<=start)
      if (row<0) row=ends.length
      ends[row]=end
      const shown = Math.min(right+1,end)-Math.max(start,left)
      return <button key={caption(s)} title={caption(s)} aria-label={caption(s)} aria-pressed={s===period}
        data-current={within(s,year)} style={{left:pct(Math.max(left,start)),width:shown/width*100+'%',top:row*25}}
        onClick={()=>go(within(s,year)?year:Math.round((a+b)/2),s)}>{label(s)}</button>
    })
    return <div className="reign-track" role="group" aria-label={name} style={{height:Math.max(1,ends.length)*25}}>{bars}</div>
  }
  const periodYears = Array.from({length:width},(_,i)=>left+i)
  const peak = Math.max(1,...periodYears.map(n=>years.get(n)?.length ?? 0))
  const date=yearView(year>0?year:1-year,year<=0,library.today)
  const wars = conflicts.filter(s=>within(s,year))
  const highlights = (years.get(year)??[]).slice().sort((a,b)=>a.rank-b.rank)
  const focus = selected && eventYear(selected)===year ? selected : year===1709 ? highlights.find(e=>e.id==='poltava') : undefined
  const featured = (focus ? [focus,...highlights.filter(e=>e!==focus)] : highlights).slice(0,3)
  const change = enabled.some(c=>[c.regimes,c.rulers].some(rows=>rows.filter(s=>within(s,year)).length>1))
  return <div className="pad study parallel">
    <h2>{t.parallel}</h2>
    <div className="quick">
      {([['reigns',1709,'1613–1917'],['themes',-399,lang==='ru'?'Античность':'Antiquity'],
        ['themes',1200,lang==='ru'?'Средние века':'Middle Ages'],['themes',1950,lang==='ru'?'XX век':'20th century']] as const).map(([m,n,label])=>
        <button key={n} onClick={()=>{show(m);setYear(n);setDraft(String(n<=0?n-1:n));setLane('');setPeriod(undefined);setWidth(m==='reigns'?60:100)}}>{label}</button>)}
      {(['themes','regions'] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{show(m);setLane('');setPeriod(undefined)}}>{t[m]}</button>)}
    </div>
    {mode==='themes' && <details><summary>{t.themes}</summary><div className="quick">
      {humanTopics.map(k=><button key={k} aria-pressed={chosen.includes(k)} onClick={()=>{
        choose(chosen.includes(k)?chosen.filter(v=>v!==k):[...chosen,k]);setLane('')
      }}>{t[k]}</button>)}
    </div></details>}
    {monarchs && <div className="quick" role="group" aria-label={t.parallelChoose}>
      {countries.map(c=><button key={c.en} aria-pressed={enabled.includes(c)} disabled={enabled.length===1 && enabled.includes(c)}
        onClick={()=>{ select(enabled.includes(c) ? enabled.filter(a=>a!==c) : [...enabled,c]); go(year) }}>{c[lang]}</button>)}
    </div>}
    <div className="study-tools">
      <button disabled={year<=start} aria-label={t.stepYearBack} onClick={()=>go(year-1)}><ArrowLeft/></button>
      <input type="number" aria-label={t.yearInput} min={start<=0?start-1:start} max={end} value={draft}
        onBlur={()=>setDraft(String(year<=0?year-1:year))} onChange={e=>{
          const text = e.target.value, n = Number(text)
          if (Number.isInteger(n) && n!==0 && n>=(start<=0?start-1:start) && n<=end) go(n<0?n+1:n)
          else setDraft(text)
        }}/>
      <button disabled={year>=end} aria-label={t.stepYearForward} onClick={()=>go(year+1)}><ArrowRight/></button>
      <select aria-label={t.parallelRange} value={width} onChange={e=>setWidth(+e.target.value)}>
        {[20,60,100,150,305].map(n=><option value={n} key={n}>{n===305 && monarchs?'1613–1917':n+(lang==='ru'?' лет':' years')}</option>)}
      </select>
      <button onClick={()=>openYear(year)}>{t.atlasYear} <ArrowUpRight/></button>
    </div>
    {monarchs && !initial && year===1709 && <small>{t.sample1709}</small>}
    <input type="range" min={start} max={end} value={year} aria-valuetext={showYear(year)} onPointerDown={()=>lift(true)} onLostPointerCapture={()=>lift(false)} onPointerUp={()=>lift(false)} aria-label={t.parallel} onChange={e=>go(+e.target.value)}/>
    {loupe && <output className="loupe">{showYear(year)} · {highlights.length}</output>}
    <div className="reign-chart">
      <div className="reign-ticks"><span>{showYear(left)}</span><b>{showYear(year)}</b><span>{showYear(right)}</span></div>
      <i className="reign-cursor" style={{left:pct(year+.5)}}/>
      {monarchs ? <>{countries.filter(c=>enabled.includes(c)).map(c=><div key={c.en} className="reign-lane" style={colorVar(c.color)}>
        <div className="reign-caption"><b>{c[lang]}</b>
          <a target="_blank" rel="noreferrer" href={c.stateSource??c.source}>{c.regimes.filter(s=>within(s,year)).map(label).join(' / ')} ↗</a>
          <a target="_blank" rel="noreferrer" href={c.source}>{c.rulers.filter(s=>within(s,year)).map(caption).join(' / ') || t.monarchs} ↗</a>
        </div>
        {tracks(c.regimes,t.statesLane)}{tracks(c.rulers,t.monarchs)}
      </div>)}
      <div className="reign-lane" style={colorVar('#ff9687')}>
        <div className="reign-caption"><b>{t.warsLane}</b>
          {wars.map(s=><a target="_blank" rel="noreferrer" key={s[3]} href={wikiURL(s[lang==='ru'?2:3],lang)}>
            {caption(s)} · {t.conflictStep} {year-s[0]+1} ↗</a>)}
        </div>
        {tracks(conflicts,t.warsLane)}
      </div>
      </> : (mode==='themes'?chosen:presets.map(b=>b.label)).map(key=>{
        const values=periodYears.map(n=>(years.get(n)??[]).filter(e=>matches(e,key)).length)
        const max=Math.max(1,...values)
        return <button key={key} className="sync-lane" aria-pressed={lane===key} onClick={()=>{setLane(lane===key?'':key);setPage(0)}}>
          {t[key as keyof typeof t]} · {values[year-left]}
          <span>{values.map((n,i)=><i key={i} style={{height:100*n/max+'%'}} title={showYear(left+i)+' · '+n}/>)}</span>
        </button>
      })}
      <div className="event-bars" role="slider" tabIndex={0} aria-label={t.reignTimeline} aria-valuetext={showYear(year)+' · '+highlights.length}
        aria-valuemin={left} aria-valuemax={right} aria-valuenow={year}
        onClick={e=>{
          const box=e.currentTarget.getBoundingClientRect()
          go(left+clamp(Math.floor(width*(e.clientX-box.left)/box.width),0,width-1))
        }} onKeyDown={e=>{
        const n=({Home:left,End:right,ArrowLeft:year-1,ArrowRight:year+1} as Record<string,number>)[e.key]
        if(n===undefined) return
        e.preventDefault()
        go(n)
      }}>
        {periodYears.map(n=><i key={n} data-current={n===year} aria-hidden="true"
          title={showYear(n)+' · '+(years.get(n)?.length??0)}
          style={{height:Math.max(10,(years.get(n)?.length??0)/peak*100)+'%'}}/>)}
      </div>
    </div>
    <div className="quick">
      {featured.map(e=><button key={e.id} onClick={()=>visit(e)}>{e.title} ↗</button>)}
    </div>
    {monarchs && change && <p>{t.reignHandovers}</p>}
    {monarchs && <small>{t.parallelHint} {t.parallelCaption}</small>}
    <ViewActions library={library} view={{section:'humanity',...date,filters:[...humanTopics],study:{key:'parallel',mode,year,countries:enabled.map(c=>c.en)}}}/>
    <h3>{period ? t.during+' · '+caption(period) : t.sameYear+' · '+showYear(year)} · {list.length}</h3>
    <div className="study-tools">
      {period && <button onClick={()=>go(year)}>{t.atIndicatedYear} · {year}</button>}
      <input aria-label={t.findInList} placeholder={t.findInList} value={query} onChange={e=>{search(e.target.value); setPage(0)}}/>
    </div>
    <small>{t.parallelScope} {t.worldwideEvents}</small>
    {list.slice(0,(page+1)*20).map(e=><div className="parallel-entry" key={e.id}>
      <button onClick={()=>go(e.era==='BCE'?1-e.year!:eventYear(e)!)}>{eventTime(e,lang)}</button>
      <button onClick={()=>visit(e)}>{e.title} ↗</button>
    </div>)}
    {!list.length && <p>{t.noResults}</p>}
    {list.length>(page+1)*20 && <button className="text-button" onClick={()=>setPage(page+1)}>{t.more}</button>}
  </div>
}
