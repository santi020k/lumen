// Misspelled names exercise the suggestion paths.
// cspell:ignore Buton Dialg jarr papr schedulr zzzzqqq
// cspell:words bunx
import { readFile } from 'node:fs/promises'

import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { describe, expect, test as it } from 'vitest'

import { type LumenData, type LumenSetupTarget, loadLumenData, lumenSetupTargets } from './data.js'
import { parseImportStatements } from './imports.js'
import { createLumenServer } from './server.js'
import {
  getSetup,
  type LumenSetupArgs,
  type LumenSetupDetails,
  lumenPackageManagers,
  lumenSetupOutputSchema,
  maxSetupNameLength,
  suggestNames
} from './setup.js'

const setupFor = (args: LumenSetupArgs, data?: LumenData): LumenSetupDetails => {
  const result = getSetup(args, data)

  if (!result.data.found) throw new Error(`Expected a setup for ${args.target}: ${result.data.message}`)

  expect(result.isError).toBeUndefined()

  return result.data.setup
}

const failureFor = (args: LumenSetupArgs) => {
  const result = getSetup(args)

  if (result.data.found) throw new Error(`Expected ${JSON.stringify(args)} to fail`)

  expect(result.isError).toBe(true)

  return { ...result.data, text: result.text }
}

const adapterVersion = (setup: LumenSetupDetails, name: string): string | undefined =>
  setup.packages.find(entry => entry.role === 'adapter' && entry.name === name)?.version

