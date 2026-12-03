import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

import { nativeComponentOutputSchema } from './contracts.js'
import { loadLumenData } from './data.js'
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

describe('focused platform setup', () => {
  it('installs the ArkUI pilot from source without suggesting npm publication or CLI scaffolding', () => {
    const setup = setupFor({
      components: ['Button', 'Tabs', 'Icon'],
      packageManager: 'npm',
      target: 'harmonyos',
      theme: 'default'
    })

    expect(setup.label).toContain('pilot')
    expect(setup.install.commands).toEqual(['ohpm install'])
    expect(setup.install.snippets[0]?.code).toContain('file:../path/to/lumen/packages/arkui')
    expect(setup.install.notes.join(' ')).toContain('Unpublished pilot')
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
    expect(setup.install.snippets[0]?.code).toContain('.product(name: "LumenWidgetUI",')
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
    expect(setup.cli).toBeNull()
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

  it.each(['harmonyos', 'widgetkit', 'wearos'] as const)(
    'limits %s to its real default appearance and native composition',
    target => {
      const setup = setupFor({ target, theme: 'default' })

      expect(setup.availableThemes).toEqual(['default'])
      expect(setup.theme?.code?.code).toBeTruthy()
      expect(getSetup({ target, theme: 'glass' }).data.found).toBe(false)
      expect(getSetup({ target, theme: 'paper' }).data.found).toBe(false)
      expect(getSetup({ recipe: 'scheduler', target }).text).toContain('editable web starters')
    }
  )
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

    expect(widgets.data.components.find(component => component.id === 'widget-text')?.supportedPlatforms).toEqual([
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
    const repoFile = (path: string) => readFile(new URL(`../../../${path}`, import.meta.url), 'utf8')
    const [arkExports, arkTheme, wearSource, widgetSource] = await Promise.all([
      repoFile('packages/arkui/Index.ets'),
      repoFile('packages/arkui/src/main/ets/theme/LumenTheme.ets'),
      repoFile('packages/compose/wear/src/main/kotlin/com/santi020k/lumen/wear/WearComponents.kt'),
      repoFile('packages/swift-widget/Sources/LumenWidgetUI/WidgetComponents.swift')
    ])
    const entries = getTokens().data.tokens.themes.find(theme => theme.id === 'default')?.native ?? []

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

    expect(parsed.matches[0]?.usage.harmonyos).toContain('LumenIcon({ name: LumenIconName.Trash })')
    expect(parsed.matches[0]?.usage.widgetkit).toBeNull()
    expect(parsed.matches[0]?.usage.wearos).toContain('LumenIconName.Trash')
    expect(icons.text).toContain('SF Symbols')
    expect(icons.text).toContain('unpublished pilot includes the shared Lucide and brand catalog')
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
    ['harmonyos', 'harmonyos', 'unpublished pilot'],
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
