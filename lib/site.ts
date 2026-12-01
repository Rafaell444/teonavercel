/**
 * Personal demo sites ("sites").
 *
 * One deployment can show several independent copies of the website, each with
 * its own content, sessions and bookings:
 *
 *   /              the main site
 *   /d/<slug>      a personal site, e.g. /d/nino-example-4f9a
 *   /d/<slug>/admin   its admin panel
 *
 * The browser tells the API which site it is on with the `x-site` header
 * (lib/api.ts adds it from the address bar). Accounts are shared by all sites.
 * This file is shared by the server and the browser.
 */

export const SITE_HEADER = 'x-site'

/** Lowercase letters, digits and hyphens, 3 to 50 characters. */
export const isSiteSlug = (value: string) => /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(value)

/** The site named in a path such as /d/<slug>/admin, or '' for the main site. */
export function siteFromPath(pathname: string | null | undefined): string {
  const match = (pathname ?? '').match(/^\/d\/([^/]+)/)
  return match && isSiteSlug(match[1]) ? match[1] : ''
}

/** Browser only: the site the visitor is on ('' on the main site and on the server). */
export const clientSite = () => (typeof window === 'undefined' ? '' : siteFromPath(window.location.pathname))

/** Start of every link inside a site: '' for the main site, '/d/<slug>' otherwise. */
export const sitePath = (site: string) => (site ? `/d/${site}` : '')
