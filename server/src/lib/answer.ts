import { randomBytes, scryptSync } from 'node:crypto'

const KEY_LENGTH = 32

// "  Màu  Đỏ " -> "mau do": ignore case, extra spaces and Vietnamese diacritics,
// so owners can type answers without accents (PRD US-03 AC4).
export function normalizeAnswer(answer: string): string {
  return answer
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

// Stored format: scrypt$<salt hex>$<hash hex>. The plain answer is never stored.
export function hashAnswer(answer: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(normalizeAnswer(answer), salt, KEY_LENGTH).toString('hex')
  return `scrypt$${salt}$${hash}`
}
