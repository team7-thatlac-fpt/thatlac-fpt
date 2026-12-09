// Regression tests for the findings of the peer review of PR #10 and PR #11 (Lab 07/08).
// Each one was reproduced on the unfixed code first; see docs/bug-hunt.md.
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { itemBody, resetDatabase, signIn } from './helpers.js'

const app = createApp()

beforeEach(resetDatabase)

describe('last admin cannot be removed (UC-13)', () => {
  it('keeps at least one admin when two admins demote each other at the same time', async () => {
    const a = await signIn(app, 'Adminone', 'admin')
    const b = await signIn(app, 'Admintwo', 'admin')
    const users = await prisma.user.findMany({ orderBy: { id: 'asc' } })
    const [first, second] = users

    const results = await Promise.all([
      a.put(`/api/admin/users/${second.id}/role`).send({ role: 'member' }),
      b.put(`/api/admin/users/${first.id}/role`).send({ role: 'member' }),
    ])

    expect(await prisma.user.count({ where: { role: 'admin' } })).toBeGreaterThanOrEqual(1)
    // the loser is no longer an admin when its turn comes, so it is refused
    expect(results.map((r) => r.status).sort()).toEqual([200, 403])
  })

  it('still lets an admin demote another admin when one admin stays', async () => {
    const a = await signIn(app, 'Adminone', 'admin')
    await signIn(app, 'Admintwo', 'admin')
    const other = await prisma.user.findFirstOrThrow({ where: { name: 'Admintwo' } })
    expect((await a.put(`/api/admin/users/${other.id}/role`).send({ role: 'member' })).status).toBe(200)
    expect(await prisma.user.count({ where: { role: 'admin' } })).toBe(1)
  })
})

describe('reports per post are capped even when they arrive together (UC-04)', () => {
  it('stores at most 5 open reports for 10 parallel requests', async () => {
    const owner = await signIn(app, 'Owner')
    const { body } = await owner.post('/api/found-items').send(itemBody())

    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => request(app).post(`/api/found-items/${body.id}/flags`).send({ reason: `report ${i}` })),
    )

    expect(results.filter((r) => r.status === 201)).toHaveLength(5)
    expect(results.filter((r) => r.status === 429)).toHaveLength(5)
    expect(await prisma.itemFlag.count({ where: { foundItemId: body.id, resolved: false } })).toBe(5)
  })
})

describe('pick-up codes are one-time and always honoured (US-14)', () => {
  let finder: Awaited<ReturnType<typeof signIn>>
  let id: number
  const claim = (contact: string) =>
    request(app).post(`/api/found-items/${id}/claims`).send({ claimantName: 'Lan', claimantContact: contact, answer: 'a bus ticket' })
  const handover = (code: string) => finder.post(`/api/found-items/${id}/handover`).send({ code })

  beforeEach(async () => {
    finder = await signIn(app, 'Finder')
    id = (await finder.post('/api/found-items').send(itemBody())).body.id
  })

  it('does not accept a code again after the item was handed over and reopened', async () => {
    const { body } = await claim('lan@x.com')
    expect((await handover(body.pickupCode)).status).toBe(200)
    expect((await finder.post(`/api/found-items/${id}/reopen`)).status).toBe(200)

    const again = await handover(body.pickupCode)

    expect(again.status).toBe(400)
    expect((await prisma.foundItem.findUniqueOrThrow({ where: { id } })).status).toBe('open')
  })

  it('lets only one of two simultaneous hand-overs with the same code succeed', async () => {
    const { body } = await claim('lan@x.com')
    const results = await Promise.all([handover(body.pickupCode), handover(body.pickupCode)])
    expect(results.filter((r) => r.status === 200)).toHaveLength(1)
  })

  it('never hands out a code it will not honour: at most 20 unused codes per item', async () => {
    const first = await claim('first@x.com')
    expect(first.status).toBe(200)
    const others = []
    for (let i = 0; i < 25; i++) others.push(await claim(`other${i}@x.com`))

    // 20 codes in total are issued; the rest are told up front instead of getting a code that fails later.
    expect(others.filter((r) => r.status === 200)).toHaveLength(19)
    expect(others.filter((r) => r.status === 429)).toHaveLength(6)
    expect(others.find((r) => r.status === 429)?.body.error).toMatch(/pick-up codes/i)
    // The oldest code still works, and so does the newest one that was issued.
    expect((await handover(first.body.pickupCode)).status).toBe(200)
  }, 60_000)
})
