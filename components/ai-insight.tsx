'use client'

import type { Item } from '@/lib/types'
import { Check, Loader2, Sparkles, X } from 'lucide-react'
import { ScoreMeter } from './score-meter'
import { useAiAnalysis, useAiStatus } from './use-ai'

export function AiInsight({ lost, found }: { lost: Item; found: Item }) {
  const { enabled } = useAiStatus()
  const { trigger, data, isMutating, error } = useAiAnalysis(`${lost.id}:${found.id}`)
  if (!enabled) return null

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-accent/25 bg-accent/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold text-accent">
          <Sparkles className="size-4" aria-hidden />
          AI semantic analysis
        </span>
        {!data && (
          <button
            type="button"
            onClick={() => trigger({ lost, found }).catch(() => {})}
            disabled={isMutating}
            className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground disabled:opacity-60"
          >
            {isMutating && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            {isMutating ? 'Analyzing…' : 'Run analysis'}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-destructive">AI analysis is unavailable right now — the local score above still applies.</p>}
      {data && (
        <div className="flex flex-col gap-3 animate-rise">
          <ScoreMeter score={data.score} size="sm" />
          <ul className="flex flex-col gap-1 text-sm">
            {data.reasons.map((r) => (
              <li key={r} className="flex items-start gap-2 leading-relaxed">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {r}
              </li>
            ))}
            {data.differences.map((d) => (
              <li key={d} className="flex items-start gap-2 leading-relaxed text-muted-foreground">
                <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                {d}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">AI only sees public details. Its score is a suggestion — an admin always confirms ownership.</p>
        </div>
      )}
    </div>
  )
}
