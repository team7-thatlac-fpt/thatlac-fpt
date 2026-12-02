import { useEffect, useRef } from 'react'

// A drifting network of points that links up around the mouse.
export function Constellation() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let width = 0
    let height = 0
    const mouse = { x: -999, y: -999 }
    let points: { x: number; y: number; vx: number; vy: number }[] = []

    let tint = '170, 190, 255'
    const readTint = () => {
      tint = getComputedStyle(canvas).getPropertyValue('--net').trim() || tint
    }
    const themeWatcher = new MutationObserver(readTint)
    themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const resize = () => {
      readTint()
      width = canvas.offsetWidth
      height = canvas.offsetHeight
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = width * ratio
      canvas.height = height * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      points = Array.from({ length: Math.min(90, Math.floor(width / 15)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.8,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
      }))
    }

    const link = (ax: number, ay: number, bx: number, by: number, reach: number, color: string) => {
      const distance = Math.hypot(ax - bx, ay - by)
      if (distance > reach) return
      context.strokeStyle = `rgba(${color}, ${(1 - distance / reach) * 0.5})`
      context.beginPath()
      context.moveTo(ax, ay)
      context.lineTo(bx, by)
      context.stroke()
    }

    const draw = () => {
      context.clearRect(0, 0, width, height)
      points.forEach((p, i) => {
        p.x = (p.x + p.vx + width) % width
        p.y = (p.y + p.vy + height) % height
        context.fillStyle = `rgba(${tint}, 0.85)`
        context.beginPath()
        context.arc(p.x, p.y, 1.6, 0, Math.PI * 2)
        context.fill()
        for (let j = i + 1; j < points.length; j++) link(p.x, p.y, points[j].x, points[j].y, 105, tint)
        link(p.x, p.y, mouse.x, mouse.y, 190, '255,170,100')
      })
      frame = requestAnimationFrame(draw)
    }

    const onMove = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      mouse.x = event.clientX - box.left
      mouse.y = event.clientY - box.top
    }

    resize()
    draw()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      themeWatcher.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return <canvas ref={ref} className="constellation" aria-hidden="true" />
}
