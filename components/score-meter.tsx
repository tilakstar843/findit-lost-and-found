import { matchLabel } from '@/lib/matching'
import { cn } from '@/lib/utils'

export function scoreTone(score: number) {
  if (score >= 90) return { bar: 'bg-accent', text: 'text-accent' }
  if (score >= 75) return { bar: 'bg-primary', text: 'text-primary' }
  if (score >= 50) return { bar: 'bg-highlight', text: 'text-foreground' }
  return { bar: 'bg-muted-foreground/40', text: 'text-muted-foreground' }
}

export function ScoreMeter({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' }) {
  const tone = scoreTone(score)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className={cn('font-heading font-extrabold tabular-nums', size === 'md' ? 'text-2xl' : 'text-lg', tone.text)}>
          {score}%
        </span>
        <span className={cn('text-xs font-semibold', tone.text)}>{matchLabel(score)}</span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Match score ${score}%`}
      >
        <div className={cn('h-full rounded-full transition-all duration-700', tone.bar)} style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}
