import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { describe, expect, test as it, test } from 'vitest'

import { applicationTemplates, createLumenConfig, lumenCreateFrameworks } from './create.js'
import { createLumenProject, planLumenProject } from './create-project.js'

const starters = resolve(import.meta.dirname, '../templates/starters')
const tauriFiles = ['src-tauri/Cargo.toml', 'src-tauri/build.rs', 'src-tauri/tauri.conf.json', 'src-tauri/src/main.rs']
const otherFrameworks = lumenCreateFrameworks.filter(framework => framework !== 'react')

const fileSource = (plan: Awaited<ReturnType<typeof planLumenProject>>, path: string): string => {
  const file = plan.files.find(item => item.path === path)

  if (!file) throw new Error(`Missing ${path} in the plan.`)

  return file.source
}

describe.each(applicationTemplates)('the %s React application', template => {
  test('copies the bundled starter and shared stylesheet into a React project', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template }))
    const paths = plan.files.map(file => file.path)

    expect(plan.kind).toBe('application')

    expect(new Set(paths).size).toBe(paths.length)

    expect(fileSource(plan, `src/lumen/${template}.tsx`)).toBe(
      await readFile(join(starters, template, 'src/lumen', `${template}.tsx`), 'utf8')
    )

    expect(fileSource(plan, 'src/application.css')).toBe(await readFile(join(starters, 'application.css'), 'utf8'))
  })

  test('renders StarterApp from the entry with the application stylesheet', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template }))
    const entry = fileSource(plan, 'src/main.tsx')

    expect(entry).toContain(`import { StarterApp as Starter } from './lumen/${template}'`)

    expect(entry).toContain("import './application.css'")

    expect(entry).toContain('<Starter />')
  })

  test('pins Lumen React and Lumen Core without workspace ranges', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template }))
    const manifest = fileSource(plan, 'package.json')

    expect(manifest).toContain('"@santi020k/lumen-react"')

    expect(manifest).toContain('"@santi020k/lumen-core"')

    expect(manifest).not.toContain('workspace:')
  })

  test('states that the data is local and services are the host app’s job', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template }))

    expect(plan.instructions.join(' ')).toContain('local sample data')

    expect(fileSource(plan, 'README.md')).toContain('local sample data')
  })

  test.runIf(template !== 'desktop')('adds no Tauri files', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template }))

    expect(plan.files.some(file => file.path.startsWith('src-tauri/'))).toBe(false)

    expect(plan.instructions.join(' ')).not.toContain('Tauri')
  })

  test.each(otherFrameworks)(`rejects the ${template} starter for %s`, framework => {
    expect(() => createLumenConfig({ framework, template })).toThrow('Choose React for the application starters.')
  })
})

describe('the desktop application', () => {
  it('ships the Tauri 2 shell beside the React app', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template: 'desktop' }))

    for (const path of tauriFiles) {
      expect(fileSource(plan, path)).toBe(await readFile(join(starters, 'desktop', path), 'utf8'))
    }
  })

  it('loads the built Vite output with an example identifier and no bundling', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template: 'desktop' }))
    const config: unknown = JSON.parse(fileSource(plan, 'src-tauri/tauri.conf.json'))

    expect(config).toMatchObject({
      identifier: 'com.example.lumen.notebook',
      build: { frontendDist: '../dist' },
      bundle: { active: false }
    })

    expect(fileSource(plan, 'src-tauri/Cargo.toml')).toMatch(/^\[workspace\]/u)

    expect(fileSource(plan, 'src-tauri/Cargo.toml')).toContain('publish = false')
  })

  it('explains how to run the shell and to change the identifier', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template: 'desktop' }))
    const steps = plan.instructions.join(' ')

    expect(steps).toContain('cargo run --manifest-path src-tauri/Cargo.toml')

    expect(steps).toContain('after pnpm run build')

    expect(steps).toContain('Change the example application identifier')
  })

  it('previews and writes the Tauri files through the installer', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-create-desktop-'))

    try {
      const config = createLumenConfig({ framework: 'react', template: 'desktop' })
      const preview = await createLumenProject({ config, cwd, dryRun: true })

      expect(await readdir(cwd)).toEqual([])

      for (const path of tauriFiles) expect(preview.plan.files.some(file => file.path === path)).toBe(true)

      await createLumenProject({ config, cwd })

      for (const path of tauriFiles) {
        expect(await readFile(join(cwd, path), 'utf8')).toBe(fileSource(preview.plan, path))
      }
    } finally {
      await rm(cwd, { recursive: true, force: true })
    }
  })
})

describe('unsupported starter combinations', () => {
  it.each(['astro', 'react', 'elements'] as const)('rejects the settings starter for %s', framework => {
    expect(() => createLumenConfig({ framework, template: 'settings' })).toThrow(
      'Choose React Native, SwiftUI or Compose for the settings starter.'
    )
  })

  it.each(['react-native', 'swiftui', 'compose'] as const)('rejects web product recipes for %s', framework => {
    expect(() => createLumenConfig({ framework, template: 'analytics-dashboard' })).toThrow(
      'Native starters support the blank and settings templates.'
    )
  })

  it('rejects an application starter before planning any files', async () => {
    await expect(
      planLumenProject({
        framework: 'astro',
        template: 'desktop',
        theme: 'default',
        scheme: 'light',
        hue: 264,
        accentHue: 54
      })
    ).rejects.toThrow('Choose React for the application starters.')
  })

  it('reports the application error before the native custom-theme error', () => {
    expect(() => createLumenConfig({ framework: 'compose', template: 'finance', theme: 'custom' })).toThrow(
      'Choose React for the application starters.'
    )
  })
})
