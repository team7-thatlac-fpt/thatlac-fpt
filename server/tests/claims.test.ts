import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { itemBody, resetDatabase, signIn } from './helpers.js'

const app = createApp()
let id: number

const claim = (answer: string, claimantContact = 'lan@example.com') =>
  request(app)
    .post(`/api/found-items/${id}/claims`)
    .send({ claimantName: 'Lan', claimantContact, answer })

beforeEach(async () => {
  await resetDatabase()
  const finder = await signIn(app)
  const res = await finder
    .post('/api/found-items')
    .send(itemBody({ verificationAnswer: 'Màu Đỏ', finderContact: 'SECRET-CONTACT' }))
  id = res.body.id
})

describe('US-03 claim an item', () => {
  it('AC1 + AC4: the right answer, typed without accents, reveals the contact', async () => {
    const res = await claim('  mau do ')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      pickupCode: expect.stringMatching(/^[2-9A-HJ-NP-Z]{6}$/),
      finderName: 'Triet',
      finderContact: 'SECRET-CONTACT',
      keptAt: 'Security office',
    })
  })

  it('AC2: a wrong answer gets 403, the tries left and no contact', async () => {
    const res = await claim('mau xanh')
    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'Wrong answer. 2 attempts left', attemptsLeft: 2 })
    expect(res.text).not.toContain('SECRET-CONTACT')
  })

  it('AC3: after 3 wrong tries the same contact is blocked, even with the right answer', async () => {
    for (let i = 0; i < 3; i++) await claim('wrong')
    const res = await claim('mau do', '  LAN@Example.com ')
    expect(res.status).toBe(429)
    expect(res.text).not.toContain('SECRET-CONTACT')
    // another person is not blocked
    expect((await claim('mau do', 'minh@example.com')).status).toBe(200)
  })

  it('AC3: spaces inside a phone number do not buy extra tries', async () => {
    for (let i = 0; i < 3; i++) await claim('wrong', '0909 000 111')
    expect((await claim('mau do', '0909000111')).status).toBe(429)
  })

  it('AC3: two different contacts are never counted as the same person', async () => {
    for (let i = 0; i < 3; i++) await claim('wrong', 'sam@example.com')
    expect((await claim('mau do', 'am@example.com')).status).toBe(200)
  })

  it('AC3: parallel guesses cannot get more than 3 tries', async () => {
    const responses = await Promise.all(Array.from({ length: 10 }, () => claim('wrong')))
    expect(responses.filter((r) => r.status === 403)).toHaveLength(3)
    expect(responses.filter((r) => r.status === 429)).toHaveLength(7)
  })

  it('AC5: a returned item cannot be claimed', async () => {
    await prisma.foundItem.update({ where: { id }, data: { status: 'returned' } })
    const res = await claim('mau do')
    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: 'This item has already been returned' })
  })
})
