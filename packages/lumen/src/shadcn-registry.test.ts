import { describe, expect, test as it } from 'vitest'

import { createLumenShadcnRegistryItem, listLumenShadcnRecipes } from './shadcn-registry.js'

describe('shadcn recipe interoperability', () => {
  it('rejects components and unknown recipes', async () => {
    await expect(createLumenShadcnRegistryItem('Button')).rejects.toThrow('No supported React recipe')
    await expect(createLumenShadcnRegistryItem('../outside')).rejects.toThrow()
  })
  it('exports canonical React source with explicit destination and dependencies', async () => {
    const item = await createLumenShadcnRegistryItem('site-search-dialog')
    expect(item.type).toBe('registry:block')
    expect(item.dependencies).toContain('@santi020k/lumen-react')
    expect(item.files.length).toBeGreaterThan(0)
    expect(item.files.every(file => file.target.startsWith('src/lumen/'))).toBe(true)
    expect(item.files.some(file => file.content.includes('@santi020k/lumen-react'))).toBe(true)
    expect(listLumenShadcnRecipes()).toContain('site-search-dialog')
  })
  it('leaves feedback submission with the application and preserves the returned draft', async () => {
    const item = await createLumenShadcnRegistryItem('support-feedback')
    const source = item.files.find(file => file.target.endsWith('support-feedback.tsx'))?.content
    expect(source).toContain('method="post"')
    expect(source).toContain('action={action}')
    expect(source).toContain('name="message"')
    expect(source).toContain('defaultValue={message}')
    expect(source).not.toContain('fetch(')
  })
})
