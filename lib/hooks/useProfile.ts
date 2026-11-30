'use client'

import { paymentsEnabled } from '@/lib/config'
import { useSiteSettings } from '@/lib/hooks/useContent'
import { useLocalized, useT } from '@/lib/i18n'
import { DEFAULT_BRAND, pairs, paragraphs } from '@/lib/profile'

/**
 * Whether the booking pages show the payment wording ("Confirm & Pay", voucher
 * step, totals). Set in Admin → Content → About & Profile → Online payments;
 * until it is set there, NEXT_PUBLIC_PAYMENTS_ENABLED decides.
 */
export function usePaymentsVisible() {
  const { settings } = useSiteSettings()
  return typeof settings?.paymentsVisible === 'boolean' ? settings.paymentsVisible : paymentsEnabled
}

/** The brand name set in Admin → Content → Hero (used for the logo text). */
export function useBrand() {
  const { settings } = useSiteSettings()
  return settings?.brandName || DEFAULT_BRAND
}

/**
 * The coach profile from the site settings, in the visitor's language, with
 * generic text for anything the admin left empty. Used by the home page's
 * About section and the About page.
 */
export function useCoachProfile() {
  const { settings: s } = useSiteSettings()
  const l = useLocalized()
  const t = useT()

  const intro = paragraphs(l(s?.aboutIntro, s?.aboutIntroKa))
  const stat = (value: string | undefined, label: string | undefined, labelKa: string | undefined, fallback: string) => ({
    stat: value ?? '',
    label: l(label, labelKa) || t(fallback),
  })

  return {
    brand: s?.brandName || DEFAULT_BRAND,
    name: (l(s?.coachName, s?.coachNameKa) as string) || '',
    title: (l(s?.aboutTitle, s?.aboutTitleKa) as string) || t('about.title'),
    intro: intro.length ? intro : [t('about.p1')],
    story: paragraphs(l(s?.aboutStory, s?.aboutStoryKa)),
    quote: (l(s?.aboutQuote, s?.aboutQuoteKa) as string) || '',
    /** Uploaded coach photo; null shows the "your photo here" placeholder. */
    photo: s?.coachImage ?? null,
    /** First-screen photo: its own upload, or the coach photo. */
    heroPhoto: s?.heroImage ?? s?.coachImage ?? null,
    pageTitle: (l(s?.aboutPageTitle, s?.aboutPageTitleKa) as string) || t('aboutPage.title'),
    pageSubtitle: (l(s?.aboutPageSubtitle, s?.aboutPageSubtitleKa) as string) || '',
    focus: pairs(l(s?.focusAreas, s?.focusAreasKa)),
    credentials: pairs(l(s?.credentials, s?.credentialsKa)),
    facts: pairs(l(s?.facts, s?.factsKa)),
    stats: [
      stat(s?.statHours, s?.statHoursLabel, s?.statHoursLabelKa, 'about.stat.hours'),
      stat(s?.statLives, s?.statLivesLabel, s?.statLivesLabelKa, 'about.stat.years'),
      stat(s?.statReturn, s?.statReturnLabel, s?.statReturnLabelKa, 'about.stat.clients'),
    ].filter((x) => x.stat),
    demoNotice: (l(s?.demoNotice, s?.demoNoticeKa) as string) || '',
  }
}
