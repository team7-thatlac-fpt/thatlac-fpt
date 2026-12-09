import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { FoundItem } from '../types'
import { FoundItemForm } from './FoundItemForm'

// A canvas is not available in jsdom: a photo "resizes" to a tiny fixed image.
vi.mock('../lib', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib')>()),
  resizePhoto: vi.fn().mockResolvedValue('data:image/png;base64,AAAA'),
}))

function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: 'Black wallet' } })
  fireEvent.change(screen.getByLabelText(/^Found location/), { target: { value: 'Library' } })
  fireEvent.change(screen.getByLabelText(/^Pick-up place/), { target: { value: 'Security office' } })
  fireEvent.change(screen.getByLabelText(/^Your name/), { target: { value: 'Triet' } })
  fireEvent.change(screen.getByLabelText(/^Your contact/), { target: { value: '0909000111' } })
  fireEvent.change(screen.getByLabelText(/^Verification question/), { target: { value: 'What is in the pocket?' } })
  fireEvent.change(screen.getByLabelText(/^Answer/), { target: { value: 'a bus ticket' } })
}

const choosePhoto = () =>
  fireEvent.change(screen.getByLabelText('Photo'), { target: { files: [new File(['x'], 'p.png', { type: 'image/png' })] } })

describe('FoundItemForm', () => {
  it('US-01 AC2: shows "Title is required" and does not submit', () => {
    const onSubmit = vi.fn()
    render(<FoundItemForm onSubmit={onSubmit} onCancel={() => {}} />)
    fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Post item' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  // The API only accepts a photo string when creating; null means "remove" and is only valid when editing.
  it('US-06: a new post whose photo was removed again sends no photo field at all', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<FoundItemForm onSubmit={onSubmit} onCancel={() => {}} />)
    fillRequiredFields()
    choosePhoto()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove photo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Post item' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0][0].photo).toBeUndefined()
  })

  it('US-06: editing an item and removing its photo still sends null so the server removes it', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const initial = {
      id: 1, title: 'Wallet', category: 'wallet', description: '', foundLocation: 'Library', foundDate: '2026-01-15',
      keptAt: 'Office', finderName: 'Triet', verificationQuestion: 'What is inside?', hasPhoto: true,
      status: 'open', createdAt: '2026-01-15T00:00:00.000Z', updatedAt: '2026-01-15T00:00:00.000Z',
    } as unknown as FoundItem
    render(<FoundItemForm initial={initial} onSubmit={onSubmit} onCancel={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo' }))
    fireEvent.click(screen.getByRole('button', { name: /Save/ }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0][0].photo).toBeNull()
  })
})
