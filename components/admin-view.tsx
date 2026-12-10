'use client'

import { ACTIVE_CLAIM_STATUSES, CATEGORIES } from '@/lib/constants'
import { timeAgo } from '@/lib/format'
import { allMatches } from '@/lib/matching'
import { currentUser, dismissFlag, removeItem, restoreItem, setUserRole, toggleSuspend, useStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { Flag, ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Avatar } from './app-shell'
import { EmptyState } from './empty-state'
import { ItemStatusBadge, ClaimStatusBadge, TypeBadge } from './status-badge'
import { Card, PageHeader } from './ui-kit'

const TABS = ['Overview', 'Claims', 'Items', 'Flags', 'Users'] as const

export function AdminView() {
  const s = useStore()
  const me = currentUser(s)!
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview')
  const matches = useMemo(() => allMatches(s.items.filter((i) => i.status === 'open'), 50), [s.items])
  const pendingClaims = s.claims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status) && c.status !== 'approved')
  const openFlags = s.flags.filter((f) => !f.resolved)

  if (me.role !== 'admin') {
    return <EmptyState icon={ShieldAlert} title="Admins only" description="You don't have permission to view this page." />
  }

  const total = s.items.filter((i) => i.status !== 'removed').length
  const recovered = s.items.filter((i) => i.status === 'recovered' && i.type === 'found').length
  const foundTotal = s.items.filter((i) => i.type === 'found' && i.status !== 'removed').length
  const byCat = CATEGORIES.map((c) => ({ c, n: s.items.filter((i) => i.category === c && i.status !== 'removed').length })).filter((x) => x.n)
  const maxCat = Math.max(1, ...byCat.map((x) => x.n))

  const run = (r: { ok: boolean; error?: string }, msg: string) => (r.ok ? toast.success(msg) : toast.error(r.error))

  return (
    <>
      <PageHeader title="Admin panel" description="Review claims, moderate reports, and manage members." />
      <div className="flex gap-1 overflow-x-auto rounded-xl border bg-muted p-1" role="tablist">
        {TABS.map((t) => {
          const count = t === 'Claims' ? pendingClaims.length : t === 'Flags' ? openFlags.length : 0
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn('flex shrink-0 items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold', tab === t ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground')}
            >
              {t}
              {count > 0 && <span className="rounded-full bg-accent px-1.5 text-xs text-accent-foreground">{count}</span>}
            </button>
          )
        })}
      </div>

      {tab === 'Overview' && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: 'Active reports', value: total },
              { label: 'Claims to review', value: pendingClaims.length },
              { label: 'Open matches', value: matches.length },
              { label: 'Recovery rate', value: `${foundTotal ? Math.round((recovered / foundTotal) * 100) : 0}%` },
            ].map((x) => (
              <Card key={x.label} className="flex flex-col gap-1 p-4">
                <span className="font-heading text-3xl font-extrabold tabular-nums text-foreground">{x.value}</span>
                <span className="text-sm text-muted-foreground">{x.label}</span>
              </Card>
            ))}
          </div>
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="font-bold text-foreground">Reports by category</h2>
            <ul className="flex flex-col gap-2">
              {byCat.map((x) => (
                <li key={x.c} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm">
                  <span className="text-muted-foreground">{x.c}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${(x.n / maxCat) * 100}%` }} />
                  </span>
                  <span className="text-right font-semibold tabular-nums text-foreground">{x.n}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'Claims' && (
        <Card className="divide-y">
          {s.claims.length === 0 && <p className="p-4 text-sm text-muted-foreground">No claims yet.</p>}
          {s.claims.map((c) => {
            const f = s.items.find((i) => i.id === c.foundItemId)
            const u = s.users.find((x) => x.id === c.claimantId)
            return (
              <Link key={c.id} href={`/claims/${c.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-secondary/60">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold text-foreground">{f?.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {u?.name} · {timeAgo(c.createdAt)}
                  </span>
                </div>
                <ClaimStatusBadge status={c.status} />
              </Link>
            )
          })}
        </Card>
      )}

      {tab === 'Items' && (
        <Card className="divide-y">
          {s.items.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Link href={`/items/${i.id}`} className="truncate font-semibold text-foreground hover:underline">
                  {i.name}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {i.location} · {s.users.find((u) => u.id === i.reporterId)?.name}
                </span>
              </div>
              <TypeBadge type={i.type} />
              <ItemStatusBadge status={i.status} />
              {i.status === 'removed' ? (
                <button type="button" onClick={() => run(restoreItem(i.id), 'Restored')} className="rounded-lg border px-3 py-1 text-xs font-semibold text-foreground">
                  Restore
                </button>
              ) : (
                <button type="button" onClick={() => run(removeItem(i.id), 'Removed')} className="rounded-lg border border-destructive/40 px-3 py-1 text-xs font-semibold text-destructive">
                  Remove
                </button>
              )}
            </div>
          ))}
        </Card>
      )}

      {tab === 'Flags' &&
        (openFlags.length ? (
          <Card className="divide-y">
            {openFlags.map((f) => {
              const item = s.items.find((i) => i.id === f.itemId)
              return (
                <div key={f.id} className="flex flex-wrap items-center gap-3 p-4">
                  <Flag className="size-4 text-warning" aria-hidden />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/items/${f.itemId}`} className="truncate font-semibold text-foreground hover:underline">
                      {item?.name}
                    </Link>
                    <span className="text-xs capitalize text-muted-foreground">
                      {f.reason}
                      {f.note && ` — ${f.note}`} · {timeAgo(f.createdAt)}
                    </span>
                  </div>
                  <button type="button" onClick={() => run(dismissFlag(f.id), 'Flag dismissed')} className="rounded-lg border px-3 py-1 text-xs font-semibold text-foreground">
                    Dismiss
                  </button>
                  {item?.status !== 'removed' && (
                    <button
                      type="button"
                      onClick={() => {
                        run(removeItem(f.itemId), 'Item removed')
                        dismissFlag(f.id)
                      }}
                      className="rounded-lg border border-destructive/40 px-3 py-1 text-xs font-semibold text-destructive"
                    >
                      Remove item
                    </button>
                  )}
                </div>
              )
            })}
          </Card>
        ) : (
          <EmptyState icon={Flag} title="No open flags" description="Reports flagged by members will appear here." />
        ))}

      {tab === 'Users' && (
        <Card className="divide-y">
          {s.users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-3 p-4">
              <Avatar name={u.name} src={u.avatar} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-foreground">
                  {u.name} {u.id === me.id && <span className="text-xs text-muted-foreground">(you)</span>}
                </span>
                <span className="truncate text-xs text-muted-foreground">{u.email}</span>
              </div>
              {u.suspended && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">Suspended</span>}
              {u.id !== me.id && (
                <>
                  <label className="sr-only" htmlFor={`role-${u.id}`}>
                    Role for {u.name}
                  </label>
                  <select
                    id={`role-${u.id}`}
                    value={u.role}
                    onChange={(e) => run(setUserRole(u.id, e.target.value as 'user' | 'admin'), 'Role updated')}
                    className="rounded-lg border bg-card px-2 py-1 text-xs font-semibold text-foreground"
                  >
                    <option value="user">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button type="button" onClick={() => run(toggleSuspend(u.id), u.suspended ? 'Reinstated' : 'Suspended')} className="rounded-lg border px-3 py-1 text-xs font-semibold text-foreground">
                    {u.suspended ? 'Reinstate' : 'Suspend'}
                  </button>
                </>
              )}
            </div>
          ))}
        </Card>
      )}
    </>
  )
}
