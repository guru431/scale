import { sprites as drawSprites } from './sprites'
import { project, type Camera, type Scene } from './scene'
import { clamp } from '../scale'

const sprites = new Map<string,HTMLCanvasElement>()
function halo(color: string) {
  let sprite = sprites.get(color)
  if (sprite) return sprite
  sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const c = sprite.getContext('2d')!
  const g = c.createRadialGradient(32,32,0,32,32,32)
  for (const [k,v] of [[0,'ff'],[.11,'ca'],[.25,'71'],[.55,'22'],[1,'00']] as const) g.addColorStop(k,color+v)
  c.fillStyle = g
  c.fillRect(0,0,64,64)
  sprites.set(color,sprite)
  return sprite
}

export function paint(ctx: CanvasRenderingContext2D, width: number, height: number, scene: Scene, camera: Camera,
  labels: (HTMLButtonElement | null)[] = [], images: Record<string,HTMLImageElement> = {}, cut=false) {
  const view = project(camera,width,height)
  ctx.clearRect(0,0,width,height)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const {path,color} of scene.lines) {
    ctx.beginPath()
    for (const p of path) {
      const [x,y] = view(p)
      ctx.lineTo(x,y)
    }
    ctx.lineWidth = 1
    ctx.strokeStyle = color
    ctx.stroke()
  }
  const scale = clamp(Math.min(width,height)/590,.51,1.35) * Math.sqrt(camera.zoom)
  if (!drawSprites(ctx,scene.dots,camera,width,height,cut)) for (const star of scene.dots) {
    if (cut && star.p[2]>.2) continue
    const [x,y,k] = view(star.p)
    const s = star.size * scale * k
    if (x < -s || x > width+s || y < -s || y > height+s) continue
    ctx.globalAlpha = star.alpha
    if (s < 2.4) {
      ctx.fillStyle = star.color
      ctx.fillRect(x,y,Math.max(.7,s*.68),Math.max(.7,s*.68))
    } else ctx.drawImage(halo(star.color),x-s/2,y-s/2,s,s)
  }
  ctx.globalAlpha = 1
  const hits = scene.labels.map(({p,id,diameter},i) => {
    const [x,y,k] = view(p)
    const size = (diameter ?? 0) * k * scale
    return {x,y,k,id,i,size}
  })
  for (const {x,y,id,size} of [...hits].sort((a,b)=>a.k-b.k)) {
    if (!size) continue
    const sun = id === 'sun'
    const glow = size * (sun ? 5.3 : 2)
    ctx.drawImage(halo(sun ? '#ff7d24' : id === 'proxima' ? '#ff6333' : '#6abaff'),x-glow/2,y-glow/2,glow,glow)
    const image = images[id]
    if (image?.naturalWidth) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.drawImage(image,x-size/2,y-size/2,size,size)
      ctx.globalCompositeOperation = 'lighter'
    }
  }
  ctx.restore()
  if (!labels.length) return
  const placed: [number,number,number,number][] = []
  ctx.lineWidth = 1
  const sizes=labels.map(button=>button && [button.offsetWidth,button.offsetHeight] as const)
  for (const {x,y,i,size} of hits) {
    const button = labels[i]
    if (!button) continue
    const [w,h]=sizes[i]!
    const offset = size/2 + (size ? 12 : 22)
    const centered = clamp(x-w/2,6,width-w-6)
    const candidates:[number,number][] = [
      [centered,y+offset],[centered,y-offset-h],
      [x+offset,y-h/2],[x-offset-w,y-h/2],
      [centered,y+offset+34],[centered,y-offset-h-34],
      [x+offset,y+offset],[x-offset-w,y+offset],[x+offset,y-offset-h],[x-offset-w,y-offset-h],
      [centered,y+offset+68],[centered,y-offset-h-68],
    ]
    const slot = candidates.find(([l,t])=>l>4 && l+w<width-4 && t>4 && t+h<height-4 &&
      !(l+w>width-54 && (width<735 ? t+h>height-82 : Math.abs(t+h/2-height/2)<65)) &&
      !placed.some(([a,b,c,d])=>l+w+5>a && l<c+5 && t+h+4>b && t<d+4) &&
      !hits.some(p=>Math.abs(p.x-l-w/2)<w/2+p.size/2+2 && Math.abs(p.y-t-h/2)<h/2+p.size/2+2))
    if (!slot || x<0 || y<0 || x>width || y>height) {
      button.style.visibility='hidden'
      continue
    }
    const [left,top] = slot
    placed.push([left,top,left+w,top+h])
    button.style.visibility='visible'
    button.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)'
    ctx.strokeStyle='#c9e6ff80'
    ctx.beginPath()
    const tx=clamp(x,left+5,left+w-5), ty=clamp(y,top+5,top+h-5)
    const angle=Math.atan2(ty-y,tx-x)
    ctx.moveTo(x+Math.cos(angle)*size/2,y+Math.sin(angle)*size/2)
    ctx.lineTo(tx,ty)
    ctx.stroke()
    if (!size) {
      ctx.fillStyle='#bcfff6'
      ctx.beginPath()
      ctx.arc(x,y,2.4,0,Math.PI*2)
      ctx.fill()
    }
  }
}
