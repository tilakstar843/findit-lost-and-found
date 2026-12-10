import type { Category, ClaimStatus } from './types'

export const CATEGORIES: Category[] = [
  'Electronics',
  'Bags',
  'Documents',
  'Jewelry',
  'Clothing',
  'Books',
  'Accessories',
  'Other',
]

export const CLAIM_STATUS_LABEL: Record<ClaimStatus, string> = {
  pending: 'Pending',
  under_review: 'Under Review',
  verification_required: 'Verification Required',
  approved: 'Approved',
  rejected: 'Rejected',
  recovered: 'Recovered',
}

export const ACTIVE_CLAIM_STATUSES: ClaimStatus[] = [
  'pending',
  'under_review',
  'verification_required',
  'approved',
]

export const MAX_ACTIVE_CLAIMS_PER_USER = 3
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const MATCH_NOTIFY_THRESHOLD = 50
