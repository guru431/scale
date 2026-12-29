import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { conflicts, countries, eventYear, reignEnd, reignStart, within, type Span } from './data/reigns'
import type { HistoryEvent } from './data/history'
import { clamp, eventTime } from './scale'
import { colorVar } from './Controls'
import { useLocale } from './locale'
import { simplify } from './search'
import { wikiURL } from './data/spaceWiki'

export function Parallel({ events, initial, selected, visit, openYear }: {
  events:HistoryEvent[]; initial?:number; selected?:HistoryEvent; visit:(e:HistoryEvent)=>void; openYear:(year:number)=>void
}) {
  const {lang,t} = useLocale()
  const [year, setYear] = useState(initial ?? 1709)
  const [draft, setDraft] = useState(String(year))
  const [enabled, select] = useState(countries)
  const [period, setPeriod] = useState<Span>()
  const [width, setWidth] = useState(60)
  const [query, search] = useState('')
  const [page, setPage] = useState(0)
  const left = clamp(year-Math.floor(width/2),reignStart,reignEnd-width+1)
  const right = left+width-1
  const label = (s: Span) => s[lang==='ru'?2:3]
  const caption = (s:Span) => label(s)+' · '+s[0]+(s[0]===s[1]?'':'–'+s[1])
  const pct = (y:number) => (y-left)/width*100+'%'
  function go(y:number, span?:Span) {
    const next = clamp(y,reignStart,reignEnd)
    setYear(next)
    setDraft(String(next))
    setPeriod(span)
    setPage(0)
    search('')
  }
  const years = useMemo(() => {
    const index = new Map<number,HistoryEvent[]>()
    for (const e of events) {
      const y = eventYear(e)
      if (!y || y<reignStart || y>reignEnd) continue
      if (!index.has(y)) index.set(y,[])
      index.get(y)!.push(e)
    }
    return index
  },[events])
  const list = useMemo(() => {
    const term = simplify(query)
    const result:HistoryEvent[] = []
    for (let y=period?.[0] ?? year; y<=(period?.[1] ?? year); y++) {
      for (const e of years.get(y) ?? []) if (!term || simplify(e.wiki.join(' ')+' '+e.title).includes(term)) result.push(e)
    }
    return period ? result : result.sort((a,b)=>a.rank-b.rank || b.age-a.age)
  },[years,year,period,query])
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
  const wars = conflicts.filter(s=>within(s,year))
  const highlights = (years.get(year)??[]).slice().sort((a,b)=>a.rank-b.rank)
  const focus = selected && eventYear(selected)===year ? selected : year===1709 ? highlights.find(e=>e.id==='poltava') : undefined
  const featured = (focus ? [focus,...highlights.filter(e=>e!==focus)] : highlights).slice(0,3)
  const change = enabled.some(c=>[c.regimes,c.rulers].some(rows=>rows.filter(s=>within(s,year)).length>1))
  return <div className="pad study parallel">
    <h2>{t.parallel}</h2>
    <div className="quick" role="group" aria-label={t.parallelChoose}>
      {countries.map(c=><button key={c.en} aria-pressed={enabled.includes(c)} disabled={enabled.length===1 && enabled.includes(c)}
        onClick={()=>{ select(enabled.includes(c) ? enabled.filter(a=>a!==c) : [...enabled,c]); go(year) }}>{c[lang]}</button>)}
    </div>
    <div className="study-tools">
      <button disabled={year<=reignStart} aria-label={t.stepYearBack} onClick={()=>go(year-1)}><ArrowLeft/></button>
      <input type="number" aria-label={t.yearInput} min={reignStart} max={reignEnd} value={draft}
        onBlur={()=>setDraft(String(year))} onChange={e=>{
          const text = e.target.value, n = Number(text)
          if (Number.isInteger(n) && n>=reignStart && n<=reignEnd) go(n)
          else setDraft(text)
        }}/>
      <button disabled={year>=reignEnd} aria-label={t.stepYearForward} onClick={()=>go(year+1)}><ArrowRight/></button>
      <select aria-label={t.parallelRange} value={width} onChange={e=>setWidth(+e.target.value)}>
        {[20,60,150,305].map(n=><option value={n} key={n}>{n===305?'1613–1917':n+(lang==='ru'?' лет':' years')}</option>)}
      </select>
      <button onClick={()=>openYear(year)}>{t.atlasYear} <ArrowUpRight/></button>
    </div>
    {!initial && year===1709 && <small>{t.sample1709}</small>}
    <input type="range" min={reignStart} max={reignEnd} value={year} aria-label={t.parallel} onChange={e=>go(+e.target.value)}/>
    <div className="reign-chart">
      <div className="reign-ticks"><span>{left}</span><b>{year}</b><span>{right}</span></div>
      <i className="reign-cursor" style={{left:pct(year+.5)}}/>
      {countries.filter(c=>enabled.includes(c)).map(c=><div key={c.en} className="reign-lane" style={colorVar(c.color)}>
        <div className="reign-caption"><b>{c[lang]}</b>
          <a target="_blank" rel="noreferrer" href={c.stateSource??c.source}>{c.regimes.filter(s=>within(s,year)).map(label).join(' / ')} ↗</a>
          <a target="_blank" rel="noreferrer" href={c.source}>{c.rulers.filter(s=>within(s,year)).map(caption).join(' / ') || t.monarchs} ↗</a>
        </div>
        {tracks(c.regimes,t.statesLane)}{tracks(c.rulers,t.monarchs)}
      </div>)}
      <div className="reign-lane" style={colorVar('#ff9687')}>
        <div className="reign-caption"><b>{t.warsLane}</b>
          {wars.map(s=><a target="_blank" rel="noreferrer" key={s[3]} href={wikiURL(s[3],'en')}>
            {caption(s)} · {t.conflictStep} {year-s[0]+1} ↗</a>)}
        </div>
        {tracks(conflicts,t.warsLane)}
      </div>
      <div className="event-bars" role="group" aria-label={t.reignTimeline}>
        {periodYears.map(n=><button key={n} tabIndex={n===year?0:-1} onClick={()=>go(n)} data-current={n===year}
          title={n+' · '+(years.get(n)?.length??0)} aria-label={n+' · '+(years.get(n)?.length??0)}
          style={{height:Math.max(10,(years.get(n)?.length??0)/peak*100)+'%'}}/>)}
      </div>
    </div>
    <div className="quick">
      {featured.map(e=><button key={e.id} onClick={()=>visit(e)}>{e.title} ↗</button>)}
    </div>
    {change && <p>{t.reignHandovers}</p>}
    <small>{t.parallelHint} {t.parallelCaption}</small>
    <h3>{period ? t.during+' · '+caption(period) : t.sameYear+' · '+year} · {list.length}</h3>
    <div className="study-tools">
      {period && <button onClick={()=>go(year)}>{t.atIndicatedYear} · {year}</button>}
      <input aria-label={t.findInList} placeholder={t.findInList} value={query} onChange={e=>{search(e.target.value); setPage(0)}}/>
    </div>
    <small>{t.parallelScope} {t.worldwideEvents}</small>
    {list.slice(0,(page+1)*20).map(e=><div className="parallel-entry" key={e.id}>
      <button onClick={()=>go(eventYear(e)!)}>{eventTime(e,lang)}</button>
      <button onClick={()=>visit(e)}>{e.title} ↗</button>
    </div>)}
    {!list.length && <p>{t.noResults}</p>}
    {list.length>(page+1)*20 && <button className="text-button" onClick={()=>setPage(page+1)}>{t.more}</button>}
  </div>
}
