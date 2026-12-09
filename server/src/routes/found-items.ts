import { Router, type Response } from 'express'
import { z } from 'zod'
import type { Prisma } from '@prisma/client'
import { hashAnswer, verifyAnswer } from '../lib/answer.js'
import { sendValidationError } from '../lib/http.js'
import { decodePhoto } from '../lib/photo.js'
import { createPickupCode } from '../lib/pickup-code.js'
import { prisma } from '../lib/prisma.js'
import { normalizeText } from '../lib/text.js'
import { canManage, requireUser, type SessionUser } from '../middleware/auth.js'
import {
  claimSchema,
  createFoundItemSchema,
  idParamSchema,
  listQuerySchema,
  requiredText,
  updateFoundItemSchema,
} from '../schemas/found-item.js'

export const foundItemsRouter = Router()

const MAX_WRONG_ATTEMPTS = 3 // per contact
const MAX_WRONG_PER_ITEM_PER_DAY = 15 // so inventing new contacts does not help for long
// Hand-over checks every unused code of the item, so the number of unused codes is capped:
// a code that is handed out can always be redeemed.
const MAX_UNUSED_PICKUP_CODES = 20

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
  ownerId: true,
  photo: { select: { foundItemId: true } },
} as const

type Row = Prisma.FoundItemGetPayload<{ select: typeof publicFields }>

// Replaces internal columns with what the viewer needs to know.
function present(user: SessionUser | undefined, { ownerId, photo, ...item }: Row) {
  return { ...item, hasPhoto: photo !== null, canManage: canManage(user, ownerId) }
}

export async function findItems(user: SessionUser | undefined, where: Prisma.FoundItemWhereInput) {
  const rows = await prisma.foundItem.findMany({
    where,
    select: publicFields,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })
  return rows.map((row) => present(user, row))
}

const loadItem = (id: number) => prisma.foundItem.findUnique({ where: { id }, select: publicFields })

function sendNotFound(res: Response) {
  res.status(404).json({ error: 'Found item not found' })
}

function sendForbidden(res: Response) {
  res.status(403).json({ error: 'Only the person who posted this item (or an admin) can do that' })
}

// GET /api/found-items?q=&category=&status=&mine= – newest first
foundItemsRouter.get('/', async (req, res) => {
  const query = listQuerySchema.safeParse(req.query)
  if (!query.success) return sendValidationError(res, query.error)
  const { q, category, status, mine } = query.data
  if (mine && !req.user) return res.status(401).json({ error: 'Please sign in first' })

  const items = await findItems(req.user, { category, status, ownerId: mine ? req.user!.id : undefined })

  // Filtered in JavaScript so Vietnamese diacritics can be ignored on any database.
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

  const item = await loadItem(id.data)
  if (!item) return sendNotFound(res)
  res.json(present(req.user, item))
})

// GET /api/found-items/:id/photo – the image itself (US-06)
foundItemsRouter.get('/:id/photo', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const photo = await prisma.itemPhoto.findUnique({ where: { foundItemId: id.data } })
  const image = photo ? decodePhoto(photo.dataUrl) : null
  if (!image) return res.status(404).json({ error: 'Photo not found' })
  res.type(image.contentType)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  // One day, not forever: a photo that has to be taken down should not linger in caches.
  res.setHeader('Cache-Control', req.query.v ? 'public, max-age=86400, s-maxage=86400' : 'no-cache')
  res.end(image.bytes)
})

// POST /api/found-items – members and admins
foundItemsRouter.post('/', requireUser, async (req, res) => {
  const parsed = createFoundItemSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)

  const { verificationAnswer, photo, ...fields } = parsed.data
  const item = await prisma.foundItem.create({
    data: {
      ...fields,
      answerHash: hashAnswer(verificationAnswer),
      ownerId: req.user!.id,
      ...(photo ? { photo: { create: { dataUrl: photo } } } : {}),
    },
    select: publicFields,
  })
  res.status(201).json(present(req.user, item))
})

// Loads the item and checks the signed-in user may change it; answers the request otherwise.
async function manageable(res: Response, user: SessionUser, id: number) {
  const item = await prisma.foundItem.findUnique({ where: { id }, select: { ownerId: true } })
  if (!item) {
    sendNotFound(res)
    return false
  }
  if (!canManage(user, item.ownerId)) {
    sendForbidden(res)
    return false
  }
  return true
}

// PUT /api/found-items/:id – full update; an empty contact or answer keeps the current one
foundItemsRouter.put('/:id', requireUser, async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)

  const parsed = updateFoundItemSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)
  if (!(await manageable(res, req.user!, id.data))) return

  const { verificationAnswer, finderContact, photo, ...fields } = parsed.data
  if (photo === null) await prisma.itemPhoto.deleteMany({ where: { foundItemId: id.data } })
  const item = await prisma.foundItem.update({
    where: { id: id.data },
    data: {
      ...fields,
      ...(finderContact ? { finderContact } : {}),
      ...(verificationAnswer ? { answerHash: hashAnswer(verificationAnswer) } : {}),
      ...(photo ? { photo: { upsert: { create: { dataUrl: photo }, update: { dataUrl: photo } } } } : {}),
    },
    select: publicFields,
  })
  res.json(present(req.user, item))
})

