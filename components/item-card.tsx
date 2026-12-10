'use client'

import { formatDate } from '@/lib/format'
import { toggleFavorite, useStore } from '@/lib/store'
import type { Item } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Calendar, Heart, MapPin } from 'lucide-react'
import Link from 'next/link'
import { ItemImage } from './item-image'
import { ItemStatusBadge, TypeBadge } from './status-badge'

export function ItemCard({ item, score, compact }: { item: Item; score?: number; compact?: boolean }) {
  const s = useStore()
  const fav = (s.favorites[s.sessionUserId ?? ''] ?? []).includes(item.id)
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <div className={cn('relative overflow-hidden bg-muted', compact ? 'aspect-[16/10]' : 'aspect-[4/3]')}>
        <ItemImage
          src={item.image}
          alt={item.name}
          category={item.category}
          className="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <TypeBadge type={item.type} />
          {item.status !== 'open' && <ItemStatusBadge status={item.status} />}
        </div>
        {typeof score === 'number' && (
          <span className="absolute bottom-3 left-3 rounded-full bg-card/95 px-2.5 py-1 text-xs font-bold text-accent shadow-soft">
            {score}% match
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => toggleFavorite(item.id)}
        aria-pressed={fav}
        aria-label={fav ? `Remove ${item.name} from favorites` : `Save ${item.name} to favorites`}
        className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-card/95 text-foreground shadow-soft transition-colors hover:text-accent"
      >
        <Heart className={cn('size-4', fav && 'fill-accent text-accent')} />
      </button>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{item.category}</p>
        <h3 className="text-pretty font-bold leading-snug text-foreground">
          <Link href={`/items/${item.id}`} className="after:absolute after:inset-0 focus:outline-none">
            {item.name}
          </Link>
        </h3>
        {!compact && <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {item.location}
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="size-3.5" aria-hidden />
            {formatDate(item.date)}
          </span>
        </div>
      </div>
    </article>
  )
}
