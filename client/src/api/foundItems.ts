import type { ClaimAttempt, ClaimInput, ClaimResult, FoundItem, FoundItemInput, ListFilters } from '../types'
import { request, send } from './request'

const BASE = '/api/found-items'

export function listFoundItems(filters: ListFilters): Promise<FoundItem[]> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value && value.trim() !== '') params.set(key, value.trim())
  }
  return request<FoundItem[]>(`${BASE}?${params}`)
}

export const createFoundItem = (input: FoundItemInput) => send<FoundItem>(BASE, 'POST', input)

export const updateFoundItem = (id: number, input: FoundItemInput) =>
  send<FoundItem>(`${BASE}/${id}`, 'PUT', input)

export const deleteFoundItem = (id: number) => send<void>(`${BASE}/${id}`, 'DELETE')

export const markFoundItemReturned = (id: number) => send<FoundItem>(`${BASE}/${id}/return`, 'POST')

export const claimFoundItem = (id: number, input: ClaimInput) =>
  send<ClaimResult>(`${BASE}/${id}/claims`, 'POST', input)

export const confirmHandover = (id: number, code: string) =>
  send<{ claimantName: string; claimantContact: string }>(`${BASE}/${id}/handover`, 'POST', { code })

export const listClaims = (id: number) => request<ClaimAttempt[]>(`${BASE}/${id}/claims`)

export const photoUrl = (item: FoundItem) =>
  `${BASE}/${item.id}/photo?v=${encodeURIComponent(item.updatedAt)}`
