import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { access, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

import { checkCliWorkflows } from './consumer-cli-workflows.mjs'
import { checkConsumerLinters } from './consumer-linters.mjs'
import { checkMcpRecipes } from './consumer-mcp-recipes.mjs'
import { checkHookFormConsumer } from './react-hook-form-consumer.mjs'
import { checkStarterConsumer } from './starter-consumer.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')
const temporaryRoot = await mkdtemp(join(tmpdir(), 'lumen-consumer-packages-'))
const archiveDirectory = join(temporaryRoot, 'archives')
const consumerDirectory = join(temporaryRoot, 'consumer')

const packageDirectories = [
  { directory: 'lumen', name: '@santi020k/lumen' },
  { directory: 'core', name: '@santi020k/lumen-core' },
  { directory: 'astro', name: '@santi020k/lumen-astro' },
  { directory: 'react', name: '@santi020k/lumen-react' },
  { directory: 'react-hook-form', name: '@santi020k/lumen-react-hook-form' },
  { directory: 'dots', name: '@santi020k/lumen-dots' },
  { directory: 'elements', name: '@santi020k/lumen-elements' },
  { directory: 'icons-brand', name: '@santi020k/lumen-icons-brand' }
]

const subscribeOnly = process.argv.includes('--subscribe-form')
const requestedPackagesSource = process.env.LUMEN_RELEASE_PACKAGES

const requestedPackages =
  !subscribeOnly && requestedPackagesSource ? new Set(JSON.parse(requestedPackagesSource)) : undefined

const run = (command, args, cwd = repositoryRoot, environment = {}) => {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...environment },
    stdio: 'pipe'
  })

  if (result.status !== 0) {
    process.stderr.write(result.stdout)

    process.stderr.write(result.stderr)

    throw new Error(`${command} ${args.join(' ')} failed with status ${result.status}`)
  }

  return result.stdout
}

const checkEditedButton = async () => {
  const buttonArgs = ['node_modules/@santi020k/lumen/bin/lumen.mjs', 'add', 'Button', '--target', 'react']

  run(process.execPath, buttonArgs, consumerDirectory)

  const buttonFile = join(consumerDirectory, 'src/lumen/button.tsx')
  const originalButton = await readFile(buttonFile, 'utf8')
  const customButton = originalButton.replace('<LumenButton {...props}', '<LumenButton data-kind="checkout" {...props}')

  assert.notEqual(customButton, originalButton)

  await writeFile(buttonFile, customButton)

  const review = spawnSync(process.execPath, [...buttonArgs, '--merge'], { cwd: consumerDirectory, encoding: 'utf8' })

  assert.equal(review.status, 1, review.stderr)

  assert.match(review.stdout, /--- local\/src\/lumen\/button\.tsx/)

  assert.match(review.stdout, /\+\+\+ incoming\/src\/lumen\/button\.tsx/)

  assert.equal(await readFile(buttonFile, 'utf8'), customButton)
}

const testCli = !requestedPackages || requestedPackages.has('@santi020k/lumen')
const reactDependencies = ['react@19.2.3', 'react-dom@19.2.3']

const consumerDependencies = subscribeOnly
  ? [...reactDependencies, 'typescript@6.0.3']
  : [
      ...reactDependencies,
      '@hookform/resolvers@5.9.1',
      '@types/node@26.6.4',
      '@types/react@19.2.18',
      '@types/react-dom@19.2.7',
      'astro@7.3.5',
      'jsdom@30.1.1',
      'next@16.3.8',
      'react-hook-form@7.89.0',
      'typescript@6.0.3',
      'yup@1.7.1',
      'zod@4.6.7'
    ]

