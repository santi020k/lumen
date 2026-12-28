import { execFile } from 'node:child_process'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { promisify } from 'node:util'

import { describe, expect, test as it, test } from 'vitest'

import { applicationTemplates, createLumenConfig, lumenCreateFrameworks } from './create.js'
import { createLumenProject, planLumenProject } from './create-project.js'

const execute = promisify(execFile)
const starters = resolve(import.meta.dirname, '../templates/starters')
const tauriFiles = [
  'src-tauri/Cargo.toml',
  'src-tauri/build.rs',
  'src-tauri/icons.mjs',
  'src-tauri/tauri.conf.json',
  'src-tauri/src/main.rs'
]

const buildScript = (plan: Awaited<ReturnType<typeof planLumenProject>>): unknown => {
  const manifest: unknown = JSON.parse(fileSource(plan, 'package.json'))

  if (typeof manifest !== 'object' || manifest === null || !('scripts' in manifest)) return undefined

  const { scripts } = manifest

  return typeof scripts === 'object' && scripts !== null && 'build' in scripts ? scripts.build : undefined
}
const otherFrameworks = lumenCreateFrameworks.filter(framework => framework !== 'react')

const fileSource = (plan: Awaited<ReturnType<typeof planLumenProject>>, path: string): string => {
  const file = plan.files.find(item => item.path === path)

  if (!file) throw new Error(`Missing ${path} in the plan.`)

  return file.source
}

describe.each(['astro', 'react'] as const)('%s template dependencies', framework => {
  test.each(['analytics-dashboard', 'saas-admin', 'auth-onboarding'] as const)(
    'ships the button presets used in %s',
    async template => {
      const plan = await planLumenProject(createLumenConfig({ framework, template }))
      const extension = framework === 'astro' ? 'astro' : 'tsx'

      expect(fileSource(plan, 'package.json')).toContain('"@santi020k/lumen-core"')
      expect(fileSource(plan, `src/lumen/${template}.${extension}`)).toContain('lumenButtonPresets')
    }
  )
})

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

    expect(buildScript(plan)).toBe('tsc --noEmit && vite build')

    expect(fileSource(plan, '.gitignore')).not.toContain('src-tauri')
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

  it('writes the Tauri icons before the web build', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template: 'desktop' }))

    expect(buildScript(plan)).toBe('node src-tauri/icons.mjs && tsc --noEmit && vite build')

    expect(fileSource(plan, 'package.json')).toContain('"typescript-7": "npm:typescript@~7.1.2"')
  })

  it('creates an RGBA window icon and an ICO without replacing custom assets', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-notebook-'))

    try {
      await createLumenProject({ config: createLumenConfig({ framework: 'react', template: 'desktop' }), cwd })

      const generate = () => execute(process.execPath, ['src-tauri/icons.mjs'], { cwd })
      const pngPath = join(cwd, 'src-tauri/icons/icon.png')
      const icoPath = join(cwd, 'src-tauri/icons/icon.ico')

      await generate()

      const png = await readFile(pngPath)
      const ico = await readFile(icoPath)

      expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
      expect(png.readUInt32BE(16)).toBe(128)
      expect(png.readUInt32BE(20)).toBe(128)
      expect(png[25]).toBe(6)
      expect(ico.readUInt16LE(2)).toBe(1)
      expect(ico.readUInt32LE(14)).toBe(png.length)
      expect(ico.subarray(ico.readUInt32LE(18))).toEqual(png)

      await writeFile(pngPath, 'custom icon')
      await rm(icoPath)
      await generate()
      expect(await readFile(pngPath, 'utf8')).toBe('custom icon')
      expect(await readFile(icoPath)).toEqual(ico)
    } finally {
      await rm(cwd, { recursive: true, force: true })
    }
  })

  it('ignores the Rust target and the generated Tauri schemas', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'react', template: 'desktop' }))
    const ignored = fileSource(plan, '.gitignore').split('\n')

    expect(ignored).toContain('src-tauri/target/')

    expect(ignored).toContain('src-tauri/gen/schemas/')

    expect(ignored).toContain('node_modules/')
  })

  it.each(['react', 'astro', 'elements'] as const)(
    'keeps the %s blank build free of the icon step',
    async framework => {
      const plan = await planLumenProject(createLumenConfig({ framework, template: 'blank' }))

      expect(fileSource(plan, 'package.json')).not.toContain('icons.mjs')

      expect(fileSource(plan, '.gitignore')).not.toContain('src-tauri')
    }
  )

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

describe('native settings setup instructions', () => {
  it.each([
    ['compose', 'SharedPreferences'],
    ['swiftui', 'UserDefaults'],
    ['react-native', 'reset when the app restarts']
  ] as const)('explains storage for %s in the CLI and generated guide', async (framework, storage) => {
    const plan = await planLumenProject(createLumenConfig({ framework, template: 'settings' }))
    expect(plan.instructions.join(' ')).toContain(storage)
    expect(fileSource(plan, 'README.md')).toContain(storage)
  })

  it('lists every Kotlin source and the icons dependency', async () => {
    const plan = await planLumenProject(createLumenConfig({ framework: 'compose', template: 'settings' }))
    const guide = fileSource(plan, 'README.md')
    for (const file of plan.files.filter(item => item.path.endsWith('.kt'))) expect(guide).toContain(file.path)
    expect(guide).toContain('lumen-compose-icons')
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
