import { reducedMotion } from '../motion'
import { planetPosition } from '../orbits'
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, CircleDashed, Cuboid, Eye, EyeOff, Minus, Plus, RotateCcw, Rotate3D } from 'lucide-react'
import { useLocale } from '../locale'
import { clamp } from '../scale'
import type { Language } from '../language'
import type { SolarObject } from '../data/solar'
import { IconButton } from '../Controls'
import { initialCamera, examples, levels, type Scene, type Level, type Camera, type Model } from './scene'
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
const badge = ['J2000', '100 000 AU', '25 ly', '100 kly', '3 Mly', '54 Mly', '1 Gly']
type Props = { model: Model; scene: Scene; camera: RefObject<Camera>; change: (m: Model) => void; blocked: boolean; back: () => void; detail: (b: SolarObject) => void; measure:()=>void }
export function Cosmos({ model, scene, camera, change, blocked, back, detail, measure }: Props) {
  const { t, lang, byId } = useLocale()
  const { level, cut = false, labels = true, example: selected = 'milky-way' } = model
  const [spin, setSpin] = useState(false)
  const [day,setDay]=useState(model.date??'2000-01-01')
  const [animate,play]=useState(false)
  const flags=useRef({spin,blocked,labels,cut,day})
  flags.current={spin,blocked,labels,cut,day}
  useEffect(()=>{
    if(!animate || blocked) return
    const id=setInterval(()=>setDay(d=>d>='3000-12-30'?'0001-01-01':new Date(Date.parse(d)+2*86400000).toISOString().slice(0,10)),reducedMotion()?400:80)
    return ()=>clearInterval(id)
  },[animate,blocked])
  useLayoutEffect(()=>{redraw.current()},[labels,spin,blocked,cut,day])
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
      const {spin,blocked,labels,cut,day}=flags.current
      if (spin && !blocked && !document.hidden) {
        if (last && !points.current.size) camera.current.yaw += Math.min(64,time-last)*(reducedMotion() ? .00004:.00014)
        last = time
        request()
      }
      if (level==='planets') for(const label of scene.labels) if(label.id!=='sun') label.p=planetPosition(label.id,day)
      paint(ctx,canvas.clientWidth,canvas.clientHeight,scene,camera.current,labels ? tags.current : [],images,level==='web' && cut)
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
      if (flags.current.blocked || e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return
      if (['ArrowUp','ArrowDown'].includes(e.key) && document.documentElement.scrollHeight>innerHeight && e.target!==canvas) return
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
  },[scene,level])

  useLayoutEffect(()=>{
    const nav = document.querySelector<HTMLElement>('.scene-nav')
    const tab = nav?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (nav && tab) nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth)/2
  },[level,lang])

  const ref = ['earth','oort-cloud','proxima',selected,'local-group','virgo-cluster','sloan-wall'][index]!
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
      <details className="scene-table"><summary>{t.dataTable}</summary><table>
        <caption>{t.view3d}</caption><tbody>{scene.labels.map(({id})=><tr key={id}><th>{byId.get(id)?.title??id}</th><td>{byId.get(id)?.au.toLocaleString(lang)} {t.au}</td></tr>)}</tbody>
      </table></details>
      <div className="scene-code"><Cuboid />3D <span>{String(index+1).padStart(2,'0')} / 07</span></div>
      <h1 tabIndex={-1}>{focus?.title ?? labels3D[index]}</h1>
      {level==='planets' && <div className="variants orbit-date" title={t.approxJpl}>
        <input type="date" aria-label={t.orbitDate} value={day} min="0001-01-01" max="3000-12-31" onChange={e=>{
          if (e.target.value && e.target.validity.valid) { play(false); setDay(e.target.value); change({...model,date:e.target.value,camera:{...camera.current}}) }
        }}/>
        <button aria-pressed={animate} onClick={()=>play(!animate)}>{animate?t.pauseEvents:t.playOrbits}</button>
      </div>}
      {level==='stars' && <div className="variants"><button onClick={measure}>{t.starRuler}</button></div>}
      <p>{focus ? (lang === 'ru' ? 'Модель формы по типу галактики' : 'Shape modeled from galaxy type') + ' · OpenNGC ' + focus.deep?.[10] : notes[level][lang === 'ru' ? 0 : 1]}</p>
      {level==='galaxy' && <div className="variants">
        {examples.map(id=><button key={id} aria-pressed={id===selected} onClick={()=>change({level,example:id})}>{id==='milky-way'?t.milkyWay:id.toUpperCase()}</button>)}
      </div>}
    </div>
    <div className="scene-stage" ref={area}>
      <canvas tabIndex={0} ref={stage} role="img" aria-label={t.view3d + ' · ' + (focus?.title ?? labels3D[index])} aria-description={hint}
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
      <IconButton label={t.previousResult} action={()=>switchTo(levels[index-1]!)} disabled={!index}><ChevronLeft /></IconButton>
      <nav className="scene-nav" aria-label={t.view3d}>
        {levels.map((s,i)=><button key={s} onClick={()=>switchTo(s)} aria-pressed={level===s}>
          <span>{labels3D[i]}</span><small>{sceneScale(i,lang)}</small>
        </button>)}
      </nav>
      <IconButton label={t.nextResult} action={()=>switchTo(levels[index+1]!)} disabled={index===levels.length-1}><ChevronRight /></IconButton>
    </div>
  </main>
}

function sceneScale(i: number,lang: Language) {
  return lang==='en' ? badge[i] : ['J2000','100 тыс. а.е.','25 св. лет','100 тыс. св. лет','3 млн св. лет','54 млн св. лет','1 млрд св. лет'][i]
}
