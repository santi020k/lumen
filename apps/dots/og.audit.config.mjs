import { defineAuditConfig } from '@santi020k/og/audit/config'
import { standardAuditRules } from '@santi020k/og/audit/rules'

import { auditSearchSnippets, auditSocialCardMetadata } from '../docs/scripts/seo-rules.mjs'

const standards = standardAuditRules({ sitemap: { reportOrphans: true } })

export default defineAuditConfig({
  directory: 'dist',
  manifest: 'dist/og/manifest.json',
  siteUrl: process.env.PUBLIC_DOTS_URL ?? 'https://dots.santi020k.com',
  siteRules: [...standards.siteRules, auditSocialCardMetadata, auditSearchSnippets]
})
