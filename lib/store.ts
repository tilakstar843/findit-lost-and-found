'use client'

import { useSyncExternalStore } from 'react'
import { ACTIVE_CLAIM_STATUSES, CLAIM_STATUS_LABEL, MATCH_NOTIFY_THRESHOLD, MAX_ACTIVE_CLAIMS_PER_USER } from './constants'
import { demoHash, uid } from './format'
import { findMatchesFor } from './matching'
import { createSeedState, DEMO_ACCOUNTS, STATE_VERSION } from './seed'
import type { AppNotification, AppState, Claim, ClaimStatus, Flag, Item, NotificationType, User } from './types'

const STORAGE_KEY = 'findit:state'

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string }

let state: AppState | null = null
const listeners = new Set<() => void>()

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed.version === STATE_VERSION) return parsed
    }
  } catch {}
  return createSeedState()
}

function getSnapshot(): AppState {
  if (!state) state = load()
  return state
}

function getServerSnapshot(): AppState | null {
  return null
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load()
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

let persistError: string | null = null

function setState(updater: (s: AppState) => AppState) {
  state = updater(getSnapshot())
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    persistError = null
  } catch {
    persistError = 'Browser storage is full. Try removing some images.'
  }
  listeners.forEach((l) => l())
}

export function useAppState(): AppState | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function useStore(): AppState {
  const s = useAppState()
  if (!s) throw new Error('Store accessed before hydration')
  return s
}

export function currentUser(s: AppState): User | null {
  return s.users.find((u) => u.id === s.sessionUserId && !u.suspended) ?? null
}

function me(): User | null {
  return currentUser(getSnapshot())
}

function isAdmin(u: User | null) {
  return u?.role === 'admin'
}

function notif(userId: string, type: NotificationType, title: string, body: string, href: string): AppNotification {
  return { id: uid('n'), userId, type, title, body, href, read: false, createdAt: new Date().toISOString() }
}

function notifyAllowed(s: AppState, n: AppNotification) {
  const user = s.users.find((u) => u.id === n.userId)
  if (!user) return false
  if (n.type === 'match') return user.prefs.matches
  if (n.type.startsWith('claim') || n.type === 'verification_required' || n.type === 'status') return user.prefs.claims
  return true
}

function withNotifications(s: AppState, list: AppNotification[]): AppState {
  const allowed = list.filter((n) => notifyAllowed(s, n))
  return { ...s, notifications: [...allowed, ...s.notifications] }
}

/* ---------- Permissions (shared by UI and actions) ---------- */

export function canSeePrivate(s: AppState, item: Item) {
  const u = currentUser(s)
  return !!u && (u.id === item.reporterId || u.role === 'admin')
}

export function canViewClaim(s: AppState, claim: Claim) {
  const u = currentUser(s)
  if (!u) return false
  if (u.role === 'admin' || u.id === claim.claimantId) return true
  const found = s.items.find((i) => i.id === claim.foundItemId)
  return found?.reporterId === u.id
}

export function canMessage(s: AppState, claim: Claim) {
  const u = currentUser(s)
  if (!u || !canViewClaim(s, claim)) return false
  return claim.status === 'approved' || claim.status === 'recovered' || u.role === 'admin' || u.id === claim.claimantId
}

/* ---------- Auth (demo-only, client-side) ---------- */

export function login(email: string, password: string): Result {
  const s = getSnapshot()
  const user = s.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || user.passwordHash !== demoHash(password)) return { ok: false, error: 'Incorrect email or password.' }
  if (user.suspended) return { ok: false, error: 'This account has been suspended by an admin.' }
  setState((st) => ({ ...st, sessionUserId: user.id }))
  return { ok: true }
}

export function loginDemo(role: 'user' | 'admin') {
  const acc = DEMO_ACCOUNTS[role]
  return login(acc.email, acc.password)
}

