import { requireAdmin } from '@/lib/server/auth'
import { db } from '@/lib/server/firebase'
import { handle, noContent, notFound, type Params } from '@/lib/server/http'
import { TAGS, invalidate, readSettings, settingsRef } from '@/lib/server/public-content'
import { SITES, forgetSite, runWithSite, siteExists } from '@/lib/server/site'
import { deleteFile } from '@/lib/server/storage'

/**
 * Admin: take a personal site (/d/<slug>) offline.
 *
 * Removes the uploaded photos, the site's settings (name, biography and other
 * profile text) and the document that makes the site exist, so the link shows
 * "not found" and the API refuses it. With ?purge=1 everything else the site
 * stored (sessions, time slots, bookings…) is deleted too; without it that
 * sample data stays in Firestore, unreachable, and can be purged later.
 */
export const DELETE = handle<Params<{ slug: string }>>(async (req, { params }) => {
  await requireAdmin(req)
  const { slug } = await params
  if (!(await siteExists(slug))) throw notFound('This site does not exist.')
  const root = db().collection(SITES).doc(slug)

  await runWithSite(slug, async () => {
    const settings = await readSettings()
    await Promise.all([deleteFile(settings.coachImage), deleteFile(settings.heroImage)])
    await settingsRef().delete()
    // Clear this site's cached content and its cached page
    invalidate(...Object.values(TAGS))
  })
  if (new URL(req.url).searchParams.get('purge')) await db().recursiveDelete(root)
  else await root.delete()
  forgetSite(slug)
  return noContent()
})
