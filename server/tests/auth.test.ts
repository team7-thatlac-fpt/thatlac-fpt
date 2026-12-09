import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { createToken, readToken } from '../src/lib/session.js'
import { prisma } from '../src/lib/prisma.js'
import { itemBody, resetDatabase, signIn } from './helpers.js'

const app = createApp()
const account = { name: 'Lan', email: 'Lan@Example.com', password: 'password-123' }

beforeEach(resetDatabase)

describe('US-09 accounts', () => {
  it('registers a member, never returns the password and keeps the session', async () => {
    const agent = request.agent(app)
    const res = await agent.post('/api/auth/register').send({ ...account, role: 'admin' })
    expect(res.status).toBe(201)
    expect(res.body.user).toEqual({ id: expect.any(Number), name: 'Lan', email: 'lan@example.com', role: 'member' })
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/)
    expect((await agent.get('/api/auth/me')).body.user.email).toBe('lan@example.com')
    const saved = await prisma.user.findFirstOrThrow()
    expect(saved.passwordHash).not.toContain('password-123')
  })

  it('refuses a duplicate email, a short password and a wrong password', async () => {
    await request(app).post('/api/auth/register').send(account)
    expect((await request(app).post('/api/auth/register').send(account)).status).toBe(409)
    expect((await request(app).post('/api/auth/register').send({ ...account, password: 'short' })).status).toBe(400)
    const wrong = await request(app).post('/api/auth/login').send({ email: account.email, password: 'password-999' })
    expect(wrong.status).toBe(401)
    expect(wrong.headers['set-cookie']).toBeUndefined()
  })

  it('keeps account responses and logout out of HTTP caches', async () => {
    const agent = await signIn(app)
    const profile = await agent.get('/api/auth/me')
    expect(profile.headers['cache-control']).toBe('no-store')
    expect(profile.body.user).toMatchObject({ email: 'triet@example.com' })
    const logout = await agent.post('/api/auth/logout')
    expect(logout.status).toBe(204)
    expect(logout.headers['cache-control']).toBe('no-store')
    expect((await agent.get('/api/auth/me')).body.user).toBeNull()
  })

  it('rejects a forged or expired session token', () => {
    const token = createToken(5)
    expect(readToken(token)).toBe(5)
    expect(readToken(token.replace(/^5\./, '1.'))).toBeNull()
    expect(readToken(token, Date.now() + 8 * 24 * 60 * 60 * 1000)).toBeNull()
  })
})

describe('permissions', () => {
  const postItem = async () => {
    const owner = await signIn(app, 'Owner')
    const res = await owner.post('/api/found-items').send(itemBody())
    return { owner, id: res.body.id as number }
  }

  it('a guest can browse but cannot post, edit, return or delete', async () => {
    const { id } = await postItem()
    const list = await request(app).get('/api/found-items')
    expect(list.status).toBe(200)
    expect(list.body[0].canManage).toBe(false)
    expect((await request(app).post('/api/found-items').send(itemBody())).status).toBe(401)
    expect((await request(app).put(`/api/found-items/${id}`).send(itemBody())).status).toBe(401)
    expect((await request(app).post(`/api/found-items/${id}/return`)).status).toBe(401)
    expect((await request(app).delete(`/api/found-items/${id}`)).status).toBe(401)
  })

  it("a member cannot change or inspect someone else's item", async () => {
    const { id } = await postItem()
    const other = await signIn(app, 'Other')
    expect((await other.put(`/api/found-items/${id}`).send(itemBody({ title: 'Mine' }))).status).toBe(403)
    expect((await other.post(`/api/found-items/${id}/return`)).status).toBe(403)
    expect((await other.delete(`/api/found-items/${id}`)).status).toBe(403)
    expect((await other.get(`/api/found-items/${id}/claims`)).status).toBe(403)
    expect((await prisma.foundItem.findUniqueOrThrow({ where: { id } })).title).toBe('Black wallet')
  })

  it('the owner sees claim attempts and an admin can manage any item', async () => {
    const { owner, id } = await postItem()
    await request(app).post(`/api/found-items/${id}/claims`).send({ claimantName: 'An', claimantContact: 'an@x.com', answer: 'no' })
    const claims = await owner.get(`/api/found-items/${id}/claims`)
    expect(claims.body).toMatchObject([{ claimantName: 'An', success: false }])
    const admin = await signIn(app, 'Boss', 'admin')
    expect((await admin.delete(`/api/found-items/${id}`)).status).toBe(204)
  })

  it('filters "my posts" for the signed-in member only', async () => {
    const { owner } = await postItem()
    const other = await signIn(app, 'Other')
    expect((await owner.get('/api/found-items?mine=1')).body).toHaveLength(1)
    expect((await other.get('/api/found-items?mine=1')).body).toHaveLength(0)
    expect((await request(app).get('/api/found-items?mine=1')).status).toBe(401)
  })

  it('blocks guessing on one item even when every try uses a new contact', async () => {
    const { id } = await postItem()
    const guess = (n: number) =>
      request(app).post(`/api/found-items/${id}/claims`).send({ claimantName: 'X', claimantContact: `x${n}@x.com`, answer: 'no' })
    for (let i = 0; i < 15; i++) expect((await guess(i)).status).toBe(403)
    expect((await guess(99)).status).toBe(429)
  })
})
