import { describe, expect, it } from 'vitest'
import { hashAnswer, verifyAnswer } from '../../src/lib/answer.js'
import { normalizeText } from '../../src/lib/text.js'

describe('normalizeText', () => {
  it('ignores case, extra spaces and Vietnamese diacritics (including đ)', () => {
    expect(normalizeText('  Đôi   Giày  MÀU Đỏ ')).toBe('doi giay mau do')
  })
})

describe('answer hashing', () => {
  it('never stores the plain answer and salts every hash', () => {
    const first = hashAnswer('Pikachu')
    expect(first.toLowerCase()).not.toContain('pikachu')
    expect(hashAnswer('Pikachu')).not.toBe(first)
  })

  it('accepts the normalised answer and rejects another one', () => {
    const stored = hashAnswer('Màu Đỏ')
    expect(verifyAnswer(' mau   do ', stored)).toBe(true)
    expect(verifyAnswer('mau den', stored)).toBe(false)
    expect(verifyAnswer('mau do', 'not-a-hash')).toBe(false)
  })
})
