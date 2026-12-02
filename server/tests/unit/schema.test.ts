import { describe, expect, it } from 'vitest'
import { createFoundItemSchema, updateFoundItemSchema } from '../../src/schemas/found-item.js'
import { itemBody } from '../helpers.js'

const messageOf = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues[0]?.message

describe('createFoundItemSchema', () => {
  it('accepts a title of 80 characters and rejects 81', () => {
    expect(createFoundItemSchema.safeParse(itemBody({ title: 'a'.repeat(80) })).success).toBe(true)
    const tooLong = createFoundItemSchema.safeParse(itemBody({ title: 'a'.repeat(81) }))
    expect(messageOf(tooLong)).toBe('Title must be at most 80 characters')
  })

  it('rejects a found date in the future and a date that does not exist', () => {
    const future = createFoundItemSchema.safeParse(itemBody({ foundDate: '2099-01-01' }))
    expect(messageOf(future)).toBe('Found date cannot be in the future')
    expect(createFoundItemSchema.safeParse(itemBody({ foundDate: '2026-02-30' })).success).toBe(false)
  })
})

describe('updateFoundItemSchema', () => {
  it('requires the contact again when the verification answer changes', () => {
    const body = itemBody({ finderContact: '', verificationAnswer: 'mine now' })
    expect(messageOf(updateFoundItemSchema.safeParse(body))).toBe(
      'Enter your contact again to change the answer',
    )
  })
})
