import type { Response } from 'express'
import type { ZodError } from 'zod'

export function sendValidationError(res: Response, error: ZodError) {
  res.status(400).json({ error: error.issues[0]?.message ?? 'Invalid request' })
}
