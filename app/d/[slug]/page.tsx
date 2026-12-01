import { notFound } from 'next/navigation'

import { AppRoot } from '@/components/app-root'
import { loadPublicFallback } from '@/lib/server/public-content'
import { runWithSite, siteExists } from '@/lib/server/site'

/**
 * A personal site: the same website with its own content (see lib/site.ts).
 * Rendered on first visit and then cached like the main home page; an admin
 * edit on that site clears its cache. The title is set in layout.tsx.
 */
export const revalidate = 3600

// No personal sites are built ahead of time; each is rendered when first opened
export async function generateStaticParams() {
  return []
}

export default async function SitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!(await siteExists(slug, { fresh: true }))) notFound()
  return <AppRoot fallback={await runWithSite(slug, loadPublicFallback)} />
}
