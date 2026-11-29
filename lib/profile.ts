/**
 * Helpers for the coach profile stored in the site settings (edited in
 * Admin → Content → About & Profile). Shared by the server and the browser.
 */

/** Brand shown until the admin sets one. */
export const DEFAULT_BRAND = 'LUMEN'

/** Splits text into paragraphs on blank lines (single line breaks stay inside a paragraph). */
export function paragraphs(text: string | null | undefined): string[] {
  return (text ?? '')
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}

/** Reads "First | Second" lines (blank lines skipped); the second part may be empty. */
export function pairs(lines: string[] | null | undefined): Array<{ first: string; second: string }> {
  return (lines ?? [])
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf('|')
      return at === -1
        ? { first: line, second: '' }
        : { first: line.slice(0, at).trim(), second: line.slice(at + 1).trim() }
    })
}
