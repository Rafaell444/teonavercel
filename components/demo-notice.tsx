'use client'

import { useState } from 'react'
import { Info, X } from 'lucide-react'
import { useCoachProfile } from '@/lib/hooks/useProfile'
import { useT } from '@/lib/i18n'

/**
 * A small dismissible notice, shown while Admin → Content → About & Profile
 * has a demo notice set (e.g. "Demo website prepared for …").
 */
export function DemoNotice() {
  const { demoNotice } = useCoachProfile()
  const t = useT()
  const [hidden, setHidden] = useState(false)
  if (!demoNotice || hidden) return null
  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] items-start gap-2.5 rounded-2xl border border-border bg-background/95 py-3 pl-3.5 pr-2 text-xs leading-relaxed text-foreground shadow-lg backdrop-blur sm:max-w-sm"
    >
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0">{demoNotice}</span>
      <button
        onClick={() => setHidden(true)}
        aria-label={t('common.close')}
        className="-mt-1 flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}
