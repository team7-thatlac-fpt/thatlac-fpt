import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireAdmin } from '../middleware/auth.js'

export const statsRouter = Router()

// Public headline numbers for the home page.
statsRouter.get('/', async (_req, res) => {
  const [open, returned] = await Promise.all([
    prisma.foundItem.count({ where: { status: 'open' } }),
    prisma.foundItem.count({ where: { status: 'returned' } }),
  ])
  res.json({ open, returned, total: open + returned })
})

const WEEK = 7 * 24 * 60 * 60 * 1000
const WEEKS = 6

// Dashboard for the security office (US-07).
statsRouter.get('/dashboard', requireAdmin, async (_req, res) => {
  const [items, members, lostReports, claims] = await Promise.all([
    prisma.foundItem.findMany({ select: { category: true, status: true, createdAt: true, returnedAt: true } }),
    prisma.user.count({ where: { role: 'member' } }),
    prisma.lostReport.count(),
    prisma.claimAttempt.groupBy({ by: ['success'], _count: { _all: true } }),
  ])

  const categories = new Map<string, { category: string; open: number; returned: number }>()
  for (const item of items) {
    const row = categories.get(item.category) ?? { category: item.category, open: 0, returned: 0 }
    if (item.status === 'returned') row.returned += 1
    else row.open += 1
    categories.set(item.category, row)
  }

  const now = Date.now()
  const inWeek = (date: Date | null, weeksAgo: number) =>
    date !== null && Math.floor((now - date.getTime()) / WEEK) === weeksAgo
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const weeksAgo = WEEKS - 1 - i
    return {
      weeksAgo,
      posted: items.filter((x) => inWeek(x.createdAt, weeksAgo)).length,
      returned: items.filter((x) => inWeek(x.returnedAt, weeksAgo)).length,
    }
  })

  res.json({
    totals: {
      items: items.length,
      returned: items.filter((x) => x.status === 'returned').length,
      members,
      lostReports,
      successfulClaims: claims.find((c) => c.success)?._count._all ?? 0,
      wrongAnswers: claims.find((c) => !c.success)?._count._all ?? 0,
    },
    categories: [...categories.values()].sort((a, b) => b.open + b.returned - (a.open + a.returned)),
    weeks,
  })
})
