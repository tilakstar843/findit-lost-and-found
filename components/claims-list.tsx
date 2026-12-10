'use client'

import { timeAgo } from '@/lib/format'
import { currentUser, useStore } from '@/lib/store'
import type { Claim } from '@/lib/types'
import { ClipboardList } from 'lucide-react'
import Link from 'next/link'
import { EmptyState } from './empty-state'
import { ItemImage } from './item-image'
import { RecoveryTracker, recoveryProgress } from './recovery-tracker'
import { ClaimStatusBadge } from './status-badge'
import { Card, PageHeader } from './ui-kit'

function ClaimRow({ claim, role }: { claim: Claim; role: string }) {
  const s = useStore()
  const found = s.items.find((i) => i.id === claim.foundItemId)
  if (!found) return null
  return (
    <Link href={`/claims/${claim.id}`}>
      <Card className="flex flex-col gap-4 p-4 transition-shadow hover:shadow-lift md:flex-row md:items-center">
        <div className="flex flex-1 items-center gap-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
            <ItemImage src={found.image} alt="" category={found.category} />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate font-semibold text-foreground">{found.name}</span>
            <span className="text-xs text-muted-foreground">
              {role} · submitted {timeAgo(claim.createdAt)}
            </span>
            <ClaimStatusBadge status={claim.status} />
          </div>
        </div>
        <RecoveryTracker
          className="md:w-80"
          completed={recoveryProgress({ hasMatch: true, viewed: true, claim })}
          rejected={claim.status === 'rejected'}
        />
      </Card>
    </Link>
  )
}

export function ClaimsList() {
  const s = useStore()
  const user = currentUser(s)!
  const mine = s.claims.filter((c) => c.claimantId === user.id)
  const myFound = new Set(s.items.filter((i) => i.reporterId === user.id && i.type === 'found').map((i) => i.id))
  const onMine = s.claims.filter((c) => myFound.has(c.foundItemId))

  return (
    <>
      <PageHeader title="Claims" description="Track the claims you've made and claims on items you found." />
      <section className="flex flex-col gap-3">
        <h2 className="font-bold text-foreground">My claims</h2>
        {mine.length ? mine.map((c) => <ClaimRow key={c.id} claim={c} role="Your claim" />) : <EmptyState icon={ClipboardList} title="No claims yet" description="Find your item in search and submit a claim to start." />}
      </section>
      {onMine.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-bold text-foreground">Claims on items I found</h2>
          {onMine.map((c) => (
            <ClaimRow key={c.id} claim={c} role="Claim on your found item" />
          ))}
        </section>
      )}
    </>
  )
}
