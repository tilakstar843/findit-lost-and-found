'use client'

import { DEMO_ACCOUNTS } from '@/lib/seed'
import { currentUser, login, loginDemo, signup, useAppState } from '@/lib/store'
import { ArrowRight, Info, ShieldCheck, UserRound } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Logo } from './app-shell'
import { Field, Input } from './ui-kit'

function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const s = useAppState()
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNext(params.get('next'))
  const [error, setError] = useState<string>()
  const signedIn = s ? !!currentUser(s) : false

  useEffect(() => {
    if (signedIn) router.replace(next)
  }, [signedIn, router, next])

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const email = String(fd.get('email') ?? '')
    const password = String(fd.get('password') ?? '')
    const res = mode === 'login' ? login(email, password) : signup(String(fd.get('name') ?? ''), email, password)
    if (!res.ok) setError(res.error)
  }

  function demo(role: 'user' | 'admin') {
    const res = loginDemo(role)
    if (!res.ok) setError(res.error)
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 lg:flex">
        <Logo inverted />
        <div className="relative z-10 flex flex-col gap-5">
          <h1 className="max-w-md text-balance text-4xl font-extrabold leading-tight text-sidebar-foreground">
            Lost something? Found something? Let&apos;s get it home.
          </h1>
          <p className="max-w-md text-pretty leading-relaxed text-sidebar-foreground/75">
            FindIt compares every lost and found report, surfaces likely matches, and guides owners through private verification and a safe handover.
          </p>
          <div className="grid max-w-md grid-cols-2 gap-3">
            {['/items/samsung-phone-lost.jpg', '/items/brown-wallet.jpg'].map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover opacity-90" />
            ))}
          </div>
        </div>
        <p className="text-xs text-sidebar-foreground/60">Ownership is always confirmed by a person — never by a match score alone.</p>
      </div>

      <div className="flex items-center justify-center px-5 py-10">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2 className="text-2xl font-extrabold text-foreground">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {mode === 'login' ? 'Sign in to report items and track your claims.' : 'It takes less than a minute.'}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-warning/40 bg-warning/10 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Info className="size-4" aria-hidden />
              Demo login
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Demo accounts live only in this browser. This is not secure production authentication.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" onClick={() => demo('user')} className="flex items-center justify-center gap-1.5 rounded-xl border bg-card px-3 py-2 text-sm font-semibold text-foreground hover:bg-secondary">
                <UserRound className="size-4" aria-hidden />
                Demo User
              </button>
              <button type="button" onClick={() => demo('admin')} className="flex items-center justify-center gap-1.5 rounded-xl border bg-card px-3 py-2 text-sm font-semibold text-foreground hover:bg-secondary">
                <ShieldCheck className="size-4" aria-hidden />
                Demo Admin
              </button>
            </div>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {mode === 'signup' && (
              <Field label="Full name" htmlFor="name">
                <Input id="name" name="name" autoComplete="name" required maxLength={60} />
              </Field>
            )}
            <Field label="Email" htmlFor="email">
              <Input id="email" name="email" type="email" autoComplete="email" required placeholder={mode === 'login' ? DEMO_ACCOUNTS.user.email : 'you@example.com'} />
            </Field>
            <Field label="Password" htmlFor="password" hint={mode === 'signup' ? 'At least 6 characters.' : undefined}>
              <Input id="password" name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} />
            </Field>
            {error && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground hover:bg-primary/90">
              {mode === 'login' ? 'Sign in' : 'Create account'}
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <Link href={mode === 'login' ? `/signup?next=${encodeURIComponent(next)}` : `/login?next=${encodeURIComponent(next)}`} className="font-semibold text-accent hover:underline">
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
