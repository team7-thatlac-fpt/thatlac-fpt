import { type FormEvent, useState } from 'react'
import { photoUrl } from '../api/foundItems'
import { resizePhoto, today } from '../lib'
import { CATEGORIES, type FoundItem, type FoundItemInput } from '../types'

interface Props {
  // When editing, the item is pre-filled; the contact and answer are never sent by the API.
  initial?: FoundItem
  finderName?: string
  onSubmit: (input: FoundItemInput) => Promise<void>
  onCancel: () => void
}

// Same rules and messages as the server (docs/PRD.md §3). The server checks again.
function validate(input: FoundItemInput, isEdit: boolean): string | null {
  if (input.title.trim() === '') return 'Title is required'
  if (input.title.trim().length > 80) return 'Title must be at most 80 characters'
  if (input.description.trim().length > 500) return 'Description must be at most 500 characters'
  if (input.foundLocation.trim() === '') return 'Found location is required'
  if (input.foundDate === '') return 'Found date is required'
  if (input.foundDate > today()) return 'Found date cannot be in the future'
  if (input.keptAt.trim() === '') return 'Pick-up place is required'
  if (input.finderName.trim() === '') return 'Finder name is required'
  if (!isEdit && input.finderContact.trim() === '') return 'Finder contact is required'
  if (input.verificationQuestion.trim() === '') return 'Verification question is required'
  if (input.verificationQuestion.trim().length < 5)
    return 'Verification question must be at least 5 characters'
  if (!isEdit && input.verificationAnswer.trim() === '') return 'Verification answer is required'
  if (isEdit && input.verificationAnswer.trim() !== '' && input.finderContact.trim() === '')
    return 'Enter your contact again to change the answer'
  return null
}

export function FoundItemForm({ initial, finderName = '', onSubmit, onCancel }: Props) {
  const isEdit = initial !== undefined
  const [input, setInput] = useState<FoundItemInput>({
    title: initial?.title ?? '',
    category: initial?.category ?? 'card',
    description: initial?.description ?? '',
    foundLocation: initial?.foundLocation ?? '',
    foundDate: initial?.foundDate ?? today(),
    keptAt: initial?.keptAt ?? '',
    finderName: initial?.finderName ?? finderName,
    finderContact: '',
    verificationQuestion: initial?.verificationQuestion ?? '',
    verificationAnswer: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function set<K extends keyof FoundItemInput>(key: K, value: FoundItemInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }))
  }

  const preview =
    input.photo ?? (input.photo === undefined && initial?.hasPhoto ? photoUrl(initial) : null)

  async function choosePhoto(file: File | undefined) {
    if (!file) return
    try {
      set('photo', await resizePhoto(file))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this photo')
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const message = validate(input, isEdit)
    if (message) {
      setError(message) // no request is sent (PRD US-01 AC2)
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSubmit(input)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="sheet form" onSubmit={handleSubmit} noValidate>
      <h2>{isEdit ? 'Edit found item' : 'Post a found item'}</h2>

      <label>
        Title *
        <input
          value={input.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="e.g. Black leather wallet"
        />
      </label>

      <div className="row">
        <label>
          Category *
          <select
            value={input.category}
            onChange={(e) => set('category', e.target.value as FoundItemInput['category'])}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Found date *
          <input
            type="date"
            value={input.foundDate}
            max={today()}
            onChange={(e) => set('foundDate', e.target.value)}
          />
        </label>
      </div>

      <label>
        Found location *
        <input
          value={input.foundLocation}
          onChange={(e) => set('foundLocation', e.target.value)}
          placeholder="e.g. Library, 2nd floor"
        />
      </label>

      <label>
        Pick-up place *
        <input
          value={input.keptAt}
          onChange={(e) => set('keptAt', e.target.value)}
          placeholder="e.g. Security office, Alpha building"
        />
      </label>

      <label>
        Description
        <textarea
          rows={2}
          value={input.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="Do not write names, student IDs or anything that gives the answer away"
        />
      </label>

      <div className="row">
        <label>
          Your name *
          <input value={input.finderName} onChange={(e) => set('finderName', e.target.value)} />
        </label>
        <label>
          Your contact {isEdit ? '' : '*'}
          <input
            value={input.finderContact}
            onChange={(e) => set('finderContact', e.target.value)}
            placeholder={isEdit ? 'Leave empty to keep the current contact' : 'Phone, email or Zalo'}
          />
        </label>
      </div>

      <fieldset className="photo">
        <legend>Photo (optional)</legend>
        <p className="muted">Never show names, student IDs, faces or anything that answers your question.</p>
        <input type="file" accept="image/*" aria-label="Photo" onChange={(e) => choosePhoto(e.target.files?.[0])} />
        {preview && (
          <div className="photo-preview">
            <img src={preview} alt="Selected" />
            {/* null asks the server to remove a stored photo (edit only); a new post must send no photo at all */}
            <button type="button" className="ghost danger" onClick={() => set('photo', isEdit ? null : undefined)}>
              Remove photo
            </button>
          </div>
        )}
      </fieldset>

      <label>
        Verification question *
        <input
          value={input.verificationQuestion}
          onChange={(e) => set('verificationQuestion', e.target.value)}
          placeholder="Only the owner knows: e.g. What sticker is on the back?"
        />
      </label>
      <label>
        Answer {isEdit ? '' : '*'}
        <input
          value={input.verificationAnswer}
          onChange={(e) => set('verificationAnswer', e.target.value)}
          placeholder={isEdit ? 'Leave empty to keep the current answer' : 'Kept secret'}
        />
      </label>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="actions">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Post item'}
        </button>
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
