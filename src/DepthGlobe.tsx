import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { clamp } from './scale'
import { terrainIndex } from './depthModel'
import { useLocale } from './locale'
import reliefURL from './data/relief.bin?url'

const rad = Math.PI/180
const R = 6371000
const wrap = (deg:number) => (deg+540)%360-180
const left = -.31, right = .95
type Camera = {lon:number; lat:number}

// Two radial faces of a wedge cut out along the polar axis, seen in orthographic projection.
function faceRadius(x:number, y:number) {
  return Math.hypot(x/(x<0?left:right),y)
}
function project(x:number,y:number,cos:number,sin:number,lon:number) {
  const z=Math.sqrt(Math.max(0,1-x*x-y*y))
  return {lat:Math.asin(clamp(y*cos+z*sin,-1,1))/rad,lon:wrap(lon+Math.atan2(x,z*cos-y*sin)/rad)}
}

function paint(canvas:HTMLCanvasElement,grid:Int16Array,camera:Camera,cut:boolean,moving:boolean) {
  const size=Math.min(moving?310:860,Math.round(canvas.clientWidth*1.65))
  if (!size) return
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!
  const pixels=ctx.createImageData(size,size)
  const cos=Math.cos(camera.lat*rad),sin=Math.sin(camera.lat*rad)
  for(let j=0;j<size;j++) {
    const y=1-(2*j+1)/size
    const width=Math.sqrt(1-y*y)
    for(let i=Math.ceil((1-width)*size/2-.5);i<(1+width)*size/2-.5;i++) {
      const x=(2*i+1)/size-1, z=Math.sqrt(Math.max(0,1-x*x-y*y))
      const k=(j*size+i)*4
      let red,green,blue
      if(cut && x>left*width && x<right*width) {
        const d=faceRadius(x,y),km=(1-d)*6371
        const wave=5*Math.sin(d*125+3*Math.sin(10*y+5*x))+3*Math.sin(88*x-71*y)
        const shade=(x<0?.65:1)*(.78+.22*Math.min(1,Math.abs(x)*10))
        if (km>5150) {
          red=255;green=246-220*d;blue=181-470*d
        } else if (km>2891) {
          red=255;green=216-205*d+wave;blue=59-60*d
        } else if (km>660) {
          red=248-260*(d-.55)+wave;green=92-140*(d-.55)+wave;blue=28+wave
        } else if (km>30) {
          red=176+wave;green=85+wave;blue=48+wave
        } else {red=238;green=205;blue=150}
        if (Math.min(Math.abs(km-5150),Math.abs(km-2891),Math.abs(km-660),Math.abs(km-410))<14) {
          green+=57;blue+=60
        }
        red*=shade;green*=shade;blue*=shade
      } else {
        const pos=project(x,y,cos,sin,camera.lon)
        const index=terrainIndex(pos.lat,pos.lon)
        const h=grid[index]!, slope=(grid[index-1]??h)-(grid[index+1]??h)+(grid[index+1440]??h)-(grid[index-1440]??h)
        const shade=clamp(.65-.42*x+.4*y+.38*z+clamp(slope/4800,-.31,.31),.2,1.35)
        const rim=(1-z)**3
        if(h<0) {
          const shallow=Math.exp(h/2200)
          red=10+14*shallow;green=45+113*shallow;blue=87+100*shallow
        } else {
          const rock=clamp(h/2600,0,1), ice=clamp((Math.abs(pos.lat)-65)/14+h/5500,0,1)
          red=68+130*rock+140*ice;green=140+12*rock+90*ice;blue=109-32*rock+150*ice
        }
        red=red*shade+58*rim;green=green*shade+110*rim;blue=blue*shade+152*rim
      }
      pixels.data[k]=red
      pixels.data[k+1]=green
      pixels.data[k+2]=blue
      pixels.data[k+3]=255
    }
  }
  ctx.putImageData(pixels,0,0)
}

export function useRelief() {
  const [grid,setGrid]=useState<Int16Array|null>()
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    setGrid(undefined)
    void fetch(reliefURL,{signal:controller.signal}).then(async res=>{
      if(!res.ok) throw Error('relief')
      const data=await res.arrayBuffer()
      if(data.byteLength!==1440*720*2) throw Error('grid size')
      setGrid(new Int16Array(data))
    }).catch(()=>{if(!controller.signal.aborted) setGrid(null)})
    return ()=>controller.abort()
  },[attempt])
  return {grid,retry:()=>retry(n=>n+1)}
}

