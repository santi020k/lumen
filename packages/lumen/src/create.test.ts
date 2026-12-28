import { mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, test as it } from 'vitest'

import releaseManifest from '../release-manifest.json' with { type: 'json' }

import { createLumenConfig, lumenCreateCommand, lumenCreateFrameworks, lumenCreateQuery } from './create.js'
import { createLumenProject, planLumenProject, readLumenCreateConfig } from './create-project.js'

describe('Lumen Create configuration', () => {
  it('round-trips shared URLs into the same preview command', () => {
    const config = createLumenConfig({
      framework: 'react',
      template: 'analytics-dashboard',
      theme: 'custom',
      hue: '190',
      accentHue: 40,
      scheme: 'dark'
    })
    const restored = createLumenConfig(Object.fromEntries(new URLSearchParams(lumenCreateQuery(config))))

    expect(restored).toEqual(config)

    expect(lumenCreateCommand(restored)).toContain('--hue 190 --accent-hue 40')

    expect(lumenCreateCommand(restored).endsWith('--cwd ./my-lumen-app --dry-run')).toBe(true)

    expect(lumenCreateCommand(restored, false)).not.toContain('--dry-run')
  })

  it.each([
    { framework: 'astro; touch unsafe' },
    { theme: 'invalid' },
    { theme: 'studio' },
    { theme: 'field' },
    { template: '../outside' },
    { hue: Number.POSITIVE_INFINITY },
    { hue: -1 },
    { accentHue: '361' },
    { scheme: 'system' },
    { framework: 'react-native', template: 'saas-admin' },
    { framework: 'compose', theme: 'custom' }
  ])('rejects invalid and unsupported choices %j', input => {
    expect(() => createLumenConfig(input)).toThrow()
  })

  it('rejects adversarial-length choices without interpreting them', () => {
    expect(() => createLumenConfig({ framework: 'x'.repeat(100_000) })).toThrow('Invalid framework')
  })
})

describe('Lumen Create file plans', () => {
  it.each(lumenCreateFrameworks)('plans a working %s entry and records selected appearance', async framework => {
    const plan = await planLumenProject(createLumenConfig({ framework, theme: 'paper', scheme: 'dark' }))
    const paths = plan.files.map(file => file.path)

    expect(paths).toContain('lumen-create.json')

    expect(new Set(paths).size).toBe(paths.length)

    expect(plan.files.find(file => file.path === 'lumen-create.json')?.source).toContain('"paper"')

    const expected = {
      astro: 'src/pages/index.astro',
      react: 'src/main.tsx',
      elements: 'src/main.ts',
      'react-native': 'App.tsx',
      swiftui: 'Sources/LumenStarter/StarterView.swift',
      compose: 'LumenStarter.kt'
    }

    expect(paths).toContain(expected[framework])

    expect(plan.instructions.length).toBeGreaterThan(1)
  })

  it.each(['astro', 'react'] as const)('includes the existing %s product recipe and custom theme', async framework => {
    const plan = await planLumenProject(
      createLumenConfig({ framework, template: 'analytics-dashboard', theme: 'custom', hue: 180 })
    )

    expect(plan.files.some(file => file.path.includes('analytics-dashboard.'))).toBe(true)

    expect(plan.files.find(file => file.path === 'src/theme.css')?.source).toContain('--brand:')

    expect(plan.files.find(file => file.path === 'package.json')?.source).not.toContain('workspace:')
  })

  it('puts Elements initialization and stylesheet references through the HTML build pipeline', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'elements', template: 'analytics-dashboard' }))
    const entry = plan.files.find(file => file.path === 'index.html')?.source

    expect(entry).toContain('id="analytics-revenue"')

    expect(entry).toContain('href="/src/lumen/lumen-template.css"')

    expect(entry).toContain('<script type="module">')

    expect(plan.files.some(file => file.path.endsWith('analytics-dashboard.html'))).toBe(false)
  })

  it.each([
    { framework: 'astro', dependency: 'astro', version: '^7.5.2' },
    { framework: 'react', dependency: 'vite', version: '^8.4.4' },
    { framework: 'elements', dependency: 'vite', version: '^8.4.4' }
  ] as const)(
    'uses the validated $dependency toolchain for $framework starters',
    async ({ framework, dependency, version }) => {
      const plan = await planLumenProject(createLumenConfig({ framework }))
      const manifest = plan.files.find(file => file.path === 'package.json')

      expect(manifest?.source).toContain(`"${dependency}": "${version}"`)
    }
  )

  it.each(['react', 'elements'] as const)('uses TypeScript 7 and keeps the CLI API in %s', async framework => {
    const plan = await planLumenProject(createLumenConfig({ framework }))
    const manifest = plan.files.find(file => file.path === 'package.json')

    expect(manifest?.source).toContain('"typescript": "npm:@typescript/typescript6@~6.0.2"')

    expect(manifest?.source).toContain('"typescript-7": "npm:typescript@~7.1.2"')
  })

  it('matches React to React DOM on the web and uses their published type versions', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react' }))
    const manifest = plan.files.find(file => file.path === 'package.json')

    expect(manifest?.source).toContain('"react": "19.3.1"')

    expect(manifest?.source).toContain('"react-dom": "19.3.1"')

    expect(manifest?.source).toContain('"@types/react": "19.3.4"')

    expect(manifest?.source).toContain('"@types/react-dom": "19.3.0"')
  })

  it('reports the minimum compile SDK when adding Lumen to a Compose app', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'compose' }))

    expect(plan.instructions.join(' ')).toContain('compile SDK 37.1 or newer')
  })

  it('pins native dependencies to their release manifest versions', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react-native' }))
    const file = plan.files.find(item => item.path === 'package.json')

    expect(file?.source).toContain(
      `"@santi020k/lumen-react-native": "${releaseManifest.release.npm.packages['@santi020k/lumen-react-native'].version}"`
    )

    expect(file?.source).toContain('"react-native-svg": "15.16.0"')

    expect(file?.source).toContain('"expo": "58.1.4"')

    expect(file?.source).toContain('"react": "19.3.0"')

    expect(file?.source).toContain('"react-native": "0.88.2"')

    expect(file?.source).toContain('"typescript": "~6.0.3"')

    expect(file?.source).toContain('"typescript-7": "npm:typescript@~7.1.2"')

    expect(file?.source).toContain('"typecheck": "node node_modules/typescript-7/bin/tsc --noEmit"')

    expect(file?.source).toContain('"@types/react": "19.3.4"')

    expect(file?.source).not.toContain('datetimepicker')
  })
})

