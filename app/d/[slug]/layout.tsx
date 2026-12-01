import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { DEFAULT_BRAND } from '@/lib/profile'
import { getSettings } from '@/lib/server/public-content'
import { runWithSite, siteExists } from '@/lib/server/site'

type Props = { params: Promise<{ slug: string }> }

/** Browser title and search-engine rules for every page of a personal site (home and admin). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  // A personal site is a private preview, so it is never offered to search engines
  const robots = { index: false, follow: false }
  if (!(await siteExists(slug, { fresh: true }))) return { robots }
  const s = await runWithSite(slug, getSettings)
  const brand = s.brandName || DEFAULT_BRAND
  return {
    title: s.coachName ? `${brand} — ${s.coachName}` : `${brand} — Coaching`,
    description: s.footerTagline || undefined,
    robots,
  }
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return children
}