describe('lumen_get_setup targets', () => {
  const data = loadLumenData()

  it.each(lumenSetupTargets)('returns complete, schema-valid setup for %s', target => {
    const result = getSetup({ target })

    expect(lumenSetupOutputSchema.safeParse(result.data).success).toBe(true)

    const setup = setupFor({ target })
    const snapshot = data.setup.targets[target]

    expect(setup.target).toBe(target)
    expect(setup.label).toBe(snapshot.label)
    expect(setup.docs).toMatch(
      /^https:\/\/(?:lumen\.santi020k\.com\/docs\/|github\.com\/santi020k\/lumen\/blob\/main\/docs\/)/
    )
    expect(setup.runtime.steps.length).toBeGreaterThan(0)
    expect(setup.verification.length).toBeGreaterThan(1)
    expect(setup.theme).toBeNull()
    expect(setup.availableThemes).toContain('default')
    expect(result.text).toContain(`# Lumen setup: ${snapshot.label}`)
    expect(result.text).toContain('## Verify')

    for (const entry of snapshot.packages) expect(adapterVersion(setup, entry.name)).toBe(entry.version)

    for (const entry of snapshot.packages.filter(candidate => Object.hasOwn(data.meta.packageVersions, candidate.name)))
      expect(entry.version).toBe(data.meta.packageVersions[entry.name])
  })

  it('installs web adapters at their exact snapshot versions with mounted runtimes', () => {
    const astro = setupFor({ target: 'astro' })
    const react = setupFor({ target: 'react' })
    const elements = setupFor({ target: 'elements' })

    expect(astro.install.commands).toEqual([
      `pnpm add @santi020k/lumen-astro@${data.meta.packageVersions['@santi020k/lumen-astro']}`
    ])
    expect(astro.styles.imports).toEqual([])
    expect(astro.runtime.code?.code).toContain("import UIPrimitives from '@santi020k/lumen-astro/runtime'")
    expect(astro.runtime.code?.code).toContain('<UIPrimitives />')
    expect(astro.requirements).toContain('astro >=5 (peer, provided by the app)')

    expect(react.styles.imports).toEqual(["import '@santi020k/lumen-react/styles/foundation.css'"])
    // Without components, setup sends agents to the per-component stylesheets, not the full catalog.
    expect(react.styles.notes.join(' ')).toContain('lumen_get_components lists the stylesheets')
    expect(react.styles.notes.join(' ')).toContain("Keep '@santi020k/lumen-react/styles.css' for prototypes")
    expect(react.styles.notes.join(' ')).not.toContain('for the complete catalog instead')
    expect(setupFor({ components: ['Dialog'], target: 'react' }).styles.notes.join(' ')).not.toContain(
      'lumen_get_components lists the stylesheets'
    )
    expect(react.runtime.steps.join(' ')).toContain('Do not mount Astro UIPrimitives')
    expect(react.runtime.code).toBeNull()

    expect(elements.runtime.code?.code).toBe(
      "import { defineLumenElements } from '@santi020k/lumen-elements/define'\n\ndefineLumenElements()"
    )
  })

  it('returns Dioxus, React Native, SwiftUI and Compose install facts from their packages', () => {
    const dioxus = setupFor({ target: 'dioxus' })
    const reactNative = setupFor({ target: 'react-native' })
    const swift = setupFor({ target: 'swiftui' })
    const compose = setupFor({ target: 'compose' })

    expect(dioxus.install.commands).toEqual(['cargo add lumen-dioxus'])
    const dioxusVersion = data.meta.packageVersions['lumen-dioxus']
    expect(dioxus.install.snippets[0]?.code).toContain(
      `lumen-dioxus = "${dioxusVersion?.split('.').slice(0, 2).join('.')}"`
    )
    expect(dioxus.runtime.code?.code).toContain('use lumen_dioxus::prelude::*;')
    expect(dioxus.runtime.code?.code).toContain('LumenStyles {}')
    expect(dioxus.cli).toBeNull()
    // The Dioxus contracts add lumen-dioxus to meta.packageVersions, so its version is checked like the npm packages.
    expect(dioxus.verification.join(' ')).toContain('lumen_check_compatibility')
    expect(dioxus.verification.join(' ')).toContain(`lumen-dioxus ${dioxusVersion}`)

    const gpui = setupFor({ target: 'gpui', theme: 'studio' })

    expect(gpui.install.commands).toEqual(['cargo add lumen-gpui-theme'])
    expect(gpui.install.notes.join(' ')).toContain('`gpui-kit` 1.0')
    const gpuiVersion = data.meta.packageVersions['lumen-gpui-theme']
    expect(gpui.install.snippets[0]?.code).toContain(
      `lumen-gpui-theme = "${gpuiVersion?.split('.').slice(0, 2).join('.')}"`
    )
    expect(gpui.runtime.code?.code).toContain('preset.theme_set_json()')
    expect(gpui.theme?.code?.code).toContain('LumenPreset::Studio')
    expect(gpui.cli).toBeNull()
    expect(gpui.verification.join(' ')).toContain(`lumen-gpui-theme ${gpuiVersion}`)

    expect(reactNative.install.commands[0]).toContain('@santi020k/lumen-react-native@')
    expect(reactNative.install.commands[0]).toContain('"react-native-svg@>=12 <16"')
    expect(reactNative.runtime.code?.code).toContain('<LumenProvider')
    expect(reactNative.styles).toEqual({ imports: [], notes: ['No stylesheet import is needed.'], pageBase: null })

    expect(swift.install.commands).toEqual([])
    expect(swift.install.snippets[0]?.language).toBe('swift')
    expect(swift.install.snippets[0]?.code).toContain(`"${data.meta.packageVersions.LumenUI}"`)
    expect(swift.runtime.code?.code).toContain('import LumenUI')

    expect(compose.install.snippets[0]?.code).toContain(
      `com.santi020k:lumen-compose:${data.meta.packageVersions['com.santi020k:lumen-compose']}`
    )
    expect(compose.requirements.join(' ')).toMatch(/minSdk \d+/)
    expect(compose.requirements).toContain('Android compileSdk 37.1 or newer')
    expect(compose.runtime.code?.code).toContain('LumenTheme {')
  })

  it('includes the optional native picker only for requests that import the datetime entry', () => {
    const picker = '@react-native-community/datetimepicker'
    const setup = setupFor({
      components: ['Date field', 'Date range field', 'Time field'],
      packageManager: 'npm',
      target: 'react-native'
    })

    expect(setup.install.commands[0]).toContain(`"${picker}@>=9.1 <10"`)
    expect(setup.packages.find(entry => entry.name === picker)?.optional).toBe(false)
    expect(setup.requirements.join(' ')).not.toContain(picker)
    expect(setupFor({ components: ['Button'], target: 'react-native' }).install.commands[0]).not.toContain(picker)
  })

  it('selects the gpui-kit desktop crate for controls and keeps theme-only setup independent', () => {
    const setup = setupFor({
      components: ['button', 'Tree', 'Button', 'code-diff', 'PromptComposer', 'SourceCitation'],
      target: 'gpui',
      theme: 'paper'
    })

    expect(lumenSetupOutputSchema.safeParse({ found: true, setup }).success).toBe(true)
    expect(adapterVersion(setup, 'lumen-gpui')).toBe(data.meta.packageVersions['lumen-gpui'])
    expect(setup.install.snippets[0]?.code).toContain('gpui-kit = "1.0"')
    expect(setup.install.notes.join(' ')).toContain('lumen-gpui-ce')
    expect(setup.runtime.code?.code).toContain('.detach_and_log_err(cx)')
    expect(setup.theme?.code?.code).toContain('LumenGpuiOptions::new(LumenPreset::Paper)')
    expect(setup.components.map(component => component.name)).toEqual([
      'Button',
      'Tree',
      'CodeDiff',
      'PromptComposer',
      'SourceCitation'
    ])
    expect(setup.components[1]?.setup.join(' ')).toContain('on_expanded_change')
    expect(setup.components[2]?.imports).toEqual(['use lumen_gpui::CodeDiff;'])
    expect(setup.verification.join(' ')).not.toContain('Theme::update')
    expect(failureFor({ components: ['Buton'], target: 'gpui' }).suggestions).toContain('Button')
    expect(adapterVersion(setupFor({ components: [], target: 'gpui' }), 'lumen-gpui')).toBeUndefined()
  })

  it('points native icon examples at the optional catalog products', () => {
    const swift = setupFor({ components: ['Icon'], target: 'swiftui' })
    const compose = setupFor({ components: ['Icon'], target: 'compose' })

    expect(swift.components[0]?.setup.join(' ')).toContain('.product(name: "LumenIcons", package: "lumen-swift")')
    expect(compose.components[0]?.setup.join(' ')).toContain('com.santi020k:lumen-compose-icons')
    expect(compose.components[0]?.setup.join(' ')).toContain('import com.santi020k.lumen.LumenIcons')
    expect(adapterVersion(swift, 'LumenIcons')).toBeUndefined()
    expect(adapterVersion(compose, 'com.santi020k:lumen-compose-icons')).toBeUndefined()
  })

  it('shows the additional Swift product for phone fields', () => {
    const setup = setupFor({ components: ['Phone input'], target: 'swiftui' })

    expect(setup.install.snippets[1]?.code).toContain('.product(name: "LumenPhone", package: "lumen-swift")')
    expect(setupFor({ target: 'swiftui' }).install.snippets).toHaveLength(1)
  })

  it('installs the Compose add-ons selected by the components and keeps the base example self-contained', () => {
    const base = setupFor({ target: 'compose' })
    const setup = setupFor({ components: ['phone-input', 'qr-code'], target: 'compose' })
    const version = data.meta.packageVersions['com.santi020k:lumen-compose']
    const gradle = setup.install.snippets.map(snippet => snippet.code).join('\n')

    expect(base.runtime.code?.code).not.toContain('LumenIcons')
    expect(base.install.snippets).toHaveLength(1)

    for (const name of ['com.santi020k:lumen-compose-phone', 'com.santi020k:lumen-compose-qr']) {
      expect(adapterVersion(base, name)).toBeUndefined()
      expect(adapterVersion(setup, name)).toBe(version)
      expect(setup.components.find(component => component.packageName === name)?.setup[0]).toContain(
        `implementation("${name}:${version}")`
      )
      expect(gradle).toContain(`implementation("${name}:${version}")`)
      expect(setup.verification.join(' ')).toContain(`${name} ${version}`)
    }
  })

  it('omits the CLI commands the lumen CLI does not support', () => {
    const native = setupFor({ target: 'swiftui' })
    const web = setupFor({ target: 'astro' })

    expect(native.cli?.commands.map(entry => entry.command)).toEqual([
      'pnpm exec lumen create --framework swiftui --cwd ./my-app --dry-run'
    ])
    expect(web.cli?.commands.map(entry => entry.command)).toEqual([
      'pnpm exec lumen init --framework astro',
      'pnpm exec lumen create --framework astro --cwd ./my-app --dry-run'
    ])
    expect(web.packages.find(entry => entry.role === 'cli')).toMatchObject({
      name: '@santi020k/lumen',
      optional: true,
      version: data.setup.cli.version
    })
  })
})

