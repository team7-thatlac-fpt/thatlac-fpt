import { useCallback, useEffect, useState } from 'react'
import { getCurrentUser, getStats, logout } from './api/account'
import { AuthDialog } from './components/AuthDialog'
import { DashboardPage } from './pages/DashboardPage'
import { FoundItemsPage } from './pages/FoundItemsPage'
import { LostReportsPage } from './pages/LostReportsPage'
import type { Stats, User } from './types'
import './App.css'

type Tab = 'found' | 'lost' | 'dashboard'

function tabFromHash(): Tab {
  const hash = location.hash.slice(1)
  return hash === 'lost' || hash === 'dashboard' ? hash : 'found'
}

const ROLE_LABEL = { member: 'Member', admin: 'Admin' }

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [signingIn, setSigningIn] = useState(false)
  const [stats, setStats] = useState<Stats | null>(null)

  const refreshStats = useCallback(() => {
    getStats()
      .then(setStats)
      .catch(() => setStats(null))
  }, [])

  useEffect(() => {
    getCurrentUser()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
    refreshStats()
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [refreshStats])

  async function signOut() {
    await logout()
    setUser(null)
    location.hash = 'found'
  }

  const tabs: [Tab, string][] = [
    ['found', 'Found items'],
    ['lost', 'Lost reports'],
  ]
  if (user?.role === 'admin') tabs.push(['dashboard', 'Dashboard'])
  const current = tab === 'dashboard' && user?.role !== 'admin' ? 'found' : tab
  const needAccount = () => setSigningIn(true)

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#found">
          <span className="brand-mark" aria-hidden="true" />
          Thất Lạc FPT
        </a>
        <nav aria-label="Sections">
          {tabs.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={current === id ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <div className="account">
          {user ? (
            <>
              <span className="who">
                {user.name}
                <em>{ROLE_LABEL[user.role]}</em>
              </span>
              <button type="button" className="outline" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <span className="who">
                <em>Browsing as guest</em>
              </span>
              <button type="button" onClick={needAccount}>
                Sign in
              </button>
            </>
          )}
        </div>
      </header>

      {current === 'found' && (
        <section className="hero">
          <h1>Lost it on campus? Check the shelf.</h1>
          <p>Items handed in by students and guards. Answer the finder's question to prove it is yours.</p>
          {stats && (
            <p className="tally">
              <strong>{stats.open}</strong> waiting for an owner, <strong>{stats.returned}</strong> already
              returned
            </p>
          )}
        </section>
      )}

      {/* the key reloads lists after sign-in or sign-out, because permissions change */}
      {current === 'found' && (
        <FoundItemsPage key={user?.id ?? 'guest'} user={user} onNeedAccount={needAccount} onChanged={refreshStats} />
      )}
      {current === 'lost' && <LostReportsPage key={user?.id ?? 'guest'} user={user} onNeedAccount={needAccount} />}
      {current === 'dashboard' && <DashboardPage />}

      <footer className="footer">
        Team 7, The Modern AI Software Developer. A student project, not an official FPT University service.
      </footer>

      {signingIn && (
        <AuthDialog
          onClose={() => setSigningIn(false)}
          onDone={(next) => {
            setUser(next)
            setSigningIn(false)
          }}
        />
      )}
    </>
  )
}

export default App
