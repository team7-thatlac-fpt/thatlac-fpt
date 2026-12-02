import { CATEGORIES, type Category } from '../types'

interface Props {
  query: string
  category: Category | ''
  onQueryChange: (query: string) => void
  onCategoryChange: (category: Category | '') => void
}

export function SearchBar({ query, category, onQueryChange, onCategoryChange }: Props) {
  return (
    <div className="search-bar" role="search">
      <input
        type="search"
        value={query}
        maxLength={100}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search title, description or location…"
        aria-label="Search found items"
      />
      <select
        value={category}
        onChange={(e) => onCategoryChange(e.target.value as Category | '')}
        aria-label="Filter by category"
      >
        <option value="">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
    </div>
  )
}