describe('lumen_get_setup package managers', () => {
  const versions = loadLumenData().meta.packageVersions
  const react = `@santi020k/lumen-react@${versions['@santi020k/lumen-react']}`
  const cli = `@santi020k/lumen@${loadLumenData().setup.cli.version}`

  it.each([
    ['pnpm', `pnpm add ${react}`, `pnpm add -D ${cli}`, 'pnpm exec lumen'],
    ['npm', `npm install ${react}`, `npm install -D ${cli}`, 'npx lumen'],
    ['yarn', `yarn add ${react}`, `yarn add -D ${cli}`, 'yarn lumen'],
    ['bun', `bun add ${react}`, `bun add --dev ${cli}`, 'bunx lumen']
  ] as const)('builds %s install and CLI commands', (packageManager, install, cliInstall, runLumen) => {
    const setup = setupFor({ packageManager, recipe: 'scheduler', target: 'react' })

    expect(setup.packageManager).toBe(packageManager)
    expect(setup.install.commands).toEqual([install])
    expect(setup.cli?.install).toBe(cliInstall)
    const notes = setup.cli?.notes.join(' ')
    expect(notes).toContain('^5.9.0 || ^6.0.0')
    expect(notes).toContain(cliInstall.replaceAll(cli, 'typescript@6'))
    expect(notes).toContain('npm:@typescript/typescript6')
    expect(setup.cli?.commands.every(entry => entry.command.startsWith(`${runLumen} `))).toBe(true)
    expect(setup.recipe?.command).toBe(`${runLumen} add scheduler --target react`)
  })

  it('defaults to pnpm and ignores the package manager for Swift, Gradle and Cargo installs', () => {
    expect(setupFor({ target: 'elements' }).packageManager).toBe('pnpm')

    for (const target of ['swiftui', 'compose', 'dioxus'] satisfies LumenSetupTarget[]) {
      const installs = lumenPackageManagers.map(packageManager => setupFor({ packageManager, target }).install)

      expect(new Set(installs.map(install => JSON.stringify(install))).size).toBe(1)
    }
  })
})

