import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'

const stored = (): Theme => (localStorage.getItem('theme') === 'dark' ? 'dark' : 'light')

// Light and bright by default; the visitor's choice is remembered.
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(stored)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  // The new colours spread out from the button where the browser supports it.
  function toggle(x = window.innerWidth, y = 0) {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    const apply = () => {
      document.documentElement.dataset.theme = next
      flushSync(() => setTheme(next))
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduced) return apply()
    const root = document.documentElement
    root.style.setProperty('--from-x', `${x}px`)
    root.style.setProperty('--from-y', `${y}px`)
    root.classList.add('theming')
    document.startViewTransition(apply).finished.finally(() => root.classList.remove('theming'))
  }

  return { theme, toggle }
}
