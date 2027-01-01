import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Bookmark, List, MapPin } from 'lucide-react'
import { keyFor } from './catalog'
import { IconButton } from './Controls'
import { useLocale } from './locale'
import { bottom, top, depthSources, elevation, type DepthView, type DepthPoint } from './data/depth'
import { conditions, heightAt, rowAt, terrainAt } from './depthModel'
import { DepthGlobe, useRelief } from './DepthGlobe'
import type { Library } from './library'
import './depth.css'

const stops=['center','kola','challenger','sea','stratosphere','station']
const rowHeight=64

function LevelEntry({value,jump}:{value:number;jump:(h:number)=>void}) {
  const {lang,t}=useLocale()
  const [editing,edit]=useState(false)
  const [draft,set]=useState('')
  const h=Number(draft)
  const valid=draft.trim()!=='' && Number.isInteger(h) && h>=bottom && h<=top
  if(!editing) return <button className="depth-height" title={t.go} onClick={()=>{edit(true);set(String(value))}}>{elevation(value,lang)} <span>⌄</span></button>
  return <form className="level-entry" onSubmit={e=>{e.preventDefault();if(valid){jump(h);edit(false)}}}>
    <input type="number" autoFocus aria-label={t.depthScale} min={bottom} max={top} value={draft} onChange={e=>set(e.target.value)}
      onKeyDown={e=>{if(e.key==='Escape') edit(false)}}/>
    {lang==='ru'?'м':'m'} <button disabled={!valid}>{t.go}</button><button type="button" aria-label={t.close} onClick={()=>edit(false)}>×</button>
    <small>{bottom} … {top}</small>
  </form>
}

