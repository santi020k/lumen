import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

const packageRoot = new URL('.', import.meta.url)

describe('ThemeScript', () => {
  it('is published on its own entry beside the runtime', async () => {
    const packageJson = JSON.parse(await readFile(new URL('./package.json', packageRoot), 'utf8')) as {
      exports: Record<string, unknown>
      files: string[]
    }

    expect(packageJson.exports['./theme-script']).toBe('./runtime/ThemeScript.astro')
    expect(packageJson.files).toContain('runtime')
  })

  it('renders the shared core script inline, so it runs before first paint', async () => {
    const source = await readFile(new URL('./runtime/ThemeScript.astro', packageRoot), 'utf8')

    expect(source).toContain(
      "import { createLumenThemeScript, type LumenThemeScriptOptions } from '@santi020k/lumen-core'"
    )
    expect(source).toContain('<script is:inline nonce={nonce} set:html={createLumenThemeScript(options)} />')
    expect(source).not.toMatch(/type="module"|\bdefer\b|\basync\b/u)
  })
})
