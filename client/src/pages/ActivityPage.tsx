import { useEffect, useState } from 'react'
import { type Activity, getActivity } from '../api/community'
import { errorMessage } from '../api/request'
import { Reveal } from '../components/Reveal'
import { formatDate } from '../lib'
import type { User } from '../types'

export function ActivityPage({ user, onNeedAccount }: { user: User | null; onNeedAccount: () => void }) {
  const [data, setData] = useState<Activity | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    getActivity()
      .then(setData)
      .catch((err) => setError(errorMessage(err)))
  }, [user])

  if (!user) {
    return (
      <main className="page">
        <div className="sheet">
          <h1>My activity</h1>
          <p>Your posts, the claims on them and matches for what you lost, in one place.</p>
          <button type="button" onClick={onNeedAccount}>
            Sign in to see your activity
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="page">
      <h1 className="section-title">Hello, {user.name}</h1>
      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading…</p>}
      {data && (
        <>
          <dl className="figures">
            <div>
              <dt>My posts</dt>
              <dd>{data.items.length}</dd>
            </div>
            <div>
              <dt>Waiting for an owner</dt>
              <dd>{data.items.filter((i) => i.status === 'open').length}</dd>
            </div>
            <div>
              <dt>Possible matches for my losses</dt>
              <dd>{data.reports.reduce((sum, r) => sum + r.matches, 0)}</dd>
            </div>
          </dl>

          <Reveal>
            <section className="sheet">
              <h2>My posts</h2>
              {data.items.length === 0 && <p className="muted">You have not posted anything yet.</p>}
              <ul className="rows">
                {data.items.map((i) => (
                  <li key={i.id}>
                    <a href={`#item/${i.id}`}>{i.title}</a>
                    <span className={`badge badge-${i.status}`}>{i.status === 'open' ? 'Open' : 'Returned'}</span>
                    <span className="muted">
                      {i.rightAnswers} right, {i.wrongAnswers} wrong answers
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>

          <Reveal>
            <section className="sheet">
              <h2>My lost reports</h2>
              {data.reports.length === 0 && <p className="muted">Nothing reported as lost.</p>}
              <ul className="rows">
                {data.reports.map((r) => (
                  <li key={r.id}>
                    <a href="#lost">{r.title}</a>
                    <span className="muted">lost on {formatDate(r.lostDate)}</span>
                    <span>{r.matches} possible matches</span>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        </>
      )}
    </main>
  )
}
