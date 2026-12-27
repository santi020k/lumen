import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

import { nativeComponentOutputSchema } from './contracts.js'
import { type LumenThemeNativeSnapshot, loadLumenData } from './data.js'
import { iconSearchOutputSchema, searchIcons } from './icons.js'
import { buildPromptText, migratePromptText, reviewPromptText } from './prompts.js'
import { getSetup, type LumenSetupArgs, lumenSetupOutputSchema } from './setup.js'
import { getNativeComponent, getTokens, listNativeComponents } from './tools.js'

const setupFor = (args: LumenSetupArgs) => {
  const result = getSetup(args)

  expect(lumenSetupOutputSchema.safeParse(result.data).success).toBe(true)
  if (!result.data.found) throw new Error(result.data.message)

  return result.data.setup
}

const repoFile = (path: string) => readFile(new URL(`../../../${path}`, import.meta.url), 'utf8')

describe('focused platform setup', () => {
  it('distinguishes the public ArkUI pilot from the pinned preview checkout', async () => {
    const setup = setupFor({
      components: ['Button', 'Tabs', 'Icon'],
      packageManager: 'npm',
      target: 'harmonyos',
      theme: 'default'
    })
    const publishedCommand = 'ohpm install @santi020k/lumen-arkui@6.0.0'

    expect(setup.label).toContain('pilot')
    expect(setup.install.commands).toEqual(['ohpm install'])
    expect(setup.install.snippets[0]?.code).toContain('file:../path/to/lumen/packages/arkui')
    expect(await repoFile('packages/arkui/README.md')).toContain(publishedCommand)
    expect(setup.install.notes.join(' ')).toContain(publishedCommand)
    expect(setup.install.notes.join(' ')).toContain('pin a matching Lumen checkout')
    expect(setup.install.notes.join(' ')).toContain('npm does not distribute ArkUI')
    expect(setup.packages).toContainEqual(
      expect.objectContaining({ ecosystem: 'ohpm', name: '@santi020k/lumen-arkui' })
    )
    expect(setup.components[0]?.imports).toEqual(["import { LumenButton } from '@santi020k/lumen-arkui'"])
    expect(setup.components[1]?.imports).toEqual(["import { LumenTabs } from '@santi020k/lumen-arkui'"])
    expect(setup.components[2]?.imports).toEqual(["import { LumenIcon } from '@santi020k/lumen-arkui'"])
    expect(setup.theme?.code?.code).toContain('fontFamily: LumenFontFamily.Inter')
    expect(setup.theme?.steps.join(' ')).toContain('onFontRegistrationError')
    expect(setup.runtime.code?.code).toContain('Column()')
    expect(setup.runtime.steps.join(' ')).toContain('application-wide')
    expect(setup.cli).toBeNull()
    expect(setup.verification.join(' ')).toContain('DevEco Studio')
    expect(loadLumenData().meta.packageVersions['@santi020k/lumen-arkui']).toBeUndefined()
  })

  it('links the WidgetKit product without importing the application library', () => {
    const setup = setupFor({ components: ['Widget text', 'Widget icon'], target: 'widgetkit' })

    expect(setup.packages.map(entry => entry.name)).toEqual(['LumenWidgetUI'])
    expect(setup.install.notes.join(' ')).toContain('widget extension target')
    expect(setup.install.snippets[0]?.code).toContain('https://github.com/santi020k/lumen-swift')
    expect(setup.install.snippets[0]?.code).toContain('.product(name: "LumenWidgetUI", package: "lumen-swift")')
    expect(setup.install.snippets[0]?.code).not.toContain('.product(name: "LumenUI",')
    expect(setup.components.every(component => component.packageName === 'LumenWidgetUI')).toBe(true)
    expect(setup.runtime.code?.code).toContain('import LumenWidgetUI')
    expect(setup.runtime.code?.code).not.toContain('import LumenUI')
    expect(setup.requirements.join(' ')).toContain('tvOS and visionOS are not part')
    expect(setup.cli).toBeNull()
  })

  it('sets up the dedicated Wear artifact with its actual public import namespace', () => {
    const setup = setupFor({ components: ['Wearable action'], target: 'wearos' })
    const version = loadLumenData().meta.packageVersions['com.santi020k:lumen-compose-wear']

    expect(setup.packages.map(entry => entry.name)).toEqual(['com.santi020k:lumen-compose-wear'])
    expect(setup.install.snippets[0]?.code).toContain(`com.santi020k:lumen-compose-wear:${version}`)
    expect(setup.components[0]?.imports).toEqual(['import com.santi020k.lumen.LumenWearActionButton'])
    expect(setup.runtime.code?.code).toContain('LumenWearTheme {')
    expect(setup.runtime.steps.join(' ')).toContain('application-owned Wear Material theme')
    expect(setup.requirements).toContain('Wear OS minSdk 30')
    expect(setup.requirements).toContain('Android compileSdk 37.1 or newer')
    expect(setup.cli).toBeNull()

    const code = setup.runtime.code?.code ?? ''
    const imports = code.split('\n').filter(line => line.startsWith('import '))

    expect(new Set(imports).size).toBe(imports.length)

    const usage = code
      .split('\n')
      .filter(line => !line.startsWith('import '))
      .join('\n')

    for (const [symbol] of usage.matchAll(/\bLumen[A-Za-z0-9]+\b/gu)) {
      expect(code).toContain(`import com.santi020k.lumen.${symbol}\n`)
    }
  })

  it.each([
    ['widgetkit', 'Button'],
    ['widgetkit', 'Wearable action'],
    ['wearos', 'Button'],
    ['wearos', 'Widget text'],
    ['harmonyos', 'Wearable action']
  ] as const)('rejects %s setup for unavailable %s components', (target, component) => {
    const result = getSetup({ components: [component], target })

    expect(result.isError).toBe(true)
    expect(result.data.found).toBe(false)
    expect(result.text).toContain('not available')
  })

  it('limits WidgetKit to its default appearance and native composition', () => {
    const target = 'widgetkit'
    const setup = setupFor({ target, theme: 'default' })

    expect(setup.availableThemes).toEqual(['default'])
    expect(setup.theme?.code?.code).toBeTruthy()
    expect(getSetup({ target, theme: 'glass' }).data.found).toBe(false)
    expect(getSetup({ target, theme: 'paper' }).data.found).toBe(false)
    expect(getSetup({ recipe: 'scheduler', target }).text).toContain('editable web starters')
  })

  it('matches HarmonyOS setup to the named themes exported by ArkUI', async () => {
    const target = 'harmonyos'
    const setup = setupFor({ target, theme: 'default' })
    const source = await repoFile('packages/arkui/src/main/ets/theme/NamedThemes.generated.ts')
    const names = ['Paper', 'Luminous', 'Voltage', 'Signal', 'Classic', 'Studio', 'Mono', 'Aura', 'Dots', 'Santi020k']

    expect(setup.availableThemes.slice().sort()).toEqual(['default', ...names.map(name => name.toLowerCase())].sort())
    expect(setup.theme?.code?.code).toBeTruthy()
    expect(getSetup({ target, theme: 'glass' }).data.found).toBe(false)
    expect(getSetup({ recipe: 'scheduler', target }).text).toContain('editable web starters')

    for (const name of names) {
      const selected = setupFor({ target, theme: name.toLowerCase() })

      expect(source).toContain(`static readonly ${name}: LumenNamedTheme`)
      expect(selected.theme?.code?.code).toContain(
        "import { LumenTheme, LumenNamedThemes } from '@santi020k/lumen-arkui'"
      )
      expect(selected.theme?.code?.code).toContain(`LumenTheme({ namedTheme: LumenNamedThemes.${name} })`)
    }
  })

  it('matches Wear theme availability to its documented public theme contract', async () => {
    const readme = await repoFile('packages/compose/wear/README.md')
    const setup = setupFor({ target: 'wearos', theme: 'default' })
    const themes = loadLumenData().tokens.themes
    const namedThemes = readme.includes('theme = LumenNamedThemes.Studio')
      ? themes.filter(theme =>
          theme.native.some(entry => entry.platform === 'compose' && entry.api.startsWith('LumenNamedThemes.'))
        )
      : []

    expect(setup.availableThemes.slice().sort()).toEqual(['default', ...namedThemes.map(theme => theme.id)].sort())
    expect(getSetup({ target: 'wearos', theme: 'glass' }).data.found).toBe(false)
    expect(getSetup({ recipe: 'scheduler', target: 'wearos' }).text).toContain('editable web starters')

    expect(setup.theme?.steps.join(' ').includes('bundled Inter')).toBe(namedThemes.length > 0)
    expect(getSetup({ target: 'wearos', theme: 'paper' }).data.found).toBe(
      namedThemes.some(theme => theme.id === 'paper')
    )

    for (const theme of namedThemes) {
      const compose = theme.native.find(entry => entry.platform === 'compose')
      const selected = setupFor({ target: 'wearos', theme: theme.id })

      expect(compose).toBeDefined()
      expect(selected.packages.map(entry => entry.name)).toEqual(['com.santi020k:lumen-compose-wear'])
      expect(selected.theme?.code?.code).toContain(`LumenWearTheme(theme = ${compose?.api})`)
      expect(selected.theme?.code?.code).toContain('import com.santi020k.lumen.LumenNamedThemes')
      expect(selected.theme?.code?.code).not.toContain('import com.santi020k.lumen.LumenThemeScope')
      expect(selected.theme?.steps.join(' ')).toContain('bundled theme fonts')
    }
  })

  it.each([false, true])('honors Wear snapshots with named-theme support %s', namedThemes => {
    const snapshot = loadLumenData()
    const paper: LumenThemeNativeSnapshot = {
      api: 'LumenNamedThemes.Paper',
      importStatement: 'import com.santi020k.lumen.LumenNamedThemes\nimport com.santi020k.lumen.LumenWearTheme',
      notes: [],
      platform: 'wearos',
      usage: 'LumenWearTheme(theme = LumenNamedThemes.Paper) { /* wearable content */ }'
    }
    const data = {
      ...snapshot,
      tokens: {
        ...snapshot.tokens,
        themes: snapshot.tokens.themes.map(theme => ({
          ...theme,
          native: [
            ...theme.native.filter(entry => entry.platform !== 'wearos' || theme.id === 'default'),
            ...(namedThemes && theme.id === 'paper' ? [paper] : [])
          ]
        }))
      }
    }
    const result = getSetup({ target: 'wearos', theme: 'paper' }, data)

    expect(result.data.found).toBe(namedThemes)
    expect(result.text).toContain(namedThemes ? paper.usage : 'not available')
  })
})

