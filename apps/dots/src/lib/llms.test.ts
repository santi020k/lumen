import { expect, test } from 'vitest'
import { dotsCatalog } from './dots-catalog.js'
import { dotsLlmsGuides, renderDotsLlmsTxt } from './llms.js'

const site = 'https://dots.santi020k.com/'
const text = renderDotsLlmsTxt(site)

test('llms.txt starts with the site name and a summary, and ends with one newline', () => {
  expect(text.startsWith('# Lumen Dots\n\n> ')).toBe(true)
  expect(text.endsWith('\n')).toBe(true)
  expect(text.endsWith('\n\n')).toBe(false)
})

test('llms.txt links every guide and every Dot component once with absolute URLs', () => {
  for (const [path, label] of dotsLlmsGuides) expect(text).toContain(`- [${label}](${new URL(path, site).href}): `)

  for (const entry of dotsCatalog) {
    const link = `- [${entry.name}](${site}docs/components/${entry.slug}): `

    expect(text.split(link).length - 1).toBe(1)
  }
})

test('component descriptions stay on one line', () => {
  for (const line of text.split('\n').filter(item => item.startsWith('- [')))
    expect(line).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)]+\): \S/u)
})
