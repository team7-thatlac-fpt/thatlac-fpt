import { type PointerEvent, useEffect, useRef, useState } from 'react'

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

// How far each layer follows the mouse: [selector, pixels per mouse x, pixels per mouse y]
const DEPTHS: [string, number, number][] = [
  ['.stars', -8, 0],
  ['.glow', -22, 0],
  ['.far', -10, 0],
  ['.mid', -20, 0],
  ['.near', -34, 0],
  ['.float-a', 18, 12],
  ['.float-b', 32, 20],
  ['.float-c', 46, 28],
]

// Nudges the photos with the mouse and rests the animations once the hero is out of sight.
// Scrolling needs no script: perf.css drives it with scroll timelines.
export function useParallax<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || reducedMotion() || !('IntersectionObserver' in window)) return
    const layers = DEPTHS.flatMap(([selector, x, y]) => {
      const node = element.querySelector<HTMLElement>(selector)
      return node ? [{ node, x, y }] : []
    })
    let frame = 0
    let visible = true
    let mouseX = 0
    let mouseY = 0
    const apply = () => {
      frame = 0
      for (const { node, x, y } of layers) node.style.translate = `${Math.round(mouseX * x)}px ${Math.round(mouseY * y)}px`
    }
    const onMove = (event: globalThis.PointerEvent) => {
      if (!visible || event.pointerType !== 'mouse') return
      mouseX = (event.clientX / window.innerWidth) * 2 - 1
      mouseY = (event.clientY / window.innerHeight) * 2 - 1
      if (!frame) frame = requestAnimationFrame(apply)
    }
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      element.classList.toggle('offscreen', !visible)
    })
    sight.observe(element)
    element.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      sight.disconnect()
      element.removeEventListener('pointermove', onMove)
    }
  }, [])
  return ref
}

// Marks <html> while the page is moving, so decorative loops can rest until it stops.
export function useScrollRest() {
  useEffect(() => {
    const root = document.documentElement
    let timer = 0
    const onScroll = () => {
      if (!timer) root.classList.add('scrolling')
      else window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        root.classList.remove('scrolling')
        timer = 0
      }, 160)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      root.classList.remove('scrolling')
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
}

// Fades an element in the first time it scrolls into view.
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || !('IntersectionObserver' in window) || reducedMotion()) return
    element.classList.add('reveal')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        element.classList.add('reveal-in')
        observer.disconnect()
      },
      { threshold: 0.08 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return ref
}

// Tilts a picture towards the mouse. Touch screens are left alone.
export const tilt = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - 0.5
    const y = (event.clientY - box.top) / box.height - 0.5
    event.currentTarget.style.setProperty('--tilt-x', `${(-y * 10).toFixed(2)}deg`)
    event.currentTarget.style.setProperty('--tilt-y', `${(x * 12).toFixed(2)}deg`)
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty('--tilt-x', '0deg')
    event.currentTarget.style.setProperty('--tilt-y', '0deg')
  },
}

export function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(0)
  useEffect(() => {
    const length = reducedMotion() ? 0 : duration
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const progress = length === 0 ? 1 : Math.min(1, (now - start) / length)
      setValue(Math.round(target * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])
  return value
}
