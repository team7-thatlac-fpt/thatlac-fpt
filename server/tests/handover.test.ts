import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { itemBody, resetDatabase, signIn } from './helpers.js'

const app = createApp()
let finder: Awaited<ReturnType<typeof signIn>>
let id: number

const claim = (contact: string) =>
  request(app)
    .post(`/api/found-items/${id}/claims`)
    .send({ claimantName: 'Lan', claimantContact: contact, answer: 'a bus ticket' })
const handover = (code: string, agent = finder) => agent.post(`/api/found-items/${id}/handover`).send({ code })

beforeEach(async () => {
  await resetDatabase()
  finder = await signIn(app, 'Finder')
  id = (await finder.post('/api/found-items').send(itemBody())).body.id
})

describe('US-14 hand-over with a pick-up code', () => {
  it('stores only a hash of the code', async () => {
    const { body } = await claim('lan@x.com')
    const saved = await prisma.claimAttempt.findFirstOrThrow({ where: { success: true } })
    expect(saved.pickupCodeHash).toBeTruthy()
    expect(saved.pickupCodeHash).not.toContain(body.pickupCode)
  })

  it('returns the item only for a matching code, typed in any case', async () => {
    const { body } = await claim('lan@x.com')
    const wrong = await handover('ZZZZZZ' === body.pickupCode ? 'YYYYYY' : 'ZZZZZZ')
    expect(wrong.status).toBe(400)
    expect((await prisma.foundItem.findUniqueOrThrow({ where: { id } })).status).toBe('open')
    const right = await handover(` ${body.pickupCode.toLowerCase()} `)
    expect(right.status).toBe(200)
    expect(right.body).toEqual({ claimantName: 'Lan', claimantContact: 'lan@x.com' })
    expect((await prisma.foundItem.findUniqueOrThrow({ where: { id } })).status).toBe('returned')
    expect((await handover(body.pickupCode)).status).toBe(409)
  })

  it('tells two claimants apart and refuses guests and strangers', async () => {
    const first = await claim('first@x.com')
    const second = await claim('second@x.com')
    expect(first.body.pickupCode).not.toBe(second.body.pickupCode)
    expect((await request(app).post(`/api/found-items/${id}/handover`).send({ code: first.body.pickupCode })).status).toBe(401)
    expect((await handover(first.body.pickupCode, await signIn(app, 'Other'))).status).toBe(403)
    expect((await handover(second.body.pickupCode)).body.claimantContact).toBe('second@x.com')
  })
})
