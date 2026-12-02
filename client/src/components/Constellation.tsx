import { useEffect, useRef } from 'react'

const FRAME_MS = 1000 / 30 // a slow drift does not need 60 frames
const REACH = 105
const SHADES = 4 // lines are grouped by strength, so each frame needs only a few draw calls

// A drifting network of points that links up around the mouse. It sleeps when out of sight.
export function Constellation() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce), (max-width: 700px)').matches
    if (calm) return

    let frame = 0
    let previous = 0
    let width = 0
    let height = 0
    let visible = true
    let tint = '170, 190, 255'
    const mouse = { x: -999, y: -999 }
    let points: { x: number; y: number; vx: number; vy: number }[] = []

    const readTint = () => {
      tint = getComputedStyle(canvas).getPropertyValue('--net').trim() || tint
    }

    const resize = () => {
      readTint()
      width = canvas.offsetWidth
      height = canvas.offsetHeight
      canvas.width = width // one device pixel per CSS pixel is enough for faint lines
      canvas.height = height
      points = Array.from({ length: Math.min(46, Math.floor(width / 28)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.8,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
      }))
    }

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (now - previous < FRAME_MS || document.documentElement.classList.contains('scrolling')) return
      previous = now

      context.clearRect(0, 0, width, height)
      const shades = Array.from({ length: SHADES }, () => new Path2D())
      const nearMouse = new Path2D()
      const dots = new Path2D()
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        p.x = (p.x + p.vx + width) % width
        p.y = (p.y + p.vy + height) % height
        dots.rect(p.x - 1.5, p.y - 1.5, 3, 3)
        for (let j = i + 1; j < points.length; j++) {
          const dx = p.x - points[j].x
          const dy = p.y - points[j].y
          const squared = dx * dx + dy * dy
          if (squared >= REACH * REACH) continue
          const path = shades[Math.floor((1 - Math.sqrt(squared) / REACH) * SHADES) % SHADES]
          path.moveTo(p.x, p.y)
          path.lineTo(points[j].x, points[j].y)
        }
        if (Math.abs(p.x - mouse.x) < 180 && Math.abs(p.y - mouse.y) < 180) {
          nearMouse.moveTo(p.x, p.y)
          nearMouse.lineTo(mouse.x, mouse.y)
        }
      }
      context.fillStyle = `rgba(${tint}, 0.85)`
      context.fill(dots)
      shades.forEach((path, i) => {
        context.strokeStyle = `rgba(${tint}, ${((i + 0.5) / SHADES) * 0.5})`
        context.stroke(path)
      })
      context.strokeStyle = 'rgba(255, 170, 100, 0.35)'
      context.stroke(nearMouse)
    }

    const run = () => {
      cancelAnimationFrame(frame)
      if (visible && !document.hidden) frame = requestAnimationFrame(draw)
    }

    let box = canvas.getBoundingClientRect()
    const onMove = (event: PointerEvent) => {
      mouse.x = event.clientX - box.left
      mouse.y = event.clientY - box.top
    }
    const onScroll = () => {
      box = canvas.getBoundingClientRect()
    }
    const onResize = () => {
      resize()
      onScroll()
    }

    const themeWatcher = new MutationObserver(readTint)
    themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      run()
    })

    resize()
    sight.observe(canvas)
    run()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', run)
    return () => {
      cancelAnimationFrame(frame)
      themeWatcher.disconnect()
      sight.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', run)
    }
  }, [])

  return <canvas ref={ref} className="constellation" aria-hidden="true" />
}
