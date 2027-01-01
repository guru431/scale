import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronRight, GitFork } from 'lucide-react'
import { useLocale } from './locale'
import { type Item } from './catalog'
import { ViewActions, type Library, type StudyState } from './library'
import { startHumanity } from './data/humanity'
import { eventTime, startHistory, years } from './scale'
import { MA, periodFor } from './data/periods'
import { alive, ancestry, animals, commonAncestor, connectionsFor, crises, life, lifeById, tech, techById, themes,
  type Lineage, type Technology } from './data/trees'
import earth from './map/earth.json'
import './trees.css'

type Props = {state?:StudyState; library:Library; current?:Item; visit:(item:Item,scope?:'history'|'humanity')=>void}
const colors=['#68e5c4','#ffc27e']
const ages = [...new Set([0,...life.flatMap(n=>[n.ma,n.end??0]),...crises.map(([,age])=>age)])].sort((a,b)=>b-a)

function TreeDiagram({a,b,root,age,choose,zoom}:{
  a:string;b:string;root:string;age:number;choose:(id:string)=>void;zoom:(id:string)=>void
}) {
  const {t,lang}=useLocale()
  const paths=[ancestry(a),ancestry(b)]
  const {nodes,edges,rows,levels}=useMemo(()=>{
    type Position={node:Lineage;x:number;y:number;leaf:boolean}
    const nodes:Position[]=[], edges:{from:Position;to:Position}[]=[]
    let rows=0,levels=1
    function add(node:Lineage,x:number):Position {
      const children=life.filter(n=>n.parent===node.id).map(n=>add(n,x+1))
      const y=children.length ? (children[0]!.y+children.at(-1)!.y)/2 : rows++
      const pos={node,x,y,leaf:!children.length}
      levels=Math.max(levels,x)
      nodes.push(pos)
      for(const to of children) edges.push({from:pos,to})
      return pos
    }
    add(lifeById.get(root)!,0)
    return {nodes,edges,rows,levels}
  },[root])
  const color=(node:Lineage)=>paths.every(p=>p.includes(node))?'#e7f2ff':colors[paths.findIndex(p=>p.includes(node))]??
    (node.end && age<=node.end?'#f68f89':'#97b6c8')
  const x=(p:{x:number})=>4+92*p.x/levels
  const index=lang==='ru'?0:1
  const y=(p:{y:number})=>18+36*p.y
  const chart=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const active=nodes.find(p=>p.node.end===age && age>0)??nodes.find(p=>p.node.id===a)
    if(active) chart.current!.scrollTop=y(active)-chart.current!.clientHeight/2
  },[nodes,a,age])
  return <div className="cladogram" key={root} ref={chart}>
    <div style={{height:rows*36}}>
      <svg viewBox={'0 0 100 '+rows*36} preserveAspectRatio="none" aria-hidden="true">
        {edges.map(({from,to})=><path key={to.node.id} d={'M'+x(from)+' '+y(from)+'V'+y(to)+'H'+x(to)}
          stroke={color(to.node)} strokeWidth={paths.some(p=>p.includes(to.node))?2.3:1.3}
          opacity={age>to.node.ma?.18:1} strokeDasharray={to.node.end && age<=to.node.end?'3 3':undefined}/>)}
        {nodes.filter(p=>p.leaf).map(p=><path key={p.node.id} d={'M'+x(p)+' '+y(p)+'H100'} stroke={color(p.node)} opacity=".5"/>)}
      </svg>
      {nodes.map(p=>{
        const node=p.node, label=node.name[index], dead=!!node.end && age<=node.end
        const title=p.leaf?label:t.treeBranch+' · '+label
        return <button key={node.id} className={p.leaf?'tree-leaf':'tree-knot'} aria-label={title} title={title}
          style={{left:p.leaf?'100%':x(p)+'%',top:y(p),color:color(node),opacity:age>node.ma?.37:1}}
          aria-pressed={node.id===a} onClick={()=>p.leaf?choose(node.id):zoom(node.id)}>
          {p.leaf ? <>{dead?'† ':''}{label}</> : <i/>}
        </button>
      })}
    </div>
  </div>
}

function AnimalComparison({a,b}:{a:string;b:string}) {
  const {lang,t}=useLocale()
  const ru=lang==='ru', index=ru?0:1
  const pair=[animals[a],animals[b]]
  if(!pair.some(Boolean)) return null
  const longest=Math.max(...pair.map(n=>n?.length??0))
  return <section className="animal-pair">
    <div>
      <h3>{t.treeSize}</h3>
      {pair.map((animal,i)=>animal && <div key={i}>
        <a href={animal.url} target="_blank" rel="noreferrer" style={{color:colors[i]}}>{animal.name[index]} ↗</a>
        <b> ≈ {animal.length} {ru?'м':'m'}</b>
        <div className="size-bar" style={{width:animal.length/longest*100+'%',background:colors[i]}}/>
        <small>{animal.range[index]}</small>
      </div>)}
      <small>{ru?'Примеры крупных особей. Для ископаемых длина оценочная.':'Examples of large individuals. Fossil lengths are estimates.'}</small>
    </div>
    <div>
      <svg viewBox="-18000 -9000 36000 18000" role="img" aria-label={t.treeRange}>
        <path d={earth.land} fill="#315266" fillRule="evenodd"/>
        {pair.map((animal,i)=>animal?.sites.map(([lat,lon])=>
          <circle key={[i,lat,lon].join('/')} cx={100*lon} cy={-100*lat} r={i?345:510} fill={colors[i]} stroke="#072033" strokeWidth="105"/>))}
      </svg>
      <small>{ru?'Примеры районов обитания или находок на современной карте.':'Sample habitats or fossil regions on a modern map.'}</small>
    </div>
  </section>
}

