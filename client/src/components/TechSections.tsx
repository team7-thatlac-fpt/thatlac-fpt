import { type PointerEvent, useEffect, useState } from 'react'
import { Reveal } from './Reveal'

// Same rules as server/src/lib/text.ts, repeated here so visitors can watch them work.
const normalise = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')

async function fingerprint(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const STORED = 'Màu Đỏ'

export function VerifyLab() {
  const [attempt, setAttempt] = useState('mau xanh')
  const [hashes, setHashes] = useState({ attempt: '', stored: '' })

  useEffect(() => {
    let outdated = false
    Promise.all([fingerprint(normalise(attempt)), fingerprint(normalise(STORED))])
      .then(([a, s]) => !outdated && setHashes({ attempt: a, stored: s }))
      .catch(() => undefined)
    return () => {
      outdated = true
    }
  }, [attempt])

  const match = hashes.attempt !== '' && hashes.attempt === hashes.stored

  return (
    <section className="band lab">
      <Reveal className="band-head">
        <h2>Watch a claim being checked</h2>
        <p>The finder's secret answer here is "{STORED}". Type your guess.</p>
      </Reveal>
      <Reveal>
        <div className={`pipeline ${match ? 'match' : ''}`}>
          <label className="pipe">
            <b>Your answer</b>
            <input value={attempt} maxLength={40} onChange={(e) => setAttempt(e.target.value)} aria-label="Try an answer" />
            <small>try: MAU DO, màu đỏ, mau xanh</small>
          </label>
          <div className="pipe">
            <b>Normalised</b>
            <code key={normalise(attempt)}>{normalise(attempt) || '∅'}</code>
            <small>case, spaces and accents removed</small>
          </div>
          <div className="pipe">
            <b>Fingerprint</b>
            <code className="hash" key={hashes.attempt}>
              {hashes.attempt.slice(0, 32) || '…'}
            </code>
            <small>shown with SHA-256; the server uses salted scrypt</small>
          </div>
          <div className="pipe verdict" role="status">
            <b>{match ? 'Match' : 'No match'}</b>
            <span>{match ? 'Contact is revealed and a pick-up code is issued.' : 'Nothing is revealed. One try is used up.'}</span>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

const LAYERS: [string, string, string, string][] = [
  ['01', 'Secret question', 'The finder asks about something the post and photo do not show.', 'wide'],
  ['02', 'Guess limits', '3 tries per contact, 15 per item per day, safe against parallel requests.', ''],
  ['03', 'Hashed answers', 'Even the database holds no readable answer.', ''],
  ['04', 'One-time pick-up code', 'A right answer gets a 6-character code. The finder types it to close the item.', 'wide'],
  ['05', 'Check at the desk', 'For valuables: student card, receipt or unlocking the device. A person decides.', 'wide'],
  ['06', 'Reports and history', 'Anyone can flag a post; owners see every attempt.', ''],
]

// Lights up the card under the mouse.
function spotlight(event: PointerEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--x', `${event.clientX - box.left}px`)
  event.currentTarget.style.setProperty('--y', `${event.clientY - box.top}px`)
}

export function TrustLayers() {
  return (
    <section className="band trust">
      <Reveal className="band-head">
        <h2>How do we know it is yours?</h2>
        <p>No website can prove that alone. Six layers make a wrong hand-over hard.</p>
      </Reveal>
      <div className="bento">
        {LAYERS.map(([n, title, text, size], i) => (
          <Reveal key={n} delay={i * 70} className={size}>
            <article className="cell" onPointerMove={spotlight}>
              <span>{n}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

const STACK = ['React 19', 'TypeScript', 'Vite', 'Express 5', 'Prisma', 'PostgreSQL', 'SQLite', 'zod', 'Vitest', 'Playwright', 'GitHub Actions', 'Vercel']

export function TechTicker() {
  return (
    <section className="ticker" aria-label="Built with">
      <div>
        {[0, 1].map((copy) => STACK.map((name) => <span key={`${copy}${name}`} aria-hidden={copy === 1}>{name}</span>))}
      </div>
    </section>
  )
}
