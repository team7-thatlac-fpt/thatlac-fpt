import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { itemBody, resetDatabase, signIn } from './helpers.js'

const app = createApp()
let id: number

let member: Awaited<ReturnType<typeof signIn>>

const markReturned = (itemId: number | string = id) =>
  member.post(`/api/found-items/${itemId}/return`)

beforeEach(async () => {
  await resetDatabase()
  member = await signIn(app)
  const res = await member.post('/api/found-items').send(itemBody({ title: 'Silver key ring' }))
  id = res.body.id
})

describe('US-04 mark an item as returned', () => {
  it('AC1: sets status "returned" and saves returnedAt', async () => {
    const res = await markReturned()
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id, status: 'returned', returnedAt: expect.any(String) })
    expect(res.text).not.toMatch(/finderContact|answerHash/)
    const saved = await prisma.foundItem.findUniqueOrThrow({ where: { id } })
    expect(saved.status).toBe('returned')
    expect(saved.returnedAt).toBeInstanceOf(Date)
  })

  it('AC2: a returned item leaves the open list but is still in the full list', async () => {
    await member.post('/api/found-items').send(itemBody({ title: 'Blue notebook' }))
    await markReturned()
    const open = await request(app).get('/api/found-items?status=open')
    const all = await request(app).get('/api/found-items')
    expect(open.body.map((i: { title: string }) => i.title)).toEqual(['Blue notebook'])
    expect(all.body).toHaveLength(2)
  })

  it('AC3: marking it a second time returns 409 and changes nothing', async () => {
    await markReturned()
    const before = await prisma.foundItem.findUniqueOrThrow({ where: { id } })
    const res = await markReturned()
    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: 'This item has already been returned' })
    const after = await prisma.foundItem.findUniqueOrThrow({ where: { id } })
    expect(after.returnedAt).toEqual(before.returnedAt)
    expect(after.updatedAt).toEqual(before.updatedAt)
  })

  it('AC3: two requests at the same time succeed only once', async () => {
    const results = await Promise.all([markReturned(), markReturned()])
    expect(results.map((r) => r.status).sort()).toEqual([200, 409])
  })

  it('returns 404 for an unknown item and 400 for a bad id', async () => {
    const unknown = await markReturned(999999)
    expect(unknown.status).toBe(404)
    expect(unknown.body).toEqual({ error: 'Found item not found' })
    expect((await markReturned('abc')).status).toBe(400)
  })
})
