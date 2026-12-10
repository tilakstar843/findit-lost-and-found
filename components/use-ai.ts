'use client'

import type { Item } from '@/lib/types'
import useSWR from 'swr'
import useSWRMutation from 'swr/mutation'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export function useAiStatus() {
  const { data } = useSWR<{ enabled: boolean }>('/api/ai/status', fetcher, { revalidateOnFocus: false })
  return { enabled: !!data?.enabled, loading: !data }
}

export interface AiAnalysis {
  score: number
  reasons: string[]
  differences: string[]
  questions: string[]
}

/** Only public fields are sent — private identifying details never leave the browser. */
function publicFields(i: Item) {
  return { name: i.name, category: i.category, description: i.description, location: i.location, date: i.date, brand: i.brand || undefined }
}

async function analyze(url: string, { arg }: { arg: { lost: Item; found: Item } }): Promise<AiAnalysis> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lost: publicFields(arg.lost), found: publicFields(arg.found) }),
  })
  if (!res.ok) throw new Error('AI analysis unavailable')
  return res.json()
}

export function useAiAnalysis(key: string) {
  return useSWRMutation(['/api/ai/analyze', key], ([url], opts: { arg: { lost: Item; found: Item } }) => analyze(url, opts))
}
