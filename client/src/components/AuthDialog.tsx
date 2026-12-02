import { type FormEvent, useEffect, useRef, useState } from 'react'
import { login, register } from '../api/account'
import { errorMessage } from '../api/request'
import type { User } from '../types'

interface Props {
  onDone: (user: User) => void
  onClose: () => void
}

const PERKS = {
  login: ['Post found items with a photo', 'See who tried to claim them', 'Confirm hand-overs with a code'],
  register: ['Free for students', 'Report what you lost and get matches', 'Your contact stays hidden until a right answer'],
}

// 0 to 4: length and variety of characters.
function strength(password: string): number {
  if (password.length === 0) return 0
  if (password.length < 8) return 1
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((rule) => rule.test(password)).length
  return Math.min(4, 1 + (password.length >= 12 ? 1 : 0) + (kinds >= 2 ? 1 : 0) + (kinds >= 3 ? 1 : 0))
}
const STRENGTH = ['', 'Too short', 'Fair', 'Good', 'Strong']

export function AuthDialog({ onDone, onClose }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0) // restarts the shake animation
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)

  // A native modal dialog traps focus and closes on Escape.
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  function switchTo(next: 'login' | 'register') {
    setMode(next)
    setError('')
  }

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
      setAttempt((n) => n + 1)
      setBusy(false)
    }
  }

  const title = mode === 'login' ? 'Sign in' : 'Create account'
  const score = strength(password)

  return (
    <dialog ref={ref} className="auth" onClose={onClose} aria-labelledby="auth-title">
      <div className="auth-art" aria-hidden="true">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="scanner">
          <span />
          <svg viewBox="0 0 120 150">
            <path d="M25 8h70a12 12 0 0 1 12 12v78L60 142 13 98V20A12 12 0 0 1 25 8z" />
            <circle cx="60" cy="34" r="9" />
            <path d="M38 78l15 15 30-32" className="tick" />
          </svg>
        </div>
        <p className="auth-brand">Thất Lạc FPT</p>
        <ul key={mode}>
          {PERKS[mode].map((perk, i) => (
            <li key={perk} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
              {perk}
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={submit} noValidate className="auth-form">
        <div className={`switch switch-${mode}`} role="tablist" aria-label="Account">
          <span aria-hidden="true" />
          <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => switchTo('login')}>
            Sign in
          </button>
          <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => switchTo('register')}>
            Register
          </button>
        </div>

        <div className="auth-head" key={mode}>
          <h2 id="auth-title">{mode === 'login' ? 'Welcome back' : 'Join the finders'}</h2>
          <p>Claiming never needs an account. Posting and lost reports do.</p>
        </div>

        {mode === 'register' && (
          <label className="field">
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder=" " />
            <span>Name</span>
          </label>
        )}
        <label className="field">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder=" " />
          <span>Email</span>
        </label>
        <div className="field-row">
          <label className="field">
            <input
              type={visible ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder=" "
            />
            <span>Password</span>
          </label>
          <button type="button" className="peek" aria-pressed={visible} onClick={() => setVisible((v) => !v)}>
            {visible ? 'Hide' : 'Show'}
          </button>
        </div>
        {mode === 'register' && (
          <div className={`meter meter-${score}`}>
            <i />
            <i />
            <i />
            <i />
            <small>{STRENGTH[score] || 'At least 8 characters'}</small>
          </div>
        )}

        {error && (
          <p className="auth-error" role="alert" key={attempt}>
            {error}
          </p>
        )}

        <button type="submit" className="auth-submit" disabled={busy}>
          {busy && <span className="spinner" aria-hidden="true" />}
          {title}
        </button>
        <button type="button" className="ghost" onClick={onClose}>
          Continue as guest
        </button>
        <button type="button" className="link" onClick={() => switchTo(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'New here? Register' : 'Already registered? Go to sign in'}
        </button>
      </form>
    </dialog>
  )
}
