import rawConfig from '../../site.config.json' with { type: 'json' }
import { resolveSiteConfig } from './site-config.ts'

/** Validated `site.config.json`. Edit the file directly or run `npm run setup`. */
export const siteSettings = resolveSiteConfig(rawConfig)
