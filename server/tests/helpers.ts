import { prisma } from '../src/lib/prisma.js'

export async function resetDatabase() {
  // Safety net: never wipe a database that is not the test database.
  if (!process.env.DATABASE_URL?.endsWith('test.db')) {
    throw new Error('Refusing to reset a non-test database')
  }
  await prisma.claimAttempt.deleteMany()
  await prisma.foundItem.deleteMany()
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
