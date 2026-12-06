import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

import { describe, expect, test as it } from 'vitest'

import catalog from '../../../fonts/lumen.fonts.json' with { type: 'json' }
import corePackage from '../../core/package.json' with { type: 'json' }
import lumenPackage from '../package.json' with { type: 'json' }

const require = createRequire(import.meta.url)

describe('public self-hosted fonts', () => {
  it.each([
    ['@santi020k/lumen', lumenPackage],
    ['@santi020k/lumen-core', corePackage]
  ] as const)('%s exposes font-only CSS and preload assets', async (packageName, manifest) => {
    expect(manifest.files).toContain('fonts')
    expect(manifest.files).toContain('FONT_NOTICES.md')
    expect(manifest.sideEffects).toContain('./fonts/*.css')

    for (const [id, font] of Object.entries(catalog.fonts)) {
      const stylesheet = require.resolve(`${packageName}/fonts/${id}.css`)
      const css = await readFile(stylesheet, 'utf8')

      expect(css.match(/@font-face/gu)).toHaveLength(Object.keys(font.web).length)
      expect(css).toContain(`font-family: "Lumen ${font.family}"`)
      expect(css).toContain(`font-weight: ${font.weights.join(' ')}`)
      expect(css).toContain('font-display: swap')
      expect(css).not.toContain('--ui-font:')
      expect(css).not.toContain('@import')
      expect(css).not.toContain('https://')

      for (const [subset, filename] of Object.entries(font.web)) {
        const asset = require.resolve(`${packageName}/fonts/${filename}`)
        const bytes = await readFile(asset)
        const canonical = await readFile(new URL(`../../../fonts/${id}/${filename}`, import.meta.url))

        expect(bytes.equals(canonical)).toBe(true)
        expect(createHash('sha256').update(bytes).digest('hex')).toBe(
          Object.entries(font.sha256).find(([file]) => file === filename)?.[1]
        )
        expect(css).toContain(`url("./${filename}")`)
        const range = Object.entries(catalog.subsets).find(([name]) => name === subset)?.[1]

        expect(range).toBeDefined()
        expect(css.replaceAll(/\s/gu, '')).toContain(`unicode-range:${range};`)
      }
    }
  })
})
