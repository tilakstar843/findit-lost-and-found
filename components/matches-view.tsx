'use client'

import { allMatches } from '@/lib/matching'
import { currentUser, useStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EmptyState } from './empty-state'
import { MatchCard } from './match-card'
import { PageHeader } from './ui-kit'

const THRESHOLDS = [
  { label: 'All (50%+)', min: 50 },
  { label: 'Strong (75%+)', min: 75 },
  { label: 'Very strong (90%+)', min: 90 },
]

export function MatchesView() {
  const s = useStore()
  const user = currentUser(s)!
  const [scope, setScope] = useState<'mine' | 'all'>('mine')
  const [min, setMin] = useState(50)
  const matches = useMemo(() => allMatches(s.items.filter((i) => i.status === 'open'), 50), [s.items])
  const mineIds = new Set(s.items.filter((i) => i.reporterId === user.id).map((i) => i.id))
  const list = matches.filter((m) => m.score >= min).filter((m) => scope === 'all' || mineIds.has(m.lostId) || mineIds.has(m.foundId))

  return (
    <>
      <PageHeader title="Matches" description="Lost and found reports that look alike, ranked by similarity. Claims are always verified by an admin." />
      <div className="flex flex-wrap gap-3">
        <div className="flex rounded-xl border bg-muted p-1" role="group" aria-label="Scope">
          {(['mine', 'all'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={scope === v}
              onClick={() => setScope(v)}
              className={cn('rounded-lg px-4 py-1.5 text-sm font-semibold', scope === v ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground')}
            >
              {v === 'mine' ? 'My reports' : 'Everyone'}
            </button>
          ))}
        </div>
        <div className="flex rounded-xl border bg-muted p-1" role="group" aria-label="Minimum score">
          {THRESHOLDS.map((t) => (
            <button
              key={t.min}
              type="button"
              aria-pressed={min === t.min}
              onClick={() => setMin(t.min)}
              className={cn('rounded-lg px-3 py-1.5 text-sm font-semibold', min === t.min ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground')}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {list.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((m) => (
            <MatchCard key={m.lostId + m.foundId} match={m} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="No matches at this level"
          description={scope === 'mine' ? 'None of your open reports have matches here yet. Try “Everyone” or a lower threshold.' : 'Try a lower threshold.'}
        />
      )}
    </>
  )
}
