'use client'

import { ACTIVE_CLAIM_STATUSES } from '@/lib/constants'
import { formatDate, maskContact, timeAgo } from '@/lib/format'
import { findMatchesFor } from '@/lib/matching'
import { canSeePrivate, currentUser, flagItem, recordView, removeItem, restoreItem, toggleFavorite, useStore } from '@/lib/store'
import type { Flag } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ArrowLeft, Calendar, Clock, Flag as FlagIcon, Heart, Lock, MapPin, PackageX, ShieldCheck, Tag, Trash2, Undo2 } from 'lucide-react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AiInsight } from './ai-insight'
import { EmptyState } from './empty-state'
import { ItemImage } from './item-image'
import { MatchCard } from './match-card'
import { RecoveryTracker, recoveryProgress } from './recovery-tracker'
import { ItemStatusBadge, TypeBadge } from './status-badge'
import { Card, Field, Select, Textarea } from './ui-kit'

export function ItemDetail() {
  const { id } = useParams<{ id: string }>()
  const s = useStore()
  const router = useRouter()
  const user = currentUser(s)!
  const item = s.items.find((i) => i.id === id)
  const [flagOpen, setFlagOpen] = useState(false)

  useEffect(() => {
    if (item) recordView(item.id)
  }, [item?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!item || (item.status === 'removed' && user.role !== 'admin' && item.reporterId !== user.id)) {
    return <EmptyState icon={PackageX} title="Item not found" description="It may have been removed or the link is incorrect." action={<Link href="/search" className="text-sm font-semibold text-accent hover:underline">Back to search</Link>} />
  }

  const owner = item.reporterId === user.id
  const priv = canSeePrivate(s, item)
  const reporter = s.users.find((u) => u.id === item.reporterId)
  const fav = (s.favorites[user.id] ?? []).includes(item.id)
  const matches = findMatchesFor(item, s.items, 40)
  const top = matches[0]
  const topOther = top && s.items.find((i) => i.id === (item.type === 'lost' ? top.foundId : top.lostId))

  const myActiveClaim = s.claims.find((c) => c.foundItemId === item.id && c.claimantId === user.id && (ACTIVE_CLAIM_STATUSES.includes(c.status) || c.status === 'recovered'))
  const canClaim = item.type === 'found' && item.status === 'open' && !owner && !myActiveClaim
  const myLostLink = item.type === 'found' ? matches.find((m) => s.items.find((i) => i.id === m.lostId)?.reporterId === user.id)?.lostId : undefined
  const claimsOnMine = item.type === 'lost' && owner ? s.claims.find((c) => c.lostItemId === item.id) : undefined
  const trackerClaim = myActiveClaim ?? claimsOnMine

  function doFlag(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = flagItem(item!.id, fd.get('reason') as Flag['reason'], String(fd.get('note') ?? ''))
    if (res.ok) {
      toast.success('Thanks — an admin will review this report.')
      setFlagOpen(false)
    } else toast.error(res.error)
  }

  return (
    <>
      <button type="button" onClick={() => router.back()} className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        Back
      </button>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted shadow-soft animate-rise">
          <ItemImage src={item.image} alt={item.name} category={item.category} />
          <div className="absolute left-4 top-4 flex gap-2">
            <TypeBadge type={item.type} />
            <ItemStatusBadge status={item.status} />
          </div>
        </div>

        <div className="flex flex-col gap-5 animate-rise" style={{ animationDelay: '80ms' }}>
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              <Tag className="size-3.5" aria-hidden />
              {item.category}
              {item.brand && ` · ${item.brand}`}
            </p>
            <h1 className="text-balance text-3xl font-extrabold text-foreground">{item.name}</h1>
            <p className="text-pretty leading-relaxed text-muted-foreground">{item.description}</p>
          </div>

          <dl className="grid grid-cols-2 gap-3">
            {[
              { icon: MapPin, label: item.type === 'lost' ? 'Last seen' : 'Found at', value: item.location },
              { icon: Calendar, label: 'Date', value: formatDate(item.date) },
              { icon: Clock, label: 'Time', value: item.time ?? 'Not specified' },
              { icon: ShieldCheck, label: 'Reported by', value: owner ? 'You' : (reporter?.name.split(' ')[0] ?? 'Member') },
            ].map((d) => (
              <div key={d.label} className="flex flex-col gap-0.5 rounded-xl border bg-card p-3">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <d.icon className="size-3.5" aria-hidden />
                  {d.label}
                </dt>
                <dd className="text-sm font-semibold text-foreground">{d.value}</dd>
              </div>
            ))}
          </dl>

          {priv ? (
            <div className="flex flex-col gap-2 rounded-xl border border-accent/25 bg-accent/5 p-4 text-sm">
              <span className="flex items-center gap-2 font-semibold text-accent">
                <Lock className="size-4" aria-hidden />
                Private — visible only to {owner ? 'you' : 'the reporter'} and admins
              </span>
              <p className="leading-relaxed text-foreground">
                <span className="font-semibold">Identifying features:</span> {item.privateDetails}
              </p>
              {item.exactLocation && (
                <p className="leading-relaxed text-foreground">
                  <span className="font-semibold">Exact spot:</span> {item.exactLocation}
                </p>
              )}
              <p className="leading-relaxed text-foreground">
                <span className="font-semibold">Contact:</span> {item.contact}
              </p>
            </div>
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              <Lock className="size-4 shrink-0" aria-hidden />
              Identifying details and contact ({maskContact(item.contact)}) are hidden to protect the owner.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {canClaim && (
              <Link
                href={`/claims/new?found=${item.id}${myLostLink ? `&lost=${myLostLink}` : ''}`}
                className="flex items-center gap-2 rounded-xl bg-accent px-5 py-3 font-semibold text-accent-foreground shadow-soft transition-opacity hover:opacity-90"
              >
                <ShieldCheck className="size-4" aria-hidden />
                This is mine — Submit Claim
              </Link>
            )}
            {myActiveClaim && (
              <Link href={`/claims/${myActiveClaim.id}`} className="rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90">
                View my claim
              </Link>
            )}
            <button
              type="button"
              onClick={() => toggleFavorite(item.id)}
              aria-pressed={fav}
              className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-semibold text-foreground hover:bg-secondary"
            >
              <Heart className={cn('size-4', fav && 'fill-accent text-accent')} aria-hidden />
              {fav ? 'Saved' : 'Save'}
            </button>
            {!owner && (
              <button type="button" onClick={() => setFlagOpen((o) => !o)} aria-expanded={flagOpen} className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-semibold text-foreground hover:bg-secondary">
                <FlagIcon className="size-4" aria-hidden />
                Report
              </button>
            )}
            {(owner || user.role === 'admin') && item.status !== 'removed' && (
              <button
                type="button"
                onClick={() => {
                  const r = removeItem(item.id)
                  r.ok ? toast.success('Report removed') : toast.error(r.error)
                }}
                className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-semibold text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" aria-hidden />
                Remove
              </button>
            )}
            {user.role === 'admin' && item.status === 'removed' && (
              <button type="button" onClick={() => restoreItem(item.id)} className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-semibold text-foreground hover:bg-secondary">
                <Undo2 className="size-4" aria-hidden />
                Restore
              </button>
            )}
          </div>

          {flagOpen && (
            <form onSubmit={doFlag} className="flex flex-col gap-3 rounded-xl border bg-card p-4 animate-rise">
              <Field label="Reason" htmlFor="flag-reason">
                <Select id="flag-reason" name="reason" defaultValue="duplicate">
                  <option value="duplicate">Duplicate report</option>
                  <option value="inappropriate">Inappropriate content</option>
                  <option value="spam">Spam or fake</option>
                </Select>
              </Field>
              <Field label="Details (optional)" htmlFor="flag-note">
                <Textarea id="flag-note" name="note" maxLength={300} className="min-h-16" />
              </Field>
              <button type="submit" className="self-start rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                Send to admins
              </button>
            </form>
          )}
          <p className="text-xs text-muted-foreground">Reported {timeAgo(item.createdAt)}</p>
        </div>
      </div>

      {(owner || trackerClaim) && (
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="font-bold text-foreground">Recovery progress</h2>
          <RecoveryTracker
            completed={item.status === 'recovered' ? 10 : recoveryProgress({ hasLost: item.type === 'lost' || !!trackerClaim, hasMatch: matches.length > 0, viewed: true, claim: trackerClaim })}
            rejected={trackerClaim?.status === 'rejected'}
          />
        </Card>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-bold text-foreground">Potential matches</h2>
          <p className="text-sm text-muted-foreground">
            {item.type === 'lost' ? 'Found reports' : 'Lost reports'} that look similar. A score is a suggestion, not proof of ownership.
          </p>
        </div>
        {top && topOther && item.status === 'open' && (
          <AiInsight lost={item.type === 'lost' ? item : topOther} found={item.type === 'found' ? item : topOther} />
        )}
        {matches.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {matches.slice(0, 6).map((m) => (
              <MatchCard key={m.lostId + m.foundId} match={m} />
            ))}
          </div>
        ) : (
          <EmptyState icon={PackageX} title="No similar reports yet" description="We'll notify you as soon as a similar report is submitted." />
        )}
      </section>
    </>
  )
}
