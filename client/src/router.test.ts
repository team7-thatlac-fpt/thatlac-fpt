import { describe, expect, it } from 'vitest'
import { foundSearchHash, parseHash } from './router'

describe('found item search links', () => {
  it('round trips Vietnamese text and reserved URL characters', () => {
    const hash = foundSearchHash('  Ví đỏ / A&B? + #  ', 'wallet')
    expect(parseHash(hash)).toEqual({ page: 'found', category: 'wallet', query: 'Ví đỏ / A&B? + #', itemId: null })
  })

  it('keeps existing shelf and item links and bounds incoming search text', () => {
    expect(parseHash('#found/keys')).toMatchObject({ page: 'found', category: 'keys', query: '' })
    expect(parseHash('#item/12')).toMatchObject({ page: 'found', itemId: 12, query: '' })
    expect(parseHash(`#found/unknown?q=${'x'.repeat(120)}`)).toMatchObject({ category: '', query: 'x'.repeat(100) })
    expect(foundSearchHash('   ', '')).toBe('#found')
  })
})
