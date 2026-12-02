import { type FormEvent, useState } from 'react'
import { confirmHandover } from '../api/foundItems'
import { errorMessage } from '../api/request'

// The finder types the code the claimant shows at the desk (US-14).
export function HandoverPanel({ itemId, onDone }: { itemId: number; onDone: () => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await confirmHandover(itemId, code)
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form className="panel form" onSubmit={submit} noValidate>
      <p className="muted">Ask for the code, and for valuable items also check a student card.</p>
      <input
        className="code-input"
        value={code}
        maxLength={12}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        aria-label="Pick-up code"
        placeholder="ABC234"
        autoComplete="off"
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="submit" disabled={busy}>
          Confirm hand-over
        </button>
      </div>
    </form>
  )
}
