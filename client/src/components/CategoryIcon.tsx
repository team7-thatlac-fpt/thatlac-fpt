import type { Category } from '../types'

const PATHS: Record<Category, string> = {
  card: 'M3 6h18v12H3z M7 10h4 M7 14h7',
  wallet: 'M4 7h14v3 M4 7v11h16v-8H4 M16 14h1',
  electronics: 'M5 5h14v10H5z M3 19h18',
  keys: 'M8 15a4 4 0 1 1 0-8 4 4 0 0 1 0 8z M11 12l9 7 M17 16.7l-2 2.3',
  bottle: 'M10 3h4v3l2 3v12H8V9l2-3z M8 13h8',
  clothing: 'M9 4l3 2 3-2 5 4-3 3v9H7v-9L4 8z',
  book: 'M5 4h13v16H7a2 2 0 0 1-2-2z M5 18a2 2 0 0 1 2-2h11',
  other: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9',
}

export function CategoryIcon({ category }: { category: Category }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[category] ?? PATHS.other} />
    </svg>
  )
}