export function LifeTree({state,library,current,visit,jump}:Props & {jump:(age:number)=>void}) {
  const {t,lang,eventById,microById,categories}=useLocale()
  const initial=state?.key==='lifeTree'?state:undefined
  const start=current && 'age' in current?life.find(n=>n.event===current.id):undefined
  const [a,pickA]=useState(initial?.a??start?.id??'baleen')
  const [b,pickB]=useState(initial?.b??'hippos')
  const [root,zoom]=useState(initial?.root??'luca')
  const [age,setAge]=useState(initial?.age??0)
  const ru=lang==='ru', index=ru?0:1
  const common=commonAncestor(a,b)
  const selected=lifeById.get(a)!
  const path=ancestry(a)
  const cell=microById.get(path.reverse().find(n=>n.cell)!.cell!)!
  const event=eventById.get(selected.event)!
  const name=(node:Lineage)=>node.name[index]
  const at=(ma:number)=>ma?years(ma*MA,lang)+' '+t.ago:t.today
  const crisis=crises.find(([,d])=>d===age)
  const focus=(id:string)=>{pickA(id);zoom(id)}
  const sample=(x:string,y:string)=>{pickA(x);pickB(y);zoom(commonAncestor(x,y).id);setAge(0)}
  const options=life.map(n=><option key={n.id} value={n.id}>{name(n)}{animals[n.id]?' · '+animals[n.id]!.name[index]:''}</option>)
  const choose=(id:string,first:boolean)=>{
    if(first) pickA(id)
    else pickB(id)
    if(!ancestry(id).some(n=>n.id===root)) zoom(commonAncestor(first?id:a,first?b:id).id)
  }
  return <section className="pad study tree-study">
    <h2>{t.lifeTree}</h2>
    <div className="quick tree-samples">
      {([['baleen','hippos'],['baleen','sharks'],['rex','trike'],['rex','birds'],['sapiens','neanderthals']] as const).map(([x,y])=>
        <button key={x+y} aria-pressed={x===a&&y===b} onClick={()=>sample(x,y)}>
          {animals[x]?.name[index]??name(lifeById.get(x)!)} ↔ {animals[y]?.name[index]??name(lifeById.get(y)!)}</button>)}
    </div>
    <div className="tree-choices">
      <label>A<select aria-label={t.treeBranch+' A'} value={a} onChange={e=>choose(e.target.value,true)}>{options}</select></label>
      <label>B<select aria-label={t.treeBranch+' B'} value={b} onChange={e=>choose(e.target.value,false)}>{options}</select></label>
    </div>
    <div className="tree-common">
      <GitFork/><button onClick={()=>zoom(common.id)}>{t.commonAncestor} · {name(common)} <ChevronRight/></button>
      <button onClick={()=>zoom('luca')}>{t.treeAll}</button>
    </div>
    <div className="tree-time">
      <button onClick={()=>jump(age*MA)}>{at(age)} · {periodFor(age*MA,lang).short} ↗</button>
      <input type="range" min="0" max={ages.length-1} aria-label={t.yearsAgo} aria-valuetext={at(age)}
        value={ages.findIndex(value=>value<=age)} onChange={e=>setAge(ages[Number(e.target.value)]!)}/>
      <small>{ru?'Активных ветвей':'Active branches'} · {life.filter(n=>alive(n,age)).length}/{life.length}</small>
    </div>
    <div className="quick crises">{t.extinction} · {t.millionAgo}
      {crises.map(([key,ma])=><button key={key} aria-pressed={ma===age} title={eventById.get(key)!.title}
        onClick={()=>{setAge(ma);zoom('luca')}}>{ma.toLocaleString(lang)}</button>)}
      <button onClick={()=>setAge(0)}>{t.today}</button>
    </div>
    {crisis && <div className="crisis">
      <button onClick={()=>visit(eventById.get(crisis[0])!,'history')}>{eventById.get(crisis[0])!.title} ↗</button>
      <span>† {life.filter(n=>n.end===age).map(name).join(' · ')}</span>
      {age===359 && <small>{ru?'Показан заключительный кризис девона. Карточка открывает более раннюю волну.':'The final Devonian crisis is shown. The card covers the earlier pulse.'}</small>}
    </div>}
    <div className="tree-layout">
      <div>
        <div className="quick tree-crumbs">{ancestry(root).slice(-3).map(n=><button key={n.id} onClick={()=>zoom(n.id)}>{name(n)}</button>)}</div>
        <TreeDiagram a={a} b={b} root={root} age={age} choose={id=>choose(id,true)} zoom={focus}/>
        <small>{ru?'Узел приближает ветвь. Бледные линии появятся позже. Пунктир и † отмечают исчезнувшие ветви.':'Tap a fork to zoom. Faint lines appear later. Dashes and † mark extinct branches.'}</small>
      </div>
      <div className="tree-card">
        <small>{t.treeBranch} A · {age>selected.ma?ru?'Ещё не показана':'Not yet present':alive(selected,age)?ru?'Существует':'Present':t.treeExtinct}</small>
        <h3>{name(selected)}</h3>
        <button className="tree-date" onClick={()=>setAge(selected.ma)}>≈ {at(selected.ma)}</button>
        {!!selected.end && <> → <button className="tree-date" onClick={()=>setAge(selected.end!)}>† {at(selected.end)}</button></>}
        <div className="quick">
          {selected.parent && <button onClick={()=>focus(selected.parent)}>↑ {name(lifeById.get(selected.parent)!)}</button>}
          {life.filter(n=>n.parent===a).map(n=><button key={n.id} onClick={()=>focus(n.id)}>↓ {name(n)}</button>)}
        </div>
        <button className="row" onClick={()=>visit(event,'history')}>{t.history} · {event.title} ↗</button>
        <button className="row" onClick={()=>visit(cell)}>{t.micro} · {cell.title} ↗</button>
        <a href={selected.source??event.source} target="_blank" rel="noreferrer">{t.source} ↗</a>
      </div>
    </div>
    <AnimalComparison a={a} b={b}/>
    <p>{ru?'Учебное дерево с пропущенными ветвями. Порядок ветвления упрощён. Даты округлены и могут относиться к находкам, а не к разделению линий. Длина линий на рисунке условна. Общее происхождение двух групп показано ближайшей общей ветвью в этой выборке.':'A simplified tree with omitted branches. Rounded dates may refer to fossils rather than splits. Branch lengths are schematic. The nearest shared branch represents common ancestry within this sample.'}</p>
    <a href="https://timetree.igem.temple.edu/" target="_blank" rel="noreferrer">TimeTree ↗</a>
    <ViewActions library={library} view={{section:'history',...startHistory,filters:Object.keys(categories),study:{key:'lifeTree',a,b,root,age}}}/>
  </section>
}