describe('platform contracts and metadata', () => {
  it.each(['summary', 'usage', 'source'] as const)(
    'preserves known operating systems in %s native contracts',
    detail => {
      const result = getNativeComponent({ detail, name: 'Widget text', platform: 'swiftui' })
      const parsed = nativeComponentOutputSchema.parse(result.data)

      if (!parsed.found) throw new Error(parsed.message)
      expect(parsed.component.supportedPlatforms).toEqual(['iOS', 'macOS', 'watchOS'])
      expect(result.text).toContain('Supported operating systems: iOS, macOS, watchOS')
    }
  )

  it('lists known OS restrictions without inventing them for common native components', () => {
    const widgets = listNativeComponents({ platform: 'swiftui', query: 'widget' })
    const entries =
      widgets.data.detail === 'descriptions' ? widgets.data.categories.flatMap(group => group.components) : []

    expect(entries.find(component => component.id === 'widget-text')?.supportedPlatforms).toEqual([
      'iOS',
      'macOS',
      'watchOS'
    ])
    expect(widgets.text).toContain('OS: iOS, macOS, watchOS')
    expect(
      getNativeComponent({ name: 'Button', platform: 'swiftui' }).data.component?.supportedPlatforms
    ).toBeUndefined()
  })

  it('documents only exported focused theme APIs and keeps canonical icons unavailable where unsupported', async () => {
    const [arkExports, arkTheme, wearSource, widgetSource] = await Promise.all([
      repoFile('packages/arkui/Index.ets'),
      repoFile('packages/arkui/src/main/ets/theme/LumenTheme.ets'),
      repoFile('packages/compose/wear/src/main/kotlin/com/santi020k/lumen/wear/WearComponents.kt'),
      repoFile('packages/swift-widget/Sources/LumenWidgetUI/WidgetComponents.swift')
    ])
    const defaultTheme = getTokens({ theme: 'default' }).data
    const entries = 'theme' in defaultTheme ? defaultTheme.theme.native : []

    expect(arkExports).toContain('export { LumenTheme }')
    expect(arkExports).toContain('export { LumenIcon }')
    expect(arkExports).toContain('LumenIconName')
    expect(arkExports).toContain('export { LumenFontFamily }')
    expect(arkTheme).toContain('fontFamily: string = LumenFontFamily.Inter')
    expect(arkTheme).toContain('this.getUIContext().getFont().registerFont')
    expect(wearSource).toContain('package com.santi020k.lumen')
    expect(wearSource).toContain('fun LumenWearTheme(')
    expect(widgetSource).toContain('public struct LumenWidgetText:')
    expect(widgetSource).toContain('systemName: String')
    expect(entries.find(entry => entry.platform === 'harmonyos')?.api).toBe('LumenTheme')
    expect(entries.find(entry => entry.platform === 'widgetkit')?.api).toBe('LumenWidgetText')
    expect(entries.find(entry => entry.platform === 'wearos')?.api).toBe('LumenWearTheme')

    const icons = searchIcons({ query: 'trash' })
    const parsed = iconSearchOutputSchema.parse(icons.data)

    if ('framework' in parsed) throw new Error('Expected usage for every target.')

    expect(parsed.matches[0]?.usage.harmonyos).toContain('LumenIcon({ name: LumenIconName.Trash })')
    expect(parsed.matches[0]?.usage.widgetkit).toBeNull()
    expect(parsed.matches[0]?.usage.wearos).toContain('LumenIcons.Trash')
    expect(icons.text).toContain('SF Symbols')
    expect(icons.text).toContain('the pilot includes the shared Lucide and brand catalog')

    const arkIcons = searchIcons({ framework: 'harmonyos', query: 'trash' })
    const widgetIcons = searchIcons({ framework: 'widgetkit', query: 'trash' })

    expect(arkIcons.data.matches[0]).toHaveProperty('code', expect.stringContaining('LumenIconName.Trash'))
    expect(arkIcons.text).toContain('the pilot includes the shared Lucide and brand catalog')
    expect(widgetIcons.data.matches[0]).toMatchObject({ code: null })
    expect(widgetIcons.text).toContain('SF Symbols')
  })
})

