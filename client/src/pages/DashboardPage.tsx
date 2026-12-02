import { useEffect, useState } from 'react'
import { getDashboard } from '../api/account'
import { errorMessage } from '../api/request'
import { categoryLabel, type Dashboard } from '../types'

export function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch((err) => setError(errorMessage(err)))
  }, [])

  if (error) return <main className="page error">{error}</main>
  if (!data) return <main className="page muted">Loading…</main>

  const { totals, categories, weeks } = data
  const rate = totals.items ? Math.round((totals.returned / totals.items) * 100) : 0
  const maxCategory = Math.max(1, ...categories.map((c) => c.open + c.returned))
  const maxWeek = Math.max(1, ...weeks.flatMap((w) => [w.posted, w.returned]))
  const figures: [string, string | number][] = [
    ['Items posted', totals.items],
    ['Returned to owners', `${totals.returned} (${rate}%)`],
    ['Right answers', totals.successfulClaims],
    ['Wrong answers', totals.wrongAnswers],
    ['Lost reports', totals.lostReports],
    ['Members', totals.members],
  ]

  return (
    <main className="page">
      <h1 className="section-title">Security office dashboard</h1>
      <dl className="figures">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <section className="sheet">
        <h2>Items by category</h2>
        <p className="legend">
          <span className="key">Waiting</span>
          <span className="key key-returned">Returned</span>
        </p>
        {categories.length === 0 && <p className="muted">Nothing posted yet.</p>}
        <ul className="bars">
          {categories.map((c) => (
            <li key={c.category}>
              <span>{categoryLabel(c.category)}</span>
              <div className="bar" aria-hidden="true">
                <i className="fill-open" style={{ width: `${(c.open / maxCategory) * 100}%` }} />
                <i className="fill-returned" style={{ width: `${(c.returned / maxCategory) * 100}%` }} />
              </div>
              <b>
                {c.open} waiting, {c.returned} returned
              </b>
            </li>
          ))}
        </ul>
      </section>

      <section className="sheet">
        <h2>Last six weeks</h2>
        <p className="legend">
          <span className="key">Posted</span>
          <span className="key key-returned">Returned</span>
        </p>
        <ol className="weeks">
          {weeks.map((w) => (
            <li key={w.weeksAgo}>
              <div className="columns" aria-hidden="true">
                <i className="fill-open" style={{ height: `${(w.posted / maxWeek) * 100}%` }} />
                <i className="fill-returned" style={{ height: `${(w.returned / maxWeek) * 100}%` }} />
              </div>
              <b>
                {w.posted} / {w.returned}
              </b>
              <span>{w.weeksAgo === 0 ? 'This week' : `${w.weeksAgo} wk ago`}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
