import { useMemo, useState } from 'react'
import { OpticalGradients, Structure, physicalLength } from './MicroZoom'
import { useLocale } from './locale'
import { AU_KM, LY, logAxis, eventTime } from './scale'
import { keyFor, type Item } from './catalog'
import type { Study } from './App'
import { ViewActions, type Library, type StudyState, type Lesson } from './library'
import { guided } from './data/tours'
import { presets, contains } from './map/bounds'
import { modelFor, type Model } from './space/scene'
import type { HistoryEvent } from './data/history'
import type { SolarObject } from './data/solar'

export function Hub({launch,start}:{launch:(key:Study|'map'|'gallery')=>void;start:(lesson:Lesson)=>void}) {
  const {lang,t}=useLocale()
  const tools=[
    ['lifeTree','history','Кит, бегемот и акула','Whale, hippo and shark'],
    ['techTree','humanity','От счётов до искусственного интеллекта','From the abacus to AI'],
    ['map','humanity','1812 · Время на карте','1812 · Time on the map'],
    ['parallel','humanity','Полтава, 1709','Poltava, 1709'],
    ['gallery','distances','Галактики «Хаббла»','Hubble galaxies'],
    ['starRuler','distances','Сириус ↔ Альтаир','Sirius ↔ Altair'],
    ['microZoom','micro','От клетки до протона','From cell to proton'],
    ['lightSphere','history','Свет со дня полёта Гагарина','Light since Gagarin’s flight'],
    ['bridge','micro','42 порядка величины','42 orders of magnitude'],
    ['quiz','history','Пять вопросов о мире','Five questions about the world'],
  ] as const
  return <section className="pad"><h2>{t.hub}</h2><div className="hub-grid">
    {tools.map(([key,area,ru,en])=><button key={key} onClick={()=>launch(key)}>
      <small>{t[area]}</small><b>{t[key]}</b>{lang==='ru'?ru:en}<span>{t.tryExample} →</span>
    </button>)}</div>
    <h3>{t.routes}</h3>
    {guided(lang).map(l=><button className="row" key={l.name} onClick={()=>start(l)}>{l.name} ↗</button>)}
  </section>
}

const metre=AU_KM*1000
const anchors=[
  ['proton',1.68e-15],['atom',1.06e-10],['dna',2e-9],['cell',15e-6],
  ['grain',.001,'Песчинка','Grain of sand'],['person',1.7,'Человек','Human'],
  ['mountain',8849,'Эверест','Everest'],['earth',12742000],['moon',384400000],
  ['sun',metre,'Орбита Земли','Earth orbit'],['milky-way',1e5*LY*metre],['horizon',46.5e9*LY*metre],
] as const
const axis=logAxis(1e27,1e-18)
export function Bridge({state,library,visit,scene}:{state?:StudyState;library:Library;visit:(i:Item)=>void;scene:(m:Model)=>void}) {
  const {t,lang,byId,microById}=useLocale()
  const [exp, set]=useState(state?.key==='bridge'?state.exponent:Math.log10(44e-6))
  const field=10**exp
  const nearest=anchors.reduce((best,row)=>row[1]<=field*.55?row:best)
  const [id,size]=nearest
  const body=byId.get(id)
  const item=body??microById.get(id)
  const model=body && (modelFor(body) ?? (id==='moon'?{level:'planets' as const}:id==='horizon'?{level:'web' as const}:undefined))
  const title=(row:typeof anchors[number])=>row.length>2 ? row[lang==='ru'?2:3] : (byId.get(row[0])??microById.get(row[0]))?.title
  const format=(n:number)=>n<.001 ? physicalLength(n*1e9,lang) :
    n>=metre*LY ? (n/(metre*LY)).toLocaleString(lang,{maximumSignificantDigits:4})+' '+t.ly :
    n>=1000 ? (n/1000).toLocaleString(lang,{maximumSignificantDigits:4})+' '+t.km :
    n.toLocaleString(lang,{maximumSignificantDigits:4})+' '+t.metresUnit
  return <section className="pad study"><h2>{t.bridge}</h2>
    <svg className="bridge" viewBox="-150 -90 300 180" role="img" aria-label={title(nearest)}>
      <defs><radialGradient id="sphere" cx=".35" cy=".25" r=".75"><stop stopColor="#c3fff4"/><stop offset="1" stopColor="#14778c"/></radialGradient></defs>
      <OpticalGradients/>
      <g transform={'scale('+3*size/field+')'} fill="url(#sphere)" color="#65e5cf">
        {microById.has(id)?<Structure id={id}/>:
          id==='grain'?<path fill="#edc780" d="M-50 -5L-28 -44L12 -49L47 -20L50 15L19 44L-34 40Z"/>:
          id==='horizon'?<>{Array.from({length:220},(_,i)=><circle key={i} cx={Math.cos(i*2.39)*Math.sqrt(i)*6.7} cy={Math.sin(i*2.39)*Math.sqrt(i)*6.7} r={i%4*.3+.25} fill={i%3?'#acccff':'#ffb488'}/>)}<circle r="100" fill="none" stroke="#90b0ff"/></>:
          id==='person'?<path d="M0 -50a7 7 0 1 1 0 14a7 7 0 1 1 0 -14 M-12 -32H12L18 2H12L8 -15L9 50H3L0 5L-3 50H-9L-8 -15L-12 2H-18Z"/>:
          id==='mountain'?<path d="M-120 50L-48 -16L-30 -8L0 -50L75 50Z"/>:
          id==='milky-way'?<g transform="scale(1 .5)" fill="none" stroke="#abd2ff">{[0,90,180,270].map(n=><path key={n} transform={'rotate('+n+')'} d="M0 0C40 0 0 60 -50 0" strokeWidth="5"/>)}</g>:
          id==='sun'||id==='moon'?<><circle r="100" stroke="#94baff" fill="none"/><circle r="9"/><circle cx="100" r="4"/></>:
          <><circle r="50"/>{id==='earth' && <path fill="#18856e" d="M-40 -20L-12 -40L7 -15L-16 5L-9 37L-30 20Z"/>}</>}
      </g>
      {size/field<.02 && <g fill="none" stroke="#98c9e8">
        <circle r="9" strokeDasharray="2 2"/><path d="M-40 0H-13 M13 0H40 M0 -40V-13 M0 13V40"/>
      </g>}
    </svg>
    <h3>{title(nearest)} · {format(size)}</h3>
    <small>{t.bridgeWidth} · {field.toLocaleString(lang,{notation:'scientific',maximumSignificantDigits:3})} · ×{(field/size).toLocaleString(lang,{maximumSignificantDigits:3})}</small>
    <input aria-label={t.bridgeWidth} type="range" min={axis.at(1e-15)} max="1" step="any" value={axis.at(field)}
      onChange={e=>set(Math.max(-15,Math.min(27,Math.log10(axis.value(+e.target.value)))))}/>
    <div className="quick">{anchors.map(row=><button key={row[0]} aria-pressed={row===nearest} onClick={()=>set(Math.min(27,Math.log10(2.4*row[1])))}>{title(row)}</button>)}</div>
    <p>{lang==='ru'?'Ориентиры условны. Для Луны и орбиты Земли указаны расстояния от центра, для горизонта — радиус.':'Illustrative references. The Moon and Earth orbit show centre distances. The horizon shows radius.'}</p>
    <div className="quick">{item && <button onClick={()=>visit(item)}>{body?t.distances:t.micro} ↗</button>}
      {model && <button onClick={()=>scene(model)}>3D ↗</button>}</div>
    <ViewActions library={library} view={{section:'micro',target:'micro/cell',study:{key:'bridge',exponent:exp}}}/>
  </section>
}