export function Depth({view,change,detail,list,blocked,library}:{
  view:DepthView;change:(next:DepthView)=>void;detail:(p:DepthPoint,order:string[])=>void;list:()=>void;blocked:boolean;library:Library
}) {
  const {lang,t,depths,depthById}=useLocale()
  const ru=lang==='ru'
  const {grid,retry}=useRelief()
  const {focus,lat,lon}=view
  const place=lat!=null && lon!=null?{lat,lon}:undefined
  const row=rowAt(focus,depths)
  const point=depths[Math.round(row)]!
  const exact=point.height===focus
  const local=place && grid ? terrainAt(grid,place.lat,place.lon):undefined
  const ocean=exact?point.realm==='depths':focus<0 && focus>=-10935
  const ground=local??(ocean?-10935:0)
  const site=(a:number,b:number)=>{
    const lat=Math.round(a*100)/100,lon=Math.round(b*100)/100
    change({section:'depth',lat,lon,focus:Math.max(0,terrainAt(grid!,lat,lon))})
  }
  const jump=(focus:number)=>change({section:'depth',focus,lat,lon})
  const choose=(p:DepthPoint)=>change({section:'depth',focus:p.height,target:keyFor(p)})
  const step=(d:number)=>{
    const next=depths[d>0?Math.floor(row)+1:Math.ceil(row)-1]
    if(next) {
      if(place) jump(next.height)
      else choose(next)
    }
  }
  const move=(r:number)=>jump(heightAt(r,depths))
  const drag=useRef<{y:number;row:number}|undefined>(undefined)
  const rail=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(blocked) return
    const keys=(e:KeyboardEvent)=>{
      if(e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.target instanceof HTMLInputElement) return
      if(e.key==='ArrowUp') step(1)
      else if(e.key==='ArrowDown') step(-1)
      else if(e.key==='Home') jump(top)
      else if(e.key==='End') jump(bottom)
      else return
      e.preventDefault()
    }
    const wheel=(e:WheelEvent)=>{
      if(e.ctrlKey) return
      e.preventDefault()
      move(row-e.deltaY*(e.deltaMode===0?.01:.25))
    }
    const node=rail.current!
    node.addEventListener('wheel',wheel,{passive:false})
    window.addEventListener('keydown',keys)
    return ()=>{window.removeEventListener('keydown',keys);node.removeEventListener('wheel',wheel)}
  },[blocked,view,depths])
  const model=conditions(focus,ground)
  const label=depthById.get(model.layer)?.title??({
    troposphere:ru?'Тропосфера':'Troposphere',crust:ru?'Земная кора':'Crust',space:ru?'Космическое пространство':'Outer space',
    surface:ru?'Освещённая зона':'Sunlit zone',
  } as Record<string,string>)[model.layer]
  const num=(v:number)=>v.toLocaleString(lang,{maximumSignificantDigits:3})
  const pressure=model.pressure
  const readouts=[
    [t.pressure,pressure===undefined?'—':pressure>=1e6?num(pressure/1e6)+(ru?' ГПа':' GPa'):pressure>=1e3?num(pressure/1e3)+(ru?' МПа':' MPa'):num(pressure)+(ru?' кПа':' kPa')],
    [t.depthTemp,model.temp===undefined?model.layer==='inner-core'?'≤ 5 400 °C':model.light==='dark' && ground<0 && focus>=ground?'~ 4 °C':'—':Math.round(model.temp)+' °C'],
    [t.massDensity,model.density?num(model.density)+(ru?' кг/м³':' kg/m³'):'—'],
    [t.daylight,model.light==='dark'?(ru?'Нет':'None'):model.light==='dim'?(ru?'Слабый':'Faint'):(ru?'Есть':'Present')],
  ]
  const key=keyFor(point),saved=library.saved.includes(key)
  return <main className="depth">
    <div className="depth-heading">
      <h1 tabIndex={-1}>{t.depthGlobe}</h1>
      <div className="quick">
        {stops.map((id,i)=>{
          const p=depthById.get(id)!
          return <button key={id} aria-pressed={!place && p.height===focus} onClick={()=>choose(p)}>
            {[t.interior,t.belowGround,t.depths,t.seaLevel,t.sky,t.orbits][i]}</button>
        })}
      </div>
      <button className="depth-list" onClick={list} aria-label={t.objects}><List/>{depths.length}</button>
    </div>
    <section className="depth-rail" ref={rail} aria-label={t.depthScale}>
      <input type="range" aria-label={t.depthScale} aria-valuetext={elevation(focus,lang)}
        min="0" max={depths.length-1} step="any" value={row} onChange={e=>move(+e.target.value)}
        onKeyDown={e=>{
          if(e.key==='ArrowUp'||e.key==='ArrowDown') {e.preventDefault();step(e.key==='ArrowUp'?1:-1)}
        }}/>
      <div className="depth-tape" onPointerDown={e=>{
        if(e.button!==0) return
        drag.current={y:e.clientY,row}
      }} onPointerMove={e=>{
        if(!drag.current || !e.buttons) return
        const dy=e.clientY-drag.current.y
        if(Math.abs(dy)<5) return
        e.currentTarget.setPointerCapture(e.pointerId)
        move(drag.current.row+dy/rowHeight)
      }} onPointerUp={()=>{drag.current=undefined}} onPointerCancel={()=>{drag.current=undefined}}>
        {depths.map((p,i)=>Math.abs(i-row)<10 && <button key={p.id} style={{top:'calc(50% + '+(row-i)*rowHeight+'px)'}}
          tabIndex={-1} aria-pressed={p===point && exact} onClick={()=>choose(p)}>
          <b>{elevation(p.height,lang)}</b><span>{p.title}</span>
        </button>)}
      </div>
      <div className="depth-pair">
        <IconButton label={t.depthAbove} action={()=>step(1)} disabled={focus===top}><ArrowUp/></IconButton>
        <IconButton label={t.depthBelow} action={()=>step(-1)} disabled={focus===bottom}><ArrowDown/></IconButton>
      </div>
    </section>
    {grid ? <DepthGlobe grid={grid} focus={focus} place={place} pick={p=>site(p.lat,p.lon)} jump={jump}/> :
      <div className="earth-stage">{grid===null?<button className="text-button" onClick={retry}>{t.retry}</button>:<progress/>}</div>}
    <section className="depth-report">
      <div className="level-context"><MapPin/>
        {place ? place.lat+'° · '+place.lon+'°' : ru?'Сводный разрез':'Composite section'}
      </div>
      <LevelEntry value={focus} jump={jump}/>
      <h2>{label}</h2>
      {place && local!=null && <div className="local-depth">
        <small>{ru?'Рельеф по сетке 0,25°':'Relief on a 0.25° grid'} ≈ {elevation(local,lang)}</small>
        <div className="quick">
          <button onClick={()=>jump(local)}>{local<0?ru?'На дно':'Seafloor':ru?'На поверхность':'Surface'}</button>
          <button onClick={()=>jump(0)}>{t.seaLevel}</button>
          <button onClick={()=>change({section:'depth',focus})}>{ru?'Сбросить точку':'Clear point'} ×</button>
        </div>
      </div>}
      <dl>{readouts.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <article>
        <div className="level-context">{exact && !place?t[point.realm]:ru?'Ориентир для сравнения':'Reference for comparison'} · {elevation(point.height,lang)}
          <IconButton label={saved?t.removeBookmark:t.addBookmark} active={saved} disabled={!library.readable}
            action={()=>library.merge([key],saved)}><Bookmark fill={saved?'currentColor':'none'}/></IconButton>
        </div>
        <h3>{point.title}</h3>
        <p>{point.description}</p>
        <div className="quick">
          <button onClick={()=>detail(point,depths.map(keyFor))}>{t.detail} ↗</button>
          {(!exact || place) && <button onClick={()=>choose(point)}>{t.onScale}</button>}
        </div>
      </article>
      <details>
        <summary>{t.depthModel}</summary>
        <p>{ru?'Шаги линейки разделяют ориентиры. Числа показывают метры и километры от уровня моря. Высоты над атмосферой на глобусе сжаты.':'The ruler spaces out landmarks. Read the values for metres and kilometres from sea level. Orbital heights are compressed on the globe.'} {t.depthReference}</p>
        <p>{ru?'В сводном разрезе ориентиры взяты из разных мест. Нажмите на глобус для местного профиля. Рельеф сглажен, отрицательные значения считаются океаном. Впадины на суше, берега, вершины и узкие желоба могут отображаться неверно.':'The composite combines places. Tap the globe for a local profile. Terrain is smoothed and negative values are treated as ocean. Land depressions, coasts, peaks and narrow trenches may be inaccurate.'}</p>
        <p>{ru?'Оценки для дневного освещения, стандартного воздуха до 50 км, воды с постоянной плотностью, коры толщиной 6 или 30 км и усреднённого давления в недрах. Прочерк означает отсутствие оценки.':'Estimates assume daytime, standard air up to 50 km, constant water density, 6 or 30 km of crust and average interior pressures. Dashes indicate no estimate.'}</p>
        {Object.entries({GMT:depthSources.relief,NASA:depthSources.air,NOAA:depthSources.light,'NOAA °C':depthSources.seaTemp,PREM:depthSources.pressure,OpenStax:depthSources.rock}).map(([name,url])=>
          <a key={name} href={url} target="_blank" rel="noreferrer">{name} ↗ </a>)}
      </details>
    </section>
  </main>
}