export function TechTree({state,library,current,visit,year}:Props & {year:(year:number)=>void}) {
  const {t,lang,eventById,humanFilters}=useLocale()
  const [id,pick]=useState(state?.key==='techTree'?state.id:current && 'age' in current && techById.has(current.id)?current.id:'cpu')
  const selected=techById.get(id)!
  const theme=selected.theme
  const {earlier,later}=connectionsFor(id)
  const ru=lang==='ru',index=ru?0:1
  const date=(n:Technology)=>n.year?String(n.year):n.source?ru?'Без точной даты':'Undated':eventTime(eventById.get(n.id)!,lang)
  const choose=(node:Technology)=>pick(node.id)
  const tile=(node:Technology)=><button key={node.id} className="tech-node" onClick={()=>choose(node)} aria-pressed={id===node.id}>
    <small>{date(node)}</small>{node.name[index]}</button>
  const event=eventById.get(id)
  return <section className="pad study tree-study">
    <h2>{t.techTree}</h2>
    <div className="quick">{(Object.keys(themes) as (keyof typeof themes)[]).map(k=>
      <button key={k} aria-pressed={theme===k} onClick={()=>choose(tech.find(n=>n.theme===k)!)}>{themes[k][index]}</button>)}</div>
    <div className="tech-strip">{tech.filter(n=>n.theme===theme).map(tile)}</div>
    <div className="tech-flow">
      <div><h3>{t.treeEarlier}</h3>{earlier.map(tile)}{!earlier.length && <small>{ru?'Начало этой цепочки':'Start of this chain'}</small>}</div>
      <div className="tech-focus">
        <small>{date(selected)}</small>
        <h3>{selected.name[index]}</h3>
        <p>{selected.note[index]}</p>
        {event && <button className="row" onClick={()=>visit(event,'humanity')}>{event.title} ↗</button>}
        {selected.year && <button className="row" onClick={()=>year(selected.year!)}>{t.onTimeline} · {selected.year} ↗</button>}
        <a href={selected.source??event!.source} target="_blank" rel="noreferrer">{t.source} ↗</a>
      </div>
      <div><h3>{t.treeLater}</h3>{later.map(tile)}{!later.length && <small>{ru?'Конец этой цепочки':'End of this chain'}</small>}</div>
    </div>
    <p>{ru?'Выберите узел, чтобы увидеть его связи с другими отраслями. Стрелки объединяют предшествующие идеи, применения и похожие технические решения. Даты относятся к конкретным примерам.':'Choose a node to explore links between fields. Arrows connect earlier ideas, applications and similar solutions. Dates refer to specific examples.'}</p>
    <ViewActions library={library} view={{section:'humanity',...startHumanity,filters:Object.keys(humanFilters),study:{key:'techTree',id}}}/>
  </section>
}
