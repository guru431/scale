import { useLayoutEffect, useRef, useMemo } from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import type { Point } from '../orbits'
import type { SolarObject } from '../data/solar'
import { useLocale } from '../locale'
import { clamp } from '../scale'
import { tint, type Camera } from './scene'
import { sprites } from './sprites'
import { offset, positionOf } from './stellar'

export type StarPoint = { body:SolarObject; p:Point; distance:number; mag:number }
type Target = { x:number; y:number; body:SolarObject }

export function StellarCanvas({ stars, a, b, observer, radius, extent, pick }: {
  stars:StarPoint[]; a:SolarObject; b:SolarObject; observer?:SolarObject
  radius?:number; extent:number; pick:(body:SolarObject)=>void
}) {
  const {t,byId} = useLocale()
  const ref = useRef<HTMLCanvasElement>(null)
  const targets = useRef<Target[]>([])
  const projected=useRef<(p:Point)=>{x:number;y:number}|undefined>(undefined)
  const tags = useRef<(Target & {width:number})[]>([])
  const drag = useRef<{x:number;y:number;start:Camera}>(undefined)
  const state=useRef<Camera>({yaw:.25,pitch:.42,zoom:1})
  const touches=useRef(new Map<number,[number,number]>())
  const redraw=useRef(()=>{})
  function set(update:Camera|((c:Camera)=>Camera)) {
    const next=typeof update==='function'?update(state.current):update
    state.current={...next,pitch:clamp(next.pitch,-1.55,1.55)}
    redraw.current()
  }
  const cloud=useMemo(()=>{
    const origin=observer ? positionOf(observer) : [0,0,0] as Point
    return stars.map(s=>({p:offset(s.p,origin),size:2*clamp(2.4-s.mag*.2,.6,3.4),color:tint(s.body),alpha:.86}))
  },[stars,observer])
  const zoom = (factor:number)=>set(c=>({...c,zoom:clamp(c.zoom*factor,.48,18)}))
  function reset() {
    if (!observer) return set({yaw:.25,pitch:.42,zoom:1})
    const [x,y,z] = offset(positionOf(observer===a?b:a),positionOf(observer))
    set({yaw:Math.atan2(x,z),pitch:Math.atan2(y,Math.hypot(x,z)),zoom:1})
  }
  useLayoutEffect(reset,[observer])
  useLayoutEffect(()=>{
    const canvas=ref.current!
    const ctx=canvas.getContext('2d')!
    function draw() {
      const w=canvas.clientWidth,h=canvas.clientHeight
      if (!w || !h) return
      const dpr=Math.min(devicePixelRatio,2)
      if (canvas.width!==Math.round(w*dpr) || canvas.height!==Math.round(h*dpr)) {
        canvas.width=Math.round(w*dpr)
        canvas.height=Math.round(h*dpr)
      }
      ctx.setTransform(dpr,0,0,dpr,0,0)
      ctx.clearRect(0,0,w,h)
      const O:Point = observer ? positionOf(observer) : [0,0,0]
      const {yaw,pitch,zoom}=state.current
      const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
      const scale=Math.min(w,h)*.42*zoom
      // Orthographic world view or perspective from the selected star.
      function project([x,y,z]:Point) {
        const u=x*c-z*s, d=z*c+x*s, v=y*cp-d*sp, depth=d*cp+y*sp
        if (observer && depth<=0) return
        const k=scale/(observer ? depth : extent)
        return {x:w/2+u*k,y:h/2-v*k}
      }
      function line(points:Point[],color:string,thick=1) {
        ctx.beginPath()
        for (const p of points) {
          const pt=project(p)
          if (pt) ctx.lineTo(pt.x,pt.y)
        }
        ctx.lineWidth=thick
        ctx.strokeStyle=color
        ctx.stroke()
      }
      const ring=(r:number,angle:number,meridian=false)=>Array.from({length:97},(_,i):Point=>{
        const f=i*Math.PI/48, x=r*Math.cos(f),y=r*Math.sin(f)
        return meridian ? [x*Math.cos(angle),y,x*Math.sin(angle)] : [x*Math.cos(angle),r*Math.sin(angle),y*Math.cos(angle)]
      })
      const sun=byId.get('sun')!
      if (!observer) {
        for (let i=1;i<=5;i++) line(ring(extent*i/5,0),'#72bbdb44')
        if (radius!==undefined && radius>0) {
          const r=radius*scale/extent
          const glow=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,r)
          glow.addColorStop(0,'#2c97cf11')
          glow.addColorStop(.9,'#41c3f52b')
          glow.addColorStop(1,'#68f3de66')
          ctx.fillStyle=glow
          ctx.beginPath()
          ctx.arc(w/2,h/2,r,0,Math.PI*2)
          ctx.fill()
          for (let i=0;i<8;i++) {
            line(ring(radius,i*Math.PI/8,true),'#79ffe746')
            line(ring(radius,(i-4)*Math.PI/8),'#79ffe73a')
          }
        }
        ctx.setLineDash([4,4])
        line([positionOf(a),[0,0,0],positionOf(b)],'#80cdec9e')
        ctx.setLineDash([])
        if (radius===undefined) line([positionOf(a),positionOf(b)],'#ffcc78',2)
      }
      targets.current=[]
      tags.current=[]
      const marked=Array.from(new Set([sun,a,b]))
      function point(body:SolarObject,p:Point,distance:number,focus=false,mag=1) {
        if (body===observer || !focus && marked.includes(body)) return
        const pt=project(offset(p,O))
        if (!pt || pt.x<0 || pt.x>w || pt.y<0 || pt.y>h) return
        const {x,y}=pt
        targets.current.push({x,y,body})
        const r=focus?4:clamp(2.2-mag*.18,.7,2.4)
        const color=body===sun?'#ffcd76':body===a?'#75f5de':body===b?'#ffaf89':tint(body)
        ctx.globalAlpha=focus ? 1 : radius!==undefined && distance>radius ? .34 : .86
        ctx.fillStyle=color
        ctx.beginPath()
        ctx.arc(x,y,r,0,Math.PI*2)
        ctx.fill()
        if (focus) {
          ctx.strokeStyle=color
          ctx.lineWidth=1.5
          ctx.beginPath()
          ctx.arc(x,y,8,0,Math.PI*2)
          ctx.stroke()
        }
      }
      const gpu=radius===undefined && sprites(ctx,cloud,state.current,w,h,false,observer?-1:extent)
      // Hit-test GPU sprites only on a click, not on every camera frame.
      projected.current=gpu?project:undefined
      if(!gpu) for (const star of stars) point(star.body,star.p,star.distance,false,star.mag)
      ctx.font='600 13px "Onest Variable", sans-serif'
      for (const body of marked) {
        if (body===observer) continue
        const p=positionOf(body)
        point(body,p,0,true)
        const pt=project(offset(p,O))
        if (!pt || pt.x<0 || pt.x>w || pt.y<0 || pt.y>h) continue
        const name=(radius===undefined ? body===a?'A · ':body===b?'B · ':'':'')+body.title
        const width=Math.min(w-12,ctx.measureText(name).width+14)
        const x=clamp(pt.x-width/2,4,w-width-4)
        const y=[pt.y-34,pt.y+12,pt.y-58,pt.y+36,pt.y-82,pt.y+60].find(y=>y>=3 && y+21<h &&
          tags.current.every(l=>l.x+l.width<x || x+width<l.x || Math.abs(l.y-y)>22))
        if (y===undefined) continue
        tags.current.push({x,y,width,body})
        ctx.fillStyle='#061522ed'
        ctx.fillRect(x,y,width,21)
        ctx.fillStyle='#e6f3ff'
        ctx.fillText(name,x+7,y+15,width-14)
      }
      ctx.globalAlpha=1
    }
    function wheel(e:WheelEvent) { e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)/400)) }
    let frame=0
    const request=()=>{ if(!frame) frame=requestAnimationFrame(()=>{frame=0;draw()}) }
    redraw.current=request
    const resize=new ResizeObserver(request)
    resize.observe(canvas)
    canvas.addEventListener('wheel',wheel,{passive:false})
    request()
    return ()=>{ cancelAnimationFrame(frame);resize.disconnect();canvas.removeEventListener('wheel',wheel) }
  },[stars,a,b,observer,radius,extent,cloud,byId])
  return <div className="stellar-canvas">
    <canvas role="img" tabIndex={0} ref={ref} aria-label={radius===undefined?t.starRuler:t.lightSphere}
      onKeyDown={e=>{
        if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','=','-'].includes(e.key)) return
        e.preventDefault()
        if (e.key==='Home') reset()
        else if (['+','=','-'].includes(e.key)) zoom(e.key!=='-'?1.3:1/1.3)
        else set(c=>({...c,yaw:c.yaw+(e.key==='ArrowRight' ? .14 : e.key==='ArrowLeft' ? -.14 : 0),
          pitch:c.pitch+(e.key==='ArrowUp' ? .14 : e.key==='ArrowDown' ? -.14 : 0)}))
      }}
      onPointerDown={e=>{
        if (e.button!==0) return
        touches.current.set(e.pointerId,[e.clientX,e.clientY])
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current={x:e.clientX,y:e.clientY,start:state.current}
        if(touches.current.size>1) drag.current=undefined
      }}
      onPointerMove={e=>{
        const d=drag.current
        const points=touches.current, prev=points.get(e.pointerId)
        if(!prev) return
        const other=[...points.entries()].find(([id])=>id!==e.pointerId)?.[1]
        points.set(e.pointerId,[e.clientX,e.clientY])
        if(other) zoom(Math.max(1,Math.hypot(e.clientX-other[0],e.clientY-other[1]))/Math.max(1,Math.hypot(prev[0]-other[0],prev[1]-other[1])))
        else if (d && e.isPrimary) set({...state.current,yaw:d.start.yaw+(e.clientX-d.x)/125,pitch:d.start.pitch+(e.clientY-d.y)/125})
      }}
      onPointerCancel={e=>{touches.current.delete(e.pointerId);drag.current=undefined}}
      onPointerUp={e=>{
        touches.current.delete(e.pointerId)
        const d=drag.current
        if (!d || !e.isPrimary) return
        drag.current=undefined
        if (Math.hypot(e.clientX-d.x,e.clientY-d.y)>5) return
        const rect=e.currentTarget.getBoundingClientRect()
        const x=e.clientX-rect.left,y=e.clientY-rect.top
        const label=tags.current.find(t=>x>=t.x && x<=t.x+t.width && y>=t.y && y<=t.y+21)
        if (label) { pick(label.body); return }
        let found:SolarObject|undefined, nearest=16
        for (const target of targets.current) {
          const distance=Math.hypot(target.x-x,target.y-y)
          if (distance<=nearest) {nearest=distance;found=target.body}
        }
        const project=projected.current
        if(project) cloud.forEach((star,i)=>{
          const p=project(star.p)
          if(!p) return
          const d=Math.hypot(p.x-x,p.y-y)
          if(d<nearest) {nearest=d;found=stars[i]!.body}
        })
        if (found) pick(found)
      }}/>
    <div className="stellar-tools">
      <button aria-label={t.zoomOut} onClick={()=>zoom(1/1.4)}><Minus/></button>
      <button aria-label={t.zoomIn} onClick={()=>zoom(1.4)}><Plus/></button>
      <button aria-label={observer?t.starFocus:t.resetView} onClick={reset}><RotateCcw/></button>
    </div>
  </div>
}
