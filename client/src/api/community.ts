import type { FoundItem } from '../types'
import { request, send } from './request'

export interface TimelineEvent {
  type: 'posted' | 'claimed' | 'wrong-answer' | 'returned'
  at: string
}

export interface Activity {
  items: { id: number; title: string; status: string; createdAt: string; rightAnswers: number; wrongAnswers: number }[]
  reports: { id: number; title: string; lostDate: string; matches: number }[]
}

export interface Flag {
  id: number
  reason: string
  createdAt: string
  foundItem: { id: number; title: string }
}

export interface AdminUser {
  id: number
  name: string
  email: string
  role: 'member' | 'admin'
  posts: number
}

export const getItem = (id: number) => request<FoundItem>(`/api/found-items/${id}`)
export const getTimeline = (id: number) => request<TimelineEvent[]>(`/api/found-items/${id}/timeline`)
export const flagItem = (id: number, reason: string) => send<void>(`/api/found-items/${id}/flags`, 'POST', { reason })
export const reopenItem = (id: number) => send<void>(`/api/found-items/${id}/reopen`, 'POST')
export const getActivity = () => request<Activity>('/api/activity')
export const listFlags = () => request<Flag[]>('/api/admin/flags')
export const resolveFlag = (id: number) => send<void>(`/api/admin/flags/${id}/resolve`, 'POST')
export const listUsers = () => request<AdminUser[]>('/api/admin/users')
export const setRole = (id: number, role: AdminUser['role']) => send<void>(`/api/admin/users/${id}/role`, 'PUT', { role })
