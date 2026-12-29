import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, CircleDashed, Cuboid, Eye, EyeOff, Minus, Plus, RotateCcw, Rotate3D } from 'lucide-react'
import { useLocale } from '../locale'
import { clamp, LY, type Frame } from '../scale'
import type { Language } from '../language'
import type { SolarObject } from '../data/solar'
import { IconButton } from '../Controls'
import { examples, levels, type Scene, type Level, type Camera, type Model } from './scene'
import { paint } from './draw'

const notes: Record<Level,string[]> = {
  planets: ['Орбиты J2000 · расстояния сжаты, размеры увеличены', 'J2000 orbits · compressed distances, enlarged bodies'],
  oort: ['Модель ледяной оболочки · 5–100 тыс. а.е. · внутренний диск увеличен', 'Model ice shell · 5,000–100,000 AU · enlarged inner disk'],
  stars: ['До 25 св. лет от Солнца · координаты J2000 · кольца через 5 св. лет', 'Within 25 ly of the Sun · J2000 coordinates · rings every 5 ly'],
  galaxy: ['Модель диска с перемычкой · около 100 тыс. св. лет в поперечнике', 'Barred disk model · about 100,000 light-years across'],
  group: ['Схема двух подгрупп · размеры галактик увеличены', 'Two subgroups · schematic positions, enlarged galaxies'],
  cluster: ['Модель скопления Девы · расположение галактик условно', 'Virgo Cluster model · galaxy positions are illustrative'],
  web: ['Модель нитей и войдов · подписи ведут к реальным примерам, положения условны', 'Filaments and voids · labels link to real examples, positions are illustrative'],
}
const angles: Record<Level,number[]> = {
  planets: [.07,.78,1.02], oort: [.33,.36,.86], stars: [.42,.42,.98], galaxy: [-.7,.58,1.08],
  group: [.03,.34,.96], cluster: [-.4,.57,1.12], web: [.08,.17,1.03],
}
const badge = ['J2000', '100 000 AU', '25 ly', '100 kly', '3 Mly', '54 Mly', '1 Gly']
export function initialScene(view: Frame): Level {
  const d = view.end
  return d < 5000 ? 'planets' : d <= 300000 && view.focus < 4*LY ? 'oort' : d <= 100*LY ? 'stars' : d <= 1e5*LY ? 'galaxy' :
    d <= 1e7*LY ? 'group' : d <= 4e8*LY ? 'cluster' : 'web'
}
export function initialCamera({level, example}: Model): Camera {
  const [yaw,pitch,zoom] = angles[level]
  return {yaw,pitch: example === 'm104' ? .17 : example === 'm31' ? .31 : pitch,zoom}
}