describe('Lumen Create installation', () => {
  it('loads downloaded configurations and rejects unknown schemas or oversized files', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-create-config-'))
    const path = join(cwd, 'lumen-create.json')

    try {
      const config = createLumenConfig({ framework: 'compose', theme: 'paper' })

      await writeFile(path, JSON.stringify({ schemaVersion: 1, ...config }))

      expect(await readLumenCreateConfig(path)).toEqual(config)

      await writeFile(path, JSON.stringify({ schemaVersion: 2 }))

      await expect(readLumenCreateConfig(path)).rejects.toThrow('schemaVersion 1')

      await writeFile(path, ' '.repeat(33 * 1024))

      await expect(readLumenCreateConfig(path)).rejects.toThrow('32 KiB')
    } finally {
      await rm(cwd, { recursive: true, force: true })
    }
  })

  it('dry-run creates no files; a real run writes the previewed content', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-create-'))

    try {
      const config = createLumenConfig()
      const preview = await createLumenProject({ config, cwd, dryRun: true })

      expect(await readdir(cwd)).toEqual([])

      const result = await createLumenProject({ config, cwd })

      expect(result.added).toEqual(preview.files)

      for (const file of preview.plan.files) expect(await readFile(join(cwd, file.path), 'utf8')).toBe(file.source)
    } finally {
      await rm(cwd, { recursive: true, force: true })
    }
  })

  it('checks every conflict before creating or overwriting files', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-create-conflict-'))

    try {
      await writeFile(join(cwd, 'README.md'), 'Keep my existing notes.')

      await expect(createLumenProject({ config: createLumenConfig(), cwd })).rejects.toThrow()

      expect(await readdir(cwd)).toEqual(['README.md'])

      expect(await readFile(join(cwd, 'README.md'), 'utf8')).toBe('Keep my existing notes.')
    } finally {
      await rm(cwd, { recursive: true, force: true })
    }
  })

  it('refuses a symlink destination', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-create-link-'))
    const destination = await mkdtemp(join(tmpdir(), 'lumen-create-outside-'))

    try {
      await symlink(destination, join(cwd, 'src'), 'dir')

      await expect(createLumenProject({ config: createLumenConfig(), cwd })).rejects.toThrow()

      expect(await readdir(destination)).toEqual([])
    } finally {
      await rm(cwd, { recursive: true, force: true })

      await rm(destination, { recursive: true, force: true })
    }
  })
})
