import { useState } from 'react'
import { categoryLabel, type FoundItem } from '../types'
import { ClaimPanel } from './ClaimPanel'

interface Props {
  item: FoundItem
  onEdit: (item: FoundItem) => void
  onDelete: (item: FoundItem) => void
  onMarkReturned: (item: FoundItem) => void
}

// YYYY-MM-DD -> dd/mm/yyyy
function formatDate(value: string): string {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function FoundItemCard({ item, onEdit, onDelete, onMarkReturned }: Props) {
  const [claiming, setClaiming] = useState(false)

  return (
    <article className="item-card">
      <header>
        <h3>{item.title}</h3>
        <span className={`badge badge-${item.status}`}>
          {item.status === 'open' ? 'Open' : 'Returned'}
        </span>
      </header>
      <p className="meta">
        <span className="chip">{categoryLabel(item.category)}</span> Found at{' '}
        <strong>{item.foundLocation}</strong> on {formatDate(item.foundDate)}
      </p>
      {item.description && <p className="description">{item.description}</p>}
      <p className="meta">
        Pick-up place: <strong>{item.keptAt}</strong> · Posted by {item.finderName}
      </p>
      <div className="card-actions">
        {item.status === 'open' && !claiming && (
          <button type="button" onClick={() => setClaiming(true)}>
            Claim
          </button>
        )}
        {item.status === 'open' && (
          <button type="button" className="secondary" onClick={() => onMarkReturned(item)}>
            Mark as returned
          </button>
        )}
        <button type="button" className="secondary" onClick={() => onEdit(item)}>
          Edit
        </button>
        <button type="button" className="danger" onClick={() => onDelete(item)}>
          Delete
        </button>
      </div>
      {claiming && item.status === 'open' && <ClaimPanel item={item} onClose={() => setClaiming(false)} />}
    </article>
  )
}
