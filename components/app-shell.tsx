'use client'

import { timeAgo } from '@/lib/format'
import { currentUser, logout, markAllRead, markNotificationRead, useAppState } from '@/lib/store'
import type { AppState } from '@/lib/types'
import { cn } from '@/lib/utils'
import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Moon,
  PackageSearch,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AiModeBadge } from './ai-mode-badge'

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/report/lost', label: 'Report Lost', icon: PlusCircle },
  { href: '/report/found', label: 'Report Found', icon: PackageSearch },
  { href: '/search', label: 'Search', icon: Search },
  { href: '/matches', label: 'Matches', icon: Sparkles },
  { href: '/claims', label: 'My Claims', icon: ClipboardList },
  { href: '/profile', label: 'Profile', icon: UserRound },
]

function isActive(path: string, href: string) {
  return href === '/' ? path === '/' : path.startsWith(href)
}

export function Logo({ inverted }: { inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <Search className="size-4.5" strokeWidth={2.75} aria-hidden />
      </span>
      <span className={cn('font-heading text-lg font-extrabold tracking-tight', inverted ? 'text-sidebar-foreground' : 'text-foreground')}>
        Find<span className="text-highlight">It</span>
      </span>
    </span>
  )
}

function useTheme() {
  const [dark, setDark] = useState(false)
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), [])
  const toggle = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('findit:theme', next ? 'dark' : 'light')
    } catch {}
  }
  return { dark, toggle }
}

function SidebarNav({ s, onNavigate }: { s: AppState; onNavigate?: () => void }) {
  const path = usePathname()
  const user = currentUser(s)!
  const items = user.role === 'admin' ? [...NAV, { href: '/admin', label: 'Admin Panel', icon: ShieldCheck }] : NAV
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(path, href)
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              active ? 'bg-sidebar-foreground/12 text-sidebar-foreground' : 'text-sidebar-foreground/70 hover:bg-sidebar-foreground/6 hover:text-sidebar-foreground',
            )}
          >
            <Icon className={cn('size-4.5', active && 'text-highlight')} aria-hidden />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

function UserBlock({ s }: { s: AppState }) {
  const router = useRouter()
  const user = currentUser(s)!
  return (
    <div className="flex items-center gap-3 rounded-xl bg-sidebar-foreground/6 p-3">
      <Avatar name={user.name} src={user.avatar} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-sidebar-foreground">{user.name}</span>
        <span className="text-xs capitalize text-sidebar-foreground/60">{user.role === 'admin' ? 'Administrator' : 'Member'}</span>
      </div>
      <button
        type="button"
        onClick={() => {
          logout()
          router.push('/login')
        }}
        className="flex size-8 items-center justify-center rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground"
        aria-label="Log out"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  )
}

export function Avatar({ name, src, size = 'md' }: { name: string; src?: string; size?: 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'size-20 text-2xl' : 'size-9 text-sm'
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn('shrink-0 rounded-full object-cover', cls)} />
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center rounded-full bg-highlight font-bold text-highlight-foreground', cls)}>
      {initials}
    </span>
  )
}

function NotificationBell({ s }: { s: AppState }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const mine = s.notifications.filter((n) => n.userId === s.sessionUserId)
  const unread = mine.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        className="relative flex size-10 items-center justify-center rounded-xl border bg-card text-foreground transition-colors hover:bg-secondary"
      >
        <Bell className="size-4.5" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-foreground">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 flex w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-lift animate-rise">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <span className="font-heading font-bold">Notifications</span>
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="text-xs font-semibold text-accent hover:underline">
                Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {mine.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">{"You're all caught up."}</li>}
            {mine.slice(0, 8).map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id)
                    setOpen(false)
                    router.push(n.href)
                  }}
                  className={cn('flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary', !n.read && 'bg-accent/5')}
                >
                  <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} aria-hidden />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-foreground">
                      {n.title}
                      {!n.read && <span className="sr-only"> (unread)</span>}
                    </span>
                    <span className="text-xs leading-relaxed text-muted-foreground">{n.body}</span>
                    <span className="text-[11px] text-muted-foreground/80">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link href="/notifications" onClick={() => setOpen(false)} className="border-t px-4 py-3 text-center text-sm font-semibold text-accent hover:bg-secondary">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  )
}

export function FullPageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background" role="status">
      <Loader2 className="size-7 animate-spin text-accent" aria-hidden />
      <span className="sr-only">Loading FindIt…</span>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const s = useAppState()
  const router = useRouter()
  const path = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { dark, toggle } = useTheme()
  const user = s ? currentUser(s) : null

  useEffect(() => {
    if (s && !user) router.replace(`/login?next=${encodeURIComponent(path)}`)
  }, [s, user, router, path])

  if (!s || !user) return <FullPageLoader />

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 bg-sidebar p-4 lg:flex">
        <Link href="/" className="px-2 pt-2">
          <Logo inverted />
        </Link>
        <SidebarNav s={s} />
        <div className="mt-auto flex flex-col gap-3">
          <Link
            href="/report/lost"
            className="flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
          >
            <PlusCircle className="size-4" aria-hidden />
            New Report
          </Link>
          <UserBlock s={s} />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-foreground/40" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
          <div className="relative flex h-full w-72 flex-col gap-6 bg-sidebar p-4 animate-rise">
            <div className="flex items-center justify-between px-2 pt-2">
              <Logo inverted />
              <button type="button" onClick={() => setMobileOpen(false)} className="text-sidebar-foreground" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <SidebarNav s={s} onNavigate={() => setMobileOpen(false)} />
            <div className="mt-auto">
              <UserBlock s={s} />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur md:px-8">
          <button type="button" onClick={() => setMobileOpen(true)} className="flex size-10 items-center justify-center rounded-xl border bg-card lg:hidden" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <Link href="/" className="lg:hidden">
            <Logo />
          </Link>
          <form
            role="search"
            className="hidden max-w-md flex-1 md:flex"
            onSubmit={(e) => {
              e.preventDefault()
              const q = new FormData(e.currentTarget).get('q')
              router.push(`/search?q=${encodeURIComponent(String(q ?? ''))}`)
            }}
          >
            <label htmlFor="global-search" className="sr-only">
              Search items
            </label>
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                id="global-search"
                name="q"
                placeholder="Search lost & found items…"
                className="w-full rounded-xl border bg-card py-2.5 pl-9 pr-3 text-sm placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-3 focus:ring-ring/20"
              />
            </div>
          </form>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden sm:inline-flex">
              <AiModeBadge />
            </span>
            <button
              type="button"
              onClick={toggle}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex size-10 items-center justify-center rounded-xl border bg-card text-foreground transition-colors hover:bg-secondary"
            >
              {dark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
            </button>
            <NotificationBell s={s} />
          </div>
        </header>
        <div className="border-b border-warning/30 bg-warning/12 px-4 py-1.5 text-center text-xs text-foreground md:px-8">
          Demo mode — data and sign-in are stored only in this browser and are not secure production authentication.
        </div>
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-6 pb-24 md:px-8 md:py-8 lg:pb-8">{children}</main>

        <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card/95 backdrop-blur lg:hidden">
          {[NAV[0], NAV[3], NAV[1], NAV[4], NAV[5]].map(({ href, label, icon: Icon }) => {
            const active = isActive(path, href)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', active ? 'text-accent' : 'text-muted-foreground')}
              >
                <Icon className="size-5" aria-hidden />
                {label.replace('Report ', '').replace('My ', '')}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
