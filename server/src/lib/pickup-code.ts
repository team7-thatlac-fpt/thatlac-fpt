import { randomInt } from 'node:crypto'

// No 0/O or 1/I: the code is read aloud at a desk.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

export function createPickupCode(length = 6): string {
  return Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
}
