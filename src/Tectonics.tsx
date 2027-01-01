import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import { IconButton } from './Controls'
import { MA, ORIGIN, periodFor } from './data/periods'
import { rocks } from './data/rocks'
import framesURL from './data/plates.json?url'
import { useLocale } from './locale'
import { clamp, years } from './scale'
import './tectonics.css'

const rad = Math.PI / 180
const lastFrame = 180
const oldest = ORIGIN / MA
const colors = ['#368b89', '#aed197', '#ff846d', '#6eeaff', '#ffc862']
type Layers = number[][][]
type Camera = { lon: number; lat: number }

async function unpack(frame: string): Promise<Layers> {
  const bytes = Uint8Array.from(atob(frame), char => char.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const layers: Layers = await new Response(stream).json()
  if (layers.length !== colors.length || !layers.every(layer => layer.length)) throw Error('plate model')
  return layers
}

function paintTexture(layers: Layers, outlines: boolean, edges: boolean, ancient: boolean) {
  const map = document.createElement('canvas')
  map.width = 1800
  map.height = 900
  const c = map.getContext('2d')!
  c.fillStyle = '#12395a'
  c.fillRect(0,0,map.width,map.height)
  c.lineJoin = c.lineCap = 'round'
  layers.forEach((features, layer) => {
    if (layer === 1 && !outlines || layer > 1 && !edges) return
    c.fillStyle = ancient ? (layer ? '#456675' : '#35586d') : colors[layer]!
    c.strokeStyle = colors[layer]!
    c.lineWidth = layer > 1 ? 3.5 : .6
    for (const pts of features) {
      c.beginPath()
      c.moveTo(pts[0]!, pts[1]!)
      for (let n=2; n<pts.length; n+=2) c.lineTo(pts[n]!,pts[n+1]!)
      if (layer < 2) {
        c.closePath()
        c.fill()
        if (!ancient) c.stroke()
      } else c.stroke()
    }
  })
  c.strokeStyle = '#b7eeff30'
  c.lineWidth = 1.2
  c.beginPath()
  for (let x=0; x<1800; x+=150) { c.moveTo(x,0); c.lineTo(x,900) }
  for (let y=0; y<900; y+=150) { c.moveTo(0,y); c.lineTo(1800,y) }
  c.stroke()
  return c.getImageData(0,0,map.width,map.height)
}

// Orthographic camera. Intersect each viewing ray with the front hemisphere, then
// rotate its normal into the geographical frame before looking up the model layers.
function surface(x: number, y: number, z: number, sin: number, cos: number, lon: number) {
  const latitude = Math.asin(clamp(y*cos + z*sin,-1,1))
  const longitude = lon + Math.atan2(x, z*cos - y*sin)
  return [longitude,latitude] as const
}

function drawGlobe(canvas: HTMLCanvasElement, map: ImageData, camera: Camera, age: number, dragging: boolean) {
  const size = Math.min(dragging ? 360 : 800, Math.round(canvas.clientWidth * Math.max(devicePixelRatio,1.5)))
  if (!size) return
  if (canvas.width !== size) canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  const image = c.createImageData(size,size)
  const sin = Math.sin(camera.lat), cos = Math.cos(camera.lat)
  const radius = size/2
  for (let j = 0; j < size; j++) {
    const y = 1-(j+.5)/radius
    const width = Math.sqrt(1-y*y)
    for (let i=Math.ceil(radius*(1-width)-.5); i<radius*(1+width)-.5; i++) {
      const x = (i+.5)/radius-1
      const z = Math.sqrt(Math.max(0,1-x*x-y*y))
      const [lon,lat] = surface(x,y,z,sin,cos,camera.lon)
      const u = Math.floor(((lon/rad + 540) % 360)*5)
      const v = Math.min(899,Math.floor((90-lat/rad)*5))
      const src = (v*map.width+u)*4, dst = (j*size+i)*4
      const light = .64 + .45 * Math.max(0,-.4*x + .45*y + .8*z)
      const rim = (1-z)**3
      image.data[dst] = map.data[src]! * light + 53*rim
      image.data[dst+1] = map.data[src+1]! * light + 115*rim
      image.data[dst+2] = map.data[src+2]! * light + 139*rim
      image.data[dst+3] = 255
    }
  }
  c.putImageData(image,0,0)
  if (age <= lastFrame * 10) return
  for (const site of rocks) {
    if (site.ma < age) continue
    const lon = site.lon*rad - camera.lon, lat = site.lat*rad
    const z = Math.cos(lat)*Math.cos(lon)
    if (Math.sin(lat)*sin+z*cos <= 0) continue
    c.fillStyle = '#ffd792'
    c.strokeStyle = '#081a30'
    c.lineWidth = 2
    c.beginPath()
    c.arc(radius*(1+Math.cos(lat)*Math.sin(lon)),radius*(1-Math.sin(lat)*cos+z*sin),size/85,0,2*Math.PI)
    c.fill()
    c.stroke()
  }
}

function cameraFor(age: number) {
  if (age > 1800) return {lon: 55*rad, lat: .15}
  if (age >= 1100) return {lon: -110*rad, lat: .38}
  if (age >= 500) return {lon: 115*rad, lat: -.36}
  if (age >= 250) return {lon: 10*rad, lat: -.35}
  return {lon: 20*rad, lat: .16}
}
export function Tectonics({ initial, visit, openRocks }: {
  initial: number; visit: (age: number) => void; openRocks: () => void
}) {
  const { t, lang } = useLocale()
  const [age,setAge] = useState(() => Math.min(oldest, Math.round(initial/MA/10)*10))
  const [outlines,showOutlines] = useState(true)
  const [edges,showEdges] = useState(true)
  const [running,play] = useState(false)
  const [attempt,retry] = useState(0)
  const [failed,fail] = useState(false)
  const [model,load] = useState<string[]>()
  const [result,publish] = useState<{index:number;layers:Layers}>()
  const [camera,rotate] = useState(() => cameraFor(age))
  const [dragging,drag] = useState(false)
  const touch = useRef<{x:number;y:number;start:Camera} | undefined>(undefined)
  const surfaceRef = useRef<HTMLCanvasElement>(null)
  const early = age > lastFrame*10
  const index = early ? 0 : age/10
  const [width,resize] = useState(0)
  useLayoutEffect(()=>{
    const observer = new ResizeObserver(([row])=>{if(row)resize(row.contentRect.width)})
    observer.observe(surfaceRef.current!)
    return ()=>observer.disconnect()
  },[])
  useEffect(()=>{
    const abort = new AbortController()
    fail(false)
    fetch(framesURL,{signal:abort.signal}).then(response => {
      if (!response.ok) throw Error()
      return response.json()
    }).then(frames=>{
      if(!Array.isArray(frames)||frames.length!==lastFrame+1) throw Error()
      load(frames)
    }).catch(()=>{if(!abort.signal.aborted)fail(true)})
    return ()=>abort.abort()
  },[attempt])
  useEffect(()=>{
    if(!model) return
    let cancelled=false
    unpack(model[index]!).then(layers=>{if(!cancelled)publish({index,layers})})
      .catch(()=>{if(!cancelled){fail(true);play(false)}})
    return ()=>{cancelled=true}
  },[index,model])
  const [map,paint] = useState<ImageData>()
  useLayoutEffect(()=>{
    if (result?.index === index) paint(paintTexture(result.layers,early||outlines,!early&&edges,early))
  },[result,index,outlines,edges,early])
  useLayoutEffect(()=>{
    if(map && result?.index === index) drawGlobe(surfaceRef.current!,map,camera,age,dragging)
  },[map,camera,age,dragging,width])
  useEffect(()=>{
    if(!running||result?.index!==index) return
    if(!age){ play(false); return }
    const timer=setTimeout(()=>setAge(Math.max(0,age-10)),420)
    return ()=>clearTimeout(timer)
  },[age,running,result,index])
  function move(lon:number,lat:number) {
    rotate({lon:lon%(2*Math.PI), lat:clamp(lat,-Math.PI/2,Math.PI/2)})
  }
  function seek(ma:number) { play(false); setAge(clamp(ma,0,oldest)) }
  const title=age ? years(age*MA,lang)+' '+t.ago : t.today
  const period=periodFor(age*MA,lang)
  return <div className="pad plate-view">
    <h2>{t.plates}</h2>
    <div className="plate-layout">
      <div className="plate-stage">
        <canvas ref={surfaceRef} width={480} height={480} tabIndex={0} role="img"
          aria-label={t.plates+' · '+title} aria-description={t.spinGlobe}
          onPointerDown={e=>{
            if(!e.isPrimary || e.button!==0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            touch.current={x:e.clientX,y:e.clientY,start:camera}
            drag(true)
          }}
          onPointerMove={e=>{
            const origin=touch.current
            if(!origin||!e.isPrimary)return
            const scale=3/e.currentTarget.clientWidth
            move(origin.start.lon-(e.clientX-origin.x)*scale,origin.start.lat+(e.clientY-origin.y)*scale)
          }}
          onLostPointerCapture={e=>{if(e.isPrimary){touch.current=undefined;drag(false)}}}
          onKeyDown={e=>{
            if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return
            e.preventDefault()
            if(e.key==='Home')rotate(cameraFor(age))
            else move(camera.lon+(e.key==='ArrowRight'?.2:e.key==='ArrowLeft'?-.2:0),
              camera.lat+(e.key==='ArrowUp'?.2:e.key==='ArrowDown'?-.2:0))
          }}/>
        <IconButton label={t.resetView} action={()=>rotate(cameraFor(age))}><RotateCcw/></IconButton>
        {failed ? <button className="primary" onClick={()=>retry(attempt+1)}>{t.retry}</button> :
          !map && <div role="status">{t.loadingCatalog}</div>}
        <small>{t.spinGlobe}</small>
      </div>
      <div className="plate-settings">
        <strong>{title}</strong>
        <span>{period.title} · {period.era}</span>
        {early ? <div className="early-plates">
          <b>{t.noPlates}</b>
          <p>{t.plateEvidence}</p>
          <button className="text-button" onClick={openRocks}>{t.rocks} · {rocks.filter(s=>s.ma>=age).length} ↗</button>
        </div> : <>
          <div className="quick">
            <button aria-pressed={outlines} onClick={()=>showOutlines(!outlines)}>{t.coasts}</button>
            <button aria-pressed={edges} onClick={()=>showEdges(!edges)}>{t.plateEdges}</button>
          </div>
          <div className="plate-key">
            {[t.crustLayer,t.coasts,t.subduction,t.spreading,t.otherEdges].map((s,i) =>
              (i===0|| (i===1 ? outlines : edges)) && <span key={s}><i style={{background:colors[i]}}/>{s}</span>)}
          </div>
          <p>{t.plateCaution}</p>
        </>}
        <div className="quick">
          {[[4500,t.hadeanStage],[3000,t.earlyLand],[1800,t.nunaStage],[900,t.rodiniaStage],[300,t.pangaeaStage],[0,t.today]].map(([ma,s])=>
            <button key={ma} aria-pressed={age===ma} onClick={()=>{seek(Number(ma));rotate(cameraFor(Number(ma)))}}>{s}</button>)}
        </div>
      </div>
    </div>
    <div className="plate-time">
      <IconButton label={t.olderChron} disabled={age===oldest} action={()=>seek(Math.ceil((age+1)/10)*10)}><ChevronLeft/></IconButton>
      <IconButton label={running?t.pauseEvents:t.playEvents} disabled={!map||failed} action={()=>{
        if(!age||early){ setAge(lastFrame*10); rotate(cameraFor(lastFrame*10)) }
        play(!running)
      }}>{running?<Pause/>:<Play/>}</IconButton>
      <input type="range" dir="rtl" aria-label={t.maLabel} aria-valuetext={title} min="0" max="4570" step="10"
        value={age===oldest ? 4570 : age} onChange={e=>seek(+e.target.value)}/>
      <IconButton label={t.youngerChron} disabled={!age} action={()=>seek(Math.floor((age-1)/10)*10)}><ChevronRight/></IconButton>
    </div>
    <div className="plate-footer">
      <small><a href="https://doi.org/10.5281/zenodo.13628813" target="_blank" rel="noreferrer">Cao et al. (2024) · GPlates ↗</a>
        {' · '}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · {t.simplifiedPlates}</small>
      <button className="primary" onClick={()=>visit(age*MA)}>{t.onTimeline} →</button>
    </div>
  </div>
}
