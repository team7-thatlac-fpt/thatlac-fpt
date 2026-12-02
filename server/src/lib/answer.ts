import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { normalizeText } from './text.js'

const KEY_LENGTH = 32

function derive(answer: string, salt: string): Buffer {
  return scryptSync(normalizeText(answer), salt, KEY_LENGTH)
}

// Stored format: scrypt$<salt hex>$<hash hex>. The plain answer is never stored.
export function hashAnswer(answer: string): string {
  const salt = randomBytes(16).toString('hex')
  return `scrypt$${salt}$${derive(answer, salt).toString('hex')}`
}

export function verifyAnswer(answer: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !hash) return false
  const expected = Buffer.from(hash, 'hex')
  if (expected.length !== KEY_LENGTH) return false
  return timingSafeEqual(derive(answer, salt), expected)
}
