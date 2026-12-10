import type { Claim } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'

const STEPS = [
  'Lost item reported',
  'Matches searched',
  'Match notification',
  'Match details viewed',
  'Claim submitted',
  'Verification answered',
  'Admin review',
  'Decision',
  'Safe handover',
  'Recovered',
]

/** Returns the number of completed steps (0-10). */
export function recoveryProgress({ hasLost = true, hasMatch, viewed, claim }: { hasLost?: boolean; hasMatch: boolean; viewed: boolean; claim?: Claim }) {
  if (claim) {
    switch (claim.status) {
      case 'pending':
        return 6
      case 'verification_required':
        return 6
      case 'under_review':
        return 7
      case 'rejected':
        return 8
      case 'approved':
        return 8
      case 'recovered':
        return 10
    }
  }
  let n = hasLost ? 2 : 0
  if (hasMatch) n = 3
  if (hasMatch && viewed) n = 4
  return n
}

export function RecoveryTracker({ completed, rejected, className }: { completed: number; rejected?: boolean; className?: string }) {
  const current = Math.min(completed, STEPS.length - 1)
  return (
    <ol className={cn('grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-5', className)} aria-label="Recovery progress">
      {STEPS.map((label, i) => {
        const done = i < completed
        const active = i === current && completed < STEPS.length
        const failed = rejected && i === 7
        return (
          <li key={label} className="flex items-center gap-2.5" aria-current={active ? 'step' : undefined}>
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors',
                failed
                  ? 'border-destructive bg-destructive text-destructive-foreground'
                  : done
                    ? 'border-accent bg-accent text-accent-foreground'
                    : active
                      ? 'border-accent bg-card text-accent'
                      : 'border-border bg-card text-muted-foreground',
              )}
            >
              {done && !failed ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            <span className={cn('text-xs leading-snug', done || active ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
              {failed ? 'Claim rejected' : label}
              <span className="sr-only">{done ? ' (done)' : active ? ' (current)' : ''}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
