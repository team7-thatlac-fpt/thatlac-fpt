import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'

// Some browsers refuse site storage (privacy mode, blocked site data) and throw SecurityError.
// The page must still work then: the theme just lives in memory and is not remembered.
function stored(): Theme {
  try {
    return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function remember(theme: Theme) {
  try {
    localStorage.setItem('theme', theme)
  } catch {
    // not remembered; the current page keeps working
  }
}

// Light and bright by default; the visitor's choice is remembered when the browser allows it.
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(stored)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    remember(theme)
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
