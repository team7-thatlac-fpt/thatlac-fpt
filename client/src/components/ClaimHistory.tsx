import { useEffect, useState } from 'react'
import { listClaims } from '../api/foundItems'
import { errorMessage } from '../api/request'
import { formatDate } from '../lib'
import type { ClaimAttempt } from '../types'

// Only the person who posted the item (or an admin) can load this.
export function ClaimHistory({ itemId }: { itemId: number }) {
  const [attempts, setAttempts] = useState<ClaimAttempt[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listClaims(itemId)
      .then(setAttempts)
      .catch((err) => setError(errorMessage(err)))
  }, [itemId])

  if (error) return <p className="panel error">{error}</p>
  if (!attempts) return <p className="panel muted">Loading…</p>
  if (attempts.length === 0) return <p className="panel muted">Nobody has tried to claim this item yet.</p>
  return (
    <ul className="panel history">
      {attempts.map((a) => (
        <li key={a.id}>
          <strong>{a.claimantName}</strong>
          <span>{a.claimantContact}</span>
          <span className={a.success ? 'ok' : 'bad'}>{a.success ? 'Right answer' : 'Wrong answer'}</span>
          <time>{formatDate(a.createdAt)}</time>
        </li>
      ))}
    </ul>
  )
}
