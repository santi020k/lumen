import { execFile } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { promisify } from 'node:util'

import { describe, expect, test as it } from 'vitest'

import { loadLumenData } from './data.js'
import { getSetup } from './setup.js'
import { getTokens } from './tools.js'

const repoRoot = new URL('../../../', import.meta.url)
const readText = (path: string): Promise<string> => readFile(new URL(path, repoRoot), 'utf8')
const executeFile = promisify(execFile)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const packageExports = async (directory: string): Promise<Record<string, unknown>> => {
  const manifest: unknown = JSON.parse(await readText(`${directory}/package.json`))
  const exportsField = isRecord(manifest) ? manifest.exports : undefined

  return isRecord(exportsField) ? exportsField : {}
}

const adapterDirectories: Record<string, string> = {
  '@santi020k/lumen': 'packages/lumen',
  '@santi020k/lumen-astro': 'packages/astro',
  '@santi020k/lumen-elements': 'packages/elements',
  '@santi020k/lumen-react': 'packages/react'
}

const hslChannels = /^\d{1,3} \d{1,3}% \d{1,3}%$/

const defaultTokens = () => {
  const { data } = getTokens()

  if (!('tokens' in data)) throw new Error('Expected the default token output.')

  return data.tokens
}

describe('lumen_get_tokens themes', () => {
  const { themes } = loadLumenData().tokens

  it('keeps the core preset names and lists each theme once', () => {
    const tokens = defaultTokens()
    const ids = themes.map(theme => theme.id)

    expect(tokens.presets.names).toEqual(['default', 'glass'])
    expect(new Set(ids).size).toBe(ids.length)
    expect(themes.filter(theme => theme.kind === 'core-preset').map(theme => theme.id)).toEqual(tokens.presets.names)

    expect(
      themes
        .filter(theme => theme.kind === 'stylesheet-theme')
        .map(theme => theme.id)
        .sort()
    ).toEqual([
      'aura',
      'classic',
      'dots',
      'luminous',
      'mono',
      'paper',
      'santi020k',
      'santi020k-mono',
      'signal',
      'studio',
      'voltage'
    ])
  })

  it('distinguishes the Mono style from the santi020k Mono palette', () => {
    expect(themes.find(theme => theme.id === 'mono')).toMatchObject({
      fonts: { family: 'JetBrains Mono', selfHosted: true },
      presetAttribute: 'mono',
      stylesheet: 'styles/themes/mono.css'
    })
  })

  it('describes Aura as a stylesheet theme with self-hosted Geist and every native API', () => {
    const aura = themes.find(theme => theme.id === 'aura')

    expect(aura).toMatchObject({
      fonts: { family: 'Geist', selfHosted: true },
      kind: 'stylesheet-theme',
      presetAttribute: 'aura',
      stylesheet: 'styles/themes/aura.css',
      themeAttribute: null
    })

    expect(aura?.native.map(entry => [entry.platform, entry.api])).toEqual([
      ['react-native', 'auraTheme'],
      ['swiftui', 'LumenNamedTheme.aura'],
      ['compose', 'LumenNamedThemes.Aura'],
      ['wearos', 'LumenNamedThemes.Aura'],
      ['harmonyos', 'LumenNamedThemes.Aura'],
      ['dioxus', 'LumenPreset::Aura'],
      ['gpui', 'LumenPreset::Aura']
    ])
  })

  it('describes Studio as a stylesheet theme with self-hosted Inter and every native API', () => {
    const studio = themes.find(theme => theme.id === 'studio')

    expect(studio).toMatchObject({
      fonts: { family: 'Inter', selfHosted: true },
      kind: 'stylesheet-theme',
      presetAttribute: 'studio',
      stylesheet: 'styles/themes/studio.css',
      themeAttribute: null
    })

    expect(studio?.native.map(entry => [entry.platform, entry.api])).toEqual([
      ['react-native', 'studioTheme'],
      ['swiftui', 'LumenNamedTheme.studio'],
      ['compose', 'LumenNamedThemes.Studio'],
      ['wearos', 'LumenNamedThemes.Studio'],
      ['harmonyos', 'LumenNamedThemes.Studio'],
      ['dioxus', 'LumenPreset::Studio'],
      ['gpui', 'LumenPreset::Studio']
    ])

    expect(studio?.native.find(entry => entry.platform === 'react-native')?.importStatement).toBe(
      "import { studioTheme } from '@santi020k/lumen-react-native/themes/studio'"
    )
    expect(studio?.native.find(entry => entry.platform === 'swiftui')?.notes.join(' ')).toContain(
      'LumenFonts.register()'
    )
  })

  it('matches the theme stylesheets that exist, so a new or removed file fails', async () => {
    const files = (await readdir(new URL('packages/core/styles/themes/', repoRoot)))
      .filter(file => file.endsWith('.css'))
      .map(file => `styles/themes/${file}`)
      .sort()

    const listed = [
      ...new Set(themes.flatMap(theme => (theme.stylesheet?.startsWith('styles/themes/') ? [theme.stylesheet] : [])))
    ].sort()

    expect(listed).toEqual(files)
    expect(themes.find(theme => theme.id === 'glass')?.stylesheet).toBe('styles/effects/glass.css')
    expect(themes.find(theme => theme.id === 'default')?.stylesheet).toBeNull()
  })

  it('applies each theme through a selector its stylesheet declares', async () => {
    for (const theme of themes) {
      const css = await readText(`packages/core/${theme.stylesheet ?? 'styles/foundation.css'}`)

      const selectors = [
        ...(theme.presetAttribute ? [`[data-lumen-preset="${theme.presetAttribute}"]`] : []),
        ...(theme.themeAttribute
          ? [`[data-theme="${theme.themeAttribute.light}"]`, `[data-theme="${theme.themeAttribute.dark}"]`]
          : [])
      ]

      expect(selectors.length).toBeGreaterThan(0)

      for (const selector of selectors) expect(css).toContain(selector)
    }
  })

  it('reports self-hosted fonts from each theme or its inherited foundation stack', async () => {
    const foundation = await readText('packages/core/styles/foundation.css')
    const fontStack = (css: string): string | null => /--ui-font:\s*([^;]+);/u.exec(css)?.[1]?.trim() ?? null
    const foundationStack = fontStack(foundation)

    expect(foundationStack).not.toBeNull()
    expect(foundation).toContain('@font-face')

    for (const theme of themes) {
      const css = await readText(`packages/core/${theme.stylesheet ?? 'styles/foundation.css'}`)
      const stack = fontStack(css)
      const inheritsFoundationFaces = stack !== null && stack === foundationStack

      expect(theme.fonts.stack).toBe(stack)
      expect(theme.fonts.selfHosted).toBe(css.includes('@font-face') || inheritsFoundationFaces)
    }

    // Glass shares the foundation's Inter faces instead of registering duplicate font resources.
    expect(await readText('packages/core/styles/effects/glass.css')).not.toContain('@font-face')
    expect(themes.find(theme => theme.id === 'glass')?.fonts).toEqual(
      themes.find(theme => theme.id === 'default')?.fonts
    )
  })

  it('imports every stylesheet through a path its web adapter exports', async () => {
    expect(themes.filter(theme => !theme.stylesheet).flatMap(theme => theme.imports)).toEqual([])

    for (const theme of themes.filter(candidate => candidate.stylesheet)) {
      const stylesheet = theme.stylesheet ?? ''

      expect(theme.imports.map(entry => entry.packageName).sort()).toEqual(Object.keys(adapterDirectories).sort())

      for (const entry of theme.imports) {
        const directory = adapterDirectories[entry.packageName] ?? ''
        const target = (await packageExports(directory))[`./${stylesheet}`]

        expect(entry.statement).toBe(`import '${entry.packageName}/${stylesheet}'`)
        expect(typeof target).toBe('string')
        await expect(readText(`${directory}/${String(target)}`)).resolves.not.toBe('')
      }
    }
  })

  it('names native theme APIs that the adapters export', async () => {
    const reactNativeExports = await packageExports('packages/react-native')
    const swift = await readText('packages/swift/Sources/LumenUI/NamedThemes.generated.swift')
    const compose = await readText('packages/compose/src/main/kotlin/com/santi020k/lumen/NamedThemes.generated.kt')
    const dioxus = await readText('packages/dioxus/src/theme.rs')

    const reactNativeThemes = Object.keys(reactNativeExports)
      .filter(key => key.startsWith('./themes/'))
      .map(key => key.slice('./themes/'.length))
      .sort()

    const listedReactNativeThemes = themes
      .filter(theme => theme.native.some(entry => entry.platform === 'react-native' && entry.api.endsWith('Theme')))
      .map(theme => theme.id)
      .sort()

    expect(listedReactNativeThemes).toEqual(reactNativeThemes)

    const declarations = themes.flatMap(theme =>
      theme.native.flatMap(entry => {
        if (entry.platform === 'swiftui' && entry.api.startsWith('LumenNamedTheme.')) {
          return [
            { source: swift, text: `static let ${entry.api.slice('LumenNamedTheme.'.length)} = LumenNamedTheme(` }
          ]
        }

        if (entry.platform === 'compose' && entry.api.startsWith('LumenNamedThemes.')) {
          return [{ source: compose, text: `val ${entry.api.slice('LumenNamedThemes.'.length)} = LumenNamedTheme(` }]
        }

        return entry.platform === 'dioxus'
          ? [{ source: dioxus, text: `Self::${entry.api.slice('LumenPreset::'.length)} => "${theme.id}",` }]
          : []
      })
    )

    for (const [platform, prefix] of [
      ['swiftui', 'LumenNamedTheme.'],
      ['compose', 'LumenNamedThemes.']
    ] as const) {
      expect(
        themes
          .filter(theme => theme.native.some(entry => entry.platform === platform && entry.api.startsWith(prefix)))
          .map(theme => theme.id)
          .sort()
      ).toEqual(reactNativeThemes)
    }

    expect(
      themes
        .filter(theme => theme.native.some(entry => entry.platform === 'dioxus'))
        .map(theme => theme.id)
        .sort()
    ).toEqual(['aura', 'classic', 'default', 'dots', 'luminous', 'mono', 'paper', 'signal', 'studio', 'voltage'])

    for (const declaration of declarations) expect(declaration.source).toContain(declaration.text)

    expect(themes.find(theme => theme.id === 'santi020k-mono')?.native).toEqual([])
    expect(themes.find(theme => theme.id === 'glass')?.native.map(entry => entry.platform)).not.toContain('dioxus')
  })

  it('reports HSL key colors for both schemes and a readable summary', () => {
    const { text } = getTokens()

    for (const theme of themes) {
      for (const scheme of ['light', 'dark'] as const) {
        for (const role of ['brand', 'canvas', 'ink'] as const) expect(theme.colors[scheme][role]).toMatch(hslChannels)
      }

      expect(text).toContain(`- ${theme.id}: ${theme.label}`)
    }

    expect(text).toContain(`## Themes (${themes.length})`)
    expect(text).toContain('lumen_get_setup')
    expect(text).toContain('data-lumen-preset="voltage"')
    expect(text).toContain('data-lumen-preset="studio"')
    expect(text).toContain('data-lumen-preset="aura"')
    expect(text).toContain('--ui-brand-fill')
    expect(text).not.toContain('React Native paperTheme')
  })

  it('lists compact theme summaries by default', () => {
    const tokens = defaultTokens()

    expect(JSON.stringify(tokens).length).toBeLessThan(8000)
    expect(tokens.themes.map(theme => theme.id)).toEqual(themes.map(theme => theme.id))

    for (const summary of tokens.themes) {
      expect(Object.keys(summary).sort()).toEqual([
        'description',
        'id',
        'kind',
        'label',
        'presetAttribute',
        'stylesheet',
        'themeAttribute'
      ])
    }
  })

  it('returns one theme in full when a theme is named', () => {
    const paper = themes.find(theme => theme.id === 'paper')
    const result = getTokens({ theme: 'paper' })

    expect(result.isError).toBeUndefined()
    expect(result.data).toEqual({ found: true, theme: paper })
    expect(result.text).toContain('# Paper theme (paper)')
    expect(result.text).toContain('React Native paperTheme')
    expect(result.text).toContain('Colors (HSL channels)')
    expect(result.text).toContain("import '@santi020k/lumen-react/styles/themes/paper.css'")
    expect(JSON.stringify(result.data).length).toBeLessThan(JSON.stringify(defaultTokens()).length)
  })

  it('matches a theme by label, case and surrounding space', () => {
    const result = getTokens({ theme: '  Santi020k Mono ' })

    expect(result.data).toMatchObject({ found: true, theme: { id: 'santi020k-mono' } })
  })

  it('names the valid theme ids for an unknown theme', () => {
    const result = getTokens({ theme: 'neon' })

    expect(result.isError).toBe(true)
    expect(result.data).toEqual({
      found: false,
      message: result.text,
      themes: themes.map(theme => theme.id)
    })
    expect(result.text).toBe(`Unknown theme "neon". Theme ids: ${themes.map(theme => theme.id).join(', ')}.`)
  })

  it('resolves themes the same way in lumen_get_setup', () => {
    expect(getSetup({ target: 'react', theme: 'Paper' }).data).toMatchObject({
      found: true,
      setup: { theme: { id: 'paper' } }
    })
  })

  it('builds theme metadata from the canonical scoped Santi palettes', async () => {
    const script = `
      import { readFile } from 'node:fs/promises'
      import { fileURLToPath } from 'node:url'
      import { buildThemes } from ${JSON.stringify(new URL('../scripts/themes-setup-data.mjs', import.meta.url).href)}

      const root = new URL(${JSON.stringify(repoRoot.href)})
      const tokenDocument = JSON.parse(await readFile(new URL('tokens/lumen.tokens.json', root), 'utf8'))
      const fontCatalog = JSON.parse(await readFile(new URL('fonts/lumen.fonts.json', root), 'utf8'))
      const themes = await buildThemes({ fontCatalog, repoRoot: fileURLToPath(root), tokenDocument })

      console.log(JSON.stringify(themes.filter(theme => theme.id.startsWith('santi020k')).map(({ id, colors }) => ({ id, colors }))))
    `
    const { stdout } = await executeFile(process.execPath, ['--input-type=module', '--eval', script])
    const generated: unknown = JSON.parse(stdout)

    expect(generated).toEqual(
      themes.filter(theme => theme.id.startsWith('santi020k')).map(({ id, colors }) => ({ id, colors }))
    )
  })

  it('derives default colors from the token document', () => {
    const data = loadLumenData()
    const fallback = themes.find(theme => theme.id === 'default')

    expect(fallback?.colors.light.canvas).toBe(data.tokens.colors.canvas)
    expect(fallback?.fonts).toMatchObject({ family: 'Inter', selfHosted: true })
  })
})
