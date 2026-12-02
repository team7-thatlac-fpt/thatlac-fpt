import { Router } from 'express'
import { sendValidationError } from '../lib/http.js'
import { prisma } from '../lib/prisma.js'
import { canManage, requireUser } from '../middleware/auth.js'
import { idParamSchema } from '../schemas/found-item.js'
import { lostReportSchema } from '../schemas/lost-report.js'
import { findItems } from './found-items.js'

export const lostReportsRouter = Router()
lostReportsRouter.use(requireUser)

// Members see their own reports, admins see all of them.
lostReportsRouter.get('/', async (req, res) => {
  const reports = await prisma.lostReport.findMany({
    where: req.user!.role === 'admin' ? {} : { ownerId: req.user!.id },
    include: { owner: { select: { name: true } } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })
  res.json(
    reports.map(({ owner, ownerId: _ownerId, ...report }) => ({ ...report, ownerName: owner.name })),
  )
})

lostReportsRouter.post('/', async (req, res) => {
  const parsed = lostReportSchema.safeParse(req.body ?? {})
  if (!parsed.success) return sendValidationError(res, parsed.error)
  const { ownerId: _ownerId, ...report } = await prisma.lostReport.create({
    data: { ...parsed.data, ownerId: req.user!.id },
  })
  res.status(201).json({ ...report, ownerName: req.user!.name })
})

// Open found items in the same category, found on or after the day it was lost (US-05).
lostReportsRouter.get('/:id/matches', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const report = await prisma.lostReport.findUnique({ where: { id: id.data } })
  if (!report || !canManage(req.user, report.ownerId)) {
    return res.status(404).json({ error: 'Lost report not found' })
  }
  res.json(
    await findItems(req.user, {
      category: report.category,
      status: 'open',
      foundDate: { gte: report.lostDate },
    }),
  )
})

lostReportsRouter.delete('/:id', async (req, res) => {
  const id = idParamSchema.safeParse(req.params.id)
  if (!id.success) return sendValidationError(res, id.error)
  const report = await prisma.lostReport.findUnique({ where: { id: id.data } })
  // Someone else's report is reported as missing, so its existence stays private.
  if (!report || !canManage(req.user, report.ownerId)) {
    return res.status(404).json({ error: 'Lost report not found' })
  }
  await prisma.lostReport.delete({ where: { id: id.data } })
  res.status(204).end()
})
