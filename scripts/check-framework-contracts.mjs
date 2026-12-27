import { readFile } from 'node:fs/promises'

import ts from 'typescript'

import { resolveLumenSidebarCollapse } from '../packages/core/src/sidebar.ts'

const componentSource = await readFile(new URL('../packages/core/src/components.ts', import.meta.url), 'utf8')

const componentCatalogSource =
  componentSource.match(/export const lumenComponentNames = \[([\s\S]*?)\] as const/)?.[1] ?? ''

const componentNames = [...componentCatalogSource.matchAll(/^ {2}'([^']+)',?$/gm)].map(match => match[1])

const [
  elementsDefineSource,
  elementsGranularSource,
  reactComponentsSource,
  reactHooksSource,
  reactServerComponentsSource
] = await Promise.all([
  Promise.all(
    // Chart and phone elements load on demand from their own modules.
    ['define', 'consumer-behaviors', 'editorial-behaviors', 'chart-elements', 'phone-elements'].map(name =>
      readFile(new URL(`../packages/elements/src/${name}.ts`, import.meta.url), 'utf8')
    )
  ).then(sources => sources.join('\n')),
  Promise.all(
    [
      'ai-surfaces',
      'badge',
      'banner',
      'button',
      'button-link',
      'card',
      'character-count',
      'combobox',
      'content-lists',
      'foundations',
      'dashboard',
      'headers',
      'heading-anchor',
      'device-frame',
      'dialog-form',
      'dots',
      'dot-effects',
      'dot-art',
      'dot-views',
      'field',
      'form-layout',
      'image-comparison',
      'inline-edit',
      'media-viewport',
      'media-selection',
      'motion-toggle',
      'load-more',
      'page-nav',
      'qr-code',
      'reorderable-list',
      'route-progress',
      'search-dialog',
      'seat-map',
      'voice-recorder',
      'secret-value',
      'selection-bar',
      'selection-card',
      'settings-row',
      'sidebar',
      'sidebar-item',
      'site-chrome',
      'split-text',
      'status-display',
      'status-dot',
      'timer',
      'swipe-card',
      'install-command',
      'terminal',
      'world-map',
      'workspace-panel',
      'timeline',
      'virtual-list',
      'thread',
      'visual-interactions',
      'marquee',
      'share-links',
      'testimonial',
      'text-roll',
      'scroll-motion'
    ].map(name => readFile(new URL(`../packages/elements/src/components/${name}.ts`, import.meta.url), 'utf8'))
  ).then(sources => sources.join('\n')),
  Promise.all(
    [
      'selection-card',
      'editorial-controls',
      'dialog',
      'reading-navigation',
      'label',
      'card',
      'input',
      'ai-surfaces',
      'device-frame',
      'amount-field',
      'attachments',
      'banner',
      'bullet-chart',
      'comparison-chart',
      'combobox',
      'components',
      'data-table',
      'expanded-charts',
      'field-error',
      'labelled-field',
      'managed-form',
      'dashboard',
      'change-summary',
      'character-count',
      'dots',
      'dot-effects',
      'dot-art',
      'dot-views',
      'form-layout',
      'image-comparison',
      'inline-edit',
      'media-viewport',
      'media-selection',
      'motion-toggle',
      'search-dialog',
      'seat-map',
      'voice-recorder',
      'secret-value',
      'sidebar',
      'site-header',
      'split-text',
      'timer',
      'world-map',
      'interval-charts',
      'virtual-list',
      'thread',
      'visual-interactions',
      'marquee',
      'share-links',
      'testimonial',
      'text-roll',
      'install-command',
      'install-command-line',
      'install-managers',
      'terminal',
      'qr-code',
      'reorderable-list',
      'selection-bar',
      'swipe-card',
      'heading-anchor',
      'load-more',
      'route-progress',
      'scroll-motion'
    ].map(name => readFile(new URL(`../packages/react/src/${name}.tsx`, import.meta.url), 'utf8'))
  ).then(sources => sources.join('\n')),
  Promise.all([
    ...['hooks', 'rich-text-editor'].map(name =>
      readFile(new URL(`../packages/react/src/${name}.tsx`, import.meta.url), 'utf8')
    ),
    readFile(new URL('../packages/react/src/dialog-controller.ts', import.meta.url), 'utf8')
  ]).then(sources => sources.join('\n')),
  readFile(new URL('../packages/react/src/server-components.tsx', import.meta.url), 'utf8')
])

const elementsSource = `${elementsDefineSource}\n${elementsGranularSource}`
const reactSource = `${reactComponentsSource}\n${reactHooksSource}\n${reactServerComponentsSource}`

const exceptions = {
  CardContent: 'ui-card__content',
  CardDescription: 'ui-card__description',
  CardFooter: 'ui-card__footer',
  CardHeader: 'ui-card__header',
  CardTitle: 'ui-card__title',
  NativeSelect: 'ui-select',
  SiteFooterGroup: 'ui-site-footer__group'
}

const slug = name =>
  name
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace('qrcode', 'qr-code')

const failures = []

for (const name of componentNames) {
  const astroSource = await readFile(new URL(`../packages/astro/components/${name}.astro`, import.meta.url), 'utf8')

  const rootClass = exceptions[name] ?? `ui-${slug(name)}`

  for (const [framework, source] of [
    ['Astro', astroSource],
    ['React', reactSource],
    ['Elements', elementsSource]
  ]) {
    if (!source.includes(rootClass)) {
      failures.push(`${framework} ${name} is missing the shared ${rootClass} class contract`)
    }
  }
}

