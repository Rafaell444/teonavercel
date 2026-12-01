import { AsyncLocalStorage } from 'node:async_hooks'

import { SITE_HEADER, isSiteSlug } from '../site'
import { db } from './firebase'

/**
 * Which personal site (see lib/site.ts) the current request belongs to.
 *
 * The main site keeps its data in the top-level Firestore collections, exactly
 * as before. A personal site keeps the same collections under
 * `sites/{slug}/…`, so nothing is shared between sites except the accounts and
 * the uploaded files. Code never chooses between the two itself: it asks
 * `siteCol('sessions')` and gets the right collection for the request.
 */

const store = new AsyncLocalStorage<string>()

/** '' for the main site. */
export const currentSite = () => store.getStore() ?? ''

export function runWithSite<T>(site: string, fn: () => T): T {
  return store.run(site, fn)
}

/** Collection that holds the personal sites; each document is one site's root. */
export const SITES = 'sites'

/** Shared by every site: one login works everywhere, and files are addressed by id alone. */
const SHARED = new Set(['users', 'files'])

/** The collection `name` of the site this request is for. */
export function siteCol(name: string) {
  const site = currentSite()
  return site && !SHARED.has(name) ? db().collection(SITES).doc(site).collection(name) : db().collection(name)
}

export class UnknownSiteError extends Error {}

/** Sites known to exist, each remembered for a minute so a removed site stops being served soon after. */
const known = new Map<string, number>()
const REMEMBER_MS = 60_000

/**
 * True when the personal site exists (it is created by `pnpm seed --site <slug>`).
 * `fresh` skips the one-minute memory; pages use it, because a page is rendered
 * rarely and then cached, so it must never be built for a site that was just removed.
 */
export async function siteExists(site: string, { fresh = false } = {}): Promise<boolean> {
  if (!isSiteSlug(site)) return false
  if (!fresh && (known.get(site) ?? 0) > Date.now()) return true
  const exists = (await db().collection(SITES).doc(site).get()).exists
  if (exists) known.set(site, Date.now() + REMEMBER_MS)
  else known.delete(site)
  return exists
}

/** Drops a site from this server's memory right away (used when it is removed). */
export const forgetSite = (site: string) => known.delete(site)

/**
 * The site an API request is for, from its `x-site` header. No header means
 * the main site. A header that is malformed or names a site that does not
 * exist is an error rather than a silent fall-back, so a mistake can never
 * read or change the main site's data.
 */
export async function siteFromRequest(req: Request): Promise<string> {
  const raw = req.headers.get(SITE_HEADER)
  if (!raw) return ''
  if (!(await siteExists(raw))) throw new UnknownSiteError(raw)
  return raw
}
