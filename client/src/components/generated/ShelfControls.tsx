import { useId } from 'react'
import { SearchBar } from '../SearchBar'
import type { Category } from '../../types'

interface Props {
  query: string
  category: Category | ''
  showReturned: boolean
  oldestFirst: boolean
  onlyMine: boolean
  signedIn: boolean
  cards: boolean
  onQueryChange: (value: string) => void
  onCategoryChange: (value: Category | '') => void
  onShowReturnedChange: (value: boolean) => void
  onSortChange: (value: boolean) => void
  onOnlyMineChange: (value: boolean) => void
  onLayoutChange: (value: boolean) => void
}

export function ShelfControls(props: Props) {
  const sortId = useId()

  return (
    <div className="shelf-controls">
      <SearchBar
        query={props.query}
        category={props.category}
        onQueryChange={props.onQueryChange}
        onCategoryChange={props.onCategoryChange}
      />
      <div className="shelf-options">
        <div className="shelf-filters">
          <label className="check">
            <input type="checkbox" checked={props.showReturned} onChange={(event) => props.onShowReturnedChange(event.target.checked)} />
            Show returned items
          </label>
          {props.signedIn && (
            <label className="check">
              <input type="checkbox" checked={props.onlyMine} onChange={(event) => props.onOnlyMineChange(event.target.checked)} />
              Only my posts
            </label>
          )}
        </div>
        <div className="shelf-sort">
          <label htmlFor={sortId}>Sort</label>
          <select id={sortId} value={props.oldestFirst ? 'old' : 'new'} onChange={(event) => props.onSortChange(event.target.value === 'old')}>
            <option value="new">Newest first</option>
            <option value="old">Waiting longest</option>
          </select>
        </div>
        <div className="shelf-layout" role="group" aria-label="Result layout">
          <button type="button" className="outline" aria-pressed={!props.cards} onClick={() => props.onLayoutChange(false)}>List</button>
          <button type="button" className="outline" aria-pressed={props.cards} onClick={() => props.onLayoutChange(true)}>Cards</button>
        </div>
      </div>
    </div>
  )
}
