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
}

export function categoryLabel(value: Category): string {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value
}
