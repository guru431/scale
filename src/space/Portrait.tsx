import { useLayoutEffect, useRef } from 'react'
import type { SolarObject } from '../data/solar'
import { morphology } from '../data/universe'
import { paint } from './draw'
import { randomSeed, sceneFor, tau, tint, type Level } from './scene'

const shapes: Partial<Record<SolarObject['kind'],Level>> = {
  galaxy:'galaxy', cluster:'cluster', group:'group', filament:'web', void:'web', cosmos:'web',
}

// A seeded drawing is explicitly labeled as a diagram. No surface map is implied.
export function Portrait({body}: {body: SolarObject}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const canvas=ref.current!, c=canvas.getContext('2d')!
    c.reset()
    const rnd=randomSeed(body.id)
    const level=shapes[body.kind]
    if (level) {
      const model=sceneFor(level,[],body.kind==='void',body)
      const ratio=body.deep?.[8] && body.deep[7] ? body.deep[8]/body.deep[7] : .52
      const pitch=level==='galaxy' && morphology(body.deep?.[10] ?? '') !== 'elliptical' ? Math.asin(Math.min(1,ratio)) : .3+rnd()*.8
      c.save()
      c.translate(480,270)
      c.rotate(body.deep?.[9] != null ? (90-body.deep[9])*Math.PI/180 : (rnd()-.5)*.8)
      c.translate(-480,-270)
      paint(c,960,540,model,{pitch,yaw:rnd()*tau,zoom:level==='galaxy' ? .92 : 1.15})
      c.restore()
      return
    }
    const star=body.kind==='star'
    const ring=body.kind==='region'
    const active=body.kind==='blackHole' || body.kind==='quasar'
    const color=tint(body)
    c.translate(480,270)
    c.rotate((rnd()-.5)*1.5)
    const halo=c.createRadialGradient(0,0,90,0,0,395)
    halo.addColorStop(0,color+'99')
    halo.addColorStop(.4,color+'26')
    halo.addColorStop(1,color+'00')
    if (star || active || ring) {
      c.fillStyle=halo
      c.fillRect(-400,-400,800,800)
    }
    if (body.kind==='probe') {
      c.rotate(-.6)
      c.fillStyle='#809cba'
      c.fillRect(-240,-4,480,8)
      c.fillStyle='#dfb56d'
      c.fillRect(-69,-33,138,88)
      c.fillStyle='#b8c5d5'
      c.beginPath()
      c.ellipse(0,-18,158,87,0,0,tau)
      c.fill()
      const dish=c.createLinearGradient(-125,-89,137,32)
      dish.addColorStop(0,'#1d334c')
      dish.addColorStop(1,'#faf9ef')
      c.fillStyle=dish
      c.beginPath()
      c.ellipse(0,-30,156,76,0,0,tau)
      c.fill()
      c.strokeStyle='#e7e6de'
      c.lineWidth=5
      c.beginPath()
      c.moveTo(-110,-24)
      c.lineTo(0,-164)
      c.lineTo(104,-24)
      c.stroke()
      c.fillRect(-12,-173,24,24)
      return
    }
    if (body.kind==='comet') {
      c.strokeStyle='#99e7ff28'
      for (let j=0;j<320;j++) {
        c.beginPath()
        c.moveTo(-20,0)
        c.quadraticCurveTo(180,40*rnd(),530,(rnd()-.35)*245)
        c.stroke()
      }
      c.scale(.48,.48)
    }
    if (active || ring) {
      c.scale(1,.24+rnd()*.34)
      c.globalCompositeOperation='lighter'
      for (let j=0;j<550;j++) {
        c.strokeStyle=j%4 ? color+'19' : '#c1e7ff22'
        c.beginPath()
        c.arc(0,0,110+Math.pow(rnd(),2)*233,rnd()*tau,rnd()*tau)
        c.stroke()
      }
      c.globalCompositeOperation='source-over'
      c.resetTransform()
      c.translate(480,270)
      c.fillStyle=body.kind==='quasar'?'#fffbdd':'#04070d'
      c.shadowColor=color
      c.shadowBlur=42
      c.beginPath()
      c.arc(0,0,81,0,tau)
      c.fill()
      return
    }
    if (!star && body.kind!=='moon') c.scale(1,.6+rnd()*.34)
    c.beginPath()
    const phase=rnd()*tau
    for (let j=0;j<=240;j++) {
      const a=j*tau/240
      const r=star ? 165 : 164+Math.sin(3*a+phase)*12+Math.sin(7*a)*5+4*rnd()
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
    }
    c.closePath()
    c.clip()
    c.fillStyle=star?color:['#a99580','#958d88','#b7a593','#b4bbcd'][Math.floor(rnd()*4)]!
    c.fillRect(-200,-200,400,400)
    for (let j=0;j<2200;j++) {
      const x=rnd()*364-182,y=rnd()*364-182,r=rnd()**9*8+1
      c.fillStyle=rnd()>.5?'#fffbd834':'#29141324'
      c.beginPath()
      c.arc(x,y,r,0,tau)
      c.fill()
    }
    if (!star) for (let j=0;j<290;j++) {
      const x=rnd()*330-165,y=rnd()*330-165,r=rnd()**6*18+1
      c.fillStyle='#ffebcc5a'
      c.beginPath()
      c.arc(x+1,y+1,r,0,tau)
      c.fill()
      c.fillStyle='#372d2b88'
      c.beginPath()
      c.arc(x,y,r,0,tau)
      c.fill()
    }
    const light=star ? c.createRadialGradient(0,0,5,0,0,166) : c.createRadialGradient(-116,-102,8,-93,-80,267)
    light.addColorStop(0,star?'#ffffffab':'#fffad27a')
    light.addColorStop(.6,star?'#fffdda4f':'#0a111934')
    light.addColorStop(1,star?'#4b0d3530':'#020412fc')
    c.fillStyle=light
    c.fillRect(-210,-210,420,420)
  },[body.id])
  return <canvas ref={ref} className="space-portrait" width={960} height={540} aria-hidden="true" />
}
