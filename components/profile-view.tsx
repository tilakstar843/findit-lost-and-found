'use client'

import { fileToResizedDataUrl, validateImage } from '@/lib/image'
import { currentUser, logout, resetDemo, updateProfile, useStore } from '@/lib/store'
import type { NotificationPrefs } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Camera, Heart, History, LogOut, RotateCcw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { Avatar } from './app-shell'
import { EmptyState } from './empty-state'
import { ItemCard } from './item-card'
import { Card, Field, Input, PageHeader } from './ui-kit'

const TABS = ['My reports', 'Saved', 'Recently viewed', 'Settings'] as const

const PREF_LABEL: Record<keyof NotificationPrefs, { title: string; desc: string }> = {
  matches: { title: 'Match alerts', desc: 'When a new report looks similar to one of yours.' },
  claims: { title: 'Claim updates', desc: 'Status changes, verification requests and messages.' },
  email: { title: 'Email digest', desc: 'A daily summary by email (demo only — no emails are sent).' },
}

export function ProfileView() {
  const s = useStore()
  const user = currentUser(s)!
  const router = useRouter()
  const [tab, setTab] = useState<(typeof TABS)[number]>('My reports')
  const mine = s.items.filter((i) => i.reporterId === user.id && i.status !== 'removed')
  const favs = (s.favorites[user.id] ?? []).map((id) => s.items.find((i) => i.id === id)).filter((i) => i && i.status !== 'removed')
  const recent = (s.recentlyViewed[user.id] ?? []).map((id) => s.items.find((i) => i.id === id)).filter((i) => i && i.status !== 'removed')
  const recovered = s.items.filter((i) => i.status === 'recovered' && i.reporterId === user.id).length

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    const err = validateImage(f)
    if (err) return toast.error(err)
    const url = await fileToResizedDataUrl(f, 256)
    const r = updateProfile({ avatar: url })
    r.ok ? toast.success('Photo updated') : toast.error(r.error)
  }

  function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const r = updateProfile({ name: String(new FormData(e.currentTarget).get('name') ?? '') })
    r.ok ? toast.success('Profile saved') : toast.error(r.error)
  }

  const grid = (list: typeof mine, empty: React.ReactNode) =>
    list.length ? (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((i) => (
          <ItemCard key={i!.id} item={i!} />
        ))}
      </div>
    ) : (
      empty
    )

  return (
    <>
      <PageHeader title="Profile" />
      <Card className="flex flex-col items-start gap-5 p-5 sm:flex-row sm:items-center">
        <label className="group relative cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-ring">
          <Avatar name={user.name} src={user.avatar} size="lg" />
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-foreground/50 text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <Camera className="size-5" aria-hidden />
          </span>
          <input type="file" accept="image/*" onChange={onAvatar} className="sr-only" aria-label="Change profile photo" />
        </label>
        <div className="flex flex-1 flex-col gap-1">
          <h2 className="text-xl font-bold text-foreground">{user.name}</h2>
          <p className="text-sm text-muted-foreground">
            {user.email} · {user.role === 'admin' ? 'Administrator' : 'Member'}
          </p>
        </div>
        <dl className="flex gap-6">
          {[
            { label: 'Reports', value: mine.length },
            { label: 'Claims', value: s.claims.filter((c) => c.claimantId === user.id).length },
            { label: 'Recovered', value: recovered },
          ].map((x) => (
            <div key={x.label} className="flex flex-col">
              <dd className="font-heading text-2xl font-extrabold tabular-nums text-foreground">{x.value}</dd>
              <dt className="text-xs text-muted-foreground">{x.label}</dt>
            </div>
          ))}
        </dl>
      </Card>

      <div className="flex gap-1 overflow-x-auto rounded-xl border bg-muted p-1" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn('shrink-0 rounded-lg px-4 py-1.5 text-sm font-semibold', tab === t ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground')}
          >
            {t}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === 'My reports' && grid(mine, <EmptyState icon={History} title="No reports yet" description="Your lost and found reports will appear here." />)}
        {tab === 'Saved' && grid(favs as typeof mine, <EmptyState icon={Heart} title="Nothing saved" description="Tap Save on any item to keep an eye on it." />)}
        {tab === 'Recently viewed' && grid(recent as typeof mine, <EmptyState icon={History} title="No history yet" description="Items you open will show up here." />)}
        {tab === 'Settings' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <form onSubmit={onSave} className="flex flex-col gap-4">
                <h3 className="font-bold text-foreground">Account</h3>
                <Field label="Full name" htmlFor="name">
                  <Input id="name" name="name" defaultValue={user.name} maxLength={60} />
                </Field>
                <Field label="Email" htmlFor="email">
                  <Input id="email" value={user.email} disabled />
                </Field>
                <button type="submit" className="self-start rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  Save changes
                </button>
              </form>
            </Card>
            <Card className="flex flex-col gap-4 p-5">
              <h3 className="font-bold text-foreground">Notifications</h3>
              {(Object.keys(PREF_LABEL) as (keyof NotificationPrefs)[]).map((k) => (
                <label key={k} className="flex cursor-pointer items-start justify-between gap-4">
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold text-foreground">{PREF_LABEL[k].title}</span>
                    <span className="text-xs leading-relaxed text-muted-foreground">{PREF_LABEL[k].desc}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={user.prefs[k]}
                    onChange={(e) => updateProfile({ prefs: { ...user.prefs, [k]: e.target.checked } })}
                    className="mt-1 size-5 accent-accent"
                  />
                </label>
              ))}
            </Card>
            <Card className="flex flex-wrap gap-3 p-5 lg:col-span-2">
              <button
                type="button"
                onClick={() => {
                  logout()
                  router.replace('/login')
                }}
                className="flex items-center gap-2 rounded-xl border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-secondary"
              >
                <LogOut className="size-4" aria-hidden />
                Sign out
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemo()
                  toast.success('Demo data reset')
                }}
                className="flex items-center gap-2 rounded-xl border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-secondary"
              >
                <RotateCcw className="size-4" aria-hidden />
                Reset demo data
              </button>
            </Card>
          </div>
        )}
      </div>
    </>
  )
}