// POST /api/found-items/:id/return – the finder hands the item over (US-04)
foundItemsRouter.post('/:id/return', requireUser, async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  if (!(await manageable(res, req.user!, id.data))) return

  // Only an open item can change, in one statement, so two requests cannot both succeed.
  const result = await prisma.foundItem.updateMany({
    where: { id: id.data, status: 'open' },
    data: { status: 'returned', returnedAt: new Date() },
  })
  if (result.count === 0) {
    return res.status(409).json({ error: 'This item has already been returned' })
  }
  res.json(present(req.user, (await loadItem(id.data))!))
})

// DELETE /api/found-items/:id
foundItemsRouter.delete('/:id', requireUser, async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  if (!(await manageable(res, req.user!, id.data))) return

  await prisma.foundItem.deleteMany({ where: { id: id.data } })
  res.status(204).end()
})

// GET /api/found-items/:id/claims – who tried to claim my item
foundItemsRouter.get('/:id/claims', requireUser, async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  if (!(await manageable(res, req.user!, id.data))) return

  res.json(
    await prisma.claimAttempt.findMany({
      where: { foundItemId: id.data },
      select: { id: true, claimantName: true, claimantContact: true, success: true, createdAt: true },
      orderBy: { id: 'desc' },
    }),
  )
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

  const itemFailures = await prisma.claimAttempt.count({
    where: {
      foundItemId: item.id,
      success: false,
      id: { lt: attempt.id },
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
  })

  if (earlierFailures >= MAX_WRONG_ATTEMPTS || itemFailures >= MAX_WRONG_PER_ITEM_PER_DAY) {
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

  // Only this person learns the code; showing it at the desk proves they gave the right answer.
  const pickupCode = createPickupCode()
  const pickupCodeHash = hashAnswer(pickupCode)
  const issued = await prisma.$transaction(async (tx) => {
    // Writing to the item first makes parallel claims for it queue up, so the count below is exact.
    await tx.$executeRaw`UPDATE "FoundItem" SET "id" = "id" WHERE "id" = ${item.id}`
    const unused = await tx.claimAttempt.count({
      where: { foundItemId: item.id, success: true, pickupCodeHash: { not: null }, handedOverAt: null },
    })
    if (unused >= MAX_UNUSED_PICKUP_CODES) return false
    await tx.claimAttempt.update({ where: { id: attempt.id }, data: { success: true, pickupCodeHash } })
    return true
  })
  if (!issued) {
    await prisma.claimAttempt.delete({ where: { id: attempt.id } })
    return res.status(429).json({
      error: 'This item already has too many unused pick-up codes. Please contact the security office.',
    })
  }
  res.json({
    pickupCode,
    finderName: item.finderName,
    finderContact: item.finderContact,
    keptAt: item.keptAt,
  })
})

const handoverSchema = z.object({ code: requiredText('Pick-up code', 12) })

// POST /api/found-items/:id/handover – the finder types the code the claimant shows (US-14)
foundItemsRouter.post('/:id/handover', requireUser, async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const parsed = handoverSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)
  if (!(await manageable(res, req.user!, id.data))) return

  // A returned item is a state conflict, whatever the code is: this also keeps answering 409 now that used codes are skipped.
  const current = await prisma.foundItem.findUnique({ where: { id: id.data }, select: { status: true } })
  if (current?.status === 'returned') {
    return res.status(409).json({ error: 'This item has already been returned' })
  }

  const claims = await prisma.claimAttempt.findMany({
    // A code works once: after a hand-over (and a reopen) the same code is not accepted again.
    where: { foundItemId: id.data, success: true, pickupCodeHash: { not: null }, handedOverAt: null },
    orderBy: { id: 'desc' },
    take: MAX_UNUSED_PICKUP_CODES,
  })
  const claim = claims.find((c) => verifyAnswer(parsed.data.code, c.pickupCodeHash!))
  if (!claim) {
    return res.status(400).json({ error: 'This code does not match any right answer for this item' })
  }

  // Returning the item and using up the code happen together or not at all.
  const outcome = await prisma.$transaction(async (tx) => {
    const result = await tx.foundItem.updateMany({
      where: { id: id.data, status: 'open' },
      data: { status: 'returned', returnedAt: new Date() },
    })
    if (result.count === 0) return 'already-returned' as const
    await tx.claimAttempt.update({ where: { id: claim.id }, data: { handedOverAt: new Date() } })
    return 'ok' as const
  })
  if (outcome === 'already-returned') {
    return res.status(409).json({ error: 'This item has already been returned' })
  }
  res.json({ claimantName: claim.claimantName, claimantContact: claim.claimantContact })
})
