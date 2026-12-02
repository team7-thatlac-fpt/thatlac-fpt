import type { CSSProperties, ReactNode } from 'react'
import { useReveal } from '../effects'

// Wraps a block so it slides in when scrolled into view; `delay` staggers neighbours.
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div ref={ref} className={className} style={{ transitionDelay: `${delay}ms` } as CSSProperties}>
      {children}
    </div>
  )
}
