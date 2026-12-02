import { randomBytes, scryptSync } from 'node:crypto'
import { normalizeText } from './text.js'

const KEY_LENGTH = 32

// Stored format: scrypt$<salt hex>$<hash hex>. The plain answer is never stored.
export function hashAnswer(answer: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(normalizeText(answer), salt, KEY_LENGTH).toString('hex')
  return `scrypt$${salt}$${hash}`
}
