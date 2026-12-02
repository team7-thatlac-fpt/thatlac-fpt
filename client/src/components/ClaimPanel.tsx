import { type CSSProperties, type FormEvent, useState } from 'react'
import { claimFoundItem } from '../api/foundItems'
import { errorMessage } from '../api/request'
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
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  if (result) {
    return (
      <div className="panel panel-success" role="status">
        <span className="confetti" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i key={i} style={{ '--i': i } as CSSProperties} />
          ))}
        </span>
        <p className="stamp">Correct! Contact the finder to pick it up</p>
        <p className="code" aria-label="Your pick-up code">
          <span>Your pick-up code</span>
          <strong>{result.pickupCode}</strong>
          <small>Show it when you collect the item. It is shown only once.</small>
        </p>
        <dl>
          <dt>Finder</dt>
          <dd>{result.finderName}</dd>
          <dt>Contact</dt>
          <dd>{result.finderContact}</dd>
          <dt>Pick-up place</dt>
          <dd>{result.keptAt}</dd>
        </dl>
        <button type="button" className="ghost" onClick={onClose}>
          Close
        </button>
      </div>
    )
  }

  return (
    <form className="panel form" onSubmit={handleSubmit} noValidate>
      <p className="question">
        <span>The finder asks</span>
        {item.verificationQuestion}
      </p>
      <div className="row">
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
      </div>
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
      <div className="actions">
        <button type="submit" disabled={sending}>
          {sending ? 'Checking…' : 'Check my answer'}
        </button>
        <button type="button" className="ghost" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  )
}
