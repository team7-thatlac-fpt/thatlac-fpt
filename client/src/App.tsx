import { useCallback, useEffect, useState } from 'react'
import { getCurrentUser, getStats, logout } from './api/account'
import { AdminTools } from './components/AdminTools'
import { AuthDialog } from './components/AuthDialog'
import { ItemDetail } from './components/ItemDetail'
import { ActivityPage } from './pages/ActivityPage'
import { DashboardPage } from './pages/DashboardPage'
import { FoundItemsPage } from './pages/FoundItemsPage'
import { HomePage } from './pages/HomePage'
import { LostReportsPage } from './pages/LostReportsPage'
import { ProcessPage } from './pages/ProcessPage'
import { type Page, useRoute } from './router'
import { useScrollRest } from './effects'
import { useTheme } from './theme'
import type { Stats, User } from './types'
import './App.css'
import './v4.css'
import './v5.css'
import './auth.css'
import './theme.css'
import './styles/shelf.css'
import './perf.css'

const ROLE_LABEL = { member: 'Member', admin: 'Admin' }

function App() {
  const route = useRoute()
  useScrollRest()
  const { theme, toggle } = useTheme()
  const [user, setUser] = useState<User | null>(null)
  const [signingIn, setSigningIn] = useState(false)
  const [stats, setStats] = useState<Stats | null>(null)
  const [shelfVersion, setShelfVersion] = useState(0)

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
  }, [refreshStats])

  async function signOut() {
    await logout()
    setUser(null)
  }

  const tabs: [Page, string][] = [
    ['home', 'Home'],
    ['found', 'Found items'],
    ['lost', 'Lost reports'],
    ['activity', 'My activity'],
    ['process', 'Process'],
  ]
  if (user?.role === 'admin') tabs.push(['dashboard', 'Dashboard'])
  const page = route.page === 'dashboard' && user?.role !== 'admin' ? 'home' : route.page
  const needAccount = () => setSigningIn(true)
  // lists reload after sign-in or sign-out, because permissions change
  const who = user?.id ?? 'guest'

  return (
    <>
      <div className="progress" aria-hidden="true" />
      <header className="topbar">
        <a className="brand" href="#home">
          <span className="brand-mark" aria-hidden="true" />
          Thất Lạc FPT
        </a>
        <nav aria-label="Sections">
          {tabs.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>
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

      <div className="view">
        {page === 'home' && <HomePage stats={stats} />}
        {page === 'found' && (
          <>
            <section className="page-banner shelf-banner">
              <h1>Found items</h1>
              <p>
                {stats ? `${stats.open} items waiting for their owner, ${stats.returned} already returned.` : 'Items waiting for their owner.'}
              </p>
            </section>
            <FoundItemsPage
              key={JSON.stringify([who, route.category, route.query, shelfVersion])}
              initialCategory={route.category}
              initialQuery={route.query}
              user={user}
              onNeedAccount={needAccount}
              onChanged={refreshStats}
            />
          </>
        )}
        {page === 'lost' && <LostReportsPage key={who} user={user} onNeedAccount={needAccount} />}
        {page === 'activity' && <ActivityPage key={who} user={user} onNeedAccount={needAccount} />}
        {page === 'process' && <ProcessPage />}
        {page === 'dashboard' && user && (
          <>
            <DashboardPage />
            <AdminTools currentUserId={user.id} />
          </>
        )}
      </div>

      <footer className="footer">
        Team 7, The Modern AI Software Developer. A student project, not an official FPT University service.{' '}
        <a href="/hero/CREDITS.md">Demo photo credits</a>
      </footer>

      <button
        type="button"
        className="theme-toggle"
        aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        title={theme === 'light' ? 'Dark mode' : 'Light mode'}
        onClick={(e) => toggle(e.clientX, e.clientY)}
      >
        <span aria-hidden="true">{theme === 'light' ? '☀' : '☾'}</span>
      </button>

      {route.itemId !== null && (
        <ItemDetail
          key={`${route.itemId}-${who}`}
          id={route.itemId}
          onClose={() => {
            location.hash = 'found'
            setShelfVersion((v) => v + 1)
            refreshStats()
          }}
        />
      )}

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
