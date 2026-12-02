import { z } from 'zod'

export const CATEGORIES = [
  'card',
  'wallet',
  'electronics',
  'keys',
  'bottle',
  'clothing',
  'book',
  'other',
] as const

// Today's date in Vietnam as YYYY-MM-DD, so "not in the future" matches what users see.
export function todayInVietnam(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
}

function requiredText(label: string, max: number) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`)
}

const isRealDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

// Field rules and messages come from docs/PRD.md §3 (field table).
const foundItemFields = {
  title: requiredText('Title', 80),
  category: z.enum(CATEGORIES, { error: 'Category is invalid' }),
  description: z
    .string({ error: 'Description must be text' })
    .trim()
    .max(500, 'Description must be at most 500 characters')
    .default(''),
  foundLocation: requiredText('Found location', 100),
  foundDate: z
    .string({ error: 'Found date is required' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Found date must be in YYYY-MM-DD format')
    .refine(isRealDate, 'Found date is not a real date')
    .refine((value) => value <= todayInVietnam(), 'Found date cannot be in the future'),
  keptAt: requiredText('Pick-up place', 100),
  finderName: requiredText('Finder name', 50),
  verificationQuestion: z
    .string({ error: 'Verification question is required' })
    .trim()
    .min(1, 'Verification question is required')
    .min(5, 'Verification question must be at least 5 characters')
    .max(150, 'Verification question must be at most 150 characters'),
}

export const createFoundItemSchema = z.object({
  ...foundItemFields,
  finderContact: requiredText('Finder contact', 100),
  verificationAnswer: requiredText('Verification answer', 50),
})

// The API never sends the contact or the answer back, so on edit an empty value
// means "keep the current one".
export const updateFoundItemSchema = z
  .object({
    ...foundItemFields,
    finderContact: z
      .string({ error: 'Finder contact must be text' })
      .trim()
      .max(100, 'Finder contact must be at most 100 characters')
      .optional(),
    verificationAnswer: z
      .string({ error: 'Verification answer must be text' })
      .trim()
      .max(50, 'Verification answer must be at most 50 characters')
      .optional(),
  })
  // Without login anyone can edit a post. If a new answer kept the old contact, a
  // stranger could set their own answer and then claim the item to read that contact.
  .refine((data) => !data.verificationAnswer || Boolean(data.finderContact), {
    message: 'Enter your contact again to change the answer',
    path: ['finderContact'],
  })

// POST /api/found-items/:id/claims (US-03)
export const claimSchema = z.object({
  claimantName: requiredText('Your name', 50),
  claimantContact: requiredText('Your contact', 100),
  answer: requiredText('Answer', 50),
})

// GET /api/found-items?q=&category=&status= (US-02). Empty values mean "no filter".
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value)

export const listQuerySchema = z.object({
  q: z
    .string({ error: 'Search text is invalid' })
    .max(100, 'Search text must be at most 100 characters')
    .optional(),
  category: z.preprocess(
    emptyToUndefined,
    z.enum(CATEGORIES, { error: 'Category is invalid' }).optional(),
  ),
  status: z.preprocess(
    emptyToUndefined,
    z.enum(['open', 'returned'], { error: 'Status is invalid' }).optional(),
  ),
})

export const idParamSchema = z.coerce
  .number({ error: 'Invalid id' })
  .int('Invalid id')
  .positive('Invalid id')

export type CreateFoundItemInput = z.infer<typeof createFoundItemSchema>
export type UpdateFoundItemInput = z.infer<typeof updateFoundItemSchema>