describe('focused platform prompts', () => {
  it('keeps the React Native HarmonyOS preview pinned and separate from ArkUI in all workflows', () => {
    const setup = setupFor({ target: 'react-native' })
    const build = buildPromptText({ request: 'A HarmonyOS screen', target: 'react-native' })
    const review = reviewPromptText({ scope: 'A HarmonyOS screen', target: 'react-native' })
    const migrate = migratePromptText({ target: 'react-native', targetVersion: '6.0.0' })

    for (const text of [setup.install.notes.join(' '), build, review, migrate]) {
      expect(text).toContain('docs/harmonyos.md')
      expect(text).toContain('apps/playground-harmony/README.md')
      expect(text).toContain('tuple')
      expect(text).toContain('Expo')
      expect(text).toContain('not the ArkUI pilot')
    }

    expect(setup.verification.join(' ')).toContain('native font registration')
    expect(build).toContain('platform "react-native"')
    expect(build).not.toContain('platform "harmonyos"')
  })

  it.each([
    ['harmonyos', 'harmonyos', 'pilot on ohpm'],
    ['widgetkit', 'swiftui', 'LumenWidgetUI'],
    ['wearos', 'compose', 'com.santi020k:lumen-compose-wear']
  ] as const)('routes %s workflows through %s contracts', (target, platform, boundary) => {
    const build = buildPromptText({ request: 'A status screen', target })
    const review = reviewPromptText({ scope: 'The status screen', target })
    const migrate = migratePromptText({ target, targetVersion: '6.0.0' })

    for (const text of [build, review, migrate]) {
      expect(text).toContain(boundary)
      expect(text).toContain(`platform "${platform}"`)
    }

    expect(build).toContain('lumen_get_native_component')
    expect(build).toContain('Editable web recipes do not support this target')
    expect(build).toContain('lumen_validate checks Astro, React, and Elements only')
    expect(review).toContain('lumen_validate checks web files only')
    expect(migrate).toContain('compile with the target toolchain')
    expect(migrate).not.toContain('run lumen doctor --json')
  })
})
