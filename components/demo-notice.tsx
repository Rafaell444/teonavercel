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
      className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-border bg-background/95 py-1.5 pl-3 pr-1.5 text-xs font-medium text-foreground shadow-lg backdrop-blur sm:max-w-md"
    >
      <Info className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0">{demoNotice}</span>
      <button
        onClick={() => setHidden(true)}
        aria-label={t('common.close')}
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}
