import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-accent">
        <Icon className="size-6" aria-hidden />
      </div>
      <h3 className="font-bold text-foreground">{title}</h3>
      <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action}
    </div>
  )
}
