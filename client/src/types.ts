export const CATEGORIES = [
  { value: 'card', label: 'Card / ID' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'keys', label: 'Keys' },
  { value: 'bottle', label: 'Bottle' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'book', label: 'Book / notes' },
  { value: 'other', label: 'Other' },
] as const

export type Category = (typeof CATEGORIES)[number]['value']
export type ItemStatus = 'open' | 'returned'

export interface User {
  id: number
  name: string
  email: string
  role: 'member' | 'admin'
}

// What the API returns (no finderContact, no answer hash).
export interface FoundItem {
  id: number
  title: string
  category: Category
  description: string
  foundLocation: string
  foundDate: string
  keptAt: string
  finderName: string
  verificationQuestion: string
  status: ItemStatus
  returnedAt: string | null
  createdAt: string
  updatedAt: string
  hasPhoto: boolean
  canManage: boolean // posted by the viewer, or the viewer is an admin
}

// What the form sends to POST / PUT.
export interface FoundItemInput {
  title: string
  category: Category
  description: string
  foundLocation: string
  foundDate: string
  keptAt: string
  finderName: string
  finderContact: string
  verificationQuestion: string
  verificationAnswer: string
  photo?: string | null // undefined keeps, null removes
}

// Claim of an item (US-03). The finder's contact only comes back on a correct answer.
export interface ClaimInput {
  claimantName: string
  claimantContact: string
  answer: string
}

export interface ClaimResult {
  pickupCode: string
  finderName: string
  finderContact: string
  keptAt: string
}

export interface ClaimAttempt {
  id: number
  claimantName: string
  claimantContact: string
  success: boolean
  createdAt: string
}

// Filters of the list page (US-02). Empty values mean "no filter".
export interface ListFilters {
  q: string
  category: Category | ''
  status: ItemStatus | ''
  mine?: '1' | ''
}

export interface LostReportInput {
  title: string
  category: Category
  description: string
  lostLocation: string
  lostDate: string
}

export interface LostReport extends LostReportInput {
  id: number
  createdAt: string
  ownerName: string
}

export interface Stats {
  open: number
  returned: number
  total: number
}

export interface Dashboard {
  totals: {
    items: number
    returned: number
    members: number
    lostReports: number
    successfulClaims: number
    wrongAnswers: number
  }
  categories: { category: Category; open: number; returned: number }[]
  weeks: { weeksAgo: number; posted: number; returned: number }[]
}

export function categoryLabel(value: Category): string {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value
}
