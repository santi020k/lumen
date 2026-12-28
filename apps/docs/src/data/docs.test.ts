import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { lumenComponentBehavior, lumenComponentNames } from '@santi020k/lumen-core'
import { describe, expect, test as it } from 'vitest'

import { buildSnippets } from '../lib/snippets'

import { componentExampleVariantNames, componentExampleVariants } from './component-example-variants'
import {
  componentCollections,
  componentDocs,
  figmaLibraryUrl,
  frameworkGuides,
  frameworkSetups,
  getFigmaComponentUrl,
  glassComponentNames,
  glassSurfaceExamples,
  globalStyleSetups,
  themeSetups
} from './docs'

const staleAttributePatterns = [
  'data-dialog-trigger',
  'data-popover-trigger',
  'data-popover-content',
  'data-menu-trigger',
  'data-collapsible-trigger',
  'data-collapsible-content',
  'data-command-item'
]

const dataDirectory = dirname(fileURLToPath(import.meta.url))
const examplesDirectory = join(dataDirectory, '..', 'examples')
const publicDirectory = join(dataDirectory, '..', '..', 'public')
const pagesDirectory = join(dataDirectory, '..', 'pages')

const exampleFileNames = readdirSync(examplesDirectory)
  .filter(fileName => fileName.endsWith('.astro'))
  .map(fileName => fileName.replace('.astro', ''))

const sortByName = (names: readonly string[]) => [...names].sort((a, b) => a.localeCompare(b))
const documentedComponentNames = lumenComponentNames

