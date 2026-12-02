import { z } from 'zod'
import { CATEGORIES, requiredText, todayInVietnam } from './found-item.js'

export const lostReportSchema = z.object({
  title: requiredText('Title', 80),
  category: z.enum(CATEGORIES, { error: 'Category is invalid' }),
  description: z.string().trim().max(500, 'Description must be at most 500 characters').default(''),
  lostLocation: requiredText('Lost location', 100),
  lostDate: z
    .string({ error: 'Lost date is required' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Lost date must be in YYYY-MM-DD format')
    .refine((value) => value <= todayInVietnam(), 'Lost date cannot be in the future'),
})