describe('lumen_get_setup appearance', () => {
  it('states dark mode, the theme switch, presets and density for web targets', () => {
    const react = setupFor({ target: 'react' }).appearance.join('\n')

    expect(react).toContain('data-theme="dark"')
    expect(react).toContain('prefers-color-scheme')
    expect(react).toContain('ThemeScript from @santi020k/lumen-react/server')
    expect(react).toContain('useThemeToggle')
    expect(react).toContain('data-lumen-preset')
    expect(react).toContain('data-ui-density="compact"')
    // An app's "Comfortable" setting is the unset default, not the larger root data-ui-density="comfortable".
    expect(react).toContain('Unset is the default')
    expect(react).toContain('map an app setting named "comfortable" or "default" to unset')
    expect(react).toContain('default appearance on <html> in the root document')
    expect(setupFor({ target: 'astro' }).appearance.join('\n')).toContain('UIPrimitives')
    expect(setupFor({ target: 'elements' }).appearance.join('\n')).toContain('<lumen-theme-toggle>')
    expect(getSetup({ target: 'react' }).text).toContain('## Appearance')
  })

  it('leaves native targets to their own theme setup', () => {
    expect(setupFor({ target: 'swiftui' }).appearance).toEqual([])
  })
})

describe('lumen_get_setup themes', () => {
  it('imports a stylesheet theme from the selected web adapter and sets its preset', () => {
    const react = setupFor({ target: 'react', theme: 'paper' })
    const astro = setupFor({ target: 'astro', theme: 'Lumen Classic' })

    expect(react.theme).toMatchObject({ id: 'paper', kind: 'stylesheet-theme' })
    expect(react.theme?.code?.code).toContain("import '@santi020k/lumen-react/styles/themes/paper.css'")
    expect(react.theme?.steps.join(' ')).toContain('data-lumen-preset="paper"')
    expect(react.cli?.commands.some(entry => entry.command.includes('--theme paper'))).toBe(true)

    expect(astro.theme?.id).toBe('classic')
    expect(astro.theme?.code?.code).toBe(
      '---\nimport \'@santi020k/lumen-astro/styles/themes/classic.css\'\n---\n\n<html lang="en" data-lumen-preset="classic">'
    )
    expect(astro.theme?.steps.join(' ')).toContain('self-hosts Montserrat')
    expect(astro.cli?.notes.join(' ')).toContain('lumen create accepts --theme')
  })

  it('applies data-theme themes, core presets and the foundation default', () => {
    const santi = setupFor({ target: 'elements', theme: 'santi020k' })
    const glass = setupFor({ target: 'react', theme: 'GLASS' })
    const fallback = setupFor({ target: 'astro', theme: 'default' })

    expect(santi.theme?.steps.join(' ')).toContain('data-theme="santi020k-light" or "santi020k-dark"')
    expect(santi.theme?.code?.code).toContain("import '@santi020k/lumen-elements/styles/themes/santi020k.css'")
    expect(glass.theme).toMatchObject({ id: 'glass', kind: 'core-preset' })
    expect(glass.theme?.code?.code).toContain("import '@santi020k/lumen-react/styles/effects/glass.css'")
    expect(glass.theme?.steps.join(' ')).toContain('self-hosts Inter')
    expect(fallback.theme?.code).toBeNull()
    expect(fallback.theme?.steps.join(' ')).toContain('no extra stylesheet')
  })

  it('uses each native theme API', () => {
    expect(setupFor({ target: 'react-native', theme: 'luminous' }).theme?.code?.code).toBe(
      'import { luminousTheme } from \'@santi020k/lumen-react-native/themes/luminous\'\n\n<LumenProvider scheme="system" definition={luminousTheme}>'
    )
    expect(setupFor({ target: 'react-native', theme: 'luminous' }).theme?.steps.join(' ')).toContain(
      'lumenThemeFontSources(luminousTheme)'
    )
    expect(setupFor({ target: 'react-native', theme: 'glass' }).theme?.code?.code).toContain(
      '<LumenProvider preset="glass" scheme="system">'
    )
    expect(setupFor({ target: 'react-native', theme: 'default' }).theme?.steps.join(' ')).toContain(
      'lumenThemeFonts.inter.source'
    )
    // The React Native glass preset keeps the system font, unlike the web glass preset.
    expect(setupFor({ target: 'react-native', theme: 'glass' }).theme?.steps.join(' ')).not.toContain(
      'lumenThemeFonts.inter'
    )
    expect(setupFor({ target: 'swiftui', theme: 'luminous' }).theme?.code?.code).toContain(
      '.lumenThemeScope(.luminous)'
    )
    expect(setupFor({ target: 'swiftui', theme: 'glass' }).theme?.code?.code).toContain(
      '.lumenTheme(LumenTheme(preset: .glass, scheme: .system))'
    )
    expect(setupFor({ target: 'compose', theme: 'santi020k' }).theme?.code?.code).toContain(
      'LumenThemeScope(LumenNamedThemes.Santi020k)'
    )
    expect(setupFor({ target: 'compose', theme: 'glass' }).theme?.code?.code).toContain(
      'LumenTheme(preset = LumenThemePreset.Glass)'
    )
    expect(setupFor({ target: 'dioxus', theme: 'luminous' }).theme?.code?.code).toContain(
      'LumenTheme { preset: LumenPreset::Luminous'
    )
  })

  it('rejects unknown themes with suggestions and themes a target lacks', () => {
    const unknown = failureFor({ target: 'react', theme: 'luminous!' })
    const unavailable = failureFor({ target: 'dioxus', theme: 'glass' })
    const webOnly = failureFor({ target: 'swiftui', theme: 'santi020k-mono' })

    expect(unknown.found).toBe(false)
    expect(unknown.message).toContain('Unknown theme "luminous!"')
    expect(unknown.suggestions).toEqual(['luminous'])
    expect(unknown.text).toContain('Suggestions: luminous.')
    expect(unavailable.message).toContain('not available for Dioxus')
    expect(unavailable.suggestions).not.toContain('glass')
    expect(webOnly.suggestions).toContain('santi020k')
  })
})

