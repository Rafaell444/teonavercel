import { z } from 'zod'

import { requireAdmin } from '@/lib/server/auth'
import { compact } from '@/lib/server/data'
import { handle, json, parseBody } from '@/lib/server/http'
import { getSettings, invalidate, readSettings, settingsRef, TAGS } from '@/lib/server/public-content'
import { deleteFile, uploadFile } from '@/lib/server/storage'
import { fileField, text } from '@/lib/server/validation'

/** Public: the site settings (cached; see lib/server/public-content). */
export const GET = handle(async () => json(await getSettings()))

/** A list edited one item per line in the admin panel (blank lines dropped). */
const lines = z
  .array(text(600))
  .max(30)
  .transform((items) => items.filter(Boolean))

/** Makes each field optional and adds its Georgian twin (`fieldKa`). */
function bilingual<S extends Record<string, z.ZodTypeAny>>(fields: S) {
  const out: Record<string, z.ZodTypeAny> = {}
  for (const [key, schema] of Object.entries(fields)) {
    out[key] = schema.optional()
    out[`${key}Ka`] = schema.optional()
  }
  return out as { [K in keyof S as K | `${K & string}Ka`]: z.ZodOptional<S[K]> }
}

const patchSchema = z.object({
  brandName: text(60).optional(),
  heroBadge: text(200).optional(),
  heroBadgeKa: text(200).optional(),
  heroTitle: text(200).optional(),
  heroTitleKa: text(200).optional(),
  heroHighlight: text(100).optional(),
  heroHighlightKa: text(100).optional(),
  heroSubtitle: text(2000).optional(),
  heroSubtitleKa: text(2000).optional(),
  footerTagline: text(2000).optional(),
  footerTaglineKa: text(2000).optional(),
  contactEmail: text(254).optional(),
  contactPhone: text(50).optional(),
  contactLocation: text(200).optional(),
  statHours: text(20).optional(),
  statLives: text(20).optional(),
  statReturn: text(20).optional(),
  heroImage: fileField.optional(),
  heroSuffix: text(100).optional(),
  heroSuffixKa: text(100).optional(),
  coachImage: fileField.optional(),
  /** Removes an uploaded photo so the placeholder shows again. */
  clearImage: z.enum(['heroImage', 'coachImage']).optional(),
  paymentsVisible: z.boolean().optional(),
  ...bilingual({
    coachName: text(120),
    aboutTitle: text(300),
    aboutIntro: text(5000),
    aboutStory: text(10000),
    aboutQuote: text(600),
    aboutPageTitle: text(300),
    aboutPageSubtitle: text(2000),
    focusAreas: lines,
    credentials: lines,
    facts: lines,
    statHoursLabel: text(60),
    statLivesLabel: text(60),
    statReturnLabel: text(60),
    demoNotice: text(300),
  }),
})

export const PATCH = handle(async (req) => {
  await requireAdmin(req)
  const { heroImage, coachImage, clearImage, ...fields } = await parseBody(req, patchSchema)
  const patch: Record<string, unknown> = compact(fields)
  const uploads = { heroImage, coachImage }
  for (const field of ['heroImage', 'coachImage'] as const) {
    const file = uploads[field]
    if (!file && clearImage !== field) continue
    const previous = (await readSettings())[field]
    patch[field] = file ? await uploadFile(file, field === 'heroImage' ? 'hero' : 'coach', { imagesOnly: true }) : null
    await deleteFile(previous)
  }
  if (Object.keys(patch).length) {
    await settingsRef().set(patch, { merge: true })
    invalidate(TAGS.settings)
  }
  return json(await readSettings())
})
