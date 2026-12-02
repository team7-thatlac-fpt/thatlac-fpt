import { Router, type Response } from 'express'
import type { ZodError } from 'zod'
import { prisma } from '../lib/prisma.js'
import { hashAnswer, verifyAnswer } from '../lib/answer.js'
import { normalizeText } from '../lib/text.js'
import {
  claimSchema,
  createFoundItemSchema,
  idParamSchema,
  listQuerySchema,
  updateFoundItemSchema,
} from '../schemas/found-item.js'

export const foundItemsRouter = Router()

const MAX_WRONG_ATTEMPTS = 3

// Public fields only: finderContact and answerHash are never sent (PRD US-01 AC5).
const publicFields = {
  id: true,
  title: true,
  category: true,
  description: true,
  foundLocation: true,
  foundDate: true,
  keptAt: true,
  finderName: true,
  verificationQuestion: true,
  status: true,
  returnedAt: true,
  createdAt: true,
  updatedAt: true,
} as const

function sendValidationError(res: Response, error: ZodError) {
  res.status(400).json({ error: error.issues[0]?.message ?? 'Invalid request' })
}

function sendNotFound(res: Response) {
  res.status(404).json({ error: 'Found item not found' })
}

// GET /api/found-items?q=&category=&status= – newest first
foundItemsRouter.get('/', async (req, res) => {
  const query = listQuerySchema.safeParse(req.query)
  if (!query.success) return sendValidationError(res, query.error)
  const { q, category, status } = query.data

  const items = await prisma.foundItem.findMany({
    where: { category, status },
    select: publicFields,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })

  // Filtered in JavaScript because SQLite cannot ignore Vietnamese diacritics.
  const search = normalizeText(q ?? '')
  if (search === '') return res.json(items)
  res.json(
    items.filter((item) =>
      [item.title, item.description, item.foundLocation].some((text) =>
        normalizeText(text).includes(search),
      ),
    ),
  )
})

// GET /api/found-items/:id
foundItemsRouter.get('/:id', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)

  const item = await prisma.foundItem.findUnique({ where: { id: id.data }, select: publicFields })
  if (!item) return sendNotFound(res)
  res.json(item)
})

// POST /api/found-items
foundItemsRouter.post('/', async (req, res) => {
  const parsed = createFoundItemSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)

  const { verificationAnswer, ...fields } = parsed.data
  const item = await prisma.foundItem.create({
    data: { ...fields, answerHash: hashAnswer(verificationAnswer) },
    select: publicFields,
  })
  res.status(201).json(item)
})

// PUT /api/found-items/:id – full update; an empty answer keeps the current one
foundItemsRouter.put('/:id', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)

  const parsed = updateFoundItemSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)

  const existing = await prisma.foundItem.findUnique({ where: { id: id.data }, select: { id: true } })
  if (!existing) return sendNotFound(res)

  const { verificationAnswer, finderContact, ...fields } = parsed.data
  const item = await prisma.foundItem.update({
    where: { id: id.data },
    data: {
      ...fields,
      ...(finderContact ? { finderContact } : {}),
      ...(verificationAnswer ? { answerHash: hashAnswer(verificationAnswer) } : {}),
    },
    select: publicFields,
  })
  res.json(item)
})

// POST /api/found-items/:id/return – the finder hands the item over (US-04)
foundItemsRouter.post('/:id/return', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)

  // Only an open item can change, in one statement, so two requests cannot both succeed.
  const result = await prisma.foundItem.updateMany({
    where: { id: id.data, status: 'open' },
    data: { status: 'returned', returnedAt: new Date() },
  })
  const item = await prisma.foundItem.findUnique({ where: { id: id.data }, select: publicFields })
  if (!item) return sendNotFound(res)
  if (result.count === 0) {
    return res.status(409).json({ error: 'This item has already been returned' })
  }
  res.json(item)
})

// DELETE /api/found-items/:id
foundItemsRouter.delete('/:id', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)

  const result = await prisma.foundItem.deleteMany({ where: { id: id.data } })
  if (result.count === 0) return sendNotFound(res)
  res.status(204).end()
})

// POST /api/found-items/:id/claims – the only way to get the finder's contact (US-03)
foundItemsRouter.post('/:id/claims', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)

  const parsed = claimSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)

  const item = await prisma.foundItem.findUnique({ where: { id: id.data } })
  if (!item) return sendNotFound(res)
  if (item.status === 'returned') {
    return res.status(409).json({ error: 'This item has already been returned' })
  }

  const claimantContact = parsed.data.claimantContact.toLowerCase().replace(/\s+/g, '')

  // Save the attempt first, then count the failed ones before it. Requests sent in
  // parallel each see the earlier rows, so they cannot get extra guesses.
  const attempt = await prisma.claimAttempt.create({
    data: { foundItemId: item.id, claimantName: parsed.data.claimantName, claimantContact },
  })
  const earlierFailures = await prisma.claimAttempt.count({
    where: { foundItemId: item.id, claimantContact, success: false, id: { lt: attempt.id } },
  })

  if (earlierFailures >= MAX_WRONG_ATTEMPTS) {
    await prisma.claimAttempt.delete({ where: { id: attempt.id } })
    return res.status(429).json({
      error: 'Too many wrong attempts for this item. Please contact the security office.',
    })
  }

  if (!verifyAnswer(parsed.data.answer, item.answerHash)) {
    const attemptsLeft = MAX_WRONG_ATTEMPTS - earlierFailures - 1
    return res.status(403).json({
      error: `Wrong answer. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left`,
      attemptsLeft,
    })
  }

  await prisma.claimAttempt.update({ where: { id: attempt.id }, data: { success: true } })
  res.json({
    finderName: item.finderName,
    finderContact: item.finderContact,
    keptAt: item.keptAt,
  })
})
