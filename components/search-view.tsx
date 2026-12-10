'use client'

import { CATEGORIES } from '@/lib/constants'
import { tokenize } from '@/lib/matching'
import { useStore } from '@/lib/store'
import type { Item } from '@/lib/types'
import { cn } from '@/lib/utils'
import { SearchX, SlidersHorizontal } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useMemo } from 'react'
import { EmptyState } from './empty-state'
import { ItemCard } from './item-card'
import { Field, Input, PageHeader, Select } from './ui-kit'

function relevance(item: Item, qTokens: string[], raw: string) {
  if (!raw) return 1
  const hay = `${item.name} ${item.description} ${item.category} ${item.brand ?? ''} ${item.location}`.toLowerCase()
  let score = hay.includes(raw.toLowerCase()) ? 5 : 0
  const itemTokens = new Set(tokenize(hay))
  for (const t of qTokens) if (itemTokens.has(t)) score += 1
  return score
}

export function SearchView() {
  const s = useStore()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const q = params.get('q') ?? ''
  const type = params.get('type') ?? 'all'
  const category = params.get('category') ?? 'all'
  const status = params.get('status') ?? 'all'
  const location = params.get('location') ?? ''
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const sort = params.get('sort') ?? (q ? 'relevance' : 'newest')

  function set(key: string, value: string) {
    const next = new URLSearchParams(params.toString())
    if (!value || value === 'all') next.delete(key)
    else next.set(key, value)
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }

  const results = useMemo(() => {
    const qTokens = tokenize(q)
    return s.items
      .filter((i) => i.status !== 'removed')
      .filter((i) => type === 'all' || i.type === type)
      .filter((i) => category === 'all' || i.category === category)
      .filter((i) => status === 'all' || i.status === status)
      .filter((i) => !location || i.location.toLowerCase().includes(location.toLowerCase()))
      .filter((i) => (!from || i.date >= from) && (!to || i.date <= to))
      .map((i) => ({ item: i, rel: relevance(i, qTokens, q) }))
      .filter((r) => !q || r.rel > 0)
      .sort((a, b) =>
        sort === 'relevance' ? b.rel - a.rel || b.item.date.localeCompare(a.item.date) : sort === 'oldest' ? a.item.date.localeCompare(b.item.date) : b.item.date.localeCompare(a.item.date),
      )
  }, [s.items, q, type, category, status, location, from, to, sort])

  const hasFilters = q || type !== 'all' || category !== 'all' || status !== 'all' || location || from || to

  return (
    <>
      <PageHeader title="Search items" description="Browse every lost and found report. Private details are never shown here." />
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft md:p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <label htmlFor="q" className="sr-only">
            Keyword
          </label>
          <Input id="q" type="search" placeholder="Try “black phone”, “wallet”, “library”…" defaultValue={q} onChange={(e) => set('q', e.target.value)} className="md:flex-1" />
          <div className="flex rounded-xl border bg-muted p-1" role="group" aria-label="Report type">
            {(['all', 'lost', 'found'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => set('type', t)}
                aria-pressed={type === t}
                className={cn('rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition-colors', type === t ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground hover:text-foreground')}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <details className="group" open={!!(category !== 'all' || status !== 'all' || location || from || to)}>
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
            <SlidersHorizontal className="size-4" aria-hidden />
            More filters
          </summary>
          <div className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-6">
            <Field label="Category" htmlFor="f-cat">
              <Select id="f-cat" value={category} onChange={(e) => set('category', e.target.value)}>
                <option value="all">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Status" htmlFor="f-status">
              <Select id="f-status" value={status} onChange={(e) => set('status', e.target.value)}>
                <option value="all">Any status</option>
                <option value="open">Open</option>
                <option value="claimed">Claim approved</option>
                <option value="recovered">Recovered</option>
              </Select>
            </Field>
            <Field label="Location" htmlFor="f-loc">
              <Input id="f-loc" defaultValue={location} onChange={(e) => set('location', e.target.value)} placeholder="Any" />
            </Field>
            <Field label="From" htmlFor="f-from">
              <Input id="f-from" type="date" value={from} onChange={(e) => set('from', e.target.value)} />
            </Field>
            <Field label="To" htmlFor="f-to">
              <Input id="f-to" type="date" value={to} onChange={(e) => set('to', e.target.value)} />
            </Field>
            <Field label="Sort by" htmlFor="f-sort">
              <Select id="f-sort" value={sort} onChange={(e) => set('sort', e.target.value)}>
                <option value="relevance">Relevance</option>
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </Select>
            </Field>
          </div>
        </details>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {results.length} result{results.length === 1 ? '' : 's'}
        </p>
        {hasFilters && (
          <button type="button" onClick={() => router.replace(pathname)} className="text-sm font-semibold text-accent hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {results.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map(({ item }) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState icon={SearchX} title="No items found" description="Try different keywords, widen the date range, or clear filters." />
      )}
    </>
  )
}
