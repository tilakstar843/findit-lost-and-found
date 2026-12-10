'use client'

import { CATEGORIES } from '@/lib/constants'
import { todayISO } from '@/lib/format'
import { fileToResizedDataUrl, validateImage } from '@/lib/image'
import { findMatchesFor } from '@/lib/matching'
import { createItem, currentUser, getPersistError, useStore } from '@/lib/store'
import type { Category, Item, ItemType, MatchResult } from '@/lib/types'
import { ImagePlus, Loader2, Lock, Send, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { MatchCard } from './match-card'
import { Card, Field, Input, Select, Textarea } from './ui-kit'

type Errors = Partial<Record<string, string>>

export function ReportForm({ type }: { type: ItemType }) {
  const s = useStore()
  const user = currentUser(s)
  const lost = type === 'lost'
  const fileRef = useRef<HTMLInputElement>(null)
  const [image, setImage] = useState<string>()
  const [imageBusy, setImageBusy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ item: Item; matches: MatchResult[] } | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const err = validateImage(file)
    if (err) {
      setErrors((x) => ({ ...x, image: err }))
      e.target.value = ''
      return
    }
    setImageBusy(true)
    try {
      setImage(await fileToResizedDataUrl(file))
      setErrors((x) => ({ ...x, image: undefined }))
    } catch (er) {
      setErrors((x) => ({ ...x, image: (er as Error).message }))
    } finally {
      setImageBusy(false)
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const get = (k: string) => String(fd.get(k) ?? '').trim()
    const next: Errors = {}
    if (get('name').length < 3) next.name = 'Enter at least 3 characters.'
    if (!get('category')) next.category = 'Choose a category.'
    if (get('description').length < 10) next.description = 'Add at least 10 characters so matches are accurate.'
    if (get('location').length < 3) next.location = 'Enter a general location.'
    if (!get('date')) next.date = 'Choose a date.'
    else if (get('date') > todayISO()) next.date = 'Date cannot be in the future.'
    if (get('privateDetails').length < 5) next.privateDetails = 'Add at least one identifying feature.'
    if (get('contact').length < 5) next.contact = 'Enter a contact method.'
    setErrors(next)
    if (Object.keys(next).length) {
      toast.error('Please fix the highlighted fields.')
      return
    }
    setSubmitting(true)
    const res = createItem({
      type,
      name: get('name'),
      category: get('category') as Category,
      description: get('description'),
      image,
      location: get('location'),
      exactLocation: get('exactLocation') || undefined,
      date: get('date'),
      time: get('time') || undefined,
      brand: get('brand') || undefined,
      privateDetails: get('privateDetails'),
      contact: get('contact'),
    })
    setSubmitting(false)
    if (!res.ok) {
      toast.error(res.error)
      return
    }
    const persistErr = getPersistError()
    if (persistErr) toast.warning(persistErr)
    const item = res.data!.item
    toast.success(`${lost ? 'Lost' : 'Found'} report submitted`, {
      description: res.data!.matchCount ? `${res.data!.matchCount} potential match(es) found.` : 'We will notify you when a match appears.',
    })
    setResult({ item, matches: findMatchesFor(item, [...s.items], 50) })
    formRef.current?.reset()
    setImage(undefined)
  }

  if (result) {
    return (
      <div className="flex flex-col gap-6 animate-rise">
        <Card className="flex flex-col gap-3 border-success/30 p-6">
          <h2 className="text-xl font-bold text-foreground">Report submitted successfully</h2>
          <p className="leading-relaxed text-muted-foreground">
            “{result.item.name}” is saved. {lost ? 'We searched existing found reports' : 'We searched existing lost reports and notified likely owners'}
            {result.matches.length ? ` and found ${result.matches.length} potential match${result.matches.length > 1 ? 'es' : ''}.` : ' — no strong matches yet.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/items/${result.item.id}`} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              View my report
            </Link>
            <button type="button" onClick={() => setResult(null)} className="rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary">
              Report another item
            </button>
          </div>
        </Card>
        {result.matches.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {result.matches.slice(0, 6).map((m) => (
              <MatchCard key={m.lostId + m.foundId} match={m} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="flex flex-col gap-5 p-5 md:p-6">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Item name" htmlFor="name" required error={errors.name}>
            <Input id="name" name="name" maxLength={80} placeholder={lost ? 'e.g. Black Samsung Smartphone' : 'e.g. Samsung Black Mobile Phone'} aria-invalid={!!errors.name} />
          </Field>
          <Field label="Category" htmlFor="category" required error={errors.category}>
            <Select id="category" name="category" defaultValue="" aria-invalid={!!errors.category}>
              <option value="" disabled>
                Select a category
              </option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Description" htmlFor="description" required error={errors.description} hint="Shown publicly. Describe what it looks like — keep secret details for the private field below.">
          <Textarea id="description" name="description" maxLength={600} placeholder="Color, size, condition, where it was…" aria-invalid={!!errors.description} />
        </Field>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label={lost ? 'Last seen location' : 'Found location'} htmlFor="location" required error={errors.location} hint="General area — shown publicly.">
            <Input id="location" name="location" maxLength={120} placeholder="e.g. Central College Library" aria-invalid={!!errors.location} />
          </Field>
          <Field label="Exact spot (private)" htmlFor="exactLocation" hint="Only visible to you and admins.">
            <Input id="exactLocation" name="exactLocation" maxLength={160} placeholder="e.g. 2nd floor, table near window" />
          </Field>
          <Field label={lost ? 'Date lost' : 'Date found'} htmlFor="date" required error={errors.date}>
            <Input id="date" name="date" type="date" max={todayISO()} defaultValue={todayISO()} aria-invalid={!!errors.date} />
          </Field>
          <Field label="Approximate time" htmlFor="time">
            <Input id="time" name="time" type="time" />
          </Field>
          <Field label="Brand or model" htmlFor="brand" hint="Optional">
            <Input id="brand" name="brand" maxLength={60} placeholder="e.g. Samsung Galaxy S24" />
          </Field>
          <Field
            label={lost ? 'Contact information' : 'Safe contact method'}
            htmlFor="contact"
            required
            error={errors.contact}
            hint="Never shown publicly — people reach you through in-app messages."
          >
            <Input id="contact" name="contact" maxLength={120} defaultValue={user?.email} aria-invalid={!!errors.contact} />
          </Field>
        </div>
        <div className="flex flex-col gap-3 rounded-xl border border-accent/25 bg-accent/5 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-accent">
            <Lock className="size-4" aria-hidden />
            Private — used only for matching and ownership verification
          </div>
          <Field
            label={lost ? 'Identifying features' : 'Visible identifying features'}
            htmlFor="privateDetails"
            required
            error={errors.privateDetails}
            hint={lost ? 'Scratches, stickers, wallpaper, contents… Claimants never see this.' : 'What you noticed that only the owner would know. Never shown to claimants.'}
          >
            <Textarea id="privateDetails" name="privateDetails" maxLength={400} placeholder="e.g. cracked corner, dog wallpaper, metro card in case" aria-invalid={!!errors.privateDetails} />
          </Field>
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-3 p-5">
          <span className="text-sm font-semibold text-foreground" id="photo-label">
            Item photo
          </span>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border-2 border-dashed bg-muted">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="Preview of uploaded item" className="h-full w-full object-cover" />
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground transition-colors hover:text-accent"
                aria-describedby="photo-label"
              >
                {imageBusy ? <Loader2 className="size-7 animate-spin" aria-hidden /> : <ImagePlus className="size-7" aria-hidden />}
                <span className="text-sm font-medium">{imageBusy ? 'Processing…' : 'Click to upload'}</span>
                <span className="text-xs">JPG, PNG, WEBP or GIF · max 2 MB</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={onFile} className="sr-only" aria-label="Upload item photo" />
          {errors.image && (
            <p className="text-xs font-medium text-destructive" role="alert">
              {errors.image}
            </p>
          )}
          {image && (
            <div className="flex gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="flex-1 rounded-xl border px-3 py-2 text-sm font-semibold text-foreground hover:bg-secondary">
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  setImage(undefined)
                  if (fileRef.current) fileRef.current.value = ''
                }}
                className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" aria-hidden />
                Remove
              </button>
            </div>
          )}
          {!lost && <p className="text-xs leading-relaxed text-muted-foreground">Avoid photographing ID numbers, screens with personal data, or cards.</p>}
        </Card>
        <button
          type="submit"
          disabled={submitting || imageBusy}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
          Submit Report
        </button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          After submitting we automatically compare your report with existing {lost ? 'found' : 'lost'} reports{!lost && ' and notify likely owners'}.
        </p>
      </div>
    </form>
  )
}
