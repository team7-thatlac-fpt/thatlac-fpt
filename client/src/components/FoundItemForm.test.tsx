import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FoundItemForm } from './FoundItemForm'

describe('FoundItemForm', () => {
  it('US-01 AC2: shows "Title is required" and does not submit', () => {
    const onSubmit = vi.fn()
    render(<FoundItemForm onSubmit={onSubmit} onCancel={() => {}} />)
    fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Post item' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
