'use client'

import { CLAIM_STATUS_LABEL } from '@/lib/constants'
import { formatDate, timeAgo } from '@/lib/format'
import { scoreMatch } from '@/lib/matching'
import { allowedTransitions, answerVerification, canMessage, canViewClaim, currentUser, sendMessage, updateClaimStatus, useStore } from '@/lib/store'
import type { ClaimStatus } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ArrowLeft, Lock, MessageSquare, Send, ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { EmptyState } from './empty-state'
import { ItemImage } from './item-image'
import { RecoveryTracker, recoveryProgress } from './recovery-tracker'
import { ScoreMeter } from './score-meter'
import { ClaimStatusBadge } from './status-badge'
import { Card, Field, Input, Textarea } from './ui-kit'

const ACTION_LABEL: Partial<Record<ClaimStatus, string>> = {
  under_review: 'Start review',
  verification_required: 'Request more verification',
  approved: 'Approve claim',
  rejected: 'Reject claim',
  recovered: 'Mark as recovered',
}

export function ClaimDetail() {
  const { id } = useParams<{ id: string }>()
  const s = useStore()
  const user = currentUser(s)!
  const claim = s.claims.find((c) => c.id === id)
  const [note, setNote] = useState('')
  const [extra, setExtra] = useState('')
  const [msg, setMsg] = useState('')

  if (!claim || !canViewClaim(s, claim)) {
    return <EmptyState icon={ShieldAlert} title="Claim not available" description="It doesn't exist or you don't have access to it." action={<Link href="/claims" className="text-sm font-semibold text-accent hover:underline">Back to claims</Link>} />
  }

  const found = s.items.find((i) => i.id === claim.foundItemId)!
  const lost = claim.lostItemId ? s.items.find((i) => i.id === claim.lostItemId) : undefined
  const claimant = s.users.find((u) => u.id === claim.claimantId)
  const isAdmin = user.role === 'admin'
  const isClaimant = user.id === claim.claimantId
  const isFinder = user.id === found.reporterId
  const seeAnswers = isAdmin || isClaimant
  const transitions = allowedTransitions(s, claim)
  const match = lost ? scoreMatch(lost, found) : null
  const pendingNew = isClaimant && claim.status === 'verification_required' ? claim.questions.slice(claim.answers.length) : []

  function act(status: ClaimStatus) {
    const extras = status === 'verification_required' ? extra.split('\n').map((q) => q.trim()).filter(Boolean) : []
    if (status === 'verification_required' && !extras.length) {
      toast.error('Add at least one extra question (one per line).')
      return
    }
    const r = updateClaimStatus(claim!.id, status, note, extras)
    if (r.ok) {
      toast.success(`Claim ${CLAIM_STATUS_LABEL[status].toLowerCase()}`)
      setNote('')
      setExtra('')
    } else toast.error(r.error)
  }

  function submitExtra(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const answers = [...claim!.answers, ...pendingNew.map((_, i) => String(fd.get(`x${i}`) ?? ''))]
    const r = answerVerification(claim!.id, answers)
    r.ok ? toast.success('Answers sent for review') : toast.error(r.error)
  }

  function onSend(e: React.FormEvent) {
    e.preventDefault()
    const r = sendMessage(claim!.id, msg)
    if (r.ok) setMsg('')
    else toast.error(r.error)
  }

  return (
    <>
      <Link href="/claims" className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        All claims
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-balance text-2xl font-extrabold text-foreground md:text-3xl">Claim for {found.name}</h1>
          <p className="text-sm text-muted-foreground">
            {isClaimant ? 'Your claim' : `Submitted by ${claimant?.name ?? 'a member'}`} · {timeAgo(claim.createdAt)}
          </p>
        </div>
        <ClaimStatusBadge status={claim.status} />
      </div>

      <Card className="p-5">
        <RecoveryTracker completed={recoveryProgress({ hasMatch: true, viewed: true, claim })} rejected={claim.status === 'rejected'} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          {isAdmin && (
            <Card className="grid gap-4 p-5 md:grid-cols-2">
              {[
                { label: 'Found report', item: found },
                { label: 'Claimant’s lost report', item: lost },
              ].map(({ label, item }) => (
                <div key={label} className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
                  {item ? (
                    <>
                      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
                        <ItemImage src={item.image} alt={item.name} category={item.category} />
                      </div>
                      <Link href={`/items/${item.id}`} className="font-semibold text-foreground hover:underline">
                        {item.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {item.location} · {formatDate(item.date)}
                      </p>
                      <p className="flex items-start gap-1.5 rounded-lg bg-accent/5 p-2 text-xs leading-relaxed text-foreground">
                        <Lock className="mt-0.5 size-3 shrink-0 text-accent" aria-hidden />
                        {item.privateDetails}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">No lost report linked.</p>
                  )}
                </div>
              ))}
              {match && (
                <div className="md:col-span-2">
                  <ScoreMeter score={match.score} />
                </div>
              )}
            </Card>
          )}

          {seeAnswers ? (
            <Card className="flex flex-col gap-4 p-5">
              <h2 className="flex items-center gap-2 font-bold text-foreground">
                <Lock className="size-4 text-accent" aria-hidden />
                Verification answers
              </h2>
              <ol className="flex flex-col gap-3">
                {claim.questions.slice(0, claim.answers.length).map((q, i) => (
                  <li key={q} className="flex flex-col gap-1">
                    <span className="text-sm font-semibold text-foreground">{q}</span>
                    <span className="rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed text-foreground">{claim.answers[i] || <em className="text-muted-foreground">No answer</em>}</span>
                  </li>
                ))}
              </ol>
              {claim.message && (
                <p className="rounded-lg border px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                  <span className="font-semibold text-foreground">Note: </span>
                  {claim.message}
                </p>
              )}
            </Card>
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              <Lock className="size-4 shrink-0" aria-hidden />
              Answers are private between the claimant and admins. You&apos;ll be notified when a decision is made.
            </p>
          )}

          {pendingNew.length > 0 && (
            <form onSubmit={submitExtra} className="flex flex-col gap-4 rounded-2xl border-2 border-warning/40 bg-warning/5 p-5 animate-rise">
              <h2 className="font-bold text-foreground">The reviewer needs a bit more detail</h2>
              {pendingNew.map((q, i) => (
                <Field key={q} label={q} htmlFor={`x${i}`}>
                  <Textarea id={`x${i}`} name={`x${i}`} required maxLength={300} className="min-h-16" />
                </Field>
              ))}
              <button type="submit" className="self-start rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                Submit answers
              </button>
            </form>
          )}

          {transitions.length > 0 && (
            <Card className="flex flex-col gap-4 p-5">
              <h2 className="font-bold text-foreground">{isAdmin ? 'Review decision' : 'Next step'}</h2>
              {isAdmin && (
                <Field label="Note to participants (optional)" htmlFor="note">
                  <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
                </Field>
              )}
              {transitions.includes('verification_required') && (
                <Field label="Extra questions (one per line)" htmlFor="extra" hint="Used only if you request more verification.">
                  <Textarea id="extra" value={extra} onChange={(e) => setExtra(e.target.value)} className="min-h-16" />
                </Field>
              )}
              <div className="flex flex-wrap gap-2">
                {transitions.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => act(t)}
                    className={cn(
                      'rounded-xl px-4 py-2 text-sm font-semibold',
                      t === 'rejected' ? 'border border-destructive/40 text-destructive hover:bg-destructive/10' : t === 'approved' || t === 'recovered' ? 'bg-success text-success-foreground' : 'border bg-card text-foreground hover:bg-secondary',
                    )}
                  >
                    {ACTION_LABEL[t] ?? CLAIM_STATUS_LABEL[t]}
                  </button>
                ))}
              </div>
              {isClaimant && claim.status === 'approved' && <p className="text-xs text-muted-foreground">Once you have the item back in hand, mark it recovered to close the case.</p>}
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="flex items-center gap-2 font-bold text-foreground">
              <MessageSquare className="size-4" aria-hidden />
              Messages
            </h2>
            {isFinder && !isAdmin && claim.status !== 'approved' && claim.status !== 'recovered' && (
              <p className="text-xs text-muted-foreground">Messaging with the claimant opens once an admin approves the claim.</p>
            )}
            <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
              {claim.messages.length === 0 && <li className="text-sm text-muted-foreground">No messages yet.</li>}
              {claim.messages.map((m) => {
                const mine = m.authorId === user.id
                const author = s.users.find((u) => u.id === m.authorId)
                return (
                  <li key={m.id} className={cn('flex max-w-[85%] flex-col gap-0.5 rounded-xl px-3 py-2 text-sm', mine ? 'self-end bg-primary text-primary-foreground' : 'self-start bg-muted text-foreground')}>
                    <span className={cn('text-xs font-semibold', mine ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                      {mine ? 'You' : author?.role === 'admin' ? `${author.name} (Admin)` : (author?.name ?? 'Member')} · {timeAgo(m.at)}
                    </span>
                    <span className="leading-relaxed">{m.text}</span>
                  </li>
                )
              })}
            </ul>
            {canMessage(s, claim) && (
              <form onSubmit={onSend} className="flex gap-2">
                <label htmlFor="msg" className="sr-only">
                  Message
                </label>
                <Input id="msg" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={500} placeholder="Write a message…" />
                <button type="submit" aria-label="Send message" className="flex shrink-0 items-center justify-center rounded-xl bg-accent px-3 text-accent-foreground">
                  <Send className="size-4" aria-hidden />
                </button>
              </form>
            )}
          </Card>

          <Card className="flex flex-col gap-3 p-5">
            <h2 className="font-bold text-foreground">History</h2>
            <ol className="flex flex-col gap-3 border-l-2 border-border pl-4">
              {[...claim.history].reverse().map((h, i) => (
                <li key={h.at + i} className="relative flex flex-col gap-0.5">
                  <span className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-accent" aria-hidden />
                  <span className="text-sm font-semibold text-foreground">{CLAIM_STATUS_LABEL[h.status]}</span>
                  <span className="text-xs text-muted-foreground">{timeAgo(h.at)}</span>
                  {h.note && <span className="text-sm leading-relaxed text-muted-foreground">{h.note}</span>}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  )
}
