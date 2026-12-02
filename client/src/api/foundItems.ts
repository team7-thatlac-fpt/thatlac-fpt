import type { ClaimInput, ClaimResult, FoundItem, FoundItemInput, ListFilters } from '../types'

const BASE = '/api/found-items'

// Throws an Error with the server's { error } message so the UI can show it.
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? `Request failed (${res.status})`)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

export function listFoundItems(filters: ListFilters): Promise<FoundItem[]> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value.trim() !== '') params.set(key, value.trim())
  }
  return request<FoundItem[]>(`${BASE}?${params}`)
}

export function createFoundItem(input: FoundItemInput): Promise<FoundItem> {
  return request<FoundItem>(BASE, { method: 'POST', body: JSON.stringify(input) })
}

export function updateFoundItem(id: number, input: FoundItemInput): Promise<FoundItem> {
  return request<FoundItem>(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

export function deleteFoundItem(id: number): Promise<void> {
  return request<void>(`${BASE}/${id}`, { method: 'DELETE' })
}

export function markFoundItemReturned(id: number): Promise<FoundItem> {
  return request<FoundItem>(`${BASE}/${id}/return`, { method: 'POST' })
}

export function claimFoundItem(id: number, input: ClaimInput): Promise<ClaimResult> {
  return request<ClaimResult>(`${BASE}/${id}/claims`, { method: 'POST', body: JSON.stringify(input) })
}
