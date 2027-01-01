import { useLayoutEffect, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type MouseEvent } from 'react'
import { frame, clamp, limit, zoom, type Domain, type Frame, type View } from './scale'

export function useWidth() {
  const [width, setWidth] = useState(window.innerWidth)
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth)
    window.addEventListener('resize', resize)
    resize()
    return () => window.removeEventListener('resize', resize)
  }, [])
  return width
}

type Point = { x: number; y: number }
const midpoint = (a: Point, b: Point) => (a.x + b.x) / 2
const separation = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function useNavigation(view: Frame, domain: Domain, change: (v: View) => void, blocked: boolean, turnCards?: (delta: number) => void) {
  const element = useRef<HTMLElement>(null)
  const points = useRef(new Map<number, Point>())
  const dragged = useRef(false)
  const origin = useRef(0)
  const vertical=useRef(false)
  const cardSwipe = useRef<Point | null>(null)
  const latest = useRef({ view, domain, change })
  const pending = useRef(0)
  latest.current = { view: pending.current ? latest.current.view : view, domain, change }
  const dragFocus = useRef(0)

  function go(next: View) {
    const value = limit(next, domain)
    latest.current.view = frame(value,domain)
    if (!pending.current) pending.current=requestAnimationFrame(()=>{
      pending.current=0
      const {focus,span}=latest.current.view
      latest.current.change({focus,span})
    })
  }

  useLayoutEffect(() => {
    const node = element.current
    if (!node || blocked) return
    let scroll: { time: number; focus: number; span: number } | undefined
    const wheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('[data-controls]') || (document.documentElement.scrollHeight > innerHeight && !(e.target as Element).closest('.diagram, .ruler, .events'))) return
      e.preventDefault()
      const { view: f, domain: d } = latest.current
      const scale = e.deltaMode === 1 ? 17 : 1
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        const dx = (e.shiftKey ? e.deltaY || e.deltaX : e.deltaX) * scale
        const start = scroll && scroll.span === f.span && e.timeStamp - scroll.time < 250 ? scroll.focus : f.focus
        const focus = clamp(start + f.span * dx / node.clientWidth, d.min, d.max)
        scroll = { time:e.timeStamp, focus, span:f.span }
        go({ focus, span: f.span })
      } else {
        scroll = undefined
        const factor = Math.exp(clamp(e.deltaY * scale * (e.ctrlKey ? 0.016 : 0.0037), -1, 1))
        go(zoom(f, d, factor, (e.clientX - node.getBoundingClientRect().left) / node.clientWidth))
      }
    }
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.isComposing) return
      const { view: f, domain: d } = latest.current
      scroll = undefined
      const inc = f.span * (e.shiftKey ? 0.5 : 0.1)
      switch (e.key) {
        case 'ArrowLeft': go({ ...f, focus: f.focus - inc }); break
        case 'ArrowRight': go({ ...f, focus: f.focus + inc }); break
        case 'Home': go({ ...f, focus: d.min }); break
        case 'End': go({ ...f, focus: d.max }); break
        case '+': case '=': go(zoom(f, d, 0.5)); break
        case '-': go(zoom(f, d, 2)); break
        default: return
      }
      e.preventDefault()
    }
    node.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      node.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
      cancelAnimationFrame(pending.current)
      pending.current=0
      points.current.clear()
    }
  }, [blocked, domain.min, domain.max, domain.minSpan])

  function down(e: ReactPointerEvent<HTMLElement>) {
    if (e.button !== 0 || (e.target as Element).closest('[data-controls]')) return
    const active = points.current
    cardSwipe.current = !active.size && turnCards && e.pointerType === 'touch' && (e.target as Element).closest('.event-card') ?
      {x:e.clientX, y:e.clientY} : null
    if (!active.size) {
      dragged.current = false
      vertical.current=false
      origin.current = e.clientX
      dragFocus.current = latest.current.view.focus
    }
    if (active.size >= 2) return
    active.set(e.pointerId, { x: e.clientX, y: e.clientY })
    // Capture on the original target so that a click still belongs to the event button.
    ;(e.target as Element).setPointerCapture(e.pointerId)
  }

  function move(e: ReactPointerEvent<HTMLElement>) {
    const active = points.current
    const prev = active.get(e.pointerId)
    if (!prev) return
    const f = latest.current.view
    const other = [...active.entries()].find(([id]) => id !== e.pointerId)?.[1]
    if(!other && e.pointerType==='touch' && document.documentElement.scrollHeight>innerHeight &&
      (vertical.current || !dragged.current && Math.abs(e.clientY-prev.y)>Math.max(3,Math.abs(e.clientX-prev.x)))) {
      vertical.current=dragged.current=true
      window.scrollBy(0,prev.y-e.clientY)
      active.set(e.pointerId,{x:e.clientX,y:e.clientY})
      return
    }
    if (!dragged.current && !other && Math.abs(e.clientX - origin.current) < 4) return
    if (!dragged.current) e.currentTarget.setPointerCapture(e.pointerId)
    dragged.current = true
    const width = e.currentTarget.clientWidth
    const now = { x: e.clientX, y: e.clientY }
    active.set(e.pointerId, now)
    if (cardSwipe.current) return
    if (other) {
      const factor = Math.max(12, separation(other, prev)) / Math.max(12, separation(other, now))
      const next = zoom(f, domain, factor, midpoint(prev, other) / width)
      go({ focus: next.focus + (prev.x - now.x) / 2 / width * next.span, span: next.span })
    } else {
      go({ focus: dragFocus.current + (origin.current - now.x) / width * f.span, span: f.span })
    }
  }

  function end(e: ReactPointerEvent) {
    const swipe = cardSwipe.current
    cardSwipe.current = null
    if (swipe && !vertical.current && e.type === 'pointerup') {
      const dx = swipe.x - e.clientX
      if (Math.abs(dx) > Math.max(50, Math.abs(swipe.y-e.clientY)*1.5)) turnCards?.(Math.sign(dx))
    }
    points.current.delete(e.pointerId)
    const rest = points.current.values().next().value
    if (rest) {
      origin.current = rest.x
      dragFocus.current = latest.current.view.focus
    }
  }

  function click(e: MouseEvent) {
    if (e.detail && dragged.current && !(e.target as Element).closest('[data-controls]')) {
      e.stopPropagation()
      e.preventDefault()
    }
  }

  return { ref: element, onPointerDown: down, onPointerMove: move, onPointerUp: end, onPointerCancel: end, onClickCapture: click }
}
