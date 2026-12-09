import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { CATEGORIES, type Category } from './types'

export type Page = 'home' | 'found' | 'lost' | 'activity' | 'process' | 'dashboard'

export interface Route {
  page: Page
  category: Category | ''
  query: string
  itemId: number | null // an item opened on top of the shelf
}

const PAGES: Page[] = ['home', 'found', 'lost', 'activity', 'process', 'dashboard']

export function foundSearchHash(query: string, category: Category | '') {
  const params = new URLSearchParams()
  if (query.trim()) params.set('q', query.trim())
  return `#found${category ? `/${category}` : ''}${params.size ? `?${params}` : ''}`
}

// #found, #found/wallet?q=vi+da, #item/12, #process …
export function parseHash(hash: string): Route {
  const fragment = hash.replace(/^#/, '')
  const queryStart = fragment.indexOf('?')
  const path = queryStart === -1 ? fragment : fragment.slice(0, queryStart)
  const [head = '', tail = ''] = path.split('/')
  if (head === 'item' && /^\d+$/.test(tail)) return { page: 'found', category: '', query: '', itemId: Number(tail) }
  const page = PAGES.includes(head as Page) ? (head as Page) : 'home'
  const category = page === 'found' && CATEGORIES.some((c) => c.value === tail) ? (tail as Category) : ''
  const params = new URLSearchParams(queryStart === -1 ? '' : fragment.slice(queryStart + 1))
  const query = page === 'found' ? (params.get('q') ?? '').trim().slice(0, 100) : ''
  return { page, category, query, itemId: null }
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
