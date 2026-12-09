import { useId } from 'react'
import { CATEGORIES, type Category } from '../types'

interface Props {
  query: string
  category: Category | ''
  onQueryChange: (query: string) => void
  onCategoryChange: (category: Category | '') => void
}

export function SearchBar({ query, category, onQueryChange, onCategoryChange }: Props) {
  const id = useId()
  return (
    <div className="search" role="search">
      <label htmlFor={`${id}-query`}>
        Search found items
        <input
          id={`${id}-query`}
          type="search"
          value={query}
          maxLength={100}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search a name, a detail or a place"
        />
      </label>
      <label htmlFor={`${id}-category`}>
        Filter by category
        <select
          id={`${id}-category`}
          value={category}
          onChange={(e) => onCategoryChange(e.target.value as Category | '')}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
