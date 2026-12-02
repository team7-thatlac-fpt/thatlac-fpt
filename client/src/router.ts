import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { CATEGORIES, type Category } from './types'

export type Page = 'home' | 'found' | 'lost' | 'activity' | 'process' | 'dashboard'

export interface Route {
  page: Page
  category: Category | ''
  itemId: number | null // an item opened on top of the shelf
}

const PAGES: Page[] = ['home', 'found', 'lost', 'activity', 'process', 'dashboard']

// #found, #found/wallet, #item/12, #process …
export function parseHash(hash: string): Route {
  const [head = '', tail = ''] = hash.replace(/^#/, '').split('/')
  if (head === 'item' && /^\d+$/.test(tail)) return { page: 'found', category: '', itemId: Number(tail) }
  const page = PAGES.includes(head as Page) ? (head as Page) : 'home'
  const category = CATEGORIES.some((c) => c.value === tail) ? (tail as Category) : ''
  return { page, category, itemId: null }
}

// Follows the address bar and cross-fades between pages where the browser can.
export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash))
  useEffect(() => {
    const onChange = () => {
      const next = parseHash(location.hash)
      const apply = () => {
        flushSync(() => setRoute(next))
        if (next.itemId === null) window.scrollTo({ top: 0, behavior: 'instant' })
      }
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (document.startViewTransition && !reduced) document.startViewTransition(apply)
      else apply()
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
