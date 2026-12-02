import type { NextFunction, Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { sessionUserId } from '../lib/session.js'

export interface SessionUser {
  id: number
  name: string
  email: string
  role: string
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: SessionUser
  }
}

export const userFields = { id: true, name: true, email: true, role: true } as const

// Reads the session cookie on every API request. Guests simply have no req.user.
export async function attachUser(req: Request, _res: Response, next: NextFunction) {
  const id = sessionUserId(req)
  if (id !== null) {
    req.user = (await prisma.user.findUnique({ where: { id }, select: userFields })) ?? undefined
  }
  next()
}

export function requireUser(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return void res.status(401).json({ error: 'Please sign in first' })
  next()
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return void res.status(401).json({ error: 'Please sign in first' })
  if (req.user.role !== 'admin') return void res.status(403).json({ error: 'Admins only' })
  next()
}

// A member manages what they posted; an admin manages everything.
export function canManage(user: SessionUser | undefined, ownerId: number | null): boolean {
  return Boolean(user && (user.role === 'admin' || user.id === ownerId))
}
