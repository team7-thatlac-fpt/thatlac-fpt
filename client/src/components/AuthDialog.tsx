import { type FormEvent, useEffect, useRef, useState } from 'react'
import { login, register } from '../api/account'
import { errorMessage } from '../api/request'
import type { User } from '../types'

interface Props {
  onDone: (user: User) => void
  onClose: () => void
}

export function AuthDialog({ onDone, onClose }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)

  // A native modal dialog traps focus and closes on Escape.
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { user } =
        mode === 'login' ? await login(email, password) : await register(name, email, password)
      onDone(user)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  const title = mode === 'login' ? 'Sign in' : 'Create account'

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} aria-labelledby="auth-title">
      <form onSubmit={submit} noValidate className="form">
        <h2 id="auth-title">{title}</h2>
        <p className="muted">
          You only need an account to post items or report a loss. Claiming is open to everyone.
        </p>
        {mode === 'register' && (
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Please wait…' : title}
          </button>
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login')
            setError('')
          }}
        >
          {mode === 'login' ? 'New here? Register' : 'Already registered? Go to sign in'}
        </button>
      </form>
    </dialog>
  )
}
