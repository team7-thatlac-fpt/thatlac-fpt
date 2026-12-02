import { Router } from 'express'
import { sendValidationError } from '../lib/http.js'
import { hashPassword, verifyPassword } from '../lib/password.js'
import { prisma } from '../lib/prisma.js'
import { endSession, startSession } from '../lib/session.js'
import { userFields } from '../middleware/auth.js'
import { loginSchema, registerSchema } from '../schemas/auth.js'

export const authRouter = Router()

authRouter.get('/me', (req, res) => {
  res.json({ user: req.user ?? null })
})

// Everyone who registers is a member. Admins are created by the seed script only.
authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)
  const { name, email, password } = parsed.data

  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return res.status(409).json({ error: 'This email is already registered' })
  }
  const user = await prisma.user.create({
    data: { name, email, passwordHash: hashPassword(password) },
    select: userFields,
  })
  startSession(res, user.id)
  res.status(201).json({ user })
})

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)

  const found = await prisma.user.findUnique({ where: { email: parsed.data.email } })
  if (!found || !verifyPassword(parsed.data.password, found.passwordHash)) {
    return res.status(401).json({ error: 'Email or password is incorrect' })
  }
  startSession(res, found.id)
  res.json({ user: { id: found.id, name: found.name, email: found.email, role: found.role } })
})

authRouter.post('/logout', (_req, res) => {
  endSession(res)
  res.status(204).end()
})