const sharedBehaviorAttributes = [
  'data-ui-alert-dialog',
  'data-ui-anchor',
  'data-ui-calendar',
  'data-ui-carousel',
  'data-ui-cascader',
  'data-ui-character-count',
  'data-ui-combobox',
  'data-ui-command',
  'data-ui-context-menu',
  'data-ui-date-picker',
  'data-ui-date-range-picker',
  'data-ui-dialog',
  'data-ui-dialog-form',
  'data-ui-drawer',
  'data-ui-dropdown-menu',
  'data-ui-field',
  'data-ui-file-upload',
  'data-ui-heading-anchor',
  'data-ui-hover-card',
  'data-ui-inline-edit',
  'data-ui-input-otp',
  'data-ui-list-box',
  'data-ui-load-more',
  'data-ui-menubar',
  'data-ui-mentions',
  'data-ui-navigation-menu',
  'data-ui-popover',
  'data-ui-popconfirm',
  'data-ui-password-field',
  'data-ui-radio-group',
  'data-ui-reorderable-list',
  'data-ui-resizable',
  'data-ui-rich-text-editor',
  'data-ui-route-progress',
  'data-ui-schedule',
  'data-ui-seat-map',
  'data-ui-select',
  'data-ui-selection-bar',
  'data-ui-sheet',
  'data-ui-sidebar',
  'data-ui-site-header',
  'data-ui-speed-dial',
  'data-ui-swipe-card',
  'data-ui-tabs',
  'data-ui-theme-builder',
  'data-ui-timer',
  'data-ui-toast',
  'data-ui-toggle',
  'data-ui-toggle-group',
  'data-ui-toolbar',
  'data-ui-tour',
  'data-ui-transfer',
  'data-ui-tree',
  'data-ui-tree-select',
  'data-ui-virtual-list'
]

const allAstroSource = (
  await Promise.all(
    componentNames.map(name => readFile(new URL(`../packages/astro/components/${name}.astro`, import.meta.url), 'utf8'))
  )
).join('\n')

// Sidebar supplies its conditional runtime attributes through the core resolver. Follow only
// that explicit import and root spread; an unused helper import or a type declaration is not
// evidence that the rendered component supplies the behavior contract.
const astroSidebarSource = await readFile(
  new URL('../packages/astro/components/Sidebar.astro', import.meta.url),
  'utf8'
)
const sidebarFrontmatterEnd = astroSidebarSource.indexOf('\n---', 3)
const sidebarFrontmatter = ts.createSourceFile(
  'Sidebar.ts',
  astroSidebarSource.slice(3, sidebarFrontmatterEnd),
  ts.ScriptTarget.Latest,
  true
)
const importsSidebarResolver = sidebarFrontmatter.statements.some(statement => {
  if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) return false
  if (statement.moduleSpecifier.text !== '@santi020k/lumen-core' || statement.importClause?.isTypeOnly) return false

  const bindings = statement.importClause?.namedBindings

  return (
    bindings &&
    ts.isNamedImports(bindings) &&
    bindings.elements.some(
      binding =>
        !binding.isTypeOnly &&
        binding.name.text === 'resolveLumenSidebarCollapse' &&
        (binding.propertyName?.text ?? binding.name.text) === 'resolveLumenSidebarCollapse'
    )
  )
})
// Leave a separator between fragments so a comment cannot join them into a new delimiter.
const stripHtmlComments = source => {
  let markup = ''
  let cursor = 0

  while (cursor < source.length) {
    const open = source.indexOf('<!--', cursor)

    if (open === -1) {
      markup += source.slice(cursor)
      break
    }

    markup += `${source.slice(cursor, open)} `
    const close = source.indexOf('-->', open + 4)

    if (close === -1) break
    cursor = close + 3
  }

  return markup
}
const sidebarMarkup = stripHtmlComments(astroSidebarSource.slice(sidebarFrontmatterEnd + 4))
const sidebarRootStart = sidebarMarkup.indexOf('<aside')
const sidebarRoot = sidebarMarkup.slice(sidebarRootStart, sidebarMarkup.indexOf('>', sidebarRootStart) + 1)
const spreadsSidebarResolver = /\{\s*\.\.\.resolveLumenSidebarCollapse\(\s*collapse\s*\)\s*\}/u.test(sidebarRoot)
const helperSuppliesSidebarBehavior =
  importsSidebarResolver &&
  spreadsSidebarResolver &&
  resolveLumenSidebarCollapse('sheet')['data-ui-sidebar'] === '' &&
  !Object.hasOwn(resolveLumenSidebarCollapse('none'), 'data-ui-sidebar') &&
  !Object.hasOwn(resolveLumenSidebarCollapse(undefined), 'data-ui-sidebar')

for (const attribute of sharedBehaviorAttributes) {
  for (const [framework, source] of [
    ['Astro', allAstroSource],
    ['React', reactSource],
    ['Elements', elementsSource]
  ]) {
    const suppliedByHelper = framework === 'Astro' && attribute === 'data-ui-sidebar' && helperSuppliesSidebarBehavior

    if (!source.includes(attribute) && !suppliedByHelper) {
      failures.push(`${framework} is missing the shared ${attribute} behavior contract`)
    }
  }
}

if (failures.length) {
  throw new Error(`Framework contract parity failed:\n${failures.join('\n')}`)
}

process.stdout.write(
  `Checked ${componentNames.length} component class contracts and ${sharedBehaviorAttributes.length} behavior contracts across Astro, React, and Elements.\n`
)
