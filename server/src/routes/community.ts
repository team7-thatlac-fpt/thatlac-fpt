// Timeline, flags (US-10), reopening (US-11), my activity (US-12) and admin tools (US-13).
import { Router } from 'express'
import { z } from 'zod'
import { sendValidationError } from '../lib/http.js'
import { prisma } from '../lib/prisma.js'
import { canManage, requireAdmin, requireUser } from '../middleware/auth.js'
import { idParamSchema, requiredText } from '../schemas/found-item.js'

const MAX_OPEN_FLAGS_PER_ITEM = 5

export const itemExtrasRouter = Router()

const findItem = (id: number) =>
  prisma.foundItem.findUnique({
    where: { id },
    select: { id: true, status: true, ownerId: true, createdAt: true, returnedAt: true },
  })

// Public history of one item. Names and contacts of claimants are never included.
itemExtrasRouter.get('/:id/timeline', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const item = await findItem(id.data)
  if (!item) return res.status(404).json({ error: 'Found item not found' })

  const claims = await prisma.claimAttempt.findMany({
    where: { foundItemId: item.id },
    select: { success: true, createdAt: true },
    orderBy: { id: 'asc' },
  })
  const events = [
    { type: 'posted', at: item.createdAt },
    ...claims.map((c) => ({ type: c.success ? 'claimed' : 'wrong-answer', at: c.createdAt })),
    ...(item.returnedAt ? [{ type: 'returned', at: item.returnedAt }] : []),
  ]
  res.json(events.sort((a, b) => a.at.getTime() - b.at.getTime()))
})

const flagSchema = z.object({ reason: requiredText('Reason', 200) })

// Anyone can report a suspicious post; an admin reviews it.
itemExtrasRouter.post('/:id/flags', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const parsed = flagSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)
  if (!(await findItem(id.data))) return res.status(404).json({ error: 'Found item not found' })

  const accepted = await prisma.$transaction(async (tx) => {
    // Writing to the post first makes reports for the same post queue up (the database write lock
    // on SQLite, a row lock on PostgreSQL), so the count below also sees the reports sent a moment ago.
    await tx.$executeRaw`UPDATE "FoundItem" SET "id" = "id" WHERE "id" = ${id.data}`
    const open = await tx.itemFlag.count({ where: { foundItemId: id.data, resolved: false } })
    if (open >= MAX_OPEN_FLAGS_PER_ITEM) return false
    await tx.itemFlag.create({ data: { foundItemId: id.data, reason: parsed.data.reason } })
    return true
  })
  if (!accepted) return res.status(429).json({ error: 'This post is already waiting for review' })
  res.status(201).json({ ok: true })
})

// A hand-over that fell through: the owner or an admin puts the item back on the shelf.
itemExtrasRouter.post('/:id/reopen', requireUser, async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const item = await findItem(id.data)
  if (!item) return res.status(404).json({ error: 'Found item not found' })
  if (!canManage(req.user, item.ownerId)) {
    return res.status(403).json({ error: 'Only the person who posted this item (or an admin) can do that' })
  }
  const result = await prisma.foundItem.updateMany({
    where: { id: item.id, status: 'returned' },
    data: { status: 'open', returnedAt: null },
  })
  if (result.count === 0) return res.status(409).json({ error: 'This item is already open' })
  res.json({ ok: true })
})

export const activityRouter = Router()

// Everything that concerns the signed-in member, on one page.
activityRouter.get('/', requireUser, async (req, res) => {
  const [items, reports] = await Promise.all([
    prisma.foundItem.findMany({
      where: { ownerId: req.user!.id },
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        claimAttempts: { select: { success: true } },
      },
      orderBy: { id: 'desc' },
    }),
    prisma.lostReport.findMany({ where: { ownerId: req.user!.id }, orderBy: { id: 'desc' } }),
  ])
  const matches = await Promise.all(
    reports.map((r) =>
      prisma.foundItem.count({
        where: { category: r.category, status: 'open', foundDate: { gte: r.lostDate } },
      }),
    ),
  )
  res.json({
    items: items.map(({ claimAttempts, ...item }) => ({
      ...item,
      rightAnswers: claimAttempts.filter((c) => c.success).length,
      wrongAnswers: claimAttempts.filter((c) => !c.success).length,
    })),
    reports: reports.map((r, i) => ({ id: r.id, title: r.title, lostDate: r.lostDate, matches: matches[i] })),
  })
})

export const adminRouter = Router()
adminRouter.use(requireAdmin)

adminRouter.get('/flags', async (_req, res) => {
  res.json(
    await prisma.itemFlag.findMany({
      where: { resolved: false },
      select: { id: true, reason: true, createdAt: true, foundItem: { select: { id: true, title: true } } },
      orderBy: { id: 'desc' },
    }),
  )
})

adminRouter.post('/flags/:id/resolve', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const result = await prisma.itemFlag.updateMany({ where: { id: id.data }, data: { resolved: true } })
  if (result.count === 0) return res.status(404).json({ error: 'Flag not found' })
  res.json({ ok: true })
})

adminRouter.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, _count: { select: { foundItems: true } } },
    orderBy: { id: 'asc' },
  })
  res.json(users.map(({ _count, ...u }) => ({ ...u, posts: _count.foundItems })))
})

const roleSchema = z.object({ role: z.enum(['member', 'admin'], { error: 'Role is invalid' }) })

adminRouter.put('/users/:id/role', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const parsed = roleSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)
  // Prevents the last admin from locking everyone out.
  if (id.data === req.user!.id) return res.status(409).json({ error: 'You cannot change your own role' })

  const outcome = await prisma.$transaction(async (tx) => {
    // Role changes run one after the other (write lock on SQLite, row locks on all admins on PostgreSQL).
    // The caller is checked again inside, so an admin who was demoted a moment ago cannot demote the
    // other one: at least the admin who is acting always stays.
    await tx.user.updateMany({ where: { role: 'admin' }, data: { role: 'admin' } })
    const caller = await tx.user.findUnique({ where: { id: req.user!.id }, select: { role: true } })
    if (caller?.role !== 'admin') return 'forbidden' as const
    const result = await tx.user.updateMany({ where: { id: id.data }, data: { role: parsed.data.role } })
    return result.count === 0 ? ('missing' as const) : ('ok' as const)
  })
  if (outcome === 'forbidden') return res.status(403).json({ error: 'Admins only' })
  if (outcome === 'missing') return res.status(404).json({ error: 'User not found' })
  res.json({ ok: true })
})

// Quotes every cell and defuses spreadsheet formulas typed into a post.
export function csvCell(value: unknown): string {
  const text = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

adminRouter.get('/export.csv', async (_req, res) => {
  const items = await prisma.foundItem.findMany({ orderBy: { id: 'asc' } })
  const header = ['id', 'title', 'category', 'status', 'foundLocation', 'foundDate', 'keptAt', 'finderName']
  const rows = items.map((item) => header.map((key) => csvCell(item[key as keyof typeof item])).join(','))
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="found-items.csv"')
  res.send(`﻿${header.join(',')}\n${rows.join('\n')}\n`)
})