function sample<T>(items:T[]) {
  const copy=items.slice()
  for(let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1))
    ;[copy[i],copy[j]]=[copy[j]!,copy[i]!]
  }
  return copy
}
export function Quiz({events,bodies,saved,visit}:{events:HistoryEvent[];bodies:SolarObject[];saved:string[];visit:(i:Item)=>void}) {
  const {lang,t}=useLocale()
  const [round,reset]=useState(0)
  const [index,next]=useState(0)
  const [answers,pick]=useState<number[]>([])
  const [score,award]=useState(0)
  const questions=useMemo(()=>{
    const keys=new Set(saved)
    const dated=events.filter(e=>!!e.date && !e.endDate && !e.uncertain && !e.approximate)
    const chosen=dated.filter(e=>keys.has(keyFor(e)))
    const pool=new Set(chosen.map(e=>e.age)).size>=3 ? chosen : dated.filter(e=>e.rank<=2)
    const near=bodies.filter(b=>!b.parent && !b.toAu && b.kind==='star' && b.au>0 && (b.rank<=2||keys.has(keyFor(b))))
    return [0,1,2,0,1].map(kind=>{
      if(kind===0) {
        const items=sample([...new Map(pool.map(e=>[e.age,e])).values()]).slice(0,3)
        return {items,labels:items.map(e=>e.title),order:[0,1,2].sort((a,b)=>items[b]!.age-items[a]!.age),prompt:t.quizOrder,
          info:items.map(e=>e.title+' · '+eventTime(e,lang)).join(' / ')}
      }
      if(kind===1) {
        const items=sample([...new Map(near.map(b=>[b.au,b])).values()]).slice(0,2)
        return {items,labels:items.map(b=>b.title),order:[items[0]!.au>items[1]!.au?0:1],prompt:t.quizFar,
          info:items.map(b=>b.title+' · '+(b.au/LY).toLocaleString(lang)+' '+t.ly).join(' / ')}
      }
      const places=(e:HistoryEvent)=>presets.filter(b=>e.lat!=null && contains(b,e.lat,e.lon!))
      const event=sample(dated.filter(e=>e.rank<=2 && places(e).length===1))[0]!
      return {items:[event],labels:presets.map(b=>t[b.label]),order:[presets.indexOf(places(event)[0]!)],prompt:t.quizPlace+' · '+event.title,info:event.location}
    })
  },[round,events,bodies,lang])
  const q=questions[index]!
  const done=answers.length===q.order.length
  const correct=q.order.every((v,i)=>answers[i]===v)
  return <section className="pad study"><h2>{t.quiz} · {index+1}/5</h2><h3>{q.prompt}</h3>
    {q.labels.map((name,i)=><button className="row" key={i} disabled={done||answers.includes(i)} onClick={()=>{
      const all=[...answers,i]
      pick(all)
      if(all.length===q.order.length && q.order.every((v,j)=>all[j]===v)) award(score+1)
    }}>{answers.includes(i)?(answers.indexOf(i)+1)+' · ':''}{name}</button>)}
    {done && <><p role="status">{correct?t.correctAnswer:t.answerText} · {q.order.map(i=>q.labels[i]).join(' → ')}</p>
      <p>{q.info}</p><div className="quick">{q.items.map(i=><button key={i.id} onClick={()=>visit(i)}>{i.title} ↗</button>)}</div>
      <h3>{t.scoreText} · {score}/5</h3>
      <button className="primary" onClick={()=>{pick([]);if(index===4) {reset(round+1);next(0);award(0)} else next(index+1)}}>{index===4?t.againQuiz:t.next}</button></>}
  </section>
}
