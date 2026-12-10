'use client'

import { ACTIVE_CLAIM_STATUSES } from '@/lib/constants'
import { scoreMatch } from '@/lib/matching'
import { generateQuestions } from '@/lib/questions'
import { currentUser, submitClaim, useStore } from '@/lib/store'
import { AlertTriangle, Loader2, Lock, PackageX, ShieldCheck, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { EmptyState } from './empty-state'
import { ItemImage } from './item-image'
import { ScoreMeter } from './score-meter'
import { Card, Field, PageHeader, Select, Textarea } from './ui-kit'
import { useAiAnalysis, useAiStatus } from './use-ai'

export function ClaimForm() {
  const s = useStore()
  const user = currentUser(s)!
  const router = useRouter()
  const params = useSearchParams()
  const found = s.items.find((i) => i.id === params.get('found') && i.type === 'found')
  const myLost = s.items.filter((i) => i.type === 'lost' && i.reporterId === user.id && i.status === 'open')
  const [lostId, setLostId] = useState(params.get('lost') ?? myLost[0]?.id ?? '')
  const [questions, setQuestions] = useState(() => (found ? generateQuestions(found) : []))
  const [error, setError] = useState<string>()
  const { enabled } = useAiStatus()
  const lost = myLost.find((i) => i.id === lostId)
  const ai = useAiAnalysis(`${lost?.id}:${found?.id}`)

  if (!found) {
    return <EmptyState icon={PackageX} title="Item not found" description="Pick a found item to claim from search." action={<Link href="/search?type=found" className="text-sm font-semibold text-accent hover:underline">Browse found items</Link>} />
  }
  if (found.reporterId === user.id || found.status !== 'open') {
    return <EmptyState icon={ShieldCheck} title="This item can't be claimed" description={found.reporterId === user.id ? 'You reported this item as found.' : 'This item already has an approved claim.'} />
  }
  const existing = s.claims.find((c) => c.foundItemId === found.id && c.claimantId === user.id && ACTIVE_CLAIM_STATUSES.includes(c.status))
  if (existing) {
    return <EmptyState icon={ShieldCheck} title="You already claimed this item" description="Track your existing claim instead." action={<Link href={`/claims/${existing.id}`} className="text-sm font-semibold text-accent hover:underline">View claim</Link>} />
  }

  const match = lost ? scoreMatch(lost, found) : null

  async function tailor() {
    if (!lost) return
    try {
      const res = await ai.trigger({ lost, found: found! })
      if (res?.questions?.length) setQuestions(res.questions.slice(0, 5))
    } catch {
      toast.error('AI is unavailable — using standard questions.')
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const answers = questions.map((_, i) => String(fd.get(`a${i}`) ?? ''))
    const res = submitClaim({ foundItemId: found!.id, lostItemId: lostId || undefined, questions, answers, message: String(fd.get('message') ?? '') })
    if (!res.ok) {
      setError(res.error)
      return
    }
    toast.success('Claim submitted — we’ll keep you posted.')
    router.push(`/claims/${res.data!.claim.id}`)
  }

  return (
    <>
      <PageHeader title="Claim this item" description="Answer a few questions only the real owner would know. Your answers are private and reviewed by an admin." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card className="flex h-fit flex-col gap-4 p-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
            <ItemImage src={found.image} alt={found.name} category={found.category} />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="font-bold text-foreground">{found.name}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Found at {found.location} · {found.date}
            </p>
          </div>
          {match && <ScoreMeter score={match.score} size="sm" />}
          <div className="flex gap-2 rounded-xl bg-warning/10 p-3 text-xs leading-relaxed text-foreground">
            <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
            Making false claims may get your account suspended. A match score alone does not prove ownership.
          </div>
        </Card>

        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label="Link your lost report (optional)" htmlFor="lost" hint="Linking helps the admin compare details.">
            <Select id="lost" value={lostId} onChange={(e) => setLostId(e.target.value)}>
              <option value="">No linked report</option>
              {myLost.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} — {i.date}
                </option>
              ))}
            </Select>
          </Field>

          <Card className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-bold text-foreground">
                <Lock className="size-4 text-accent" aria-hidden />
                Verification questions
              </h2>
              {enabled && lost && (
                <button type="button" onClick={tailor} disabled={ai.isMutating} className="flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/5 px-3 py-1.5 text-xs font-semibold text-accent disabled:opacity-60">
                  {ai.isMutating ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Sparkles className="size-3.5" aria-hidden />}
                  Tailor with AI
                </button>
              )}
            </div>
            {questions.map((q, i) => (
              <Field key={q} label={`${i + 1}. ${q}`} htmlFor={`a${i}`}>
                <Textarea id={`a${i}`} name={`a${i}`} maxLength={300} className="min-h-16" />
              </Field>
            ))}
            <p className="text-xs text-muted-foreground">Answer at least 3. Be as specific as you can.</p>
          </Card>

          <Field label="Message to the reviewer (optional)" htmlFor="message">
            <Textarea id="message" name="message" maxLength={500} placeholder="Anything else that proves this is yours…" />
          </Field>

          {error && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 font-semibold text-accent-foreground shadow-soft hover:opacity-90">
            <ShieldCheck className="size-4" aria-hidden />
            Submit claim
          </button>
        </form>
      </div>
    </>
  )
}
