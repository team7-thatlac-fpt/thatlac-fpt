import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { itemBody, resetDatabase, signIn } from './helpers.js'

const app = createApp()
let owner: Awaited<ReturnType<typeof signIn>>
let id: number

beforeEach(async () => {
  await resetDatabase()
  owner = await signIn(app, 'Owner')
  id = (await owner.post('/api/found-items').send(itemBody({ title: '=HYPERLINK("x")' }))).body.id
})

describe('timeline', () => {
  it('lists what happened without naming claimants', async () => {
    await request(app).post(`/api/found-items/${id}/claims`).send({ claimantName: 'Secret Person', claimantContact: 's@x.com', answer: 'no' })
    await owner.post(`/api/found-items/${id}/return`)
    const res = await request(app).get(`/api/found-items/${id}/timeline`)
    expect(res.body.map((e: { type: string }) => e.type)).toEqual(['posted', 'wrong-answer', 'returned'])
    expect(res.text).not.toMatch(/Secret Person|s@x\.com/)
  })
})

describe('US-10 flags and US-13 moderation', () => {
  it('lets a guest report a post and only an admin review it', async () => {
    const flag = await request(app).post(`/api/found-items/${id}/flags`).send({ reason: 'Looks fake' })
    expect(flag.status).toBe(201)
    expect((await request(app).get('/api/admin/flags')).status).toBe(401)
    expect((await owner.get('/api/admin/flags')).status).toBe(403)
    const admin = await signIn(app, 'Boss', 'admin')
    const queue = await admin.get('/api/admin/flags')
    expect(queue.body).toMatchObject([{ reason: 'Looks fake', foundItem: { id } }])
    await admin.post(`/api/admin/flags/${queue.body[0].id}/resolve`)
    expect((await admin.get('/api/admin/flags')).body).toEqual([])
  })

  it('stops flag flooding and requires a reason', async () => {
    const flag = (reason: string) => request(app).post(`/api/found-items/${id}/flags`).send({ reason })
    expect((await flag('  ')).status).toBe(400)
    for (let i = 0; i < 5; i++) expect((await flag('spam')).status).toBe(201)
    expect((await flag('spam')).status).toBe(429)
  })

  it('manages roles but never your own', async () => {
    const admin = await signIn(app, 'Boss', 'admin')
    const users = (await admin.get('/api/admin/users')).body
    expect(users[0]).toMatchObject({ name: 'Owner', role: 'member', posts: 1 })
    expect(JSON.stringify(users)).not.toMatch(/passwordHash|scrypt/)
    expect((await admin.put(`/api/admin/users/${users[0].id}/role`).send({ role: 'admin' })).status).toBe(200)
    const me = users.find((u: { name: string }) => u.name === 'Boss')
    expect((await admin.put(`/api/admin/users/${me.id}/role`).send({ role: 'member' })).status).toBe(409)
  })

  it('exports CSV without contacts and defuses spreadsheet formulas', async () => {
    const admin = await signIn(app, 'Boss', 'admin')
    const res = await admin.get('/api/admin/export.csv')
    expect(res.headers['content-type']).toContain('text/csv')
    expect(res.text).toContain(`"'=HYPERLINK(""x"")"`)
    expect(res.text).not.toContain('0909000111')
  })
})

describe('US-11 reopen and US-12 my activity', () => {
  it('puts a returned item back on the shelf, for its owner only', async () => {
    await owner.post(`/api/found-items/${id}/return`)
    const other = await signIn(app, 'Other')
    expect((await other.post(`/api/found-items/${id}/reopen`)).status).toBe(403)
    expect((await owner.post(`/api/found-items/${id}/reopen`)).status).toBe(200)
    expect((await owner.post(`/api/found-items/${id}/reopen`)).status).toBe(409)
    expect((await request(app).get(`/api/found-items/${id}`)).body).toMatchObject({ status: 'open', returnedAt: null })
  })

  it('summarises my posts and the matches for my lost reports', async () => {
    await owner.post('/api/lost-reports').send({ title: 'Wallet', category: 'wallet', lostLocation: 'Hall', lostDate: '2026-01-01' })
    const res = await owner.get('/api/activity')
    expect(res.body.items).toMatchObject([{ id, rightAnswers: 0, wrongAnswers: 0 }])
    expect(res.body.reports).toMatchObject([{ title: 'Wallet', matches: 1 }])
    expect((await request(app).get('/api/activity')).status).toBe(401)
  })
})
