'use client'

import { Cpu, Sparkles } from 'lucide-react'
import { Badge } from './ui-kit'
import { useAiStatus } from './use-ai'

export function AiModeBadge() {
  const { enabled, loading } = useAiStatus()
  if (loading) return null
  return enabled ? (
    <Badge className="bg-accent/12 text-accent" title="Semantic AI analysis is available on match details. Scores shown in lists come from the local matcher.">
      <Sparkles className="size-3" aria-hidden />
      AI Assist Available
    </Badge>
  ) : (
    <Badge className="bg-highlight/18 text-foreground" title="No AI service configured. Scores come from a local weighted-similarity matcher.">
      <Cpu className="size-3" aria-hidden />
      AI Demo Mode
    </Badge>
  )
}
