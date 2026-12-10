export type Role = 'user' | 'admin'

export type Category =
  | 'Electronics'
  | 'Bags'
  | 'Documents'
  | 'Jewelry'
  | 'Clothing'
  | 'Books'
  | 'Accessories'
  | 'Other'

export type ItemType = 'lost' | 'found'

export type ItemStatus = 'open' | 'claimed' | 'recovered' | 'removed'

export type ClaimStatus =
  | 'pending'
  | 'under_review'
  | 'verification_required'
  | 'approved'
  | 'rejected'
  | 'recovered'

export interface NotificationPrefs {
  matches: boolean
  claims: boolean
  email: boolean
}

export interface User {
  id: string
  name: string
  email: string
  passwordHash: string
  role: Role
  avatar?: string
  suspended?: boolean
  createdAt: string
  prefs: NotificationPrefs
}

export interface Item {
  id: string
  type: ItemType
  name: string
  category: Category
  description: string
  image?: string
  /** General area — shown publicly. */
  location: string
  /** Precise spot — visible only to the reporter and admins. */
  exactLocation?: string
  date: string
  time?: string
  brand?: string
  /** Identifying features — never shown publicly; used for matching and verification. */
  privateDetails: string
  /** Contact info — never shown publicly. */
  contact: string
  reporterId: string
  status: ItemStatus
  createdAt: string
}

export interface ClaimEvent {
  status: ClaimStatus
  at: string
  note?: string
  byId: string
}

export interface ClaimMessage {
  id: string
  authorId: string
  text: string
  at: string
}

export interface Claim {
  id: string
  foundItemId: string
  lostItemId?: string
  claimantId: string
  questions: string[]
  answers: string[]
  message: string
  status: ClaimStatus
  history: ClaimEvent[]
  messages: ClaimMessage[]
  createdAt: string
}

export type NotificationType =
  | 'match'
  | 'claim_received'
  | 'claim_submitted'
  | 'verification_required'
  | 'claim_approved'
  | 'claim_rejected'
  | 'recovered'
  | 'status'
  | 'message'

export interface AppNotification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  href: string
  read: boolean
  createdAt: string
}

export interface Flag {
  id: string
  itemId: string
  reporterId: string
  reason: 'duplicate' | 'inappropriate' | 'spam'
  duplicateOfId?: string
  note?: string
  createdAt: string
  resolved: boolean
}

export interface AppState {
  version: number
  users: User[]
  items: Item[]
  claims: Claim[]
  notifications: AppNotification[]
  flags: Flag[]
  sessionUserId: string | null
  favorites: Record<string, string[]>
  recentlyViewed: Record<string, string[]>
}

export interface MatchResult {
  lostId: string
  foundId: string
  score: number
  label: MatchLabel
  reasons: string[]
  differences: string[]
}

export type MatchLabel = 'Very Strong Match' | 'Strong Match' | 'Possible Match' | 'Weak Match'
