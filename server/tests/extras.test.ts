import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { itemBody, resetDatabase, signIn } from './helpers.js'

const app = createApp()
const png =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const report = { title: 'Lost wallet', category: 'wallet', lostLocation: 'Library', lostDate: '2026-01-10' }

beforeEach(resetDatabase)

describe('US-06 photo', () => {
  it('stores a photo, serves it as an image and removes it on request', async () => {
    const owner = await signIn(app)
    const created = await owner.post('/api/found-items').send(itemBody({ photo: png }))
    expect(created.body.hasPhoto).toBe(true)
    const image = await request(app).get(`/api/found-items/${created.body.id}/photo`)
    expect(image.headers['x-content-type-options']).toBe('nosniff')
    expect(image.headers['content-type']).toBe('image/png')
    expect(image.headers['cache-control']).toBe('no-cache')
    const versioned = await request(app).get(`/api/found-items/${created.body.id}/photo?v=1`)
    expect(versioned.headers['cache-control']).toContain('max-age=86400')
    const updated = await owner.put(`/api/found-items/${created.body.id}`).send(itemBody({ photo: null }))
    expect(updated.body.hasPhoto).toBe(false)
    expect((await request(app).get(`/api/found-items/${created.body.id}/photo`)).status).toBe(404)
  })

  it('rejects anything that is not a small JPEG, PNG or WebP image', async () => {
    const owner = await signIn(app)
    const svg = await owner.post('/api/found-items').send(itemBody({ photo: 'data:image/svg+xml;base64,PHN2Zz4=' }))
    expect(svg.status).toBe(400)
    const huge = await owner.post('/api/found-items').send(itemBody({ photo: `data:image/png;base64,${'A'.repeat(400_001)}` }))
    expect(huge.body.error).toMatch(/too large/i)
  })
})

describe('US-05 lost reports', () => {
  it('suggests open items of the same category found since the loss', async () => {
    const finder = await signIn(app, 'Finder')
    await finder.post('/api/found-items').send(itemBody({ title: 'Match', foundDate: '2026-01-12' }))
    await finder.post('/api/found-items').send(itemBody({ title: 'Too early', foundDate: '2026-01-01' }))
    await finder.post('/api/found-items').send(itemBody({ title: 'Wrong kind', category: 'keys' }))
    const owner = await signIn(app, 'Owner')
    const created = await owner.post('/api/lost-reports').send(report)
    expect(created.status).toBe(201)
    const matches = await owner.get(`/api/lost-reports/${created.body.id}/matches`)
    expect(matches.body.map((i: { title: string }) => i.title)).toEqual(['Match'])
  })

  it('keeps a report private to its owner and admins', async () => {
    const owner = await signIn(app, 'Owner')
    const { body } = await owner.post('/api/lost-reports').send(report)
    const other = await signIn(app, 'Other')
    expect((await other.get('/api/lost-reports')).body).toEqual([])
    expect((await other.get(`/api/lost-reports/${body.id}/matches`)).status).toBe(404)
    expect((await other.delete(`/api/lost-reports/${body.id}`)).status).toBe(404)
    expect((await request(app).get('/api/lost-reports')).status).toBe(401)
    const admin = await signIn(app, 'Boss', 'admin')
    expect((await admin.get('/api/lost-reports')).body).toHaveLength(1)
  })
})

describe('US-07 statistics', () => {
  it('shows headline numbers to everyone and the dashboard to admins only', async () => {
    const member = await signIn(app)
    await member.post('/api/found-items').send(itemBody())
    expect((await request(app).get('/api/stats')).body).toEqual({ open: 1, returned: 0, total: 1 })
    expect((await request(app).get('/api/stats/dashboard')).status).toBe(401)
    expect((await member.get('/api/stats/dashboard')).status).toBe(403)
    const admin = await signIn(app, 'Boss', 'admin')
    const dashboard = await admin.get('/api/stats/dashboard')
    expect(dashboard.body.categories).toEqual([{ category: 'wallet', open: 1, returned: 0 }])
    expect(dashboard.body.weeks.at(-1)).toMatchObject({ weeksAgo: 0, posted: 1 })
  })
})
