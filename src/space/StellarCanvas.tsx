import { useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import type { Point } from '../orbits'
import type { SolarObject } from '../data/solar'
import { useLocale } from '../locale'
import { clamp } from '../scale'
import { tint, type Camera } from './scene'
import { offset, positionOf } from './stellar'

export type StarPoint = { body:SolarObject; p:Point; distance:number }
type Target = { x:number; y:number; body:SolarObject }

export function StellarCanvas({ stars, a, b, observer, radius, extent, pick }: {
  stars:StarPoint[]; a:SolarObject; b:SolarObject; observer?:SolarObject
  radius?:number; extent:number; pick:(body:SolarObject)=>void
}) {
  const {t,byId} = useLocale()
  const ref = useRef<HTMLCanvasElement>(null)
  const targets = useRef<Target[]>([])
  const tags = useRef<(Target & {width:number})[]>([])
  const drag = useRef<{x:number;y:number;start:Camera}>(undefined)
  const [camera,set] = useState<Camera>({yaw:.25,pitch:.42,zoom:1})
  const zoom = (factor:number)=>set(c=>({...c,zoom:clamp(c.zoom*factor,.48,18)}))
  function reset() {
    if (!observer) return set({yaw:.25,pitch:.42,zoom:1})
    const [x,y,z] = offset(positionOf(observer===a?b:a),positionOf(observer))
    set({yaw:Math.atan2(-x,z),pitch:Math.atan2(y,Math.hypot(x,z)),zoom:1})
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
      const {yaw,pitch,zoom}=camera
      const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
      const scale=Math.min(w,h)*.42*zoom
      // Orthographic world view or perspective from the selected star.
      function project([x,y,z]:Point) {
        const u=x*c+z*s, d=z*c-x*s, v=y*cp-d*sp, depth=d*cp+y*sp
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
      function point(body:SolarObject,p:Point,distance:number,focus=false) {
        if (body===observer || !focus && marked.includes(body)) return
        const pt=project(offset(p,O))
        if (!pt || pt.x<0 || pt.x>w || pt.y<0 || pt.y>h) return
        const {x,y}=pt
        targets.current.push({x,y,body})
        const r=focus?4:clamp(2.2-(body.star?.[6]??1)*.18,.7,2.4)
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
      for (const star of stars) point(star.body,star.p,star.distance)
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
    const resize=new ResizeObserver(draw)
    resize.observe(canvas)
    canvas.addEventListener('wheel',wheel,{passive:false})
    draw()
    return ()=>{ resize.disconnect();canvas.removeEventListener('wheel',wheel) }
  },[stars,a,b,observer,radius,extent,camera,byId])
  return <div className="stellar-canvas">
    <canvas tabIndex={0} ref={ref} aria-label={radius===undefined?t.starRuler:t.lightSphere}
      onKeyDown={e=>{
        if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-'].includes(e.key)) return
        e.preventDefault()
        if (e.key==='Home') reset()
        else if (['+','-'].includes(e.key)) zoom(e.key==='+'?1.3:1/1.3)
        else set({...camera,yaw:camera.yaw+(e.key==='ArrowRight' ? .14 : e.key==='ArrowLeft' ? -.14 : 0),
          pitch:camera.pitch+(e.key==='ArrowUp' ? .14 : e.key==='ArrowDown' ? -.14 : 0)})
      }}
      onPointerDown={e=>{
        if (!e.isPrimary || e.button!==0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current={x:e.clientX,y:e.clientY,start:camera}
      }}
      onPointerMove={e=>{
        const d=drag.current
        if (d && e.isPrimary) set({...camera,yaw:d.start.yaw+(e.clientX-d.x)/125,pitch:d.start.pitch+(e.clientY-d.y)/125})
      }}
      onPointerCancel={()=>{drag.current=undefined}}
      onPointerUp={e=>{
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
        if (found) pick(found)
      }}/>
    <div className="stellar-tools">
      <button aria-label={t.zoomOut} onClick={()=>zoom(1/1.4)}><Minus/></button>
      <button aria-label={t.zoomIn} onClick={()=>zoom(1.4)}><Plus/></button>
      <button aria-label={observer?t.starFocus:t.resetView} onClick={reset}><RotateCcw/></button>
    </div>
  </div>
}
