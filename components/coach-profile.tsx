'use client'

import Image from 'next/image'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/**
 * The coach's photo. Until one is uploaded (Admin → Content → About & Profile)
 * it shows a "your photo here" card with the coach's initial, so a demo never
 * passes a stock person off as the coach.
 */
export function CoachPhoto({
  src,
  name,
  priority,
  sizes = '(min-width: 1024px) 40vw, 90vw',
  className,
}: {
  src: string | null
  name: string
  priority?: boolean
  sizes?: string
  className?: string
}) {
  const t = useT()
  // Georgian has no capitals in normal writing; upper-casing it gives a rarely used display form
  const first = name.trim()[0] ?? ''
  const initial = /[a-z]/i.test(first) ? first.toUpperCase() : first
  const frame = cn('relative aspect-[4/5] w-full overflow-hidden rounded-3xl', className)
  if (src) {
    return (
      <div className={frame}>
        <Image src={src} alt={name || t('about.image_alt')} fill priority={priority} sizes={sizes} className="object-cover" />
      </div>
    )
  }
  return (
    <div
      role="img"
      aria-label={t('about.photo_placeholder')}
      className={cn(frame, 'flex flex-col items-center justify-center gap-3 border-2 border-dashed border-primary/45 bg-primary/10')}
    >
      <span className="font-heading text-7xl font-bold leading-none text-primary sm:text-8xl" aria-hidden>
        {initial}
      </span>
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-ink">{t('about.photo_placeholder')}</span>
    </div>
  )
}

/** A short quote from the coach, set large. Renders nothing when empty. */
export function CoachQuote({ quote, className }: { quote: string; className?: string }) {
  if (!quote) return null
  return (
    <blockquote
      className={cn('border-l-2 border-primary pl-5 font-heading text-xl font-medium leading-snug text-foreground text-balance sm:text-2xl', className)}
    >
      {quote}
    </blockquote>
  )
}

/** The coach's key figures as small cards. Renders nothing when there are none. */
export function StatCards({ stats, className }: { stats: Array<{ stat: string; label: string }>; className?: string }) {
  if (stats.length === 0) return null
  return (
    <div className={cn('grid grid-cols-3 gap-3', className)}>
      {stats.map((s) => (
        <div key={s.label} className="rounded-2xl border border-border bg-card px-3 py-4 sm:px-5">
          <p className="font-heading text-2xl font-bold text-primary sm:text-3xl">{s.stat}</p>
          <p className="mt-1 text-xs leading-snug text-muted-foreground sm:text-sm">{s.label}</p>
        </div>
      ))}
    </div>
  )
}
