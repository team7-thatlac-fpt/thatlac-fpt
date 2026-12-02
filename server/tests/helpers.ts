import type { Express } from 'express'
import request from 'supertest'
import { prisma } from '../src/lib/prisma.js'

export async function resetDatabase() {
  // Safety net: never wipe a database that is not the test database.
  if (!process.env.DATABASE_URL?.endsWith('test.db')) {
    throw new Error('Refusing to reset a non-test database')
  }
  await prisma.claimAttempt.deleteMany()
  await prisma.foundItem.deleteMany()
  await prisma.lostReport.deleteMany()
  await prisma.user.deleteMany()
}

// A supertest agent that keeps the session cookie of a freshly registered account.
export async function signIn(app: Express, name = 'Triet', role: 'member' | 'admin' = 'member') {
  const agent = request.agent(app)
  const res = await agent
    .post('/api/auth/register')
    .send({ name, email: `${name.toLowerCase()}@example.com`, password: 'password-123' })
  if (role === 'admin') await prisma.user.update({ where: { id: res.body.user.id }, data: { role } })
  return agent
}

// A valid POST body; tests override only what they care about.
export function itemBody(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Black wallet',
    category: 'wallet',
    description: '',
    foundLocation: 'Library, 2nd floor',
    foundDate: '2026-01-15',
    keptAt: 'Security office',
    finderName: 'Triet',
    finderContact: '0909000111',
    verificationQuestion: 'What is in the front pocket?',
    verificationAnswer: 'a bus ticket',
    ...overrides,
  }
}
