import type { Dashboard, FoundItem, LostReport, LostReportInput, Stats, User } from '../types'
import { request, send } from './request'

export const getCurrentUser = () => request<{ user: User | null }>('/api/auth/me')
export const login = (email: string, password: string) =>
  send<{ user: User }>('/api/auth/login', 'POST', { email, password })
export const register = (name: string, email: string, password: string) =>
  send<{ user: User }>('/api/auth/register', 'POST', { name, email, password })
export const logout = () => send<void>('/api/auth/logout', 'POST')

export const listLostReports = () => request<LostReport[]>('/api/lost-reports')
export const createLostReport = (input: LostReportInput) =>
  send<LostReport>('/api/lost-reports', 'POST', input)
export const deleteLostReport = (id: number) => send<void>(`/api/lost-reports/${id}`, 'DELETE')
export const listMatches = (id: number) => request<FoundItem[]>(`/api/lost-reports/${id}/matches`)

export const getStats = () => request<Stats>('/api/stats')
export const getDashboard = () => request<Dashboard>('/api/stats/dashboard')
