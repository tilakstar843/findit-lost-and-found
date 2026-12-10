import type { Category } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Backpack, BookOpen, FileText, Gem, Laptop, Package, Shirt, Watch } from 'lucide-react'

const ICONS: Record<Category, typeof Package> = {
  Electronics: Laptop,
  Bags: Backpack,
  Documents: FileText,
  Jewelry: Gem,
  Clothing: Shirt,
  Books: BookOpen,
  Accessories: Watch,
  Other: Package,
}

export function ItemImage({ src, alt, category, className }: { src?: string; alt: string; category: Category; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={cn('h-full w-full object-cover', className)} />
  }
  const Icon = ICONS[category]
  return (
    <div className={cn('flex h-full w-full flex-col items-center justify-center gap-2 bg-secondary text-secondary-foreground/60', className)}>
      <Icon className="size-8" aria-hidden />
      <span className="text-xs font-medium">No photo provided</span>
      <span className="sr-only">{alt}</span>
    </div>
  )
}
