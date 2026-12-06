import { describe, expect, test as it } from 'vitest'

import {
  getLumenTemplate,
  getTemplateInstallCommand,
  isTemplateSlug,
  lumenTemplates,
  templateFrameworks,
  templateSlugs
} from './templates'

describe('Lumen templates catalog', () => {
  it('publishes each template with its supported targets', () => {
    expect(lumenTemplates.map(template => template.slug)).toEqual(templateSlugs)

    for (const template of lumenTemplates) {
      expect(template.frameworks).toEqual(template.slug === 'editorial' ? ['astro'] : templateFrameworks)
      expect(template.description.length).toBeGreaterThan(40)
    }
  })

  it('rejects unsupported editorial targets', () => {
    expect(getTemplateInstallCommand('editorial', 'astro')).toBe('pnpm exec lumen add editorial --target astro')
    for (const framework of ['react', 'elements'] as const) {
      expect(() => getTemplateInstallCommand('editorial', framework)).toThrow('does not support')
    }
  })

  it('resolves template metadata and install commands', () => {
    expect(isTemplateSlug('analytics-dashboard')).toBe(true)
    expect(isTemplateSlug('unknown-template')).toBe(false)
    expect(getLumenTemplate('project-workspace')?.name).toBe('Project workspace')
    expect(getLumenTemplate('unknown-template')).toBeUndefined()
    expect(getTemplateInstallCommand('saas-admin', 'react')).toBe('pnpm exec lumen add saas-admin --target react')
  })
})
