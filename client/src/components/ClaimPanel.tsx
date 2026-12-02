import { type FormEvent, useState } from 'react'
import { claimFoundItem } from '../api/foundItems'
import type { ClaimResult, FoundItem } from '../types'

interface Props {
  item: FoundItem
  onClose: () => void
}

export function ClaimPanel({ item, onClose }: Props) {
  const [claimantName, setName] = useState('')
  const [claimantContact, setContact] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<ClaimResult | null>(null)
  const [sending, setSending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (claimantName.trim() === '') return setError('Your name is required')
    if (claimantContact.trim() === '') return setError('Your contact is required')
    if (answer.trim() === '') return setError('Answer is required')

    setSending(true)
    setError('')
    try {
      setResult(await claimFoundItem(item.id, { claimantName, claimantContact, answer }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSending(false)
    }
  }

  if (result) {
    return (
      <div className="claim-panel claim-success" role="status">
        <p>
          <strong>Correct! Contact the finder to pick it up</strong>
        </p>
        <p>Finder: {result.finderName}</p>
        <p>Contact: {result.finderContact}</p>
        <p>Pick-up place: {result.keptAt}</p>
        <button type="button" className="secondary" onClick={onClose}>
          Close
        </button>
      </div>
    )
  }

  return (
    <form className="claim-panel" onSubmit={handleSubmit} noValidate>
      <p>
        Question from the finder: <strong>{item.verificationQuestion}</strong>
      </p>
      <input
        value={claimantName}
        maxLength={50}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name"
        aria-label="Your name"
      />
      <input
        value={claimantContact}
        maxLength={100}
        onChange={(e) => setContact(e.target.value)}
        placeholder="Your phone, email or Zalo"
        aria-label="Your contact"
      />
      <input
        value={answer}
        maxLength={50}
        onChange={(e) => setAnswer(e.target.value)}
        placeholder="Your answer"
        aria-label="Your answer"
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="card-actions">
        <button type="submit" disabled={sending}>
          {sending ? 'Checking…' : 'Check my answer'}
        </button>
        <button type="button" className="secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  )
}
