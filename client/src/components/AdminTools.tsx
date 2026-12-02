import { useCallback, useEffect, useState } from 'react'
import { type AdminUser, type Flag, listFlags, listUsers, resolveFlag, setRole } from '../api/community'
import { deleteFoundItem } from '../api/foundItems'
import { errorMessage } from '../api/request'
import { formatDate } from '../lib'

export function AdminTools({ currentUserId }: { currentUserId: number }) {
  const [flags, setFlags] = useState<Flag[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [error, setError] = useState('')

  const load = useCallback(() => {
    Promise.all([listFlags(), listUsers()])
      .then(([f, u]) => {
        setFlags(f)
        setUsers(u)
      })
      .catch((err) => setError(errorMessage(err)))
  }, [])
  useEffect(() => load(), [load])

  const run = (action: () => Promise<unknown>) => () =>
    action()
      .then(load)
      .catch((err) => setError(errorMessage(err)))

  return (
    <div className="page admin">
      {error && <p className="error">{error}</p>}
      <section className="sheet">
        <h2>Reported posts ({flags.length})</h2>
        {flags.length === 0 && <p className="muted">The queue is empty.</p>}
        <ul className="rows">
          {flags.map((f) => (
            <li key={f.id}>
              <a href={`#item/${f.foundItem.id}`}>{f.foundItem.title}</a>
              <span>{f.reason}</span>
              <span className="muted">{formatDate(f.createdAt)}</span>
              <button type="button" className="ghost" onClick={run(() => resolveFlag(f.id))}>
                Dismiss
              </button>
              <button
                type="button"
                className="ghost danger"
                onClick={() => window.confirm(`Delete "${f.foundItem.title}"?`) && run(() => deleteFoundItem(f.foundItem.id))()}
              >
                Delete post
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="sheet">
        <h2>Accounts</h2>
        <ul className="rows">
          {users.map((u) => (
            <li key={u.id}>
              <strong>{u.name}</strong>
              <span className="muted">{u.email}</span>
              <span>{u.posts} posts</span>
              <select
                aria-label={`Role of ${u.name}`}
                value={u.role}
                disabled={u.id === currentUserId}
                onChange={(e) => run(() => setRole(u.id, e.target.value as AdminUser['role']))()}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </li>
          ))}
        </ul>
      </section>

      <section className="sheet">
        <h2>Export</h2>
        <p className="muted">All items as a spreadsheet, without finder contacts.</p>
        <a className="cta" href="/api/admin/export.csv" download>
          Download CSV
        </a>
      </section>
    </div>
  )
}
