import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, test as it, vi } from 'vitest'

import {
  addLumenRegistryItem,
  auditLumenTokenCss,
  getLumenRegistryEntries,
  getLumenRegistryItem,
  loadLumenRegistry,
  lumen,
  lumenComponentNames,
  lumenGlass,
  lumenPackages,
  lumenRegistry
} from './index.js'

describe('@santi020k/lumen umbrella package', () => {
  it('audits semantic token declarations that use complete CSS colors', () => {
    expect(
      auditLumenTokenCss(
        `
      :root {
        --surface: #fff;
        --ink: hsl(220 20% 10%);
        --line: 220 13% 86%;
        --brand: var(--legacy-brand-channels);
      }
    `,
        'theme.css'
      )
    ).toEqual([
      expect.objectContaining({ file: 'theme.css', token: 'surface', value: '#fff' }),
      expect.objectContaining({ file: 'theme.css', token: 'ink', value: 'hsl(220 20% 10%)' })
    ])
  })

  it('audits declarations after long malformed custom-property names without repeated scans', () => {
    const malformedDeclaration = '--a'.repeat(50_000)

    expect(auditLumenTokenCss(`${malformedDeclaration}\n  --surface: #fff;`, 'theme.css')).toEqual([
      {
        column: 3,
        file: 'theme.css',
        line: 2,
        token: 'surface',
        value: '#fff'
      }
    ])
  })

  it('exports umbrella metadata and shared package metadata', () => {
    expect(lumen).toEqual({
      name: 'Lumen',
      packageName: '@santi020k/lumen',
      scope: '@santi020k'
    })

    expect(lumenComponentNames).toContain('Button')
    expect(lumenGlass.blur).toBe('22px')

    expect(lumenPackages.some(pkg => pkg.packageName === lumen.packageName)).toBe(true)
  })

  it('keeps web adapters independent of CLI tooling', async () => {
    for (const adapter of ['astro', 'elements', 'react']) {
      const adapterRoot = new URL(`../../${adapter}/`, import.meta.url)
      const packageJson = JSON.parse(await readFile(new URL('package.json', adapterRoot), 'utf8')) as {
        bin?: Record<string, string>
        dependencies: Record<string, string>
      }

      expect(packageJson.bin).toBeUndefined()
      expect(packageJson.dependencies['@santi020k/lumen']).toBeUndefined()
      expect(packageJson.dependencies.typescript).toBeUndefined()
      expect(packageJson.dependencies['@santi020k/lumen-core']).toBe('workspace:^')
    }
  })

  it('exports registry recipes and components for product surfaces', () => {
    expect(lumenRegistry.items.map(item => item.name)).toEqual([
      'notification-bell',
      'changelog',
      'editorial',
      'share',
      'code-example',
      'article-reading',
      'legal-page',
      'support-feedback',
      'site-search-dialog',
      'image-viewer',
      'page-header',
      'section-header',
      'content-flow-header',
      'content-flow-settings',
      'content-flow-list',
      'content-flow-actions',
      'all-components',
      'advanced-fields',
      'error-handling',
      'scheduler',
      'context-navigation',
      'data-collections',
      'theme-builder',
      'rich-text-editor',
      'data-visualization',
      'analytics-dashboard',
      'saas-admin',
      'commerce-dashboard',
      'project-workspace',
      'auth-onboarding',
      'docs-shell',
      'marketing-shell',
      'dashboard-shell',
      'validated-form',
      'schema-form',
      'form-dialog',
      'captcha-field',
      'question-form',
      'sentence-form',
      'workspace-panels',
      'operational-records',
      'review-workflow',
      'import-review',
      'record-workspace',
      'ai-docs',
      'figma-design-to-code',
      'interactive-pricing',
      'feature-preview',
      'guided-onboarding',
      'command-center',
      'media-workspace',
      'feedback-board',
      'responsive-navigation',
      'editable-ticket',
      'card-detail',
      'metric-card',
      'task-progress',
      'records-workbench',
      'ai-workbench',
      'collection-movement',
      'recoverable-form',
      'adaptive-overlay',
      'tauri-ai-workbench',
      'hosted-payment-fields'
    ])

    expect(getLumenRegistryItem('scheduler')).toMatchObject({
      components: ['Schedule', 'Agenda', 'Calendar', 'DatePicker']
    })
    expect(getLumenRegistryItem('context-navigation')).toMatchObject({
      components: ['ContextNavigation', 'NavigationMenu', 'NativeSelect', 'Button']
    })

    expect(lumenRegistry.components.map(component => component.name)).toEqual(lumenComponentNames)
    expect(getLumenRegistryEntries()).toHaveLength(lumenRegistry.items.length + lumenComponentNames.length)

    const dataTable = getLumenRegistryItem('data-table')

    expect(dataTable?.type).toBe('component')
    expect(dataTable).toMatchObject({
      category: 'Data display',
      dependencies: ['styles', 'runtime'],
      description: 'Styles dense tabular data and records.',
      name: 'DataTable'
    })
    expect(dataTable?.files).toContain('packages/astro/runtime/UIPrimitives.astro')
  })

  it('installs registry recipes into a target directory', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-add-'))

    try {
      const dryRun = await addLumenRegistryItem('scheduler', { cwd, dryRun: true })

      expect(dryRun.files).toEqual(['src/lumen/scheduler.astro'])
      expect(existsSync(join(cwd, 'src/lumen/scheduler.astro'))).toBe(false)

      const result = await addLumenRegistryItem('scheduler', { cwd })
      const source = await readFile(join(cwd, 'src/lumen/scheduler.astro'), 'utf8')

      expect(result.dryRun).toBe(false)
      expect(source).toContain('data-ui-schedule-event')
      expect(source).toContain('@santi020k/lumen-astro')

      await writeFile(join(cwd, 'src/lumen/scheduler.astro'), 'custom', 'utf8')

      const skipped = await addLumenRegistryItem('scheduler', { cwd })

      expect(skipped.added).toEqual([])
      expect(skipped.skipped).toEqual(['src/lumen/scheduler.astro'])
      await expect(readFile(join(cwd, 'src/lumen/scheduler.astro'), 'utf8')).resolves.toBe('custom')

      const forced = await addLumenRegistryItem('scheduler', { cwd, force: true })

      expect(forced.added).toEqual(['src/lumen/scheduler.astro'])
      await expect(readFile(join(cwd, 'src/lumen/scheduler.astro'), 'utf8')).resolves.toContain(
        'data-ui-schedule-event'
      )
      await expect(addLumenRegistryItem('scheduler', { conflict: 'error', cwd })).rejects.toThrow(
        'Refusing to overwrite'
      )
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('installs registry components into a target directory', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-component-add-'))

    try {
      const dryRun = await addLumenRegistryItem('data-table', { cwd, dryRun: true })

      expect(dryRun.item.name).toBe('DataTable')
      expect(dryRun.files).toEqual(['src/lumen/data-table.astro'])
      expect(existsSync(join(cwd, 'src/lumen/data-table.astro'))).toBe(false)

      const result = await addLumenRegistryItem('DataTable', { cwd })
      const source = await readFile(join(cwd, 'src/lumen/data-table.astro'), 'utf8')

      expect(result.added).toEqual(['src/lumen/data-table.astro'])
      expect(source).toContain("import LumenDataTable from '@santi020k/lumen-astro/components/DataTable.astro'")
      expect(source).toContain('<LumenDataTable {...props}>')

      await writeFile(join(cwd, 'src/lumen/data-table.astro'), 'custom', 'utf8')

      const skipped = await addLumenRegistryItem('data-table', { cwd })

      expect(skipped.added).toEqual([])
      expect(skipped.skipped).toEqual(['src/lumen/data-table.astro'])
      await expect(readFile(join(cwd, 'src/lumen/data-table.astro'), 'utf8')).resolves.toBe('custom')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('installs framework-targeted component wrappers', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-component-targets-'))

    try {
      const react = await addLumenRegistryItem('button', { cwd, target: 'react' })
      const elements = await addLumenRegistryItem('button', { cwd, target: 'elements' })
      const reactSource = await readFile(join(cwd, 'src/lumen/button.tsx'), 'utf8')
      const elementsSource = await readFile(join(cwd, 'src/lumen/button.ts'), 'utf8')

      expect(react.added).toEqual(['src/lumen/button.tsx'])
      expect(reactSource).toContain("import { Button as LumenButton } from '@santi020k/lumen-react/components/button'")
      expect(reactSource).toContain('export type ButtonProps = ComponentPropsWithoutRef<typeof LumenButton>')
      expect(reactSource).toContain('export const Button = (props: ButtonProps) => <LumenButton {...props} />')

      expect(elements.added).toEqual(['src/lumen/button.ts'])
      expect(elementsSource).toContain(
        "import { LumenButtonElement } from '@santi020k/lumen-elements/components/button'"
      )
      expect(elementsSource).toContain("export const buttonTagName = 'lumen-button' as const")
      expect(elementsSource).toContain("'lumen-button': InstanceType<typeof LumenButtonElement>")
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('installs recipe starter files for each framework target', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-recipe-target-'))

    try {
      const react = await addLumenRegistryItem('scheduler', { cwd, target: 'react' })
      const elements = await addLumenRegistryItem('theme-builder', { cwd, target: 'elements' })
      const reactSource = await readFile(join(cwd, 'src/lumen/scheduler.tsx'), 'utf8')
      const elementsSource = await readFile(join(cwd, 'src/lumen/theme-builder.html'), 'utf8')

      expect(react.added).toEqual(['src/lumen/scheduler.tsx'])
      expect(reactSource).toContain("from '@santi020k/lumen-react'")
      expect(reactSource).toContain('export const SchedulerRecipe')
      expect(reactSource).toContain('useSchedule')
      expect(reactSource).toContain("schedule.getSlotProps('monday')")
      expect(reactSource).toContain("schedule.getEventProps('schedule-planning')")

      expect(elements.added).toEqual(['src/lumen/theme-builder.html'])
      expect(elementsSource).toContain('defineLumenElements()')
      expect(elementsSource).toContain('<lumen-theme-builder')
      expect(elementsSource).toContain('data-lumen-theme-builder-recipe')

      // Recipes that ship companion files list every installed path, in installer (sorted) order.
      const companionFiles: Partial<Record<string, string[]>> = {
        'operational-records': ['src/lumen/records-workspace.css', 'src/lumen/records-workspace.tsx']
      }

      for (const name of [
        'validated-form',
        'schema-form',
        'form-dialog',
        'captcha-field',
        'operational-records',
        'review-workflow',
        'import-review',
        'record-workspace'
      ]) {
        const recipe = await addLumenRegistryItem(name, { cwd, target: 'react' })

        expect(recipe.added).toEqual([`src/lumen/${name}.tsx`, ...(companionFiles[name] ?? [])])
        expect(await readFile(join(cwd, `src/lumen/${name}.tsx`), 'utf8')).toContain('export const')
      }
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('installs the shared captcha controller for Astro and Elements and the legal page with its CSS', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-forms-'))

    try {
      for (const target of ['astro', 'elements'] as const) {
        const captcha = await addLumenRegistryItem('captcha-field', { cwd, dryRun: true, target })

        expect(captcha.files).toContain('src/lumen/captcha-controller.ts')
        expect(captcha.files).toContain(`src/lumen/captcha-field.${target === 'astro' ? 'astro' : 'html'}`)
        expect(captcha.files.includes('src/lumen/captcha-field.ts')).toBe(target === 'elements')
      }

      const feedback = await addLumenRegistryItem('support-feedback', { cwd, target: 'astro' })
      expect(feedback.added).toEqual(['src/lumen/support-feedback.astro', 'src/lumen/support-feedback.css'])
      const feedbackSource = await readFile(join(cwd, 'src/lumen/support-feedback.astro'), 'utf8')
      expect(feedbackSource).toContain('action={action}')
      expect(feedbackSource).toContain('name="message"')
      expect(feedbackSource).toContain('<slot />')

      const legal = await addLumenRegistryItem('legal-page', { cwd, target: 'astro' })

      expect(legal.added).toEqual(['src/lumen/legal-page.astro', 'src/lumen/legal-page.css'])
      expect(await readFile(join(cwd, 'src/lumen/legal-page.astro'), 'utf8')).toContain('<slot />')
    } finally {
      await rm(cwd, { recursive: true, force: true })
    }
  })

  it('installs content-flow compositions for all web adapters', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-content-flow-'))

    try {
      for (const target of ['astro', 'react', 'elements'] as const) {
        for (const name of ['header', 'settings', 'list', 'actions']) {
          const recipe = `content-flow-${name}`
          const result = await addLumenRegistryItem(recipe, { cwd: join(cwd, target), target })
          const extension = { astro: 'astro', elements: 'html', react: 'tsx' }[target]
          const path = `src/lumen/${recipe}.${extension}`
          const source = await readFile(join(cwd, target, path), 'utf8')

          expect(result.added).toEqual([path])
          expect(source).toContain(`@santi020k/lumen-${target}`)
          expect(source).toContain(name === 'settings' ? 'group' : 'related')
        }
      }
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('installs complete page and section header recipes for all web adapters', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-dashboard-headers-'))
    try {
      for (const target of ['astro', 'react', 'elements'] as const) {
        for (const name of ['page-header', 'section-header']) {
          const result = await addLumenRegistryItem(name, { cwd: join(cwd, target), target })
          const extension = { astro: 'astro', elements: 'html', react: 'tsx' }[target]
          const path = `src/lumen/${name}.${extension}`
          const source = await readFile(join(cwd, target, path), 'utf8')
          expect(result.added).toEqual([path])
          expect(source).toContain(`@santi020k/lumen-${target}`)
          expect(source).not.toMatch(/<header[^>]*aria-labelledby/)
          // The recipes pass the title to PageHeader or SectionHeader, which render the heading around it.
          expect(source).toMatch(/ id=(?:\{headingId\}|"(?:page|section)-heading")/)
          // PageHeader and SectionHeader wrap their title and actions on narrow screens.
          expect(source).toMatch(
            name === 'page-header' ? /PageHeader|lumen-page-header/ : /SectionHeader|lumen-section-header/
          )
          // SectionHeader renders the count badge from its `count` property.
          expect(source).toContain(name === 'page-header' ? 'Breadcrumb' : 'count')
        }
      }
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('installs every product template for every framework target', async () => {
    const templateNames = [
      'analytics-dashboard',
      'saas-admin',
      'commerce-dashboard',
      'project-workspace',
      'auth-onboarding'
    ] as const
    const targets = ['astro', 'react', 'elements'] as const
    const sourceMarkers = {
      'analytics-dashboard': 'Growth overview',
      'auth-onboarding': 'Create your workspace',
      'commerce-dashboard': 'Your store, in focus.',
      'project-workspace': 'Team workspace',
      'saas-admin': 'Good morning, Maya'
    } as const

    for (const templateName of templateNames) {
      for (const target of targets) {
        const cwd = await mkdtemp(join(tmpdir(), `lumen-${templateName}-${target}-`))

        try {
          const result = await addLumenRegistryItem(templateName, { cwd, target })
          const extensions = {
            astro: 'astro',
            elements: 'html',
            react: 'tsx'
          }
          const extension = extensions[target]
          const templatePath = join(cwd, `src/lumen/${templateName}.${extension}`)
          const stylesheetPath = join(cwd, 'src/lumen/lumen-template.css')
          const source = await readFile(templatePath, 'utf8')
          const stylesheet = await readFile(stylesheetPath, 'utf8')

          expect(result.added).toEqual(
            [
              'src/lumen/lumen-template.css',
              `src/lumen/${templateName}.${extension}`,
              ...(templateName === 'auth-onboarding' ? ['src/lumen/auth-resend.ts'] : [])
            ].sort()
          )
          expect(source).toContain(sourceMarkers[templateName])
          const loginMarkers =
            templateName === 'auth-onboarding'
              ? [
                  'Welcome back',
                  'Check your inbox',
                  'data-auth-resend',
                  target === 'elements' ? 'lumen-input-otp' : 'InputOTP',
                  'captcha',
                  'OAuth',
                  'Try another way',
                  'These visual examples do not send codes or sign you in.'
                ]
              : []
          for (const marker of loginMarkers) {
            expect(source).toContain(marker)
          }
          expect(stylesheet).toContain('.lumen-login-examples__grid')
          expect(stylesheet).toContain('.lumen-template__shell')

          const frameworkMarkers = {
            astro: '@santi020k/lumen-astro',
            elements: 'defineLumenElements()',
            react: '@santi020k/lumen-react'
          }

          expect(source).toContain(frameworkMarkers[target])
        } finally {
          await rm(cwd, { force: true, recursive: true })
        }
      }
    }
  })

  it('installs an auth-onboarding Elements stepper with complete light-DOM steps', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-auth-onboarding-stepper-'))

    try {
      await addLumenRegistryItem('auth-onboarding', { cwd, target: 'elements' })
      const source = await readFile(join(cwd, 'src/lumen/auth-onboarding.html'), 'utf8')
      const listItems = [...source.matchAll(/<div[^>]*role="listitem"[^>]*>/g)]

      expect(listItems).toHaveLength(4)
      for (const title of ['Account', 'Workspace', 'Preferences', 'Invite']) {
        expect(source).toContain(title)
      }

      const ariaCurrentSteps = [...source.matchAll(/aria-current="step"/g)]
      const currentStep = /<div[^>]*aria-current="step"[^>]*>([\s\S]*?)<\/div>/.exec(source)?.[1]

      expect(ariaCurrentSteps).toHaveLength(1)
      expect(currentStep).toContain('<span class="ui-stepper__marker">2</span>')
      expect(currentStep).toContain('<span class="ui-stepper__title">Workspace</span>')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('rejects unknown install items', async () => {
    await expect(addLumenRegistryItem('missing')).rejects.toThrow('Unknown Lumen registry item')
  })

  it('loads external registry manifests', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-registry-'))
    const registryPath = join(cwd, 'registry.json')

    try {
      await writeFile(
        registryPath,
        JSON.stringify({
          description: 'Test registry',
          components: [
            {
              category: 'Actions',
              dependencies: ['styles'],
              description: 'Custom button wrapper.',
              files: ['packages/astro/components/Button.astro', 'packages/astro/styles/lumen.css'],
              name: 'Button',
              type: 'component'
            }
          ],
          items: [{ name: 'custom', type: 'recipe', components: ['Button'] }],
          name: 'test',
          packages: ['@santi020k/lumen-astro'],
          version: 1
        }),
        'utf8'
      )

      const registry = await loadLumenRegistry(registryPath)

      expect(registry.name).toBe('test')
      expect(registry.items[0]?.name).toBe('custom')
      expect(registry.components?.[0]?.name).toBe('Button')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('installs components from external registry manifests', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-external-component-'))

    try {
      const result = await addLumenRegistryItem('custom-card', {
        cwd,
        registry: {
          components: [
            {
              category: 'Layout',
              dependencies: ['styles'],
              description: 'Custom card wrapper.',
              files: ['packages/astro/components/Card.astro', 'packages/astro/styles/lumen.css'],
              name: 'CustomCard',
              type: 'component'
            }
          ],
          description: 'Test registry',
          items: [],
          name: 'test',
          packages: ['@santi020k/lumen-astro'],
          version: 1
        }
      })

      expect(result.item.name).toBe('CustomCard')
      expect(result.added).toEqual(['src/lumen/custom-card.astro'])
      await expect(readFile(join(cwd, 'src/lumen/custom-card.astro'), 'utf8')).resolves.toContain('LumenCustomCard')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it.each(['astro', 'react', 'elements'] as const)(
    'rejects unsafe component names before any %s installation writes',
    async target => {
      const cwd = await mkdtemp(join(tmpdir(), 'lumen-unsafe-component-'))
      try {
        for (const name of [
          'Unsafe`Name',
          "Unsafe'Name",
          'Unsafe\nName',
          'Card\n',
          'Card\r',
          'Card\u2028',
          'Unsafe/Name',
          'Unsafe.Name',
          '1Unsafe',
          'class',
          'await',
          'eval',
          'Card$Name'
        ]) {
          const registry = {
            components: [
              { category: 'Layout', description: 'Untrusted wrapper', files: [], name, type: 'component' as const }
            ],
            description: 'Test registry',
            items: [],
            name: 'test',
            packages: [],
            version: 1
          }
          await expect(addLumenRegistryItem(name, { cwd, registry, target })).rejects.toThrow('safe identifiers')
          expect(existsSync(join(cwd, 'src'))).toBe(false)
          const registryPath = join(cwd, 'registry.json')
          await writeFile(registryPath, JSON.stringify(registry), 'utf8')
          await expect(loadLumenRegistry(registryPath)).rejects.toThrow()
        }
      } finally {
        await rm(cwd, { force: true, recursive: true })
      }
    }
  )

  it.each(['Custom_Card', '_CustomCard', 'customCard'])('retains safe external component identifier %s', async name => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-safe-component-'))
    try {
      const result = await addLumenRegistryItem(name, {
        cwd,
        registry: {
          components: [{ category: 'Layout', description: 'Safe wrapper', files: [], name, type: 'component' }],
          description: 'Test registry',
          items: [],
          name: 'test',
          packages: [],
          version: 1
        }
      })
      expect(result.added).toHaveLength(1)
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('installs inline files from external registry manifests', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-external-'))
    const registryPath = join(cwd, 'registry.json')

    try {
      await writeFile(
        registryPath,
        JSON.stringify({
          description: 'Test registry',
          items: [
            {
              files: [
                {
                  path: 'src/lumen/custom.astro',
                  source: '<section>Custom recipe</section>\n'
                }
              ],
              name: 'custom',
              type: 'recipe'
            }
          ],
          name: 'test',
          packages: ['@santi020k/lumen-astro'],
          version: 1
        }),
        'utf8'
      )

      const registry = await loadLumenRegistry(registryPath)
      const result = await addLumenRegistryItem('custom', { cwd, registry })

      expect(result.added).toEqual(['src/lumen/custom.astro'])
      await expect(readFile(join(cwd, 'src/lumen/custom.astro'), 'utf8')).resolves.toContain('Custom recipe')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('rejects known multi-file conflicts before writing the first recipe file', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-external-conflict-'))

    try {
      await writeFile(join(cwd, 'existing.txt'), 'Keep this file')
      await expect(
        addLumenRegistryItem('custom', {
          conflict: 'error',
          cwd,
          registry: {
            description: 'Test registry',
            items: [
              {
                files: [
                  { path: 'first.txt', source: 'First file' },
                  { path: 'existing.txt', source: 'Replacement' }
                ],
                name: 'custom',
                type: 'recipe'
              }
            ],
            name: 'test',
            packages: ['@santi020k/lumen-astro'],
            version: 1
          }
        })
      ).rejects.toThrow('Refusing to overwrite existing file: existing.txt')
      expect(existsSync(join(cwd, 'first.txt'))).toBe(false)
      expect(await readFile(join(cwd, 'existing.txt'), 'utf8')).toBe('Keep this file')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('rejects external registry paths that escape the consumer root before writing', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-external-escape-'))
    const outsidePath = join(cwd, '..', 'lumen-registry-escape.txt')

    try {
      await expect(
        addLumenRegistryItem('unsafe', {
          cwd,
          registry: {
            description: 'Unsafe registry',
            items: [
              {
                files: [
                  { path: 'src/lumen/safe.astro', source: '<p>Safe</p>' },
                  { path: '../lumen-registry-escape.txt', source: 'escaped' }
                ],
                name: 'unsafe',
                type: 'recipe'
              }
            ],
            name: 'unsafe',
            packages: ['@santi020k/lumen-astro'],
            version: 1
          }
        })
      ).rejects.toThrow('Unsafe Lumen registry file path')

      expect(existsSync(join(cwd, 'src/lumen/safe.astro'))).toBe(false)
      expect(existsSync(outsidePath)).toBe(false)
    } finally {
      await rm(cwd, { force: true, recursive: true })
      await rm(outsidePath, { force: true })
    }
  })

  it('rejects registry writes through symbolic-link path segments', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-external-link-'))
    const outside = await mkdtemp(join(tmpdir(), 'lumen-external-target-'))

    try {
      await symlink(outside, join(cwd, 'linked'))

      await expect(
        addLumenRegistryItem('unsafe-link', {
          cwd,
          registry: {
            description: 'Unsafe registry',
            items: [
              {
                files: [{ path: 'linked/escape.astro', source: '<p>Escaped</p>' }],
                name: 'unsafe-link',
                type: 'recipe'
              }
            ],
            name: 'unsafe',
            packages: ['@santi020k/lumen-astro'],
            version: 1
          }
        })
      ).rejects.toThrow('Refusing to write through a symbolic link')

      expect(existsSync(join(outside, 'escape.astro'))).toBe(false)
    } finally {
      await rm(cwd, { force: true, recursive: true })
      await rm(outside, { force: true, recursive: true })
    }
  })

  it('supports a caller-supplied merge resolver', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-merge-'))

    try {
      const target = join(cwd, 'src/lumen/custom.astro')
      await mkdir(join(cwd, 'src/lumen'), { recursive: true })

      await writeFile(target, '<section>Existing</section>\n', 'utf8')

      const result = await addLumenRegistryItem('custom', {
        conflict: 'merge',
        merge: ({ existing, incoming }) => existing + incoming,
        cwd,
        registry: {
          description: 'Test registry',
          items: [
            {
              files: [
                {
                  path: 'src/lumen/custom.astro',
                  source: '<section>Incoming</section>\n'
                }
              ],
              name: 'custom',
              type: 'recipe'
            }
          ],
          name: 'test',
          packages: ['@santi020k/lumen-astro'],
          version: 1
        }
      })
      const source = await readFile(target, 'utf8')

      expect(result.added).toEqual([])
      expect(result.merged).toEqual(['src/lumen/custom.astro'])
      expect(source).toContain('Existing')
      expect(source).toContain('Incoming')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('loads authenticated remote registry manifests', async () => {
    const registry = JSON.stringify({
      description: 'Private registry',
      components: [
        {
          category: 'Actions',
          dependencies: ['styles'],
          description: 'Private button.',
          files: ['packages/astro/components/Button.astro'],
          name: 'PrivateButton',
          type: 'component'
        }
      ],
      items: [{ name: 'private', type: 'recipe' }],
      name: 'private',
      packages: ['@santi020k/lumen-astro'],
      version: 1
    })
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      expect(_url).toBe('https://registry.example/lumen.json')
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer secret')

      return Promise.resolve(
        new Response(registry, {
          headers: { 'content-type': 'application/json' }
        })
      )
    })
    const loaded = await loadLumenRegistry('https://registry.example/lumen.json', {
      token: 'secret'
    })

    expect(fetch).toHaveBeenCalledOnce()
    expect(loaded.name).toBe('private')
    expect(loaded.components?.[0]?.name).toBe('PrivateButton')
    expect(loaded.items[0]?.name).toBe('private')
  })

  it('bounds remote registry responses and validates load limits', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('x'.repeat(64)))

    await expect(
      loadLumenRegistry('https://registry.example/large.json', {
        maxBytes: 32
      })
    ).rejects.toThrow('exceeds the 32 byte limit')

    await expect(
      loadLumenRegistry('https://registry.example/large.json', {
        maxBytes: 0
      })
    ).rejects.toThrow('maxBytes must be a positive integer')

    expect(fetch).toHaveBeenCalledOnce()
  })

  it('rejects unsafe inline paths while loading a registry manifest', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-registry-invalid-'))
    const registryPath = join(cwd, 'registry.json')

    try {
      await writeFile(
        registryPath,
        JSON.stringify({
          description: 'Unsafe registry',
          items: [
            {
              files: [{ path: '../../outside.ts', source: 'unsafe' }],
              name: 'unsafe',
              type: 'recipe'
            }
          ],
          name: 'unsafe',
          packages: ['@santi020k/lumen'],
          version: 1
        })
      )

      await expect(loadLumenRegistry(registryPath)).rejects.toThrow('Invalid Lumen registry manifest')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })
})