export function signup(name: string, email: string, password: string): Result {
  const s = getSnapshot()
  const cleanEmail = email.trim().toLowerCase()
  if (name.trim().length < 2) return { ok: false, error: 'Please enter your full name.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, error: 'Please enter a valid email.' }
  if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' }
  if (s.users.some((u) => u.email === cleanEmail)) return { ok: false, error: 'An account with this email already exists.' }
  const user: User = {
    id: uid('u'),
    name: name.trim().slice(0, 60),
    email: cleanEmail,
    passwordHash: demoHash(password),
    role: 'user',
    createdAt: new Date().toISOString(),
    prefs: { matches: true, claims: true, email: false },
  }
  setState((st) =>
    withNotifications({ ...st, users: [...st.users, user], sessionUserId: user.id }, [
      notif(user.id, 'status', 'Welcome to FindIt', 'Report a lost or found item to get started.', '/'),
    ]),
  )
  return { ok: true }
}

export function logout() {
  setState((s) => ({ ...s, sessionUserId: null }))
}

export function updateProfile(patch: Partial<Pick<User, 'name' | 'avatar' | 'prefs'>>): Result {
  const u = me()
  if (!u) return { ok: false, error: 'Please sign in.' }
  if (patch.name !== undefined && patch.name.trim().length < 2) return { ok: false, error: 'Name is too short.' }
  setState((s) => ({
    ...s,
    users: s.users.map((x) =>
      x.id === u.id
        ? { ...x, ...(patch.name !== undefined && { name: patch.name.trim().slice(0, 60) }), ...(patch.avatar !== undefined && { avatar: patch.avatar }), ...(patch.prefs && { prefs: patch.prefs }) }
        : x,
    ),
  }))
  return { ok: true }
}

/* ---------- Items ---------- */

export type ItemInput = Pick<
  Item,
  'type' | 'name' | 'category' | 'description' | 'image' | 'location' | 'exactLocation' | 'date' | 'time' | 'brand' | 'privateDetails' | 'contact'
>

const LIMITS: Partial<Record<keyof ItemInput, number>> = {
  name: 80,
  description: 600,
  location: 120,
  exactLocation: 160,
  brand: 60,
  privateDetails: 400,
  contact: 120,
}

export function createItem(input: ItemInput): Result<{ item: Item; matchCount: number }> {
  const u = me()
  if (!u) return { ok: false, error: 'Please sign in to report an item.' }
  const clean = { ...input } as ItemInput
  for (const [k, max] of Object.entries(LIMITS)) {
    const key = k as keyof ItemInput
    const v = clean[key]
    if (typeof v === 'string') (clean as Record<string, unknown>)[key] = v.trim().slice(0, max)
  }
  if (clean.name.length < 3) return { ok: false, error: 'Item name must be at least 3 characters.' }
  if (clean.description.length < 10) return { ok: false, error: 'Please add a more detailed description.' }
  if (clean.location.length < 3) return { ok: false, error: 'Please add a location.' }
  if (!clean.date || new Date(clean.date) > new Date()) return { ok: false, error: 'Please choose a valid date (not in the future).' }
  if (!clean.contact) return { ok: false, error: 'A contact method is required.' }

  const item: Item = { ...clean, id: uid('i'), reporterId: u.id, status: 'open', createdAt: new Date().toISOString() }
  const s = getSnapshot()
  const matches = findMatchesFor(item, s.items, MATCH_NOTIFY_THRESHOLD)
  const notes: AppNotification[] = []
  for (const m of matches.slice(0, 5)) {
    const otherId = item.type === 'lost' ? m.foundId : m.lostId
    const other = s.items.find((i) => i.id === otherId)!
    if (item.type === 'found') {
      notes.push(notif(other.reporterId, 'match', 'Potential match found', `A found "${item.name}" may match your lost "${other.name}" (${m.score}%).`, `/items/${other.id}`))
    } else {
      notes.push(notif(u.id, 'match', 'Potential match found', `"${other.name}" may match your lost "${item.name}" (${m.score}%).`, `/items/${item.id}`))
    }
  }
  setState((st) => withNotifications({ ...st, items: [item, ...st.items] }, notes))
  return { ok: true, data: { item, matchCount: matches.length } }
}

export function removeItem(itemId: string): Result {
  const u = me()
  const item = getSnapshot().items.find((i) => i.id === itemId)
  if (!u || !item) return { ok: false, error: 'Item not found.' }
  if (!isAdmin(u) && item.reporterId !== u.id) return { ok: false, error: 'You can only remove your own reports.' }
  setState((s) => ({
    ...s,
    items: s.items.map((i) => (i.id === itemId ? { ...i, status: 'removed' } : i)),
    flags: s.flags.map((f) => (f.itemId === itemId ? { ...f, resolved: true } : f)),
  }))
  return { ok: true }
}

export function restoreItem(itemId: string): Result {
  if (!isAdmin(me())) return { ok: false, error: 'Admins only.' }
  setState((s) => ({ ...s, items: s.items.map((i) => (i.id === itemId ? { ...i, status: 'open' } : i)) }))
  return { ok: true }
}

export function flagItem(itemId: string, reason: Flag['reason'], note?: string, duplicateOfId?: string): Result {
  const u = me()
  if (!u) return { ok: false, error: 'Please sign in.' }
  const s = getSnapshot()
  if (s.flags.some((f) => f.itemId === itemId && f.reporterId === u.id && !f.resolved))
    return { ok: false, error: 'You have already reported this item.' }
  const flag: Flag = { id: uid('f'), itemId, reporterId: u.id, reason, duplicateOfId, note: note?.trim().slice(0, 300), createdAt: new Date().toISOString(), resolved: false }
  const admins = s.users.filter((x) => x.role === 'admin')
  setState((st) =>
    withNotifications(
      { ...st, flags: [flag, ...st.flags] },
      admins.map((a) => notif(a.id, 'status', 'Report flagged', `An item was flagged as ${reason}.`, '/admin?tab=flags')),
    ),
  )
  return { ok: true }
}

export function dismissFlag(flagId: string): Result {
  if (!isAdmin(me())) return { ok: false, error: 'Admins only.' }
  setState((s) => ({ ...s, flags: s.flags.map((f) => (f.id === flagId ? { ...f, resolved: true } : f)) }))
  return { ok: true }
}

export function toggleFavorite(itemId: string) {
  const u = me()
  if (!u) return
  setState((s) => {
    const list = s.favorites[u.id] ?? []
    const next = list.includes(itemId) ? list.filter((x) => x !== itemId) : [itemId, ...list]
    return { ...s, favorites: { ...s.favorites, [u.id]: next } }
  })
}

export function recordView(itemId: string) {
  const u = me()
  if (!u) return
  const list = getSnapshot().recentlyViewed[u.id] ?? []
  if (list[0] === itemId) return
  setState((s) => ({
    ...s,
    recentlyViewed: { ...s.recentlyViewed, [u.id]: [itemId, ...list.filter((x) => x !== itemId)].slice(0, 8) },
  }))
}

/* ---------- Claims ---------- */

export function submitClaim(input: { foundItemId: string; lostItemId?: string; questions: string[]; answers: string[]; message: string }): Result<{ claim: Claim }> {
  const u = me()
  if (!u) return { ok: false, error: 'Please sign in to claim an item.' }
  const s = getSnapshot()
  const found = s.items.find((i) => i.id === input.foundItemId && i.type === 'found')
  if (!found || found.status !== 'open') return { ok: false, error: 'This item is no longer available to claim.' }
  if (found.reporterId === u.id) return { ok: false, error: 'You cannot claim an item you reported as found.' }
  if (input.lostItemId) {
    const lost = s.items.find((i) => i.id === input.lostItemId)
    if (!lost || lost.reporterId !== u.id) return { ok: false, error: 'Linked lost report is invalid.' }
  }
  const mine = s.claims.filter((c) => c.claimantId === u.id && ACTIVE_CLAIM_STATUSES.includes(c.status))
  if (mine.some((c) => c.foundItemId === found.id)) return { ok: false, error: 'You already have an active claim on this item.' }
  if (mine.length >= MAX_ACTIVE_CLAIMS_PER_USER)
    return { ok: false, error: `You can have at most ${MAX_ACTIVE_CLAIMS_PER_USER} active claims at once.` }
  const answers = input.answers.map((a) => a.trim().slice(0, 300))
  if (answers.filter(Boolean).length < Math.min(3, input.questions.length))
    return { ok: false, error: 'Please answer at least 3 verification questions.' }

  const now = new Date().toISOString()
  const claim: Claim = {
    id: uid('c'),
    foundItemId: found.id,
    lostItemId: input.lostItemId,
    claimantId: u.id,
    questions: input.questions.slice(0, 6).map((q) => q.slice(0, 200)),
    answers,
    message: input.message.trim().slice(0, 500),
    status: 'pending',
    history: [{ status: 'pending', at: now, byId: u.id }],
    messages: [],
    createdAt: now,
  }
  const admins = s.users.filter((x) => x.role === 'admin')
  setState((st) =>
    withNotifications({ ...st, claims: [claim, ...st.claims] }, [
      notif(u.id, 'claim_submitted', 'Claim submitted', `Your claim for "${found.name}" is pending review.`, `/claims/${claim.id}`),
      notif(found.reporterId, 'claim_received', 'New claim received', `Someone claimed the "${found.name}" you found.`, `/claims/${claim.id}`),
      ...admins.map((a) => notif(a.id, 'claim_received', 'New claim received', `${u.name} claimed "${found.name}".`, `/claims/${claim.id}`)),
    ]),
  )
  return { ok: true, data: { claim } }
}

const ADMIN_TRANSITIONS: Record<ClaimStatus, ClaimStatus[]> = {
  pending: ['under_review', 'verification_required', 'approved', 'rejected'],
  under_review: ['verification_required', 'approved', 'rejected'],
  verification_required: ['under_review', 'approved', 'rejected'],
  approved: ['recovered', 'rejected'],
  rejected: ['under_review'],
  recovered: [],
}

export function allowedTransitions(s: AppState, claim: Claim): ClaimStatus[] {
  const u = currentUser(s)
  if (!u) return []
  if (u.role === 'admin') return ADMIN_TRANSITIONS[claim.status]
  if (u.id === claim.claimantId && claim.status === 'approved') return ['recovered']
  return []
}

export function updateClaimStatus(claimId: string, status: ClaimStatus, note?: string, extraQuestions: string[] = []): Result {
  const u = me()
  const s = getSnapshot()
  const claim = s.claims.find((c) => c.id === claimId)
  if (!u || !claim) return { ok: false, error: 'Claim not found.' }
  if (!allowedTransitions(s, claim).includes(status)) return { ok: false, error: 'You are not allowed to make this change.' }
  const found = s.items.find((i) => i.id === claim.foundItemId)!
  if (status === 'approved' && s.claims.some((c) => c.id !== claim.id && c.foundItemId === found.id && (c.status === 'approved' || c.status === 'recovered')))
    return { ok: false, error: 'Another claim on this item is already approved.' }

  const now = new Date().toISOString()
  const event = { status, at: now, byId: u.id, note: note?.trim().slice(0, 300) || undefined }
  const questions = status === 'verification_required' ? [...claim.questions, ...extraQuestions.map((q) => q.trim().slice(0, 200)).filter(Boolean)] : claim.questions

  const itemStatus: Record<string, Item['status']> = {}
  if (status === 'approved') itemStatus[found.id] = 'claimed'
  if (status === 'rejected' && found.status === 'claimed') itemStatus[found.id] = 'open'
  if (status === 'recovered') {
    itemStatus[found.id] = 'recovered'
    if (claim.lostItemId) itemStatus[claim.lostItemId] = 'recovered'
  }

  const label = CLAIM_STATUS_LABEL[status]
  const typeMap: Partial<Record<ClaimStatus, NotificationType>> = {
    approved: 'claim_approved',
    rejected: 'claim_rejected',
    verification_required: 'verification_required',
    recovered: 'recovered',
  }
  const type = typeMap[status] ?? 'status'
  const titles: Partial<Record<ClaimStatus, string>> = {
    approved: 'Claim approved',
    rejected: 'Claim rejected',
    verification_required: 'Additional verification required',
    recovered: 'Item successfully recovered',
  }
  const title = titles[status] ?? `Claim ${label.toLowerCase()}`
  const recipients = [...new Set([claim.claimantId, found.reporterId])].filter((id) => id !== u.id)

  setState((st) =>
    withNotifications(
      {
        ...st,
        claims: st.claims.map((c) => (c.id === claimId ? { ...c, status, questions, history: [...c.history, event] } : c)),
        items: st.items.map((i) => (itemStatus[i.id] ? { ...i, status: itemStatus[i.id] } : i)),
      },
      recipients.map((r) => notif(r, type, title, `"${found.name}" — status is now ${label}.`, `/claims/${claimId}`)),
    ),
  )
  return { ok: true }
}

export function answerVerification(claimId: string, answers: string[]): Result {
  const u = me()
  const s = getSnapshot()
  const claim = s.claims.find((c) => c.id === claimId)
  if (!u || !claim || claim.claimantId !== u.id) return { ok: false, error: 'Not allowed.' }
  if (claim.status !== 'verification_required') return { ok: false, error: 'No verification is pending.' }
  const cleaned = answers.map((a) => a.trim().slice(0, 300))
  if (cleaned.slice(claim.answers.length).some((a) => !a)) return { ok: false, error: 'Please answer all new questions.' }
  const admins = s.users.filter((x) => x.role === 'admin')
  setState((st) =>
    withNotifications(
      {
        ...st,
        claims: st.claims.map((c) =>
          c.id === claimId
            ? { ...c, answers: cleaned, status: 'under_review', history: [...c.history, { status: 'under_review', at: new Date().toISOString(), byId: u.id, note: 'Additional answers submitted.' }] }
            : c,
        ),
      },
      admins.map((a) => notif(a.id, 'status', 'Verification answers submitted', `${u.name} answered the additional questions.`, `/claims/${claimId}`)),
    ),
  )
  return { ok: true }
}

export function sendMessage(claimId: string, text: string): Result {
  const u = me()
  const s = getSnapshot()
  const claim = s.claims.find((c) => c.id === claimId)
  if (!u || !claim || !canMessage(s, claim)) return { ok: false, error: 'You cannot message on this claim.' }
  const clean = text.trim().slice(0, 500)
  if (!clean) return { ok: false, error: 'Message is empty.' }
  const found = s.items.find((i) => i.id === claim.foundItemId)!
  const participants = new Set([claim.claimantId, ...(claim.status === 'approved' || claim.status === 'recovered' ? [found.reporterId] : [])])
  participants.delete(u.id)
  setState((st) =>
    withNotifications(
      { ...st, claims: st.claims.map((c) => (c.id === claimId ? { ...c, messages: [...c.messages, { id: uid('m'), authorId: u.id, text: clean, at: new Date().toISOString() }] } : c)) },
      [...participants].map((p) => notif(p, 'message', 'New message', `${u.name}: ${clean.slice(0, 60)}`, `/claims/${claimId}`)),
    ),
  )
  return { ok: true }
}

/* ---------- Notifications ---------- */

export function markNotificationRead(id: string) {
  const u = me()
  setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id && n.userId === u?.id ? { ...n, read: true } : n)) }))
}

export function markAllRead() {
  const u = me()
  setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.userId === u?.id ? { ...n, read: true } : n)) }))
}

/* ---------- Admin: users ---------- */

export function setUserRole(userId: string, role: User['role']): Result {
  const u = me()
  if (!isAdmin(u)) return { ok: false, error: 'Admins only.' }
  if (u!.id === userId) return { ok: false, error: 'You cannot change your own role.' }
  setState((s) => ({ ...s, users: s.users.map((x) => (x.id === userId ? { ...x, role } : x)) }))
  return { ok: true }
}

export function toggleSuspend(userId: string): Result {
  const u = me()
  if (!isAdmin(u)) return { ok: false, error: 'Admins only.' }
  if (u!.id === userId) return { ok: false, error: 'You cannot suspend yourself.' }
  setState((s) => ({ ...s, users: s.users.map((x) => (x.id === userId ? { ...x, suspended: !x.suspended } : x)) }))
  return { ok: true }
}

export function resetDemo() {
  const session = getSnapshot().sessionUserId
  setState(() => ({ ...createSeedState(), sessionUserId: session }))
}

export function getPersistError() {
  return persistError
}
