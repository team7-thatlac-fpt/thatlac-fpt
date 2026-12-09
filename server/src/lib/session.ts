import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Request, Response } from 'express'

const COOKIE = 'session'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7
const localSecret = randomBytes(32)

const isProduction = () => process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)

function secret(): string | Buffer {
  const value = process.env.SESSION_SECRET
  if (value && value.length >= 32) return value
  if (isProduction()) throw new Error('SESSION_SECRET (32+ characters) is required in production')
  return localSecret
}

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url')

export function createToken(userId: number, now = Date.now()): string {
  const payload = `${userId}.${Math.floor(now / 1000) + MAX_AGE_SECONDS}`
  return `${payload}.${sign(payload)}`
}

// Returns the user id of a valid, unexpired token, otherwise null.
export function readToken(token: string, now = Date.now()): number | null {
  const [userId, expires, signature] = token.split('.')
  if (!userId || !expires || !signature) return null
  const expected = Buffer.from(sign(`${userId}.${expires}`))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  if (Number(expires) * 1000 < now) return null
  return Number(userId)
}

function cookieHeader(value: string, maxAge: number): string {
  const secure = isProduction() ? '; Secure' : ''
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export function startSession(res: Response, userId: number) {
  res.setHeader('Set-Cookie', cookieHeader(createToken(userId), MAX_AGE_SECONDS))
}

export function endSession(res: Response) {
  res.setHeader('Set-Cookie', cookieHeader('', 0))
}

export function sessionUserId(req: Request): number | null {
  const match = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))
  return match ? readToken(match[1]) : null
}
