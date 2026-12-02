import type {} from '@testing-library/jest-dom/vitest' // matcher types only
import * as matchers from '@testing-library/jest-dom/matchers'
import { cleanup } from '@testing-library/react'
import { afterEach, expect, vi } from 'vitest'

// Register the matchers on *our* `expect`. Importing '@testing-library/jest-dom/vitest'
// failed on Windows when the shell path started with a lowercase drive letter (two copies of expect).
expect.extend(matchers)

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
