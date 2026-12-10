'use client'

import { timeAgo } from '@/lib/format'
import { allMatches } from '@/lib/matching'
import { currentUser, useStore } from '@/lib/store'
import { ArrowRight, ClipboardList, PackageSearch, PlusCircle, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'
import { EmptyState } from './empty-state'
import { ItemCard } from './item-card'
import { MatchCard } from './match-card'
import { ClaimStatusBadge } from './status-badge'
import { Card, SectionHeader } from './ui-kit'

export function Dashboard() {
  const s = useStore()
  const user = currentUser(s)!
  const visible = useMemo(() => s.items.filter((i) => i.status !== 'removed'), [s.items])
  const lost = visible.filter((i) => i.type === 'lost')
  const found = visible.filter((i) => i.type === 'found')
  const matches = useMemo(() => allMatches(visible.filter((i) => i.status === 'open'), 50), [visible])
  const myIds = new Set(s.items.filter((i) => i.reporterId === user.id).map((i) => i.id))
  const myMatches = matches.filter((m) => myIds.has(m.lostId) || myIds.has(m.foundId))
  const best = (myMatches.length ? myMatches : matches).slice(0, 3)
  const recovered = s.items.filter((i) => i.status === 'recovered' && i.type === 'found').length
  const claims = s.claims
    .filter((c) => user.role === 'admin' || c.claimantId === user.id || myIds.has(c.foundItemId))
    .slice(0, 5)

  const stats = [
    { label: 'Lost reports', value: lost.length, href: '/search?type=lost' },
    { label: 'Found reports', value: found.length, href: '/search?type=found' },
    { label: 'Potential matches', value: matches.length, href: '/matches' },
    { label: 'Items recovered', value: recovered, href: '/search?status=recovered' },
  ]

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-sidebar p-6 text-sidebar-foreground md:p-10 animate-rise">
        <div className="relative z-10 flex max-w-2xl flex-col gap-4">
          <p className="text-sm font-semibold text-highlight">Hi {user.name.split(' ')[0]} 👋</p>
          <h1 className="text-balance text-3xl font-extrabold leading-tight md:text-4xl">Reunite people with the things they lost.</h1>
          <p className="text-pretty leading-relaxed text-sidebar-foreground/75">
            Report an item in under a minute. We compare it against every open report and guide you through a private, verified claim.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="/report/lost" className="flex items-center gap-2 rounded-xl bg-accent px-5 py-3 font-semibold text-accent-foreground transition-opacity hover:opacity-90">
              <PlusCircle className="size-4" aria-hidden />
              Report Lost Item
            </Link>
            <Link href="/report/found" className="flex items-center gap-2 rounded-xl bg-sidebar-foreground px-5 py-3 font-semibold text-sidebar transition-opacity hover:opacity-90">
              <PackageSearch className="size-4" aria-hidden />
              Report Found Item
            </Link>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/items/blue-backpack.jpg" alt="" className="pointer-events-none absolute -right-10 bottom-0 hidden h-full w-2/5 rounded-l-3xl object-cover opacity-80 md:block" />
      </section>

      <section aria-label="Overview" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {stats.map((st, i) => (
          <Link key={st.label} href={st.href} className="animate-rise" style={{ animationDelay: `${80 + i * 60}ms` }}>
            <Card className="flex h-full flex-col gap-1 p-4 transition-shadow hover:shadow-lift md:p-5">
              <span className="font-heading text-3xl font-extrabold tabular-nums text-foreground">{st.value}</span>
              <span className="text-sm text-muted-foreground">{st.label}</span>
            </Card>
          </Link>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeader
          title={myMatches.length ? 'Your best matches' : 'Top matches'}
          description="Scores come from comparing category, description, location, date and brand."
          action={
            <Link href="/matches" className="flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
              All matches <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        {best.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {best.map((m) => (
              <MatchCard key={m.lostId + m.foundId} match={m} showDifferences={false} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Sparkles} title="No matches yet" description="As new reports arrive we'll compare them automatically and notify you." />
        )}
      </section>

      <div className="grid gap-8 xl:grid-cols-2">
        {[
          { title: 'Recently lost', list: lost, type: 'lost' },
          { title: 'Recently found', list: found, type: 'found' },
        ].map((g) => (
          <section key={g.title} className="flex flex-col gap-4">
            <SectionHeader
              title={g.title}
              action={
                <Link href={`/search?type=${g.type}`} className="flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
                  View all <ArrowRight className="size-4" aria-hidden />
                </Link>
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {g.list.slice(0, 4).map((it) => (
                <ItemCard key={it.id} item={it} compact />
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="flex flex-col gap-4">
        <SectionHeader title="Recent claim activity" />
        {claims.length ? (
          <Card className="divide-y">
            {claims.map((c) => {
              const f = s.items.find((i) => i.id === c.foundItemId)
              return (
                <Link key={c.id} href={`/claims/${c.id}`} className="flex items-center gap-4 p-4 transition-colors hover:bg-secondary/60">
                  <ClipboardList className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold text-foreground">{f?.name ?? 'Item'}</span>
                    <span className="text-xs text-muted-foreground">
                      {c.claimantId === user.id ? 'Your claim' : 'Claim on an item you found'} · {timeAgo(c.createdAt)}
                    </span>
                  </div>
                  <ClaimStatusBadge status={c.status} />
                </Link>
              )
            })}
          </Card>
        ) : (
          <EmptyState icon={ClipboardList} title="No claims yet" description="When you claim a found item, you can track every step here." />
        )}
      </section>
    </>
  )
}
