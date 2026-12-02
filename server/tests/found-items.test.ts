import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { itemBody, resetDatabase, signIn } from './helpers.js'

const app = createApp()
let member: Awaited<ReturnType<typeof signIn>>
const create = (overrides = {}) => member.post('/api/found-items').send(itemBody(overrides))

// Since US-09 posting and managing items needs an account.
beforeEach(async () => {
  await resetDatabase()
  member = await signIn(app)
})

describe('US-01 manage found items', () => {
  it('AC1: creates an item with status open and lists the newest first', async () => {
    await create({ title: 'Older item' })
    const res = await create({ title: 'Newer item' })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ id: expect.any(Number), title: 'Newer item', status: 'open' })
    const list = await request(app).get('/api/found-items')
    expect(list.body.map((i: { title: string }) => i.title)).toEqual(['Newer item', 'Older item'])
  })

  it('AC2: returns 400 for a title of only spaces and saves nothing', async () => {
    const res = await create({ title: '    ' })
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Title is required' })
    expect(await prisma.foundItem.count()).toBe(0)
  })

  it('AC3: updates the location and keeps the contact that was not re-sent', async () => {
    const { body } = await create()
    const res = await member
      .put(`/api/found-items/${body.id}`)
      .send(itemBody({ foundLocation: 'Canteen', finderContact: '', verificationAnswer: '' }))
    expect(res.status).toBe(200)
    const saved = await prisma.foundItem.findUniqueOrThrow({ where: { id: body.id } })
    expect(saved).toMatchObject({ foundLocation: 'Canteen', finderContact: '0909000111' })
  })

  it('AC4: deletes the item; afterwards GET returns 404', async () => {
    const { body } = await create()
    expect((await member.delete(`/api/found-items/${body.id}`)).status).toBe(204)
    const res = await request(app).get(`/api/found-items/${body.id}`)
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Found item not found' })
  })

  it('AC5: never sends the finder contact or the answer hash', async () => {
    const created = await create({ finderContact: 'SECRET-CONTACT' })
    const list = await request(app).get('/api/found-items')
    const one = await request(app).get(`/api/found-items/${created.body.id}`)
    for (const res of [created, list, one]) {
      expect(res.text).not.toContain('SECRET-CONTACT')
      expect(res.text).not.toMatch(/finderContact|answerHash|scrypt/)
    }
  })
})

describe('US-02 search and filter', () => {
  beforeEach(async () => {
    await create({ title: 'Ví da đen', category: 'wallet' })
    await create({ title: 'Tai nghe AirPods', category: 'electronics' })
  })
  const titles = async (query: string) =>
    (await request(app).get(`/api/found-items${query}`)).body.map((i: { title: string }) => i.title)

  it('AC1: matches without case or Vietnamese diacritics', async () => {
    expect(await titles('?q=VI%20DA')).toEqual(['Ví da đen'])
  })

  it('AC1: also matches the description and the found location', async () => {
    await create({ title: 'Umbrella', description: 'Cán gỗ', foundLocation: 'Cổng số 3' })
    expect(await titles('?q=can%20go')).toEqual(['Umbrella'])
    expect(await titles('?q=cong%20so%203')).toEqual(['Umbrella'])
  })

  it('filters by status', async () => {
    await prisma.foundItem.updateMany({ where: { category: 'wallet' }, data: { status: 'returned' } })
    expect(await titles('?status=open')).toEqual(['Tai nghe AirPods'])
    expect(await titles('?status=returned')).toEqual(['Ví da đen'])
  })

  it('AC2: filters by category', async () => {
    expect(await titles('?category=electronics')).toEqual(['Tai nghe AirPods'])
  })

  it('AC4: a blank query means no filter', async () => {
    expect(await titles('?q=%20%20%20&category=')).toHaveLength(2)
  })
})