describe('component docs snippets', () => {
  it.each([
    { component: 'DatePicker', attribute: 'editable', frameworks: ['react'] },
    { component: 'DropdownMenu', attribute: 'DropdownMenuRowActions', frameworks: ['react'] },
    { component: 'NumberField', attribute: 'stepper', frameworks: ['astro', 'react'] },
    { component: 'NumberField', attribute: 'decrement-label / increment-label', frameworks: ['elements'] },
    { component: 'AmountField', attribute: 'currencyPrefix', frameworks: ['astro', 'react'] },
    { component: 'SectionHeader', attribute: 'title', frameworks: ['astro', 'react'] },
    { component: 'SectionHeader', attribute: 'actions', frameworks: ['astro', 'react'] },
    { component: 'SectionHeader', attribute: 'heading', frameworks: ['elements'] },
    { component: 'SectionHeader', attribute: 'help-mode', frameworks: ['elements'] },
    { component: 'SectionHeader', attribute: 'data-slot', frameworks: ['elements'] }
  ])('limits $component $attribute to its supported frameworks', ({ component, attribute, frameworks }) => {
    const rows = componentDocs.find(doc => doc.name === component)?.apiReference
    expect(rows?.find(row => row.attribute === attribute)?.frameworks).toEqual(frameworks)
  })

  it('scopes native Combobox submission and selection callbacks to React', () => {
    const rows = componentDocs.find(component => component.name === 'Combobox')?.apiReference
    for (const prop of ['nativeSelect', 'commitExact', 'filterOption', 'noOptionsMessage', 'onValueChange']) {
      expect(rows?.find(row => row.attribute === prop)?.frameworks).toEqual(['react'])
    }
    expect(rows?.find(row => row.attribute === 'clearLabel')?.description).toContain('onValueChange in select mode')
  })

  it('document every user-facing component exactly once', () => {
    expect(componentDocs.map(component => component.name)).toEqual(documentedComponentNames)
  })

  it('include a live example file for every documented component', () => {
    expect(sortByName(exampleFileNames)).toEqual(
      sortByName([...documentedComponentNames, 'WorldMapSolid', 'WorldMapRegions', ...componentExampleVariantNames])
    )
  })

  it('attach variant examples to documented components with unique headings', () => {
    const documented = new Set<string>(documentedComponentNames)
    const variants = Object.entries(componentExampleVariants).flatMap(([name, entries]) =>
      (entries ?? []).map(entry => ({ ...entry, name }))
    )

    expect(variants.length).toBeGreaterThan(0)
    expect(variants.every(variant => documented.has(variant.name))).toBe(true)
    expect(new Set(variants.map(variant => variant.id)).size).toBe(variants.length)
    expect(new Set(componentExampleVariantNames).size).toBe(componentExampleVariantNames.length)
  })

  it('distinguish commonly confused component families', () => {
    const overlappingComponents = [
      'Alert',
      'Badge',
      'Callout',
      'Combobox',
      'Dialog',
      'DialogForm',
      'Eyebrow',
      'FloatingBadge',
      'Item',
      'Meter',
      'NativeSelect',
      'Note',
      'Pill',
      'Popover',
      'Progress',
      'Schedule',
      'Select',
      'Sheet',
      'Switch',
      'Toast',
      'Toggle',
      'Tooltip'
    ]

    for (const name of overlappingComponents) {
      const component = componentDocs.find(entry => entry.name === name)

      expect(component?.guidance?.when, `${name} needs "use it when" guidance`).toBeTruthy()
      expect(component?.guidance?.distinction, `${name} needs comparison guidance`).toBeTruthy()
    }
  })

  it('documents adapter differences beside their examples', () => {
    for (const name of [
      'AnimatedPortrait',
      'ButtonLink',
      'Combobox',
      'CoverImage',
      'Dialog',
      'DialogForm',
      'Parallax',
      'PhoneInput',
      'Tabs',
      'Textarea',
      'ThemeToggle',
      'Toast',
      'ViewProgress'
    ]) {
      const component = componentDocs.find(entry => entry.name === name)

      expect(component?.adapterNotes?.some(note => note.framework === 'React')).toBe(true)
    }

    expect(componentDocs.find(entry => entry.name === 'PieChart')?.adapterNotes?.[0]?.text).toContain(
      'array containing its series'
    )
  })

  it('keeps clipped Parallax examples covered at every offset', () => {
    const source = readFileSync(join(examplesDirectory, 'Parallax.astro'), 'utf8')

    const clippedTags = [...source.matchAll(/<Parallax\b[^>]*>/g)]
      .map(match => match[0])
      .filter(tag => /\sclip[\s>]/.test(tag))

    expect(clippedTags.length).toBeGreaterThan(0)

    for (const tag of clippedTags) {
      const matches = [...tag.matchAll(/\s(from|to|zoom)=\{(-?\d+(?:\.\d+)?)\}/g)]
      const props = new Map(matches.map(match => [match[1], Number(match[2])] as const))
      // Zoom scales around the center, so each edge gains (zoom - 1) / 2 of the height to cover the travel.
      const travel = Math.max(Math.abs(props.get('from') ?? -6), Math.abs(props.get('to') ?? 6)) / 100

      expect(props.get('zoom') ?? 1).toBeGreaterThanOrEqual(1 + 2 * travel)
    }
  })

  it('points React ErrorState readers at ErrorBoundary', () => {
    const errorState = componentDocs.find(entry => entry.name === 'ErrorState')

    expect(errorState?.adapterNotes?.find(note => note.framework === 'React')?.text).toContain('ErrorBoundary')
    expect(errorState?.guidance?.distinction).toContain('ErrorBoundary')
  })

  it('group similar components into valid comparison collections', () => {
    const documentedNames = new Set(componentDocs.map(component => component.name))

    for (const collection of componentCollections) {
      expect(collection.names.length, `${collection.title} should compare multiple components`).toBeGreaterThan(1)

      for (const name of collection.names) {
        expect(documentedNames.has(name), `${collection.title} references unknown component ${name}`).toBe(true)
      }
    }
  })

  it('documents native keyboard interactions without requiring the Astro runtime for selection cards', () => {
    for (const name of ['CheckboxCard', 'RadioCard'] as const) {
      expect(lumenComponentBehavior[name].astro).toBe('none')
      expect(componentDocs.find(component => component.name === name)?.keyboardInteractions?.length).toBeGreaterThan(0)
    }
  })

  it('link documented Figma components to their exact design nodes', () => {
    expect(getFigmaComponentUrl()).toBe(figmaLibraryUrl)
    expect(new Set(componentDocs.map(component => component.name))).toEqual(new Set(lumenComponentNames))
    const mappedComponents = componentDocs.filter(component => component.figmaNodeId !== undefined)
    expect(new Set(mappedComponents.map(component => component.figmaNodeId)).size).toBe(mappedComponents.length)
    expect(
      componentDocs
        .filter(component => component.figmaNodeId === undefined)
        .map(component => component.name)
        .sort()
    ).toEqual([
      'AnimationTimeline',
      'AppHeader',
      'Banner',
      'CanvasToolbar',
      'CharacterCount',
      'CheckboxCard',
      'ChoiceList',
      'DialogForm',
      'DotAudio',
      'DotBorder',
      'DotBurst',
      'DotChart',
      'DotConstellation',
      'DotCounter',
      'DotCursor',
      'DotDissolve',
      'DotDrawing',
      'DotField',
      'DotFlow',
      'DotGeometry',
      'DotGlobe',
      'DotGradient',
      'DotIllustration',
      'DotImage',
      'DotMagnet',
      'DotMorph',
      'DotPageTransition',
      'DotPhysics',
      'DotPoster',
      'DotProgress',
      'DotReadingProgress',
      'DotReveal',
      'DotScene',
      'DotScramble',
      'DotScroll',
      'DotSequence',
      'DotShape',
      'DotSignature',
      'DotSpectrum',
      'DotStatus',
      'DotSurface',
      'DotText',
      'DotTicker',
      'DotTrail',
      'DotTransition',
      'DotTypography',
      'DotVeil',
      'DotWave',
      'FeatureGrid',
      'FieldGroup',
      'FormActions',
      'FormSection',
      'FormattedNumber',
      'GradientEditor',
      'HeadingAnchor',
      'Hero',
      'InlineEdit',
      'InstallCommand',
      'KeyframeEditor',
      'LoadMore',
      'Marquee',
      'MessageActions',
      'MotionToggle',
      'PageHeader',
      'PageNav',
      'Parallax',
      'PresetGallery',
      'PromptSuggestions',
      'RadioCard',
      'Reasoning',
      'ReorderableList',
      'RouteProgress',
      'SearchDialog',
      'SearchDialogTrigger',
      'SeatMap',
      'SecretValue',
      'SectionHeader',
      'SelectionBar',
      'SettingsRow',
      'ShareLinks',
      'SidebarItem',
      'SidebarTrigger',
      'SiteFooter',
      'SiteFooterGroup',
      'SiteHeader',
      'SplitText',
      'StatGroup',
      'StatusDot',
      'Steps',
      'SwipeCard',
      'Terminal',
      'Testimonial',
      'TestimonialGroup',
      'TextRoll',
      'Thread',
      'Timer',
      'ViewProgress',
      'VoiceRecorder',
      'WorkspacePanel'
    ])

    for (const { figmaNodeId } of mappedComponents) {
      if (figmaNodeId === undefined) throw new Error('Expected a mapped Figma component')
      expect(figmaNodeId).toMatch(/^\d+:\d+$/)
      expect(getFigmaComponentUrl(figmaNodeId)).toBe(`${figmaLibraryUrl}?node-id=${figmaNodeId.replace(':', '-')}`)
    }
  })

  it('only link to existing public assets or static endpoints from examples', () => {
    const localAssetPattern = /\b(?:href|src)="([^"]+)"/g

    for (const fileName of readdirSync(examplesDirectory).filter(file => file.endsWith('.astro'))) {
      const source = readFileSync(join(examplesDirectory, fileName), 'utf8')

      for (const match of source.matchAll(localAssetPattern)) {
        const target = match[1]

        if (!target?.startsWith('/')) continue

        const assetPath = target.replace(/[?#].*$/, '')

        if (!extname(assetPath)) continue

        // Generated downloads, such as the starter ZIP, are served by an Astro endpoint at the same path.
        const exists =
          existsSync(join(publicDirectory, assetPath)) || existsSync(join(pagesDirectory, `${assetPath}.ts`))

        expect(exists, `${fileName} links to ${target}`).toBe(true)
      }
    }
  })

  it('keeps native media and navigation examples usable', () => {
    const imageExample = readFileSync(join(examplesDirectory, 'Image.astro'), 'utf8')
    const linkExample = readFileSync(join(examplesDirectory, 'Link.astro'), 'utf8')
    const skipLinkExample = readFileSync(join(examplesDirectory, 'SkipLink.astro'), 'utf8')
    const formattedDateExample = readFileSync(join(examplesDirectory, 'FormattedDate.astro'), 'utf8')

    expect(imageExample).toContain('src="/logo.svg"')
    expect(imageExample).toContain('alt="Lumen UI logo"')
    expect(imageExample).not.toContain('invertOnDark')
    expect(imageExample).toContain('layout="fixed"')
    expect(imageExample).toContain('width="268"')
    expect(linkExample).toContain('href="/docs"')
    expect(skipLinkExample).toContain('href="#skip-link-demo-target"')
    expect(skipLinkExample).toContain('id="skip-link-demo-target"')
    expect(skipLinkExample).toContain('tabindex="-1"')
    expect(componentDocs.find(component => component.name === 'SkipLink')?.guidance?.when).toContain(
      'first focusable element'
    )
    expect(componentDocs.find(component => component.name === 'SkipLink')?.guidance?.distinction).toContain(
      'main content target'
    )
    expect(formattedDateExample).toContain('datetime="2026-07-23"')
  })

  it('documents the collapsible Sidebar with public triggers instead of a copied Sheet', () => {
    const source = readFileSync(join(examplesDirectory, 'SidebarTrigger.astro'), 'utf8')
    const sidebarIds = [...source.matchAll(/<Sidebar\b[^>]*\sid="([^"]+)"/g)].map(match => match[1])
    const targets = [...source.matchAll(/<SidebarTrigger\b[^>]*\starget="([^"]+)"/g)].map(match => match[1])

    expect(source).toContain('collapse="sheet"')
    expect(source).toContain('slot="leading"')
    expect(source).toContain('action="close"')
    expect(sidebarIds).toHaveLength(1)
    expect(targets).toHaveLength(2)
    expect(new Set(targets)).toEqual(new Set(sidebarIds))

    const reactSnippet = buildSnippets('SidebarTrigger', source).find(snippet => snippet.label === 'React')?.code ?? ''

    expect(reactSnippet).toContain('leading={<SidebarTrigger target="app-nav" />}')
    expect(reactSnippet).toContain('collapse="sheet" id="app-nav"')
    expect(reactSnippet).toContain('<SidebarTrigger action="close" target="app-nav" />')

    for (const name of ['SidebarItem', 'SidebarTrigger']) {
      expect(readFileSync(join(examplesDirectory, `${name}.astro`), 'utf8')).not.toContain('<Sheet')
    }

    const sidebarCollapse = componentDocs
      .find(component => component.name === 'Sidebar')
      ?.apiReference.find(row => row.attribute === 'collapse')

    expect(sidebarCollapse?.values).toBe('"none" | "sheet"')
    expect(sidebarCollapse?.defaultValue).toBe('"none"')
    expect(componentDocs.find(component => component.name === 'SidebarItem')?.guidance?.distinction).toContain(
      'SidebarTrigger'
    )
  })

  it('documents SearchDialog with a fallback link trigger and a provider bound to the same id', () => {
    for (const name of ['SearchDialog', 'SearchDialogTrigger']) {
      const source = readFileSync(join(examplesDirectory, `${name}.astro`), 'utf8')
      const dialogIds = [...source.matchAll(/<SearchDialog\b[^>]*\sid="([^"]+)"/g)].map(match => match[1])
      const targets = [...source.matchAll(/<SearchDialogTrigger\b[^>]*\starget="([^"]+)"/g)].map(match => match[1])
      const boundIds = [...source.matchAll(/bindLumenSearchDialog\('([^']+)'/g)].map(match => match[1])

      expect(dialogIds).toHaveLength(1)
      expect(targets.length).toBeGreaterThan(0)
      expect(boundIds).toHaveLength(1)
      expect(new Set([...targets, ...boundIds])).toEqual(new Set(dialogIds))
      expect(source).toContain('fallbackHref="/')
      expect(source).toContain("from '@santi020k/lumen-astro/search-dialog'")

      const reactSnippet = buildSnippets(name, source).find(snippet => snippet.label === 'React')?.code ?? ''

      expect(reactSnippet).toContain("'use client'")
      expect(reactSnippet).toMatch(/<SearchDialog id="[^"]+" labels=\{[^}]+\}\} search=\{\w+\} \/>/)
    }

    const searchDialog = componentDocs.find(component => component.name === 'SearchDialog')

    expect(searchDialog?.runtimeEvents?.map(event => event.name)).toEqual(['ui:search-dialog-request'])
    expect(searchDialog?.apiReference.find(row => row.attribute === 'shortcut')?.defaultValue).toBe('true')
    expect(searchDialog?.guidance?.distinction).toContain('SearchDialogTrigger')
  })

  it('documents the supported Grid minimum-width contract for each web adapter', () => {
    const grid = componentDocs.find(component => component.name === 'Grid')
    const minimumWidth = grid?.apiReference.find(row => row.attribute === 'minItemWidth')
    const elementsMinimumWidth = grid?.apiReference.find(row => row.attribute === '--ui-grid-min')

    expect(minimumWidth?.frameworks).toEqual(['astro', 'react'])
    expect(minimumWidth?.defaultValue).toBe('16rem')
    expect(minimumWidth?.description).toContain('Astro and React:')
    expect(minimumWidth?.description).toContain('auto mode')
    expect(elementsMinimumWidth?.frameworks).toEqual(['elements'])
    expect(elementsMinimumWidth?.description).toContain('style="--ui-grid-min: 12rem"')
    expect(grid?.adapterNotes?.find(note => note.framework === 'Elements')?.text).toContain(
      '<lumen-grid columns="auto" style="--ui-grid-min: 12rem">'
    )
  })

  it('distinguishes fixed Grid columns from intrinsic responsive columns', () => {
    const grid = componentDocs.find(component => component.name === 'Grid')
    const columns = grid?.apiReference.find(row => row.attribute === 'columns')

    expect(columns?.description).toContain('Numeric counts stay fixed at every width')
    expect(grid?.guidance?.when).toContain('columns="auto"')
    expect(grid?.guidance?.distinction).toContain('grid-template-columns media or container query')
  })

  it('keeps the canonical logo path-based and consistent across surfaces', () => {
    const logoSources = ['favicon.svg', 'icon.svg', 'logo.svg'].map(fileName =>
      readFileSync(join(publicDirectory, fileName), 'utf8')
    )
    const componentSource = readFileSync(join(dataDirectory, '..', 'components', 'LumenLogo.astro'), 'utf8')
    const monogramPath = 'M15 16V47H24 M33 28V40C33 46 36.5 49 42 49S51 46 51 40V28'

    for (const source of [...logoSources, componentSource]) {
      expect(source).toContain(monogramPath)
      expect(source).toContain('cx="51"')
      expect(source).toContain('stroke-width="6.5"')
      expect(source).toContain('stroke-linecap="round"')
      expect(source).not.toContain('M305 0L21 0L21 38Q54 38')
      expect(source).not.toContain('<text')
      expect(source).not.toContain('font-family=')
    }

    // The brand guide keeps the tile free of an inner border in every theme.
    expect(componentSource).toContain('<rect width="64" height="64" rx="14"')
    expect(componentSource.match(/<rect /g)).toHaveLength(1)

    expect(
      readFileSync(join(publicDirectory, '../../../examples/astro-starter/src/assets/lumen-icon.svg'), 'utf8')
    ).toBe(logoSources[1])
  })

  it.each([
    'apps/store-assets/lumen-playground-icon.svg',
    'apps/store-assets/lumen-playground-mark.svg',
    'apps/playground-android/app/src/main/res/drawable/app_icon_foreground.xml',
    'apps/playground-android/wear/src/main/res/drawable/app_icon.xml',
    'apps/playground-android/Store/feature-graphic.svg',
    'apps/playground-arkui/harmony/AppScope/resources/base/media/app_icon.svg',
    'packages/dioxus/examples/shared/sections/motion.rs'
  ])('draws the canonical monogram in hand-maintained mark %s', file => {
    const source = readFileSync(join(publicDirectory, '../../..', file), 'utf8')

    expect(source).toContain('M15 16V47H24 M33 28V40C33 46 36.5 49 42 49S51 46 51 40V28')
    expect(source).not.toMatch(/M305[ ,]0L21[ ,]0/)
  })

  it('keeps Toast as the single documented notification entry point', () => {
    const toastExample = readFileSync(join(examplesDirectory, 'Toast.astro'), 'utf8')

    expect(toastExample).toContain('LumenToast?.create(detail)')
    expect(toastExample).not.toContain('Sonner')
    expect(toastExample).not.toContain("new CustomEvent('ui:toast'")
  })

  it('use the public data-ui runtime attribute contract', () => {
    const examples = componentDocs.map(component => component.example).join('\n')

    for (const attribute of staleAttributePatterns) {
      expect(examples).not.toContain(attribute)
    }
  })

  it('include API reference rows for every component', () => {
    for (const component of componentDocs) {
      expect(component.apiReference.length).toBeGreaterThan(0)
      expect(component.apiReference.map(row => row.attribute)).toContain('class, className')
      expect(component.apiReference.map(row => row.attribute)).toContain('...native attributes')
    }

    const buttonAttributes = componentDocs
      .find(component => component.name === 'Button')
      ?.apiReference.map(row => row.attribute)

    expect(buttonAttributes).toContain('variant')
    expect(buttonAttributes).toContain('size')
  })

  it('document installation and usage for each framework target', () => {
    expect(frameworkSetups.map(setup => setup.id)).toEqual(['astro', 'react', 'elements'])

    for (const setup of frameworkSetups) {
      expect(setup.installCommands.map(command => command.label)).toEqual(['pnpm', 'npm', 'yarn', 'bun'])
      expect(setup.usage).toContain(setup.packageName)
    }

    expect(frameworkSetups.find(setup => setup.id === 'react')?.installCommands[0]?.command).toBe(
      'pnpm add @santi020k/lumen-react'
    )
    expect(frameworkSetups.find(setup => setup.id === 'elements')?.installCommands[0]?.command).toBe(
      'pnpm add @santi020k/lumen-elements'
    )
    expect(frameworkSetups.find(setup => setup.id === 'astro')?.installCommands[0]?.command).toBe(
      'pnpm add @santi020k/lumen-astro'
    )
    expect(frameworkSetups.find(setup => setup.id === 'astro')?.note).toContain(
      'Mount UIPrimitives once in your root layout'
    )
  })

  it('document framework-specific behavior and wrapper guidance', () => {
    expect(frameworkGuides.map(guide => guide.id)).toEqual(['astro', 'react', 'elements'])

    const guideText = frameworkGuides
      .map(guide => `${guide.title}\n${guide.packageName}\n${guide.body.join('\n')}\n${guide.code}`)
      .join('\n')

    expect(guideText).toContain('UIPrimitives')
    expect(guideText).toContain('lumen add recipe-name --target astro')
    expect(guideText).toContain('useDialog')
    expect(guideText).toContain('useContextMenu')
    expect(guideText).toContain('useFormValidation')
    expect(guideText).toContain('useCalendar')
    expect(guideText).toContain('useInputOTP')
    expect(guideText).toContain('useDateRangePicker')
    expect(guideText).toContain('useRichTextEditor')
    expect(guideText).toContain('useSchedule')
    expect(guideText).toContain('useResizable')
    expect(guideText).toContain('lumen add Component --target react')
    expect(guideText).toContain('lumen add recipe-name --target react')
    expect(guideText).toContain('defineLumenElements')
    expect(guideText).toContain('form validation')
    expect(guideText).toContain('calendar grids')
    expect(guideText).toContain('OTP segmentation')
    expect(guideText).toContain('date range syncing')
    expect(guideText).toContain('context menu triggers')
    expect(guideText).toContain('rich text commands')
    expect(guideText).toContain('schedule drag/drop')
    expect(guideText).toContain('resizable pane sizing')
    expect(guideText).toContain('lumen add Component --target elements')
    expect(guideText).toContain('lumen add recipe-name --target elements')
  })

  it('keep component snippets focused on component usage instead of runtime mounting', () => {
    const snippets = buildSnippets(
      'Dialog',
      `---
import { Button, Dialog } from '@santi020k/lumen-astro'
---

<Button data-ui-dialog-trigger="settings">Open settings</Button>
<Dialog id="settings">
  <Button data-ui-dialog-close>Close</Button>
</Dialog>
`
    )

    const astroSnippet = snippets.find(snippet => snippet.label === 'Astro')?.code ?? ''

    expect(astroSnippet).toContain("import { Button, Dialog } from '@santi020k/lumen-astro'")
    expect(astroSnippet).not.toContain('UIPrimitives')
  })

  it('documents automatic Astro CSS, selective styles and the full CSS alternative', () => {
    expect(globalStyleSetups.map(setup => setup.label)).toEqual([
      'Astro + Tailwind',
      'Selective component CSS',
      'Full CSS alternative'
    ])
    const styleSetupCode = globalStyleSetups.map(setup => setup.code).join('\n')

    expect(styleSetupCode).toContain('@santi020k/lumen-react/styles/foundation.css')
    expect(styleSetupCode).toContain('@santi020k/lumen-react/styles/components/button.css')
    expect(globalStyleSetups[0]?.code).not.toContain('/styles.css')
    expect(styleSetupCode).toContain('@santi020k/lumen-react/styles.css')
  })

  it('documents built-in and example theme setup', () => {
    const themeExamples = themeSetups.map(setup => `${setup.description}\n${setup.code}`).join('\n')

    expect(themeSetups.map(setup => setup.label)).toEqual([
      'Default themes',
      'Runtime switch',
      'santi020k website theme'
    ])
    expect(themeExamples).toContain('data-theme')
    expect(themeExamples).toContain('light')
    expect(themeExamples).toContain('dark')
    expect(themeExamples).toContain('styles/themes/santi020k.css')
    expect(themeExamples).toContain('santi020k-light')
    expect(themeExamples).toContain('santi020k-dark')
  })

  it('documents glass support without making it a theme', () => {
    const glassDocs = componentDocs.filter(component => component.glass)
    const glassExampleCode = glassSurfaceExamples.map(example => example.code).join('\n')

    expect(glassDocs.map(component => component.name)).toEqual([...glassComponentNames])
    expect(glassComponentNames.length).toBeGreaterThanOrEqual(30)
    expect(glassDocs.every(component => component.apiReference.some(row => row.attribute === 'glass'))).toBe(true)
    expect(glassComponentNames).toContain('DatePicker')
    expect(glassComponentNames).toContain('Select')
    expect(glassExampleCode).toContain('<Card glass>')
    expect(glassExampleCode).toContain('<Popover glass>')
    expect(glassExampleCode).toContain('<lumen-card glass>')
    expect(glassExampleCode).not.toContain('data-theme')
  })
})
