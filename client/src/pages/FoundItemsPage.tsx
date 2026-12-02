import { useEffect, useState } from 'react'
import {
  createFoundItem,
  deleteFoundItem,
  listFoundItems,
  updateFoundItem,
} from '../api/foundItems'
import { FoundItemCard } from '../components/FoundItemCard'
import { FoundItemForm } from '../components/FoundItemForm'
import type { FoundItem, FoundItemInput } from '../types'

// Which form is open: none, the "post" form, or the edit form for one item.
type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; item: FoundItem }

export function FoundItemsPage() {
  const [items, setItems] = useState<FoundItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState<FormState>({ mode: 'closed' })

  useEffect(() => {
    listFoundItems()
      .then(setItems)
      .catch((err: Error) => setLoadError(err.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(input: FoundItemInput) {
    const created = await createFoundItem(input)
    setItems((prev) => [created, ...prev]) // newest at the top (US-01 AC1)
    setForm({ mode: 'closed' })
  }

  async function handleUpdate(id: number, input: FoundItemInput) {
    const updated = await updateFoundItem(id, input)
    setItems((prev) => prev.map((item) => (item.id === id ? updated : item)))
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

      {loading && <p className="muted">Loading…</p>}
      {loadError && (
        <p className="error" role="alert">
          Could not load items: {loadError}
        </p>
      )}
      {!loading && !loadError && items.length === 0 && (
        <p className="muted">No found items yet. Found something? Post it!</p>
      )}

      <section className="item-list">
        {items.map((item) => (
          <FoundItemCard
            key={item.id}
            item={item}
            onEdit={(i) => setForm({ mode: 'edit', item: i })}
            onDelete={handleDelete}
          />
        ))}
      </section>
    </main>
  )
}
