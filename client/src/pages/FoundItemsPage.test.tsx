import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FoundItem } from '../types'
import { FoundItemsPage } from './FoundItemsPage'

const openItem: FoundItem = {
  id: 7,
  title: 'Grey hoodie',
  category: 'clothing',
  description: '',
  foundLocation: 'Gym',
  foundDate: '2026-01-15',
  keptAt: 'Security office',
  finderName: 'Minh',
  verificationQuestion: 'What is printed inside?',
  status: 'open',
  returnedAt: null,
  createdAt: '2026-01-15T00:00:00.000Z',
  updatedAt: '2026-01-15T00:00:00.000Z',
  hasPhoto: false,
  canManage: true, // the viewer posted these items
}
const returnedItem: FoundItem = {
  ...openItem,
  id: 8,
  title: 'Old calculator',
  status: 'returned',
  returnedAt: '2026-01-16T00:00:00.000Z',
}

const json = (body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))

// A fake API: only the network is replaced, the page and its components are real.
const fetchMock = vi.fn((url: string, init?: RequestInit) => {
  if (init?.method === 'POST') return json({ ...openItem, status: 'returned', returnedAt: 'now' })
  return json(url.includes('status=open') ? [openItem] : [openItem, returnedItem])
})
const postCalls = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')

beforeEach(() => {
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
})

describe('US-04 on the found items page', () => {
  it('AC1: after confirming, the badge changes to "Returned"', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<FoundItemsPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Mark as returned' }))
    expect(await screen.findByText('Returned')).toBeInTheDocument()
    expect(postCalls().map(([url]) => url)).toEqual(['/api/found-items/7/return'])
    expect(screen.queryByRole('button', { name: 'Claim' })).not.toBeInTheDocument()
  })

  it('AC1: cancelling the confirmation sends nothing', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<FoundItemsPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Mark as returned' }))
    expect(postCalls()).toHaveLength(0)
    expect(screen.getByText('Open')).toBeInTheDocument()
  })

  it('AC2: returned items are hidden until "Show returned items" is ticked', async () => {
    render(<FoundItemsPage />)
    await screen.findByText('Grey hoodie')
    expect(screen.queryByText('Old calculator')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show returned items' }))
    expect(await screen.findByText('Old calculator')).toBeInTheDocument()
    expect(screen.getByText('Returned')).toBeInTheDocument()
    await waitFor(() =>
      // only the open item can still be marked as returned
      expect(screen.getAllByRole('button', { name: 'Mark as returned' })).toHaveLength(1),
    )
  })
})

it('loads the shared keyword and category on the first API request', async () => {
  render(<FoundItemsPage initialQuery="Ví đỏ" initialCategory="wallet" />)
  await screen.findByText('Grey hoodie')
  expect(screen.getByRole('searchbox', { name: 'Search found items' })).toHaveValue('Ví đỏ')
  expect(screen.getByRole('combobox', { name: 'Filter by category' })).toHaveValue('wallet')
  const [url] = fetchMock.mock.calls[0]
  expect(new URL(url, 'http://localhost').searchParams.get('q')).toBe('Ví đỏ')
  expect(new URL(url, 'http://localhost').searchParams.get('category')).toBe('wallet')
})
