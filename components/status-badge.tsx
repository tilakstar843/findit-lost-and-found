import { CLAIM_STATUS_LABEL } from '@/lib/constants'
import type { ClaimStatus, ItemStatus, ItemType } from '@/lib/types'
import { Badge } from './ui-kit'

export function TypeBadge({ type }: { type: ItemType }) {
  return type === 'lost' ? (
    <Badge className="bg-accent/12 text-accent">Lost</Badge>
  ) : (
    <Badge className="bg-highlight/18 text-foreground">Found</Badge>
  )
}

const ITEM_STATUS: Record<ItemStatus, { label: string; className: string }> = {
  open: { label: 'Open', className: 'bg-secondary text-secondary-foreground' },
  claimed: { label: 'Claim approved', className: 'bg-warning/20 text-foreground' },
  recovered: { label: 'Recovered', className: 'bg-success/15 text-success' },
  removed: { label: 'Removed', className: 'bg-destructive/12 text-destructive' },
}

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  const s = ITEM_STATUS[status]
  return <Badge className={s.className}>{s.label}</Badge>
}

const CLAIM_CLASS: Record<ClaimStatus, string> = {
  pending: 'bg-secondary text-secondary-foreground',
  under_review: 'bg-highlight/18 text-foreground',
  verification_required: 'bg-warning/20 text-foreground',
  approved: 'bg-accent/12 text-accent',
  rejected: 'bg-destructive/12 text-destructive',
  recovered: 'bg-success/15 text-success',
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  return <Badge className={CLAIM_CLASS[status]}>{CLAIM_STATUS_LABEL[status]}</Badge>
}
