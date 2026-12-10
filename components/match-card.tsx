'use client'

import { useStore } from '@/lib/store'
import type { MatchResult } from '@/lib/types'
import { ArrowRight, Check, X } from 'lucide-react'
import Link from 'next/link'
import { ItemImage } from './item-image'
import { ScoreMeter } from './score-meter'
import { Card } from './ui-kit'

export function MatchCard({ match, showDifferences = true }: { match: MatchResult; showDifferences?: boolean }) {
  const s = useStore()
  const lost = s.items.find((i) => i.id === match.lostId)
  const found = s.items.find((i) => i.id === match.foundId)
  if (!lost || !found) return null
  const viewId = found.reporterId === s.sessionUserId ? lost.id : found.id

  return (
    <Card className="flex flex-col gap-4 p-4 transition-shadow hover:shadow-lift">
      <div className="grid grid-cols-2 gap-3">
        {[lost, found].map((it) => (
          <Link key={it.id} href={`/items/${it.id}`} className="group flex flex-col gap-2 rounded-xl focus-visible:ring-3 focus-visible:ring-ring/30">
            <div className="aspect-[4/3] overflow-hidden rounded-xl bg-muted">
              <ItemImage src={it.image} alt={it.name} category={it.category} className="transition-transform duration-500 group-hover:scale-105" />
            </div>
            <div className="flex flex-col">
              <span className={`text-[11px] font-bold uppercase tracking-wide ${it.type === 'lost' ? 'text-accent' : 'text-highlight'}`}>
                {it.type === 'lost' ? 'Lost' : 'Found'}
              </span>
              <span className="line-clamp-1 text-sm font-semibold text-foreground">{it.name}</span>
            </div>
          </Link>
        ))}
      </div>
      <ScoreMeter score={match.score} />
      <ul className="flex flex-col gap-1.5 text-sm" aria-label="Matching reasons">
        {match.reasons.slice(0, 4).map((r) => (
          <li key={r} className="flex items-start gap-2 leading-relaxed text-foreground">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            {r}
          </li>
        ))}
      </ul>
      {showDifferences && match.differences.length > 0 && (
        <ul className="flex flex-col gap-1.5 text-sm" aria-label="Differences">
          {match.differences.slice(0, 3).map((d) => (
            <li key={d} className="flex items-start gap-2 leading-relaxed text-muted-foreground">
              <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              {d}
            </li>
          ))}
        </ul>
      )}
      <Link
        href={`/items/${viewId}`}
        className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        View Details
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </Card>
  )
}
