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
import { SearchBar } from '../components/SearchBar'
import type { Category, FoundItem, FoundItemInput } from '../types'

// Which form is open: none, the "post" form, or the edit form for one item.
const SEARCH_DEBOUNCE_MS = 300

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; item: FoundItem }

export function FoundItemsPage() {
  const [items, setItems] = useState<FoundItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState<FormState>({ mode: 'closed' })
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [reloadCount, setReloadCount] = useState(0)
  const [showReturned, setShowReturned] = useState(false)

  const isFiltering = debouncedQuery.trim() !== '' || category !== ''

  // Wait until the user pauses typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let outdated = false // ignore answers that arrive after the filters changed again
    listFoundItems({ q: debouncedQuery, category, status: showReturned ? '' : 'open' })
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
  }, [debouncedQuery, category, showReturned, reloadCount])

  async function handleCreate(input: FoundItemInput) {
    await createFoundItem(input)
    // Clear the filters so the new item is visible at the top (US-01 AC1).
    setQuery('')
    setDebouncedQuery('')
    setCategory('')
    setReloadCount((n) => n + 1)
    setForm({ mode: 'closed' })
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
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not update the item')
    }
  }

  return (
    <main className="page">
      <div className="toolbar">
        <p className="count">
          {items.length} found item{items.length === 1 ? '' : 's'}
        </p>
        {form.mode === 'closed' && (
          <button type="button" onClick={() => setForm({ mode: 'create' })}>
            + Post a found item
          </button>
        )}
      </div>

      {form.mode === 'create' && (
        <FoundItemForm onSubmit={handleCreate} onCancel={() => setForm({ mode: 'closed' })} />
      )}
      {form.mode === 'edit' && (
        <FoundItemForm
          key={form.item.id}
          initial={form.item}
          onSubmit={(input) => handleUpdate(form.item.id, input)}
          onCancel={() => setForm({ mode: 'closed' })}
        />
      )}

      <SearchBar
        query={query}
        category={category}
        onQueryChange={setQuery}
        onCategoryChange={setCategory}
      />
      <label className="show-returned">
        <input
          type="checkbox"
          checked={showReturned}
          onChange={(e) => setShowReturned(e.target.checked)}
        />
        Show returned items
      </label>

      {loading && <p className="muted">Loading…</p>}
      {loadError && (
        <p className="error" role="alert">
          Could not load items: {loadError}
        </p>
      )}
      {!loading && !loadError && items.length === 0 && (
        <p className="muted">
          {isFiltering ? 'No items match your search' : 'No found items yet. Found something? Post it!'}
        </p>
      )}

      <section className="item-list">
        {items.map((item) => (
          <FoundItemCard
            key={item.id}
            item={item}
            onEdit={(i) => setForm({ mode: 'edit', item: i })}
            onDelete={handleDelete}
            onMarkReturned={handleMarkReturned}
          />
        ))}
      </section>
    </main>
  )
}
