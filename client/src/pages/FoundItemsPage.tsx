import { useEffect, useState } from 'react'
import {
  createFoundItem,
  deleteFoundItem,
  listFoundItems,
  markFoundItemReturned,
  updateFoundItem,
} from '../api/foundItems'
import { FoundItemCard } from '../components/FoundItemCard'
import { FoundItemForm } from '../components/FoundItemForm'
import { ShelfControls } from '../components/generated/ShelfControls'
import { foundSearchHash } from '../router'
import type { Category, FoundItem, FoundItemInput, User } from '../types'

// Which form is open: none, the "post" form, or the edit form for one item.
const SEARCH_DEBOUNCE_MS = 300
const PAGE_SIZE = 24

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; item: FoundItem }

interface Props {
  user?: User | null
  initialCategory?: Category | ''
  initialQuery?: string
  onNeedAccount?: () => void
  onChanged?: () => void // lets the header numbers refresh
}

export function FoundItemsPage({ user = null, initialCategory = '', initialQuery = '', onNeedAccount, onChanged }: Props) {
  const [items, setItems] = useState<FoundItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState<FormState>({ mode: 'closed' })
  const [query, setQuery] = useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery)
  const [category, setCategory] = useState<Category | ''>(initialCategory)
  const [oldestFirst, setOldestFirst] = useState(false)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [reloadCount, setReloadCount] = useState(0)
  const [showReturned, setShowReturned] = useState(false)
  const [onlyMine, setOnlyMine] = useState(false)
  const [cards, setCards] = useState(false)
  const [shareStatus, setShareStatus] = useState('')

  const isFiltering = debouncedQuery.trim() !== '' || category !== '' || onlyMine

  // Wait until the user pauses typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let outdated = false // ignore answers that arrive after the filters changed again
    listFoundItems({
      q: debouncedQuery,
      category,
      status: showReturned ? '' : 'open',
      mine: onlyMine ? '1' : '',
    })
      .then((result) => {
        if (outdated) return
        setItems(result)
        setLoadError('')
      })
      .catch((err: Error) => {
        if (!outdated) setLoadError(err.message)
      })
      .finally(() => {
        if (!outdated) setLoading(false)
      })
    return () => {
      outdated = true
    }
  }, [debouncedQuery, category, showReturned, onlyMine, reloadCount])

  async function handleCreate(input: FoundItemInput) {
    await createFoundItem(input)
    // Clear the filters so the new item is visible at the top (US-01 AC1).
    setQuery('')
    setDebouncedQuery('')
    setCategory('')
    setReloadCount((n) => n + 1)
    setForm({ mode: 'closed' })
    onChanged?.()
  }

  async function handleUpdate(id: number, input: FoundItemInput) {
    await updateFoundItem(id, input)
    setReloadCount((n) => n + 1)
    setForm({ mode: 'closed' })
  }

  async function handleDelete(item: FoundItem) {
    if (!window.confirm(`Delete "${item.title}"?`)) return
    try {
      await deleteFoundItem(item.id)
      setItems((prev) => prev.filter((i) => i.id !== item.id))
      onChanged?.()
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not delete the item')
    }
  }

  async function handleMarkReturned(item: FoundItem) {
    if (!window.confirm(`Mark "${item.title}" as returned?`)) return
    try {
      const updated = await markFoundItemReturned(item.id)
      // Keep the card with its new badge (AC1); the next load hides it by default (AC2).
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
      onChanged?.()
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not update the item')
    }
  }

  async function copySearchLink() {
    const url = new URL(window.location.href)
    url.hash = foundSearchHash(query, category)
    try {
      await navigator.clipboard.writeText(url.href)
      setShareStatus('Search link copied.')
    } catch {
      setShareStatus('Could not copy the link. Open the search link and copy the address.')
    }
  }

  return (
    <main className="page found-shelf" id="shelf">
      <ShelfControls
        query={query}
        category={category}
        showReturned={showReturned}
        oldestFirst={oldestFirst}
        onlyMine={onlyMine}
        signedIn={Boolean(user)}
        cards={cards}
        onQueryChange={(value) => {
          setQuery(value)
          setShareStatus('')
        }}
        onCategoryChange={(value) => {
          setCategory(value)
          setShareStatus('')
        }}
        onShowReturnedChange={setShowReturned}
        onSortChange={setOldestFirst}
        onOnlyMineChange={setOnlyMine}
        onLayoutChange={setCards}
      />

      {(query.trim() || category) && (
        <div className="shelf-share actions">
          <a className="detail-link" href={foundSearchHash(query, category)}>Open search link</a>
          <button type="button" className="ghost" onClick={copySearchLink}>Copy search link</button>
          <span role="status">{shareStatus}</span>
        </div>
      )}

      <div className="toolbar">
        <h2 className="count">
          <span role="status" aria-atomic="true">
            {loading ? 'Loading…' : loadError ? 'Search results' : `${items.length} found item${items.length === 1 ? '' : 's'}`}
          </span>
        </h2>
        {form.mode === 'closed' && (
          <button type="button" onClick={() => (user ? setForm({ mode: 'create' }) : onNeedAccount?.())}>
            + Post a found item
          </button>
        )}
      </div>

      {form.mode === 'create' && (
        <FoundItemForm finderName={user?.name} onSubmit={handleCreate} onCancel={() => setForm({ mode: 'closed' })} />
      )}
      {form.mode === 'edit' && (
        <FoundItemForm
          key={form.item.id}
          initial={form.item}
          onSubmit={(input) => handleUpdate(form.item.id, input)}
          onCancel={() => setForm({ mode: 'closed' })}
        />
      )}

      {loadError && (
        <p className="error" role="alert">
          Could not load items: {loadError}
        </p>
      )}
      {!loading && !loadError && items.length === 0 && (
        <p className="empty">
          {isFiltering ? 'No items match your search' : 'No found items yet. Found something? Post it!'}
        </p>
      )}

      <section className={cards ? 'tags shelf-results' : 'tags shelf-results shelf-results-list'} aria-label="Found item results">
        {(oldestFirst ? [...items].reverse() : items).slice(0, limit).map((item) => (
          <FoundItemCard
            key={item.id}
            item={item}
            onEdit={(i) => {
              setForm({ mode: 'edit', item: i })
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onDelete={handleDelete}
            onMarkReturned={handleMarkReturned}
            onHandover={(i) => {
              setItems((prev) => prev.map((x) => (x.id === i.id ? { ...x, status: 'returned' } : x)))
              onChanged?.()
            }}
          />
        ))}
      </section>
      {items.length > limit && (
        <div className="more">
          <p className="muted">
            Showing {limit} of {items.length}
          </p>
          <button type="button" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            Show more items
          </button>
        </div>
      )}
    </main>
  )
}
