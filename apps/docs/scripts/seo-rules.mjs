import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { JSDOM } from 'jsdom'

import { metadataLimits } from '../src/lib/seo.ts'

/** @typedef {import('@santi020k/og/audit').AuditedPage} AuditedPage */
/** @typedef {import('@santi020k/og/audit').AuditIssue} AuditIssue */

export const decodeMetadataText = value => JSDOM.fragment(value).textContent ?? ''

/** Catch drift that basic image-existence and sitemap audits cannot detect. */
export const auditSocialCardMetadata = async ({ directory, pages }) => {
  const manifest = JSON.parse(await readFile(path.join(directory, 'og/manifest.json'), 'utf8'))

  return pages
    .filter(page => page.indexable && !page.redirect)
    .flatMap(page => {
      const issue = (code, message) => ({ code, file: page.file, message, route: page.route, severity: 'error' })

      if (!page.canonical) return [issue('missing-canonical', 'Public page needs a canonical URL.')]

      const pathname = new URL(page.canonical).pathname
      const card = manifest.routes[pathname]

      if (!card) return [issue('missing-social-card', 'Public page has no generated social card.')]

      const issues = []

      if (card.title !== decodeMetadataText(page.title ?? ''))
        issues.push(issue('social-title-drift', 'Social card title differs from the final page title.'))

      if (card.description !== decodeMetadataText(page.description ?? ''))
        issues.push(
          issue('social-description-drift', 'Social card description differs from the final page description.')
        )

      if (!['WebPage', 'TechArticle', 'BlogPosting'].some(type => page.schemaTypes.includes(type))) {
        issues.push(
          issue('missing-page-schema', 'Public page needs WebPage, TechArticle, or BlogPosting structured data.')
        )
      }

      return issues
    })
}

/**
 * Keep search snippets readable: a repeated description is an error because results cannot tell the
 * pages apart, and a title or description past the display limit is a warning because it is truncated.
 *
 * @param {{ pages: readonly AuditedPage[] }} context
 * @returns {AuditIssue[]}
 */
export const auditSearchSnippets = ({ pages }) => {
  const indexablePages = pages
    .filter(page => page.indexable && !page.redirect)
    .map(page => ({
      description: decodeMetadataText(page.description ?? ''),
      page,
      title: decodeMetadataText(page.title ?? '')
    }))

  /** @type {Map<string, number>} */
  const descriptionCounts = new Map()

  for (const { description } of indexablePages) {
    if (description) descriptionCounts.set(description, (descriptionCounts.get(description) ?? 0) + 1)
  }

  return indexablePages.flatMap(({ description, page, title }) => {
    /** @type {(code: string, severity: AuditIssue['severity'], message: string) => AuditIssue} */
    const issue = (code, severity, message) => ({ code, file: page.file, message, route: page.route, severity })
    /** @type {AuditIssue[]} */
    const issues = []
    const repeats = (descriptionCounts.get(description) ?? 0) - 1

    if (repeats > 0) {
      issues.push(issue('duplicate-description', 'error', `Description repeats on ${repeats} other page(s).`))
    }

    if (title.length > metadataLimits.title) {
      issues.push(
        issue('long-title', 'warning', `Title has ${title.length} characters; keep it within ${metadataLimits.title}.`)
      )
    }

    if (description.length > metadataLimits.description) {
      issues.push(
        issue(
          'long-description',
          'warning',
          `Description has ${description.length} characters; keep it within ${metadataLimits.description}.`
        )
      )
    }

    return issues
  })
}
