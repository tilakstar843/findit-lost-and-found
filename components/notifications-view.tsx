'use client'

import { timeAgo } from '@/lib/format'
import { currentUser, markAllRead, markNotificationRead, useStore } from '@/lib/store'
import type { NotificationType } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Bell, CheckCircle2, ClipboardList, HelpCircle, MessageSquare, PartyPopper, Sparkles, XCircle } from 'lucide-react'
import Link from 'next/link'
import { EmptyState } from './empty-state'
import { Card, PageHeader } from './ui-kit'

const ICONS: Record<NotificationType, typeof Bell> = {
  match: Sparkles,
  claim_received: ClipboardList,
  claim_submitted: ClipboardList,
  verification_required: HelpCircle,
  claim_approved: CheckCircle2,
  claim_rejected: XCircle,
  recovered: PartyPopper,
  status: Bell,
  message: MessageSquare,
}

export function NotificationsView() {
  const s = useStore()
  const user = currentUser(s)!
  const list = s.notifications.filter((n) => n.userId === user.id)
  const unread = list.filter((n) => !n.read).length

  return (
    <>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : 'You’re all caught up.'}
        action={
          unread > 0 && (
            <button type="button" onClick={markAllRead} className="rounded-xl border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-secondary">
              Mark all read
            </button>
          )
        }
      />
      {list.length ? (
        <Card className="divide-y">
          {list.map((n) => {
            const Icon = ICONS[n.type]
            return (
              <Link
                key={n.id}
                href={n.href}
                onClick={() => markNotificationRead(n.id)}
                className={cn('flex items-start gap-4 p-4 transition-colors hover:bg-secondary/60', !n.read && 'bg-accent/5')}
              >
                <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', n.read ? 'bg-muted text-muted-foreground' : 'bg-accent text-accent-foreground')}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-semibold text-foreground">{n.title}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground">{n.body}</span>
                  <span className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
                </div>
                {!n.read && (
                  <span className="mt-2 size-2.5 shrink-0 rounded-full bg-accent">
                    <span className="sr-only">Unread</span>
                  </span>
                )}
              </Link>
            )
          })}
        </Card>
      ) : (
        <EmptyState icon={Bell} title="No notifications" description="You'll hear from us when there's a match or claim update." />
      )}
    </>
  )
}
