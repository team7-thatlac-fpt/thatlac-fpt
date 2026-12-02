import { type PointerEvent, useEffect, useRef, useState } from 'react'

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

// How far each layer moves: [selector, pixels per mouse x, per mouse y, per scrolled pixel]
const DEPTHS: [string, number, number, number][] = [
  ['.sky', 0, 0, 0.35],
  ['.stars', -8, 0, 0.45],
  ['.glow', -22, 0, 0.25],
  ['.far', -10, 0, 0.22],
  ['.mid', -20, 0, 0.12],
  ['.near', -34, 0, 0.02],
  ['.float-a', 26, 18, -0.18],
  ['.float-b', 46, 30, -0.34],
  ['.float-c', 62, 42, -0.5],
  ['.hero-text', 0, 0, 0.12],
]

// Moves the layers with scroll and pointer, and pauses everything once the hero is out of sight.
export function useParallax<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || reducedMotion() || !('IntersectionObserver' in window)) return
    const layers = DEPTHS.flatMap(([selector, x, y, s]) => {
      const node = element.querySelector<HTMLElement | SVGElement>(selector)
      return node ? [{ node, x, y, s }] : []
    })
    let frame = 0
    let visible = true
    let mouseX = 0
    let mouseY = 0
    const apply = () => {
      frame = 0
      const scroll = Math.min(window.scrollY, 900)
      for (const { node, x, y, s } of layers) {
        node.style.translate = `${(mouseX * x).toFixed(1)}px ${(mouseY * y + scroll * s).toFixed(1)}px`
      }
    }
    const schedule = () => {
      if (!frame && visible) frame = requestAnimationFrame(apply)
    }
    const onMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      mouseX = (event.clientX / window.innerWidth) * 2 - 1
      mouseY = (event.clientY / window.innerHeight) * 2 - 1
      schedule()
    }
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      element.classList.toggle('offscreen', !visible)
      schedule()
    })
    sight.observe(element)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      sight.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])
  return ref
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