type Props = { model: Model; scene: Scene; camera: RefObject<Camera>; change: (m: Model) => void; blocked: boolean; back: () => void; detail: (b: SolarObject) => void; measure:()=>void }
export function Cosmos({ model, scene, camera, change, blocked, back, detail, measure }: Props) {
  const { t, lang, byId } = useLocale()
  const { level, cut = false, labels = true, example: selected = 'milky-way' } = model
  const [spin, setSpin] = useState(false)
  const labels3D = [t.planet,t.oort,t.nearbyStars,t.milkyWay,t.localGroup,t.clusters,t.web]
  const index = levels.indexOf(level)
  const focus = level === 'galaxy' && selected !== 'milky-way' ? byId.get(selected) : undefined
  const hint = scene.labels.length && labels ? t.controls3d : t.card3d
  const area = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLCanvasElement>(null)
  const redraw = useRef(()=>{})
  const points = useRef(new Map<number, [number,number]>())
  const tags = useRef<(HTMLButtonElement|null)[]>([])
  function switchTo(next: Level) {
    change({level:next})
  }
  function reset() {
    camera.current = initialCamera(model)
    redraw.current()
  }
  function zoom(amount: number) {
    camera.current.zoom = clamp(camera.current.zoom * amount, .35, 5)
    redraw.current()
  }
  function rotate(dx: number,dy: number) {
    camera.current.yaw += dx
    camera.current.pitch = clamp(camera.current.pitch+dy,-1.55,1.55)
    redraw.current()
  }
  useLayoutEffect(()=>{
    const canvas = stage.current!
    const ctx = canvas.getContext('2d')!
    const images: Record<string, HTMLImageElement> = {}
    let frame = 0, last = 0
    function request() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function draw(time: number) {
      frame = 0
      if (spin && !blocked && !document.hidden) {
        if (last && !points.current.size) camera.current.yaw += Math.min(64,time-last)*.00014
        last = time
        request()
      }
      paint(ctx,canvas.clientWidth,canvas.clientHeight,scene,camera.current,labels ? tags.current : [],images)
    }
    function resize() {
      const dpr = Math.min(2,window.devicePixelRatio || 1)
      canvas.width = canvas.clientWidth * dpr
      canvas.height = canvas.clientHeight * dpr
      ctx.setTransform(dpr,0,0,dpr,0,0)
      request()
    }
    function wheel(e: WheelEvent) {
      e.preventDefault()
      zoom(Math.exp(clamp(-e.deltaY*.0016,-.5,.5)))
    }
    function key(e: KeyboardEvent) {
      if (blocked || e.metaKey || e.ctrlKey || e.altKey) return
      switch (e.key) {
        case 'Escape': back(); break
        case 'ArrowLeft': rotate(-.14,0); break
        case 'ArrowRight': rotate(.14,0); break
        case 'ArrowUp': rotate(0,.14); break
        case 'ArrowDown': rotate(0,-.14); break
        case '+': case '=': zoom(1.2); break
        case '-': zoom(1/1.2); break
        case 'Home': reset(); break
        default: return
      }
      e.preventDefault()
    }
    for (const {id,diameter} of scene.labels) if (diameter && id !== 'proxima') {
      const img = new Image()
      img.onload = request
      img.src = '/planets/' + id + '.webp'
      images[id] = img
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    redraw.current=request
    const node = area.current!
    node.addEventListener('wheel',wheel,{passive:false})
    window.addEventListener('keydown',key)
    document.addEventListener('visibilitychange',request)
    return ()=>{
      for (const img of Object.values(images)) img.onload=null
      observer.disconnect()
      cancelAnimationFrame(frame)
      node.removeEventListener('wheel',wheel)
      window.removeEventListener('keydown',key)
      document.removeEventListener('visibilitychange',request)
    }
  },[scene,labels,level,spin,blocked])

  useLayoutEffect(()=>{
    const nav = document.querySelector<HTMLElement>('.scene-nav')
    const tab = nav?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (nav && tab) nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth)/2
  },[level,lang])

  const ref = ['earth','oort-cloud','proxima',selected,'local-group','virgo-cluster','sloan-wall'][index]
  return <main className={'cosmos-view level-' + level}>
    <div className="scene-bar">
      <button className="return-line" onClick={back}><ArrowLeft />{t.toLine}</button>
      <div className="scene-tools">
        {(level === 'oort' || level === 'web') && <IconButton label={t.crossSection} active={cut} action={()=>change({...model,camera:camera.current,cut:!cut})}><CircleDashed /></IconButton>}
        {!!scene.labels.length && <IconButton label={t.labels3d} active={labels} action={()=>change({...model,camera:camera.current,labels:!labels})}>{labels ? <Eye /> : <EyeOff />}</IconButton>}
        <IconButton label={t.rotate} active={spin} action={()=>setSpin(!spin)}><Rotate3D /></IconButton>
        <IconButton label={t.resetView} action={reset}><RotateCcw /></IconButton>
      </div>
    </div>
    <div className="scene-info">
      <div className="scene-code"><Cuboid />3D <span>{String(index+1).padStart(2,'0')} / 07</span></div>
      <h1>{focus?.title ?? labels3D[index]}</h1>
      {level==='stars' && <div className="variants"><button onClick={measure}>{t.starRuler}</button></div>}
      <p>{focus ? (lang === 'ru' ? 'Модель формы по типу галактики' : 'Shape modeled from galaxy type') + ' · OpenNGC ' + focus.deep?.[10] : notes[level][lang === 'ru' ? 0 : 1]}</p>
      {level==='galaxy' && <div className="variants">
        {examples.map(id=><button key={id} aria-pressed={id===selected} onClick={()=>change({level,example:id})}>{id==='milky-way'?t.milkyWay:id.toUpperCase()}</button>)}
      </div>}
    </div>
    <div className="scene-stage" ref={area}>
      <canvas ref={stage} role="img" aria-label={t.view3d + ' · ' + (focus?.title ?? labels3D[index])} aria-description={hint}
        onPointerDown={e=>{
          if (e.button!==0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          points.current.set(e.pointerId,[e.clientX,e.clientY])
        }}
        onLostPointerCapture={e=>points.current.delete(e.pointerId)}
        onPointerMove={e=>{
          const active=points.current, prev=active.get(e.pointerId)
          if (!prev) return
          const other=[...active.entries()].find(([id])=>id!==e.pointerId)?.[1]
          if (other) {
            const distance=(x:number,y:number)=>Math.max(1,Math.hypot(x-other[0],y-other[1]))
            zoom(distance(e.clientX,e.clientY)/distance(...prev))
          } else rotate((prev[0]-e.clientX)*.007,(e.clientY-prev[1])*.007)
          active.set(e.pointerId,[e.clientX,e.clientY])
        }}/>
      {labels && scene.labels.map(({id},i)=><button key={id} className="scene-tag" ref={node=>{tags.current[i]=node}}
        onClick={()=>detail(byId.get(id)!)}>{byId.get(id)!.title}</button>)}
      <div className="scene-zoom">
        <IconButton label={t.zoomIn} action={()=>zoom(1.25)}><Plus /></IconButton>
        <IconButton label={t.zoomOut} action={()=>zoom(.8)}><Minus /></IconButton>
      </div>
    </div>
    <div className="scene-footer">
      <span>{hint}</span>
      <button className="scene-card" onClick={()=>detail(byId.get(ref)!)}>{byId.get(ref)!.title}<ChevronRight /></button>
    </div>
    <div className="scene-steps">
      <IconButton label={t.previousResult} action={()=>switchTo(levels[index-1])} disabled={!index}><ChevronLeft /></IconButton>
      <nav className="scene-nav" aria-label={t.view3d}>
        {levels.map((s,i)=><button key={s} onClick={()=>switchTo(s)} aria-pressed={level===s}>
          <span>{labels3D[i]}</span><small>{sceneScale(i,lang)}</small>
        </button>)}
      </nav>
      <IconButton label={t.nextResult} action={()=>switchTo(levels[index+1])} disabled={index===levels.length-1}><ChevronRight /></IconButton>
    </div>
  </main>
}

function sceneScale(i: number,lang: Language) {
  return lang==='en' ? badge[i] : ['J2000','100 тыс. а.е.','25 св. лет','100 тыс. св. лет','3 млн св. лет','54 млн св. лет','1 млрд св. лет'][i]
}
