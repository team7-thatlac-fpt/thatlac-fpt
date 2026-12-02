import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { flagItem, getItem, getTimeline, reopenItem, type TimelineEvent } from '../api/community'
import { photoUrl } from '../api/foundItems'
import { errorMessage } from '../api/request'
import { formatDate } from '../lib'
import { categoryLabel, type FoundItem } from '../types'
import { CategoryIcon } from './CategoryIcon'
import { ClaimPanel } from './ClaimPanel'

const EVENT_LABEL: Record<TimelineEvent['type'], string> = {
  posted: 'Handed in and posted',
  'wrong-answer': 'A claim with a wrong answer',
  claimed: 'Ownership proven with the right answer',
  returned: 'Returned to its owner',
}

export function ItemDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [item, setItem] = useState<FoundItem | null>(null)
  const [events, setEvents] = useState<TimelineEvent[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reason, setReason] = useState('')
  const [reporting, setReporting] = useState(false)
  const [claiming, setClaiming] = useState(false)

  const load = useCallback(() => {
    Promise.all([getItem(id), getTimeline(id)])
      .then(([next, history]) => {
        setItem(next)
        setEvents(history)
      })
      .catch((err) => setError(errorMessage(err)))
  }, [id])

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
    load()
  }, [load])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/#item/${id}`)
      setNotice('Link copied. Send it to the person who lost this.')
    } catch {
      setNotice(`Copy this link: ${location.origin}/#item/${id}`)
    }
  }

  async function report(event: FormEvent) {
    event.preventDefault()
    try {
      await flagItem(id, reason)
      setReporting(false)
      setReason('')
      setNotice('Thank you. An admin will review this post.')
    } catch (err) {
      setNotice(errorMessage(err))
    }
  }

  async function reopen() {
    try {
      await reopenItem(id)
      setNotice('The item is open again.')
      load()
    } catch (err) {
      setNotice(errorMessage(err))
    }
  }

  return (
    <dialog ref={ref} className="dialog detail" onClose={onClose} aria-labelledby="detail-title">
      <button type="button" className="ghost close" onClick={onClose}>
        Close
      </button>
      {error && <p className="error">{error}</p>}
      {!item && !error && <p className="muted">Loading…</p>}
      {item && (
        <div className="detail-grid">
          <div className={`detail-media cat-${item.category}`}>
            {item.hasPhoto ? <img src={photoUrl(item)} alt={`Photo of ${item.title}`} /> : <CategoryIcon category={item.category} />}
          </div>
          <div className="detail-body">
            <p className="category">{categoryLabel(item.category)}</p>
            <h2 id="detail-title">{item.title}</h2>
            <span className={`badge badge-${item.status}`}>{item.status === 'open' ? 'Open' : 'Returned'}</span>
            {item.description && <p>{item.description}</p>}
            <p>
              Found at <strong>{item.foundLocation}</strong> on {formatDate(item.foundDate)}. Pick up at{' '}
              <strong>{item.keptAt}</strong>.
            </p>

            <h3>Timeline</h3>
            <ol className="timeline">
              {events.map((e, i) => (
                <li key={i} className={`event-${e.type}`} style={{ animationDelay: `${i * 0.12}s` }}>
                  <b>{EVENT_LABEL[e.type]}</b>
                  <time>{formatDate(e.at)}</time>
                </li>
              ))}
            </ol>

            <div className="actions">
              {item.status === 'open' && !claiming && (
                <button type="button" onClick={() => setClaiming(true)}>
                  Claim
                </button>
              )}
              <button type="button" className="ghost" onClick={copyLink}>
                Copy link
              </button>
              {item.status === 'returned' && item.canManage && (
                <button type="button" className="ghost" onClick={reopen}>
                  Reopen item
                </button>
              )}
              <button type="button" className="ghost danger" onClick={() => setReporting((v) => !v)}>
                Report this post
              </button>
            </div>
            {claiming && item.status === 'open' && <ClaimPanel item={item} onClose={() => setClaiming(false)} />}
            {reporting && (
              <form className="panel form" onSubmit={report} noValidate>
                <label>
                  What is wrong with this post?
                  <input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
                </label>
                <div className="actions">
                  <button type="submit">Send report</button>
                </div>
              </form>
            )}
            {notice && (
              <p className="notice" role="status">
                {notice}
              </p>
            )}
          </div>
        </div>
      )}
    </dialog>
  )
}