describe('lumen_get_setup components and recipes', () => {
  it('resolves component names case-insensitively to imports and selective CSS', () => {
    const setup = setupFor({ components: ['BUTTON', 'data table', 'DATATABLE', 'dialog'], target: 'react' })

    expect(setup.components.map(component => component.name)).toEqual(['Button', 'DataTable', 'Dialog'])
    expect(setup.styles.imports).toEqual([
      "import '@santi020k/lumen-react/styles/foundation.css'",
      "import '@santi020k/lumen-react/styles/components/button.css'",
      "import '@santi020k/lumen-react/styles/components/data-table.css'",
      "import '@santi020k/lumen-react/styles/components/dialog.css'"
    ])
    // Dialog runs useDialog itself: its example composes the parts and passes open and onOpenChange.
    const dialogImports = setup.components.find(component => component.name === 'Dialog')?.imports.join('\n') ?? ''

    expect(dialogImports).toContain('DialogClose')
    expect(dialogImports).toContain('DialogTitle')
    expect(dialogImports).not.toContain('useDialog')
    expect(setup.runtime.steps.join(' ')).not.toContain('useDialog (Dialog)')
  })

  it('returns complete import statements for multi-line examples such as DropdownMenu', () => {
    const imports = setupFor({ components: ['DropdownMenu'], target: 'react' }).components[0]?.imports ?? []

    expect(imports).not.toContain('import {')
    expect(imports.join('\n')).toContain('DropdownMenuContent')
    expect(imports.every(statement => statement.endsWith("from '@santi020k/lumen-react'"))).toBe(true)
  })

  it.each(['astro', 'react', 'elements'] as const)('returns only complete %s component imports', target => {
    const data = loadLumenData()

    for (const component of data.components.filter(candidate => candidate.frameworks[target])) {
      for (const statement of setupFor({ components: [component.name], target }).components[0]?.imports ?? []) {
        expect(parseImportStatements(statement)).toEqual({ incomplete: false, statements: [statement] })
      }
    }
  })

  it('adds a page base that paints the document for React and Elements', async () => {
    const foundation = await readFile(new URL('../../core/styles/foundation.css', import.meta.url), 'utf8')

    for (const token of ['--canvas:', '--ink:', '--ui-font:']) expect(foundation).toContain(token)

    for (const target of ['react', 'elements'] as const) {
      const setup = setupFor({ components: ['Button'], target })

      expect(setup.styles.pageBase).toEqual({
        code: 'body {\n  margin: 0;\n  background: hsl(var(--canvas));\n  color: hsl(var(--ink));\n  font-family: var(--ui-font);\n}',
        language: 'css'
      })
      expect(setup.styles.notes.at(-1)).toContain('Add pageBase once')
      expect(setup.verification.join(' ')).toContain('page base paints the body')
      expect(getSetup({ components: ['Button'], target }).text).toContain('```css\nbody {')
    }

    for (const target of lumenSetupTargets.filter(candidate => candidate !== 'react' && candidate !== 'elements')) {
      expect(setupFor({ target }).styles.pageBase).toBeNull()
    }
  })

  it('keeps Astro CSS automatic and reports which components need the runtime', () => {
    const interactive = setupFor({ components: ['Dialog', 'Button'], target: 'astro' })
    const staticOnly = setupFor({ components: ['Button'], target: 'astro' })

    expect(interactive.styles.imports).toEqual([])
    expect(interactive.components.every(component => component.styleImports.length === 0)).toBe(true)
    expect(interactive.runtime.steps).toContain('Needed by Dialog.')
    expect(staticOnly.runtime.code).toBeNull()
    expect(staticOnly.runtime.steps.join(' ')).toContain('need no runtime')
  })

  it('scopes Elements registration and maps native components to their packages', () => {
    const elements = setupFor({ components: ['card', 'Input'], target: 'elements' })
    const wear = setupFor({ components: ['Wearable action'], target: 'compose' })
    const swift = setupFor({ components: ['button'], target: 'swiftui' })

    expect(elements.runtime.code?.code).toContain("defineLumenElements(['Card', 'Input'])")
    expect(elements.styles.imports).toContain("import '@santi020k/lumen-elements/styles/components/input.css'")
    expect(swift.components[0]?.imports).toEqual(['import LumenUI'])
    expect(wear.components[0]?.packageName).toBe('com.santi020k:lumen-compose-wear')
    expect(wear.components[0]?.setup[0]).toMatch(/^Install com\.santi020k:lumen-compose-wear: /)
    expect(wear.packages.some(entry => entry.name === 'com.santi020k:lumen-compose-wear')).toBe(true)
  })

  it('returns suggestions for unknown components and rejects unavailable ones', () => {
    const unknown = failureFor({ components: ['Buton', 'Dialg', 'zzzzqqq'], target: 'react' })
    const native = failureFor({ components: ['Screen'], target: 'swiftui' })
    const data = loadLumenData()
    const withoutReactButton = {
      ...data,
      components: data.components.map(component =>
        component.name === 'Button'
          ? { ...component, frameworks: { ...component.frameworks, react: false } }
          : component
      )
    }
    const unavailable = getSetup({ components: ['Button'], target: 'react' }, withoutReactButton)

    expect(unknown.suggestions).toEqual(['Button', 'Dialog'])
    expect(unknown.message).toContain('"zzzzqqq" (no close match)')
    expect(unknown.message).toContain('lumen_list_components')
    expect(native.message).toContain('Screen is not available for SwiftUI')
    expect(unavailable.isError).toBe(true)
    expect(unavailable.text).toContain('Button is not available for React')
  })

  it('rejects Dioxus components without a crate contract and imports each from its contract', () => {
    const data = loadLumenData()
    const withoutDioxusButton = {
      ...data,
      components: data.components.map(component =>
        component.name === 'Button' && component.dioxus
          ? { ...component, dioxus: { ...component.dioxus, available: false } }
          : component
      )
    }
    const unavailable = getSetup({ components: ['Button'], target: 'dioxus' }, withoutDioxusButton)
    const unknown = failureFor({ components: ['Buton'], target: 'dioxus' })
    const card = setupFor({ components: ['Card'], target: 'dioxus' })

    expect(unavailable.isError).toBe(true)
    expect(unavailable.text).toContain('Button is not available for Dioxus')
    expect(unknown.message).toContain('lumen_list_components with framework "dioxus"')
    expect(card.components[0]?.imports).toEqual([
      data.components.find(component => component.name === 'Card')?.dioxus?.importStatement
    ])
  })

  it('installs recipes only where the CLI supports them', () => {
    const recipe = setupFor({ recipe: 'Article Reading', target: 'react' })

    expect(recipe.recipe?.command).toBe('pnpm exec lumen add article-reading --target react')
    expect(recipe.recipe?.instructions.length).toBeGreaterThan(0)
    expect(failureFor({ recipe: 'schedulr', target: 'react' }).suggestions).toEqual(['scheduler'])
    expect(failureFor({ recipe: 'editorial', target: 'react' }).message).toContain('supports astro')
    expect(failureFor({ recipe: 'scheduler', target: 'dioxus' }).message).toContain('web starters')
  })

  it.each([{ components: [] }, { components: ['Button'] }] as const)(
    'includes the Astro recipe runtime alongside $components',
    ({ components }) => {
      const setup = setupFor({ components, recipe: 'scheduler', target: 'astro' })

      expect(setup.components.map(component => component.name)).toEqual([
        ...components,
        'Schedule',
        'Agenda',
        'Calendar',
        'DatePicker'
      ])
      expect(setup.runtime.code?.code).toContain('<UIPrimitives />')
      expect(setup.runtime.steps.join(' ')).toContain('Schedule')
      expect(setup.runtime.steps.join(' ')).toContain('Calendar')
      expect(setup.runtime.steps.join(' ')).toContain('DatePicker')
      expect(setup.styles.imports).toEqual([])
    }
  )

  it.each([{ components: [] }, { components: ['Button'] }] as const)(
    'includes React and Elements recipe requirements alongside $components',
    ({ components }) => {
      const react = setupFor({ components, recipe: 'scheduler', target: 'react' })
      const elements = setupFor({ components, recipe: 'scheduler', target: 'elements' })

      for (const setup of [react, elements]) {
        const { target } = setup

        expect(setup.styles.imports).toEqual([
          `import '@santi020k/lumen-${target}/styles/foundation.css'`,
          ...(components.length > 0 ? [`import '@santi020k/lumen-${target}/styles/components/button.css'`] : []),
          `import '@santi020k/lumen-${target}/styles/components/schedule.css'`,
          `import '@santi020k/lumen-${target}/styles/components/agenda.css'`,
          `import '@santi020k/lumen-${target}/styles/components/calendar.css'`,
          `import '@santi020k/lumen-${target}/styles/components/date-picker.css'`
        ])
      }

      const names = [...components, 'Schedule', 'Agenda', 'Calendar', 'DatePicker']

      expect(elements.runtime.code?.code).toContain(
        `defineLumenElements([${names.map(name => `'${name}'`).join(', ')}])`
      )
      expect(react.runtime.code).toBeNull()
      expect(react.runtime.steps.join(' ')).toContain('useSchedule (Schedule)')
      expect(react.runtime.steps.join(' ')).toContain('useCalendar (Calendar)')
    }
  )

  it('deduplicates recipe and explicit component aliases before composing setup', () => {
    const setup = setupFor({
      components: ['calendar', 'CALENDAR', 'Button'],
      recipe: 'scheduler',
      target: 'elements'
    })

    expect(setup.components.map(component => component.name)).toEqual([
      'Calendar',
      'Button',
      'Schedule',
      'Agenda',
      'DatePicker'
    ])
    expect(setup.runtime.code?.code).toContain(
      "defineLumenElements(['Calendar', 'Button', 'Schedule', 'Agenda', 'DatePicker'])"
    )
    expect(setup.styles.imports.filter(statement => statement.endsWith("/calendar.css'"))).toHaveLength(1)
  })

  it('rejects recipes whose components are missing or unavailable for the target', () => {
    const data = loadLumenData()
    const missing = getSetup(
      { recipe: 'scheduler', target: 'react' },
      { ...data, components: data.components.filter(component => component.name !== 'Calendar') }
    )
    const unavailable = getSetup(
      { components: ['Button'], recipe: 'scheduler', target: 'react' },
      {
        ...data,
        components: data.components.map(component =>
          component.name === 'Calendar'
            ? { ...component, frameworks: { ...component.frameworks, react: false } }
            : component
        )
      }
    )

    expect(missing.isError).toBe(true)
    expect(missing.text).toContain('"Calendar"')
    expect(unavailable.isError).toBe(true)
    expect(unavailable.text).toContain('Calendar is not available for React')
  })

  it('bounds suggestion work for adversarial input lengths', () => {
    const names = loadLumenData().components.map(component => component.name)
    const started = performance.now()

    expect(suggestNames('b'.repeat(100_000), names)).toEqual([])
    expect(suggestNames('x'.repeat(maxSetupNameLength), names)).toEqual([])
    expect(suggestNames('', names)).toEqual([])
    expect(suggestNames('Buton', names)).toContain('Button')
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('lumen_get_setup over MCP', () => {
  const withClient = async (callback: (client: Client) => Promise<void>) => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'lumen-mcp-setup-tests', version: '1.0.0' })
    const server = createLumenServer({ structured: true })

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

    try {
      await callback(client)
    } finally {
      await client.close()

      if (server.isConnected()) await server.close()
    }
  }

  it('registers a read-only tool after lumen_get_recipe with a strict input schema', async () => {
    await withClient(async client => {
      const { tools } = await client.listTools()
      const names = tools.map(tool => tool.name)
      const tool = tools.find(entry => entry.name === 'lumen_get_setup')

      expect(names.indexOf('lumen_get_setup')).toBe(names.indexOf('lumen_get_recipe') + 1)
      expect(tool?.annotations).toMatchObject({ readOnlyHint: true, title: 'Get Lumen setup steps' })
      expect(tool?.inputSchema).toMatchObject({ additionalProperties: false, required: ['target'] })
      expect(tool?.outputSchema).toBeDefined()

      const extra = await client.callTool({ arguments: { target: 'react', unexpected: true }, name: 'lumen_get_setup' })
      const tooMany = await client.callTool({
        arguments: { components: Array.from({ length: 21 }, () => 'Button'), target: 'react' },
        name: 'lumen_get_setup'
      })

      expect(extra.isError).toBe(true)
      expect(tooMany.isError).toBe(true)
    })
  })

  it('returns schema-valid structured content for every target', async () => {
    const sampleComponents = (target: LumenSetupTarget): string[] | undefined => {
      if (target === 'gpui' || target === 'dioxus') return ['Button']
      if (target === 'widgetkit') return ['Widget text']
      if (target === 'wearos') return ['Wearable action']

      return ['button']
    }

    await withClient(async client => {
      for (const target of lumenSetupTargets) {
        const components = sampleComponents(target)
        const result = await client.callTool({
          arguments: {
            ...(components ? { components } : {}),
            target,
            theme: 'default'
          },
          name: 'lumen_get_setup'
        })

        expect(result.isError, `${target}: ${JSON.stringify(result.content)}`).toBe(false)
        expect(lumenSetupOutputSchema.safeParse(result.structuredContent).success).toBe(true)
        expect(result.structuredContent).toMatchObject({ found: true, setup: { target, theme: { id: 'default' } } })
      }
    })
  })

  it('preserves domain errors with suggestions', async () => {
    await withClient(async client => {
      const result = await client.callTool({ arguments: { target: 'react', theme: 'papr' }, name: 'lumen_get_setup' })

      expect(result.isError).toBe(true)
      expect(result.structuredContent).toMatchObject({ found: false, suggestions: ['paper'] })
    })
  })
})
