import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache'

import { paymentsEnabled } from '../config'
import { DEFAULT_BRAND } from '../profile'
import { COLLECTIONS, byNumber, byString, listApi } from './data'
import { packagesCol, presentPackages, sessionsCol } from './services/sessions'
import { sitePath } from '../site'
import { currentSite, runWithSite, siteCol } from './site'

/**
 * Public site content, cached on the server.
 *
 * Everything a visitor sees on the marketing pages changes only when the
 * coach edits it in the admin panel, so it is read from Firestore once and
 * served from Next's data cache (shared by every server instance on Vercel).
 * Each admin write calls `invalidate()` for the content it touched, which
 * empties that cache entry and the cached home page at once, so edits show
 * up on the next request. The one-hour `revalidate` is only a safety net.
 *
 * The same functions feed the API routes and the home page's first render,
 * so a visitor gets the content in the initial HTML.
 */

export const TAGS = {
  settings: 'content:settings',
  pillars: 'content:pillars',
  testimonials: 'content:testimonials',
  events: 'content:events',
  certificates: 'content:certificates',
  sessions: 'content:sessions',
  packages: 'content:packages',
} as const

export type ContentTag = (typeof TAGS)[keyof typeof TAGS]

const SAFETY_REVALIDATE_SECONDS = 3600

/** Each personal site has its own cache entries; the main site keeps the plain tag. */
const siteTag = (tag: ContentTag, site: string) => (site ? `${tag}@${site}` : tag)

/**
 * Wraps a read in Next's data cache, separately for each site. The cached
 * function is created once per site and re-enters that site when it runs,
 * because a background refresh may happen outside the request that asked.
 */
function cached<T>(tag: ContentTag, read: () => Promise<T>, alsoTags: ContentTag[] = []) {
  const bySite = new Map<string, () => Promise<T>>()
  return (): Promise<T> => {
    const site = currentSite()
    let fn = bySite.get(site)
    if (!fn) {
      fn = unstable_cache(() => runWithSite(site, read), [tag, site], {
        tags: [tag, ...alsoTags].map((t) => siteTag(t, site)),
        revalidate: SAFETY_REVALIDATE_SECONDS,
      })
      bySite.set(site, fn)
    }
    return fn()
  }
}

/**
 * Empties the cache for the given content right away (call after every write),
 * and the prebuilt home page that embeds it: a statically built page does not
 * pick up the data-cache tags, so it is refreshed by path.
 */
export function invalidate(...tags: ContentTag[]) {
  const site = currentSite()
  for (const tag of tags) revalidateTag(siteTag(tag, site), { expire: 0 })
  revalidatePath(sitePath(site) || '/')
}

/* ------------------------------------------------------------------ settings */

/** Single document: settings/site. Field names are camelCase, as the frontend reads them. */
export const SETTINGS_DEFAULTS = {
  brandName: DEFAULT_BRAND,
  heroBadge: '',
  heroBadgeKa: '',
  heroTitle: '',
  heroTitleKa: '',
  heroHighlight: '',
  heroHighlightKa: '',
  heroSubtitle: '',
  heroSubtitleKa: '',
  footerTagline: '',
  footerTaglineKa: '',
  contactEmail: '',
  contactPhone: '',
  contactLocation: '',
  statHours: '',
  statLives: '',
  statReturn: '',
  heroImage: null as string | null,
  heroSuffix: '',
  heroSuffixKa: '',
  coachImage: null as string | null,
  aboutQuote: '',
  aboutQuoteKa: '',
  coachName: '',
  coachNameKa: '',
  aboutTitle: '',
  aboutTitleKa: '',
  aboutIntro: '',
  aboutIntroKa: '',
  aboutStory: '',
  aboutStoryKa: '',
  aboutPageTitle: '',
  aboutPageTitleKa: '',
  aboutPageSubtitle: '',
  aboutPageSubtitleKa: '',
  focusAreas: [] as string[],
  focusAreasKa: [] as string[],
  credentials: [] as string[],
  credentialsKa: [] as string[],
  facts: [] as string[],
  factsKa: [] as string[],
  statHoursLabel: '',
  statHoursLabelKa: '',
  statLivesLabel: '',
  statLivesLabelKa: '',
  statReturnLabel: '',
  statReturnLabelKa: '',
  demoNotice: '',
  demoNoticeKa: '',
  /** Admin switch for the payment wording; null follows NEXT_PUBLIC_PAYMENTS_ENABLED. */
  paymentsVisible: null as boolean | null,
}