export function DepthGlobe({grid,focus,place,pick,jump}:{
  grid:Int16Array; focus:number; place?:Camera; pick:(point:Camera)=>void; jump:(h:number)=>void
}) {
  const {t,lang}=useLocale()
  const [cut,slice]=useState(true)
  const [camera,rotate]=useState(place??{lat:20,lon:58})
  const [moving,move]=useState(false)
  const drag=useRef<{x:number;y:number;camera:Camera}|undefined>(undefined)
  const canvas=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const c=canvas.current!
    const frame=requestAnimationFrame(()=>paint(c,grid,camera,cut,moving))
    return ()=>cancelAnimationFrame(frame)
  },[camera,grid,moving,cut])
  useEffect(()=>{
    if(place) rotate(place)
  },[place?.lat,place?.lon])
  const distance=100*Math.min(1.15,1+focus/R)
  const cx=120+distance*right*.94,cy=120-distance*.341
  const delta=place?(place.lon-camera.lon)*rad:0
  const lat=(place?.lat??0)*rad, eye=camera.lat*rad
  const visible=Math.cos(lat)*Math.cos(delta)*Math.cos(eye)+Math.sin(lat)*Math.sin(eye)>0
  const ru=lang==='ru'
  return <div className="earth-stage">
    <div className="earth-ball">
      <canvas ref={canvas} aria-label={cut?t.depthGlobe:t.depthPoint} role="img" tabIndex={0}
        onKeyDown={e=>{
          if(e.key==='Enter' || e.key===' ') { e.preventDefault();pick(camera);slice(true);return }
          const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
          const dy=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown')
          if(dx||dy) {
            e.preventDefault()
            rotate({lat:clamp(camera.lat+dy*5,-90,90),lon:wrap(camera.lon+dx*5)})
          }
        }}
        onPointerDown={e=>{
          drag.current={x:e.clientX,y:e.clientY,camera}
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e=>{
          const start=drag.current
          if(!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          const dx=e.clientX-start.x,dy=e.clientY-start.y
          if(Math.hypot(dx,dy)<4) return
          const k=145/e.currentTarget.clientWidth
          move(true)
          rotate({lon:wrap(start.camera.lon-dx*k),lat:clamp(start.camera.lat+dy*k,-90,90)})
        }}
        onPointerCancel={()=>{move(false);drag.current=undefined}}
        onPointerUp={e=>{
          if(!drag.current) return
          drag.current=undefined
          move(false)
          if(moving) return
          const box=e.currentTarget.getBoundingClientRect()
          const x=(e.clientX-box.left)*2/box.width-1,y=1-(e.clientY-box.top)*2/box.height
          if(x*x+y*y>1) return
          const d=faceRadius(x,y)
          if(cut && d<=1) jump(Math.round((d-1)*R))
          else {pick(project(x,y,Math.cos(eye),Math.sin(eye),camera.lon));slice(true)}
        }}/>
      <svg viewBox="0 0 240 240" aria-hidden="true">
        {cut ? <>
          <path d="M120 120L223 80" stroke="#fff9" strokeWidth=".55" strokeDasharray="1 2"/>
          <path d={'M120 120L'+cx+' '+cy} stroke="#fff" strokeWidth=".65"/>
          <circle cx={cx} cy={cy} r="5" stroke="#fff8" fill="#61e6cc33"/>
          <circle cx={cx} cy={cy} r="2.4" stroke="#0a222e" fill="#8afff6"/>
        </> : <>
          <path d="M115 120h10M120 115v10" stroke="#fff" strokeWidth=".8"/>
          {place && visible && <circle cx={120+100*Math.cos(lat)*Math.sin(delta)}
            cy={120-100*(Math.sin(lat)*Math.cos(eye)-Math.cos(lat)*Math.cos(delta)*Math.sin(eye))} r="3" fill="#ffb267" stroke="#fff"/>}
        </>}
      </svg>
    </div>
    <div className="quick">
      <button aria-pressed={cut} onClick={()=>slice(true)}>3D · {ru?'Разрез':'Cutaway'}</button>
      <button aria-pressed={!cut} onClick={()=>slice(false)}>{t.depthPoint}</button>
    </div>
    <small>{cut ? (ru?'Поверните Землю или нажмите на слой.':'Drag to rotate Earth or tap a layer.') :
      (ru?'Нажмите на поверхность или поверните глобус стрелками и нажмите Enter.':'Tap the surface or rotate with arrow keys and press Enter.')}</small>
  </div>
}
