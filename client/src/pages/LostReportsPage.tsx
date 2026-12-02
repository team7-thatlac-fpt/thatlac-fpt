import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { createLostReport, deleteLostReport, listLostReports, listMatches } from '../api/account'
import { errorMessage } from '../api/request'
import { FoundItemCard } from '../components/FoundItemCard'
import { formatDate, today } from '../lib'
import {
  CATEGORIES,
  categoryLabel,
  type FoundItem,
  type LostReport,
  type LostReportInput,
  type User,
} from '../types'

const emptyReport = (): LostReportInput => ({
  title: '',
  category: 'card',
  description: '',
  lostLocation: '',
  lostDate: today(),
})

export function LostReportsPage({ user, onNeedAccount }: { user: User | null; onNeedAccount: () => void }) {
  if (!user) {
    return (
      <main className="page">
        <div className="sheet">
          <h1>Report something you lost</h1>
          <p>
            Describe it once and we list the matching items found since that day. Your report is visible only
            to you and the campus admins.
          </p>
          <button type="button" onClick={onNeedAccount}>
            Sign in to report a loss
          </button>
        </div>
      </main>
    )
  }
  return <Reports isAdmin={user.role === 'admin'} />
}

function Reports({ isAdmin }: { isAdmin: boolean }) {
  const [reports, setReports] = useState<LostReport[]>([])
  const [input, setInput] = useState(emptyReport)
  const [error, setError] = useState('')
  const [matches, setMatches] = useState<{ id: number; items: FoundItem[] } | null>(null)

  const load = useCallback(() => {
    listLostReports()
      .then(setReports)
      .catch((err) => setError(errorMessage(err)))
  }, [])
  useEffect(() => load(), [load])

  const set = <K extends keyof LostReportInput>(key: K, value: LostReportInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }))

  async function show(id: number) {
    try {
      setMatches({ id, items: await listMatches(id) })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    try {
      const created = await createLostReport(input)
      setInput(emptyReport())
      setError('')
      load()
      await show(created.id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function remove(report: LostReport) {
    if (!window.confirm(`Delete the report "${report.title}"?`)) return
    try {
      await deleteLostReport(report.id)
      setMatches(null)
      load()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <main className="page">
      <form className="sheet form" onSubmit={submit} noValidate>
        <h1>Report something you lost</h1>
        <div className="row">
          <label>
            What did you lose?
            <input value={input.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Brown wallet" />
          </label>
          <label>
            Category
            <select value={input.category} onChange={(e) => set('category', e.target.value as LostReportInput['category'])}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="row">
          <label>
            Where?
            <input value={input.lostLocation} onChange={(e) => set('lostLocation', e.target.value)} placeholder="e.g. Canteen" />
          </label>
          <label>
            When?
            <input type="date" max={today()} value={input.lostDate} onChange={(e) => set('lostDate', e.target.value)} />
          </label>
        </div>
        <label>
          Details
          <textarea rows={2} value={input.description} onChange={(e) => set('description', e.target.value)} />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button type="submit">Save report and find matches</button>
        </div>
      </form>

      <h2 className="section-title">{isAdmin ? 'All lost reports' : 'My lost reports'}</h2>
      {reports.length === 0 && <p className="empty">No reports yet. Add one above and we will look for matches.</p>}
      {reports.map((report) => (
        <section className="sheet" key={report.id} aria-label={report.title}>
          <h3>{report.title}</h3>
          <p className="muted">
            {categoryLabel(report.category)}, lost at {report.lostLocation} on {formatDate(report.lostDate)}
            {isAdmin && `, reported by ${report.ownerName}`}
          </p>
          <div className="actions">
            <button type="button" onClick={() => show(report.id)}>
              Find matches
            </button>
            <button type="button" className="ghost danger" onClick={() => remove(report)}>
              Delete report
            </button>
          </div>
          {matches?.id === report.id && (
            <div className="tags">
              {matches.items.length === 0 ? (
                <p className="muted">No matching item yet. Check again later.</p>
              ) : (
                matches.items.map((item) => <FoundItemCard key={item.id} item={{ ...item, canManage: false }} />)
              )}
            </div>
          )}
        </section>
      ))}
    </main>
  )
}