export const settingsRef = () => siteCol(COLLECTIONS.settings).doc('site')

/** Reads the settings straight from Firestore (no cache), for the admin write path. */
export async function readSettings() {
  const snap = await settingsRef().get()
  return { ...SETTINGS_DEFAULTS, ...(snap.data() ?? {}) }
}

export const getSettings = cached(TAGS.settings, readSettings)

/** Whether payment wording is shown: the admin switch, or NEXT_PUBLIC_PAYMENTS_ENABLED until it is set. */
export async function paymentsShown(): Promise<boolean> {
  const { paymentsVisible } = await getSettings()
  return typeof paymentsVisible === 'boolean' ? paymentsVisible : paymentsEnabled
}

/* -------------------------------------------------------------- collections */

export const getPillars = cached(TAGS.pillars, async () => {
  const items = await listApi(siteCol(COLLECTIONS.pillars))
  return items.sort(byNumber('order'))
})

export const getTestimonials = cached(TAGS.testimonials, async () => {
  const items = await listApi(siteCol(COLLECTIONS.testimonials))
  return items.sort(byNumber('order'))
})

export const getEvents = cached(TAGS.events, async () => {
  const items = await listApi(siteCol(COLLECTIONS.events))
  return items.sort(byString('created_at', 'desc'))
})

export const getCertificates = cached(TAGS.certificates, async () => {
  const items = await listApi(siteCol(COLLECTIONS.certificates))
  return items.sort(byNumber('order'))
})

/** Active sessions, newest first. Filter by type with `sessionsOfType`. */
export const getActiveSessions = cached(TAGS.sessions, async () => {
  const items = await listApi(sessionsCol().where('is_active', '==', true))
  return items.sort(byString('created_at', 'desc'))
})

export function sessionsOfType<T extends Record<string, unknown>>(items: T[], type: string | null) {
  return type === 'group' || type === 'individual' ? items.filter((s) => s.session_type === type) : items
}

/** Active packages with the sessions they include (so it also depends on sessions). */
export const getActivePackages = cached(
  TAGS.packages,
  async () => {
    const items = await listApi(packagesCol().where('is_active', '==', true))
    items.sort(byString('created_at', 'desc'))
    return presentPackages(items)
  },
  [TAGS.sessions],
)

/* ---------------------------------------------------------- first render */

/**
 * SWR fallback data for the home page, keyed exactly like the client hooks
 * (lib/hooks/*). A part that fails to load is simply left out; the browser
 * then fetches it as before, so the page never fails because of it.
 */
export async function loadPublicFallback(): Promise<Record<string, unknown>> {
  const parts: Array<[string, () => Promise<unknown>]> = [
    ['/api/content/settings/', getSettings],
    ['/api/content/pillars/', getPillars],
    ['/api/testimonials/', getTestimonials],
    ['/api/events/', getEvents],
    ['/api/content/certificates/', getCertificates],
    ['/api/sessions/packages/', getActivePackages],
  ]
  const fallback: Record<string, unknown> = {}
  const [sessions, ...results] = await Promise.allSettled([getActiveSessions(), ...parts.map(([, read]) => read())])
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') fallback[parts[i][0]] = result.value
  })
  if (sessions.status === 'fulfilled') {
    fallback['/api/sessions/'] = sessions.value
    fallback['/api/sessions/?type=group'] = sessionsOfType(sessions.value, 'group')
    fallback['/api/sessions/?type=individual'] = sessionsOfType(sessions.value, 'individual')
  }
  // Same JSON the API routes send, so values such as Firestore Timestamps
  // become plain data that can be passed to the client
  return JSON.parse(JSON.stringify(fallback)) as Record<string, unknown>
}