const checkAstroConsumer = async () => {
  if (testCli) {
    await writeFile(
      join(consumerDirectory, 'astro.config.mjs'),
      "import { lumenBuildReport } from '@santi020k/lumen/vite/build-report'\n" +
        'export default { vite: { plugins: [lumenBuildReport()] } }\n'
    )
  }

  run(
    process.execPath,
    [join(consumerDirectory, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'build'],
    consumerDirectory
  )

  if (!testCli) return

  const graph = JSON.parse(await readFile(join(consumerDirectory, '.cache/lumen/build-report.json'), 'utf8'))

  // Measure packed browser output. A small lazy wrapper alone says nothing about
  // the other chunks a route loads, so report actual assets by the modules they contain.
  let measuredPhone = false
  for (const asset of graph.assets) {
    if (!asset.path.endsWith('.js')) continue
    const modules = asset.imports.map(chain => chain.at(-1))
    const phone = modules.some(name => name?.includes('lumen-astro/runtime/controllers/phone-input.'))
    const relevant = modules.some(
      name =>
        name?.includes('lumen-core/dist/phone-loader.') ||
        name?.includes('lumen-core/dist/icon-loader.') ||
        name?.includes('lumen-elements/dist/chart-elements.')
    )
    if (!phone && !relevant) continue
    const bytes = await readFile(join(consumerDirectory, 'dist', asset.path))
    if (phone) measuredPhone = true
    process.stdout.write(`Packed Astro ${asset.path}: ${bytes.length} bytes, ${gzipSync(bytes).length} gzip\n`)
    if (phone) assert.ok(bytes.length < 500_000, 'Astro phone controller exceeds the 500 kB chunk budget')
  }
  assert.ok(measuredPhone, 'Build report must trace the packed Astro phone controller')

  assert.ok(
    graph.assets.some(asset => asset.imports.some(chain => chain.at(-1)?.startsWith('@santi020k/lumen-elements/'))),
    'Astro client build must trace packed Elements imports'
  )
}

const smoke = async () => {
  await Promise.all([
    mkdir(archiveDirectory, { recursive: true }),
    mkdir(join(consumerDirectory, 'src', 'app'), { recursive: true }),
    mkdir(join(consumerDirectory, 'src', 'pages'), { recursive: true })
  ])

  const publishedPackageSpecs = []
  const fixtures = subscribeOnly
    ? packageDirectories.filter(pkg => ['core', 'lumen', 'react', 'elements'].includes(pkg.directory))
    : packageDirectories

  for (const package_ of fixtures) {
    if (requestedPackages && !requestedPackages.has(package_.name)) {
      const manifest = JSON.parse(
        await readFile(join(repositoryRoot, 'packages', package_.directory, 'package.json'), 'utf8')
      )

      publishedPackageSpecs.push(`${package_.name}@${manifest.version}`)

      continue
    }

    run('pnpm', ['pack', '--pack-destination', archiveDirectory], join(repositoryRoot, 'packages', package_.directory))
  }

  const archives = (await readdir(archiveDirectory))
    .filter(name => name.endsWith('.tgz'))
    .map(name => join(archiveDirectory, name))

  const expectedArchiveCount = requestedPackages
    ? fixtures.filter(package_ => requestedPackages.has(package_.name)).length
    : fixtures.length

  assert.equal(archives.length, expectedArchiveCount)

  await writeFile(
    join(consumerDirectory, 'package.json'),
    `${JSON.stringify({ name: 'lumen-consumer-smoke', private: true, type: 'module' }, null, 2)}\n`
  )

  run(
    'npm',
    [
      'install',
      '--ignore-scripts',
      '--legacy-peer-deps',
      '--no-audit',
      '--no-fund',
      ...archives,
      ...publishedPackageSpecs,
      ...consumerDependencies
    ],
    consumerDirectory
  )

  if (subscribeOnly) {
    const { measureSubscribeForm } = await import('./measure-subscribe-form.mjs')

    await measureSubscribeForm(consumerDirectory)

    // The motion lane installs all three engines alongside these packed dependencies.
    const { checkRecordsBrowser } = await import('./consumer-records-browser.mjs')

    await checkRecordsBrowser(consumerDirectory)

    return
  }

  await writeFile(
    join(consumerDirectory, 'smoke.mjs'),
    `import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { JSDOM } from 'jsdom'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { useForm } from 'react-hook-form'

import { addLumenRegistryItem, lumen } from '@santi020k/lumen'
import { lumenComponentNames } from '@santi020k/lumen-core'
import { renderLumenIconSvg } from '@santi020k/lumen-core/icons'
import { mountDots } from '@santi020k/lumen-dots'
import { registerLumenBrandIcons } from '@santi020k/lumen-icons-brand'
import { Badge, Card } from '@santi020k/lumen-react'
import { ImageComparison } from '@santi020k/lumen-react/components/image-comparison'
import { Icon as StaticIcon, Search } from '@santi020k/lumen-react/icons'
import { Badge as ServerBadge, Card as ServerCard } from '@santi020k/lumen-react/server'
import {
  getLumenManagedFieldState,
  LumenSelectController
} from '@santi020k/lumen-react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import { zodResolver } from '@hookform/resolvers/zod'
import * as yup from 'yup'
import * as z from 'zod'

assert.equal(typeof mountDots, 'function')
assert.equal(lumen.name, 'Lumen')
assert.ok(lumenComponentNames.includes('Card'))
assert.match(renderToStaticMarkup(createElement(ImageComparison, { label: 'Compare', before: 'Before', after: 'After' })), /ui-image-comparison/)
for (const name of ['attachments', 'bullet-chart', 'comparison-chart', 'data-table', 'date-range-calendar', 'date-range-input', 'expanded-charts', 'image-comparison', 'interval-charts', 'virtual-list']) {
  assert.ok(Object.keys(await import('@santi020k/lumen-react/components/' + name)).length > 0)
}
assert.equal(typeof (await import('@santi020k/lumen-react/hooks')).useDialog, 'function')

// Exercise public export maps against the files npm actually installed.
for (const path of [
  'core/phone-loader', 'core/phone-flags', 'core/icons', 'core/phone',
  'elements/charts', 'elements/phone', 'astro/markdown', 'astro/search-dialog',
  'react/styles/workspace-panel.css'
]) {
  const target = new URL(import.meta.resolve('@santi020k/lumen-' + path))
  assert.ok((await readFile(target)).length, 'Missing packed file for ' + path)
}
const core = await import('@santi020k/lumen-core')
for (const moved of ['getLumenPhoneCountry', 'getLumenIcon', 'getLumenPhoneFlagSource']) {
  assert.equal(Object.hasOwn(core, moved), false, 'Unexpected eager core export ' + moved)
}
for (const target of ['astro', 'react', 'elements']) {
  for (const name of ['banner', 'site-footer-group', 'workspace-panel']) {
    const specifier = '@santi020k/lumen-' + target + '/styles/components/' + name + '.css'
    assert.ok((await readFile(new URL(import.meta.resolve(specifier)))).length, specifier)
  }
  for (const name of ['header', 'settings', 'list', 'actions']) {
    const cwd = join(process.cwd(), 'installed-recipes', target)
    const result = await addLumenRegistryItem('content-flow-' + name, { cwd, target })

    assert.equal(result.added.length, 1)
    const source = await readFile(join(cwd, result.added[0]), 'utf8')

    assert.ok(source.includes('@santi020k/lumen-' + target))
    assert.ok(source.includes(name === 'settings' ? 'group' : 'related'))
  }
}

registerLumenBrandIcons()

assert.match(renderLumenIconSvg('brand:github'), /brand-github/)

const html = renderToStaticMarkup(
  createElement(Card, null, createElement(Badge, null, 'Ready'))
)

assert.match(renderToStaticMarkup(createElement(StaticIcon, { icon: Search, label: 'Search records' })), /aria-label="Search records"/)
assert.match(html, /ui-card/)
assert.match(html, /ui-badge/)
assert.equal(
  renderToStaticMarkup(createElement(ServerBadge, null, 'Server ready')),
  '<span class="ui-badge ui-badge--default" data-variant="default">Server ready</span>'
)
assert.match(
  renderToStaticMarkup(createElement(ServerCard, { as: 'article' }, 'Server card')),
  /<article class="ui-card ui-card--comfortable" data-density="comfortable"/
)

const HookFormFixture = () => {
  const { control } = useForm({ defaultValues: { role: 'engineer' } })

  return createElement(LumenSelectController, {
    control,
    name: 'role',
    options: [
      { label: 'Designer', value: 'designer' },
      { label: 'Engineer', value: 'engineer' }
    ]
  })
}

const hookFormHtml = renderToStaticMarkup(createElement(HookFormFixture))

assert.match(hookFormHtml, /name="role"/)
assert.ok(hookFormHtml.includes('<option value="engineer" selected="">Engineer</option>'))

const resolverOptions = {
  fields: {},
  names: ['role'],
  shouldUseNativeValidation: false
}
const zodResult = await zodResolver(z.object({
  role: z.string().trim().min(1, 'Choose a role with Zod')
}))({ role: '' }, undefined, resolverOptions)
const yupResult = await yupResolver(yup.object({
  role: yup.string().required('Choose a role with Yup')
}))({ role: '' }, undefined, resolverOptions)

assert.equal(getLumenManagedFieldState({
  error: zodResult.errors.role,
  invalid: Boolean(zodResult.errors.role)
}, 'role').errorMessage, 'Choose a role with Zod')
assert.equal(getLumenManagedFieldState({
  error: yupResult.errors.role,
  invalid: Boolean(yupResult.errors.role)
}, 'role').errorMessage, 'Choose a role with Yup')

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'https://example.test'
})

for (const key of [
  'AbortController',
  'CustomEvent',
  'Document',
  'Element',
  'Event',
  'HTMLElement',
  'HTMLInputElement',
  'HTMLSelectElement',
  'HTMLTextAreaElement',
  'MutationObserver',
  'Node'
]) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: dom.window[key]
  })
}

Object.defineProperties(globalThis, {
  customElements: { configurable: true, value: dom.window.customElements },
  document: { configurable: true, value: dom.window.document },
  localStorage: { configurable: true, value: dom.window.localStorage },
  window: { configurable: true, value: dom.window }
})

const { defineLumenElements } = await import('@santi020k/lumen-elements/define')
const { defineLumenBadge } = await import('@santi020k/lumen-elements/components/badge')
const { defineLumenButton } = await import('@santi020k/lumen-elements/components/button')
const { defineLumenCard } = await import('@santi020k/lumen-elements/components/card')
const { defineLumenCombobox } = await import('@santi020k/lumen-elements/components/combobox')
const { defineLumenFoundations } = await import('@santi020k/lumen-elements/components/foundations')
const { defineLumenVirtualList } = await import('@santi020k/lumen-elements/components/virtual-list')

defineLumenVirtualList(dom.window.customElements)
const virtualListConstructor = dom.window.customElements.get('lumen-virtual-list')
defineLumenElements(dom.window.customElements)
assert.equal(dom.window.customElements.get('lumen-virtual-list'), virtualListConstructor)

assert.ok(dom.window.customElements.get('lumen-card'))
assert.ok(dom.window.customElements.get('lumen-dialog'))

const selectedConstructors = new Map()
const selectedRegistry = {
  define: (name, constructor) => selectedConstructors.set(name, constructor),
  get: name => selectedConstructors.get(name)
}

defineLumenElements(['Card', 'Button'], selectedRegistry)

assert.deepEqual([...selectedConstructors.keys()], ['lumen-card', 'lumen-button'])
assert.equal(selectedRegistry.get('lumen-dialog'), undefined)

const granularConstructors = new Map()
const granularRegistry = {
  define: (name, constructor) => granularConstructors.set(name, constructor),
  get: name => granularConstructors.get(name)
}

defineLumenBadge(granularRegistry)
defineLumenButton(granularRegistry)
defineLumenCard(granularRegistry)
defineLumenCombobox(granularRegistry)

assert.deepEqual(
  [...granularConstructors.keys()],
  ['lumen-badge', 'lumen-button', 'lumen-card', 'lumen-combobox']
)

const foundationConstructors = new Map()
const foundationRegistry = {
  define: (name, constructor) => foundationConstructors.set(name, constructor),
  get: name => foundationConstructors.get(name)
}

defineLumenFoundations(foundationRegistry)

assert.ok(foundationConstructors.has('lumen-grid'))
assert.ok(foundationConstructors.has('lumen-visually-hidden'))
`
  )

  await writeFile(
    join(consumerDirectory, 'src', 'pages', 'index.astro'),
    `---
import { Badge, Banner, BulletChart, Card, CopyButton, Heatmap, LanguageToggle, Link, RevealGroup, ScrollReveal, SiteFooterGroup, SiteHeader, Stat } from '@santi020k/lumen-astro'
import UIPrimitives from '@santi020k/lumen-astro/runtime'
import '@santi020k/lumen-astro/styles.css'
import '@santi020k/lumen-elements/styles.css'
const finiteBulletValue = (value: number): string => {
  if (!Number.isFinite(value)) throw new Error('Invalid bullet measurements reached the formatter')
  return String(value)
}
const invalidRanges = [null, false].map(ranges => {
  const props = { value: 10, target: 20, ranges: [] }
  Object.defineProperty(props, 'ranges', { value: ranges })
  return props
})
const unavailableHeatmap = [NaN, Infinity, null].map((value, index) => ({ x: index, y: 'Missing', value }))
---

<Card>
  <Badge>Ready</Badge>
  <CopyButton value="Packed copy value" />
  <RevealGroup as="ul"><ScrollReveal as="li"><Stat label="Checks" value="4" /></ScrollReveal></RevealGroup>
  <p>Packed Astro consumer</p>
  <Banner sticky>Maintenance notice</Banner>
  <SiteHeader currentPath="/en/" items={[{ label: 'Learn', children: [{ label: 'Guides', href: '/en/' }] }]}>
    <Link slot="brand" href="/">Acme</Link>
    <LanguageToggle slot="actions" variant="segmented" value="en" locales={[
      { value: 'en', label: 'English', href: '/en/' },
      { value: 'es', label: 'Español', href: '/es/guias/' }
    ]} />
  </SiteHeader>
  <SiteFooterGroup title="Resources" links={[{ label: 'Help center', href: '/help/' }]} />
  <BulletChart value={NaN} target={20} formatValue={finiteBulletValue} labels={{ invalidData: 'Invalid bullet data fallback' }} />
  <BulletChart value={10} target={Infinity} formatValue={finiteBulletValue} labels={{ invalidData: 'Invalid bullet data fallback' }} />
  {invalidRanges.map(props => <BulletChart {...props} formatValue={() => { throw new Error('Malformed ranges reached the formatter') }} labels={{ invalidData: 'Invalid bullet data fallback' }} />)}
  <Heatmap data={unavailableHeatmap} drilldown showLegend={false} formatValue={finiteBulletValue} labels={{ empty: 'Missing heatmap fallback' }} />
</Card>

<UIPrimitives />

<lumen-card>
  <lumen-badge variant="success">Granular elements ready</lumen-badge>
  <lumen-button>Continue</lumen-button>
</lumen-card>

<lumen-grid columns="2">
  <lumen-card-content>Foundation bundle ready</lumen-card-content>
</lumen-grid>

<script>
  import { defineLumenBadge } from '@santi020k/lumen-elements/components/badge'
  import { defineLumenButton } from '@santi020k/lumen-elements/components/button'
  import { defineLumenCard } from '@santi020k/lumen-elements/components/card'
  import { defineLumenCombobox } from '@santi020k/lumen-elements/components/combobox'
  import { defineLumenFoundations } from '@santi020k/lumen-elements/components/foundations'

  defineLumenBadge()
  defineLumenButton()
  defineLumenCard()
  defineLumenCombobox()
  defineLumenFoundations()
</script>
`
  )

  await writeFile(
    join(consumerDirectory, 'src', 'app', 'layout.tsx'),
    `import '@santi020k/lumen-react/styles.css'

import type { ReactNode } from 'react'

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>
}
`
  )

  await writeFile(
    join(consumerDirectory, 'src', 'app', 'client-panel.tsx'),
    `'use client'

import { useState } from 'react'

import { Button } from '@santi020k/lumen-react'

export function ClientPanel() {
  const [saved, setSaved] = useState(false)

  return (
    <Button onClick={() => setSaved(true)}>{saved ? 'Saved' : 'Save'}</Button>
  )
}
`
  )

  await writeFile(
    join(consumerDirectory, 'src', 'app', 'page.tsx'),
    `import { Card } from '@santi020k/lumen-react'
import { Badge, Skeleton } from '@santi020k/lumen-react/server'
import { ImageComparison } from '@santi020k/lumen-react/components/image-comparison'

import { ClientPanel } from './client-panel'

export default function Page() {
  return (
    <main>
      <Card>
        <Badge>Ready</Badge>
        <p>Packed React package imported by a Server Component.</p>
        <Skeleton aria-label="Server-rendered placeholder" />
        <ClientPanel />
        <ImageComparison label="Compare packed imports" before="Before" after="After" />
      </Card>
    </main>
  )
}
`
  )

  if (testCli) {
    await checkEditedButton()

    // Fixtures go under temporaryRoot, outside the consumer that Astro and Next.js build below.
    const icon = await checkStarterConsumer({ archives, publishedPackageSpecs, consumerDirectory, temporaryRoot, run })
    // Lint the installed React starters with the packed ESLint and Biome plugins.
    await checkConsumerLinters({ temporaryRoot, requestedPackages, run })
    await checkCliWorkflows({ consumerDirectory, temporaryRoot, icon, run })
    await checkMcpRecipes({ consumerDirectory, run })
  }

  run(process.execPath, ['smoke.mjs'], consumerDirectory)

  await checkAstroConsumer()

  run(
    process.execPath,
    [join(consumerDirectory, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'],
    consumerDirectory,
    { NEXT_TELEMETRY_DISABLED: '1' }
  )

  await Promise.all([
    access(join(consumerDirectory, '.next', 'BUILD_ID')),
    access(join(consumerDirectory, 'dist', 'index.html')),
    access(join(consumerDirectory, 'node_modules', '@santi020k', 'lumen', 'styles.css')),
    access(join(consumerDirectory, 'node_modules', '@santi020k', 'lumen-elements', 'styles.css')),
    access(join(consumerDirectory, 'node_modules', '@santi020k', 'lumen-react', 'styles.css')),
    // Adapters packed from this revision ship their agent guide; an installed published version may predate it.
    ...fixtures
      .filter(({ directory }) => ['astro', 'elements', 'react'].includes(directory))
      .filter(({ name }) => !requestedPackages || requestedPackages.has(name))
      .map(({ name }) => access(join(consumerDirectory, 'node_modules', name, 'AGENTS.md')))
  ])

  const astroHtml = await readFile(join(consumerDirectory, 'dist', 'index.html'), 'utf8')

  assert.match(astroHtml, /<lumen-card>/)

  assert.match(astroHtml, /Granular elements ready/)

  assert.match(astroHtml, /Foundation bundle ready/)

  assert.equal(astroHtml.match(/Invalid bullet data fallback/g)?.length, 8)

  assert.ok(astroHtml.includes('href="/es/guias/"'))
  assert.ok(astroHtml.includes('aria-current="page"'))
  assert.ok(astroHtml.includes('data-ui-banner'))
  assert.ok(astroHtml.includes('href="/help/"'))
  assert.match(astroHtml, /Missing heatmap fallback/)

  assert.doesNotMatch(astroHtml, /data-ui-chart-datum=/)

  await checkHookFormConsumer({ archives, publishedPackageSpecs, temporaryRoot, run })

  process.stdout.write(
    'Packed Core, Dots, umbrella, React, React Hook Form, Elements, Astro, Next.js, and brand-icon packages passed clean-consumer smoke tests\n'
  )
}

try {
  await smoke()
} finally {
  await rm(temporaryRoot, { force: true, recursive: true })
}
