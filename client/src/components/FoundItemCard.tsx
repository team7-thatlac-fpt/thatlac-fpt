import { useState } from 'react'
import { photoUrl } from '../api/foundItems'
import { tilt, useReveal } from '../effects'
import { formatDate } from '../lib'
import { categoryLabel, type FoundItem } from '../types'
import { CategoryIcon } from './CategoryIcon'
import { ClaimHistory } from './ClaimHistory'
import { ClaimPanel } from './ClaimPanel'
import { HandoverPanel } from './HandoverPanel'

interface Props {
  item: FoundItem
  onEdit?: (item: FoundItem) => void
  onDelete?: (item: FoundItem) => void
  onMarkReturned?: (item: FoundItem) => void
  onHandover?: (item: FoundItem) => void
}

export function FoundItemCard({ item, onEdit, onDelete, onMarkReturned, onHandover }: Props) {
  const [claiming, setClaiming] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [handing, setHanding] = useState(false)
  const open = item.status === 'open'
  const ref = useReveal<HTMLElement>()

  return (
    <article ref={ref} className={`tag tag-${item.status} cat-${item.category}`}>
      <div className="stub" {...tilt}>
        {item.hasPhoto ? (
          <img src={photoUrl(item)} alt={`Photo of ${item.title}`} loading="lazy" decoding="async" />
        ) : (
          <CategoryIcon category={item.category} />
        )}
        <span className="tag-number">No. {String(item.id).padStart(4, '0')}</span>
      </div>
      <div className="body">
        <header>
          <h3>{item.title}</h3>
          <span className={`badge badge-${item.status}`}>{open ? 'Open' : 'Returned'}</span>
        </header>
        <p className="category">{categoryLabel(item.category)}</p>
        {item.description && <p>{item.description}</p>}
        <dl>
          <dt>Found</dt>
          <dd>
            {item.foundLocation}, {formatDate(item.foundDate)}
          </dd>
          <dt>Pick up at</dt>
          <dd>{item.keptAt}</dd>
          <dt>Posted by</dt>
          <dd>{item.finderName}</dd>
        </dl>
        <div className="actions">
          {open && (
            <button type="button" aria-expanded={claiming} onClick={() => setClaiming((shown) => !shown)}>
              Claim
            </button>
          )}
          <a className="detail-link" href={`#item/${item.id}`} aria-label={`Details for ${item.title}`}>
            Details
          </a>
          {item.canManage && open && onHandover && (
            <button type="button" className="ghost" aria-expanded={handing} onClick={() => setHanding((v) => !v)}>
              Enter pick-up code
            </button>
          )}
          {item.canManage && open && onMarkReturned && (
            <button type="button" className="ghost" onClick={() => onMarkReturned(item)}>
              Mark as returned
            </button>
          )}
          {item.canManage && onEdit && (
            <button type="button" className="ghost" onClick={() => onEdit(item)}>
              Edit
            </button>
          )}
          {item.canManage && (
            <button
              type="button"
              className="ghost"
              aria-expanded={showHistory}
              onClick={() => setShowHistory((v) => !v)}
            >
              Who tried?
            </button>
          )}
          {item.canManage && onDelete && (
            <button type="button" className="ghost danger" onClick={() => onDelete(item)}>
              Delete
            </button>
          )}
        </div>
        {claiming && open && <ClaimPanel item={item} onClose={() => setClaiming(false)} />}
        {showHistory && <ClaimHistory itemId={item.id} />}
        {handing && open && onHandover && <HandoverPanel itemId={item.id} onDone={() => onHandover(item)} />}
      </div>
    </article>
  )
}
