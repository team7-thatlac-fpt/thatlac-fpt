import { afterEach, describe, expect, it, vi } from 'vitest'
import { createToken, readToken } from '../../src/lib/session.js'

afterEach(() => vi.unstubAllEnvs())

describe('session signing configuration', () => {
  it('uses one random key for the lifetime of a local server instance', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('VERCEL', undefined)
    vi.stubEnv('SESSION_SECRET', undefined)
    const now = Date.now()
    const token = createToken(5, now)
    expect(readToken(token, now)).toBe(5)

    vi.resetModules()
    const restarted = await import('../../src/lib/session.js')
    expect(restarted.createToken(5, now)).not.toBe(token)
  })

  it('requires a configured key in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('SESSION_SECRET', undefined)
    expect(() => createToken(5)).toThrow('SESSION_SECRET')
  })
})
