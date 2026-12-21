// cspell:words mkfifo
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, parse } from 'node:path'

import { afterAll, afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { loadLumenData } from './data.js'
import {
  formatLumenProjectSummary,
  getProject,
  LumenProjectError,
  type LumenProjectSummary,
  lumenProjectOutputSchema,
  maxProjectContextCharacters,
  maxProjectPathLength,
  maxProjectReportCharacters,
  projectContextLines,
  readLumenProjectUsage,
  scanCss,
  scanLumenProject
} from './project.js'
import { validateCode } from './validate.js'

let base = ''
const versions = loadLumenData().meta.packageVersions
const reactVersion = versions['@santi020k/lumen-react']
const reactRange = `^${reactVersion}`

const writeFiles = async (root: string, files: Readonly<Record<string, string>>): Promise<void> => {
  for (const [path, text] of Object.entries(files)) {
    const target = join(root, path)

    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, text, 'utf8')
  }
}

const fixture = async (name: string, files: Readonly<Record<string, string>>): Promise<string> => {
  const root = join(base, name)

  await writeFiles(root, files)

  return root
}

const appFile = [
  "import { Badge, Button, Card } from '@santi020k/lumen-react'",
  '',
  'export const App = ({ status }: { status: string }) => (',
  '  <Card density="compact">',
  '    <Button variant="ghost" size="icon" aria-label="Menu" />',
  '    <Button variant="ghost">Save</Button>',
  '    <Button>Cancel</Button>',
  '    <Badge variant={status}>New</Badge>',
  '  </Card>',
  ')'
].join('\n')

const mainFile = [
  "import '@santi020k/lumen-react/styles/foundation.css'",
  "import '@santi020k/lumen-react/styles/components/button.css'",
  "import './app.css'",
  '',
  "const density = localStorage.getItem('density') ?? 'comfortable'",
  "document.documentElement.setAttribute('data-ui-density', density)"
].join('\n')

const appCss = [
  'body { background: hsl(var(--canvas)); color: hsl(var(--ink)); font-family: var(--ui-font); }',
  ':root { --app-gap: 1rem; }',
  '.ui-card { border-radius: 0; }',
  "[data-ui-density='compact'] .app { gap: 0.5rem; }"
].join('\n')

const reactApp: Readonly<Record<string, string>> = {
  'dist/assets/App.tsx': '<Button variant="dist" />',
  'index.html': [
    '<!doctype html>',
    '<html lang="en" data-theme="dark" data-lumen-preset="studio">',
    '  <body><div id="root"></div></body>',
    '</html>'
  ].join('\n'),
  'node_modules/@santi020k/lumen-react/index.tsx': '<Button variant="dependency" />',
  'node_modules/@santi020k/lumen-react/package.json': JSON.stringify({
    name: '@santi020k/lumen-react',
    version: reactVersion
  }),
  'package.json': JSON.stringify({
    dependencies: { '@santi020k/lumen-react': reactRange, react: '^19.0.0' },
    devDependencies: { vite: '^7.0.0' },
    name: 'fixture-app'
  }),
  'src/.cache/App.tsx': '<Button variant="hidden" />',
  'src/App.tsx': appFile,
  'src/app.css': appCss,
  'src/main.tsx': mainFile,
  'src/types.d.ts': 'declare const markup: "<Button variant=\\"declared\\" />"'
}

const buttonVariants = (summary: LumenProjectSummary): string[] =>
  Object.keys(summary.components.Button?.props?.variant ?? {})

beforeAll(async () => {
  // macOS links the temporary folder; the scanner reports real paths.
  base = await realpath(await mkdtemp(join(tmpdir(), 'lumen-project-')))
})

afterAll(async () => {
  await rm(base, { force: true, recursive: true })
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('scanLumenProject', () => {
  it('summarizes packages, root attributes, runtime setters, styles and components', async () => {
    const root = await fixture('react-app', reactApp)
    const summary = await scanLumenProject(undefined, { cwd: root })

    expect(lumenProjectOutputSchema.safeParse(summary).success).toBe(true)
    expect(summary.name).toBe('fixture-app')
    expect(summary.packages).toEqual([{ installed: reactVersion, name: '@santi020k/lumen-react', range: reactRange }])
    expect(summary.adapters).toEqual(['react'])
    expect(summary.appFrameworks).toEqual(expect.arrayContaining(['react', 'vite']))
    expect(summary.appearance.documents).toEqual([
      { attributes: { 'data-lumen-preset': 'studio', 'data-theme': 'dark' }, file: 'index.html', line: 2 }
    ])
    expect(summary.appearance.runtime).toEqual([
      {
        attribute: 'data-ui-density',
        code: "document.documentElement.setAttribute('data-ui-density', density)",
        file: 'src/main.tsx',
        line: 6
      }
    ])
    expect(summary.appearance.notes).toEqual([
      expect.stringContaining(
        'Set only at runtime, with no default on <html> in the root document: data-ui-density (src/main.tsx:6).'
      )
    ])
    expect(summary.styles).toEqual({
      globalCss: [
        {
          attributeSelectors: ['data-ui-density=compact'],
          customProperties: ['--app-gap'],
          file: 'src/app.css',
          uiOverrides: 1
        }
      ],
      lumenImports: [
        {
          componentStyles: 1,
          file: 'src/main.tsx',
          imports: ['@santi020k/lumen-react/styles/foundation.css'],
          line: 1
        }
      ],
      pageBase: { file: 'src/app.css', line: 1 }
    })
    expect(summary.components).toEqual({
      Button: { count: 3, files: ['src/App.tsx'], props: { size: { icon: 1 }, variant: { ghost: 2 } } },
      Badge: { count: 1, files: ['src/App.tsx'], props: { variant: { '{status}': 1 } } },
      Card: { count: 1, files: ['src/App.tsx'], props: { density: { compact: 1 } } }
    })
    expect(summary.scan).toEqual({ files: 4, notes: [], truncated: false })
  })

  it('skips dependencies, build output, dot folders, declarations and symbolic links', async () => {
    const root = await fixture('linked-app', reactApp)
    const outside = await fixture('outside', {
      'Leak.tsx': 'import { Button } from \'@santi020k/lumen-react\'\n<Button variant="outside" />'
    })

    await symlink(outside, join(root, 'src', 'linked'), 'dir')
    await symlink(join(outside, 'Leak.tsx'), join(root, 'src', 'Leak.tsx'), 'file')

    const summary = await scanLumenProject('linked-app', { cwd: base })

    expect(buttonVariants(summary)).toEqual(['ghost'])
    expect(summary.scan.notes).toContain('Skipped 2 symbolic links; the scan never follows links.')
  })

  it('reads Astro default imports and lumen-* custom elements', async () => {
    const root = await fixture('astro-app', {
      'package.json': JSON.stringify({
        dependencies: { '@santi020k/lumen-astro': `^${versions['@santi020k/lumen-astro']}`, astro: '^6.0.0' }
      }),
      'src/layouts/Base.astro': [
        '---',
        "import '@santi020k/lumen-astro/styles/lumen.css'",
        '---',
        '<html lang="en" data-theme="light" data-ui-density="compact" class="app">',
        '  <body><slot /></body>',
        '</html>'
      ].join('\n'),
      'src/pages/index.astro': [
        '---',
        "import Button from '@santi020k/lumen-astro/components/Button.astro'",
        '---',
        '<Button variant="ghost">Docs</Button>',
        '<lumen-badge tone="success">New</lumen-badge>'
      ].join('\n')
    })
    const summary = await scanLumenProject(root, { cwd: tmpdir() })

    expect(summary.name).toBeNull()
    expect(summary.adapters).toEqual(['astro'])
    expect(summary.appearance.documents).toEqual([
      {
        attributes: { class: 'app', 'data-theme': 'light', 'data-ui-density': 'compact' },
        file: 'src/layouts/Base.astro',
        line: 4
      }
    ])
    expect(summary.appearance.notes).toEqual([])
    expect(summary.styles.lumenImports).toEqual([
      {
        componentStyles: 0,
        file: 'src/layouts/Base.astro',
        imports: ['@santi020k/lumen-astro/styles/lumen.css'],
        line: 2
      }
    ])
    expect(summary.components).toEqual({
      Button: { count: 1, files: ['src/pages/index.astro'], props: { variant: { ghost: 1 } } },
      'lumen-badge': { count: 1, files: ['src/pages/index.astro'], props: { tone: { success: 1 } } }
    })
  })

  it('notes a missing root document and page base', async () => {
    const root = await fixture('bare-app', {
      'package.json': '{}',
      'src/App.tsx': "import { Button } from '@santi020k/lumen-react'\n<Button>Save</Button>"
    })
    const summary = await scanLumenProject(root, { cwd: base })

    expect(summary.packages).toEqual([])
    expect(summary.scan.notes).toEqual([])
    expect(summary.appearance.notes).toContain(
      'No root document with an <html> element was found in the scanned files.'
    )
    expect(summary.components.Button).toEqual({ count: 1, files: ['src/App.tsx'] })
  })

  it('notes a package.json over the file size limit', async () => {
    const root = await fixture('large-manifest-app', {
      'package.json': JSON.stringify({ description: 'x'.repeat(300), name: 'large-manifest-app' })
    })
    const summary = await scanLumenProject(root, { cwd: base, limits: { maxFileBytes: 200 } })

    expect(summary.name).toBeNull()
    expect(summary.scan.notes).toContain('package.json is over 200 bytes, so packages and adapters are unknown.')
  })

  it('refuses the file system root, the home directory and folders without a package.json', async () => {
    const loose = await fixture('loose-files', { 'src/App.tsx': '<Button />' })
    const linked = await fixture('linked-manifest', { 'src/App.tsx': '<Button />' })
    const home = await fixture('home', { 'package.json': '{}' })
    const fileSystemRoot = parse(base).root

    await symlink(join(home, 'package.json'), join(linked, 'package.json'), 'file')

    await expect(scanLumenProject(loose, { cwd: base })).rejects.toThrow(
      `The project at ${loose} has no package.json file at its root. Point path at the directory of a JavaScript or TypeScript app.`
    )
    await expect(scanLumenProject(linked, { cwd: base })).rejects.toThrow('has no package.json file at its root.')
    await expect(readLumenProjectUsage(loose, { code: '<Button />', cwd: base })).rejects.toThrow(LumenProjectError)
    await expect(scanLumenProject(fileSystemRoot, { cwd: base })).rejects.toThrow(
      `Won't scan ${fileSystemRoot}: it is the root of the file system. Point path at the directory of one app.`
    )

    vi.stubEnv('HOME', home)
    vi.stubEnv('USERPROFILE', home)

    await expect(scanLumenProject('.', { cwd: home })).rejects.toThrow(
      `Won't scan ${home}: it is the home directory. Point path at the directory of one app.`
    )
  })

  it('reads directories as a stream and stops at the entry limit', async () => {
    const pages = Object.fromEntries(
      Array.from({ length: 50 }, (_, index) => [`page-${String(index).padStart(2, '0')}.tsx`, '<Button />'])
    )
    const root = await fixture('wide-app', { ...pages, 'package.json': '{}' })
    const capped = await scanLumenProject(root, { cwd: base, limits: { maxEntries: 10 } })
    const complete = await scanLumenProject(root, { cwd: base, limits: { maxEntries: 51 } })

    expect(capped.scan.truncated).toBe(true)
    expect(capped.scan.files).toBeLessThanOrEqual(10)
    expect(complete.scan.truncated).toBe(false)
    expect(complete.scan.files).toBe(50)
  })

  it.skipIf(process.platform === 'win32')('never waits on a named pipe where a file is expected', async () => {
    const root = await fixture('pipe-app', {
      'package.json': JSON.stringify({ dependencies: { '@santi020k/lumen-react': reactRange } })
    })
    const installed = join(root, 'node_modules', '@santi020k', 'lumen-react')

    await mkdir(installed, { recursive: true })
    execFileSync('mkfifo', [join(installed, 'package.json')])

    const started = performance.now()
    const summary = await scanLumenProject(root, { cwd: base })

    expect(summary.packages).toEqual([{ name: '@santi020k/lumen-react', range: reactRange }])
    expect(summary.scan.notes).toContain(
      'No installed version was found inside the project folder for @santi020k/lumen-react. Workspaces and hoisted installs keep packages outside it; ask the package manager for the resolved versions.'
    )
    expect(performance.now() - started).toBeLessThan(3_000)
  })

  it('reads JSX and the root document from JavaScript files', async () => {
    const root = await fixture('next-js-app', {
      'app/layout.js': [
        "import { Badge, Button } from '@santi020k/lumen-react'",
        '',
        'export default function RootLayout({ children }) {',
        '  return (',
        '    <html lang="en" data-theme="dark">',
        '      <body><Button variant="secondary">Menu</Button><Badge>New</Badge>{children}</body>',
        '    </html>',
        '  )',
        '}'
      ].join('\n'),
      'app/page.mjs':
        'import { Button } from \'@santi020k/lumen-react\'\nexport const Page = () => <Button variant="ghost" />',
      'package.json': JSON.stringify({ dependencies: { '@santi020k/lumen-react': reactRange, next: '^16.0.0' } })
    })
    const summary = await scanLumenProject(root, { cwd: base })

    expect(summary.appearance.documents).toEqual([
      { attributes: { 'data-theme': 'dark' }, file: 'app/layout.js', line: 5 }
    ])
    expect(summary.components).toEqual({
      Badge: { count: 1, files: ['app/layout.js'] },
      Button: {
        count: 2,
        files: ['app/layout.js', 'app/page.mjs'],
        props: { variant: { ghost: 1, secondary: 1 } }
      }
    })
  })

  it('records dataset deletions through a member chain as runtime setters', async () => {
    const root = await fixture('dataset-delete-app', {
      'package.json': '{}',
      'src/theme.ts': [
        'export const reset = () => {',
        '  delete document.documentElement.dataset.theme',
        '  delete root?.dataset.uiDensity',
        '  void document.documentElement.dataset.lumenPreset',
        '}'
      ].join('\n')
    })
    const summary = await scanLumenProject(root, { cwd: base })

    expect(summary.appearance.runtime.map(({ attribute, file, line }) => ({ attribute, file, line }))).toEqual([
      { attribute: 'data-theme', file: 'src/theme.ts', line: 2 },
      { attribute: 'data-ui-density', file: 'src/theme.ts', line: 3 }
    ])
  })

  it('stops at the file cap, skips large files and reports both', async () => {
    const root = await fixture('large-app', {
      'a.tsx': 'import { Button } from \'@santi020k/lumen-react\'\n<Button variant="ghost" />',
      'b.tsx': `// ${'x'.repeat(300)}`,
      'c.tsx': 'import { Button } from \'@santi020k/lumen-react\'\n<Button variant="outline" />',
      'package.json': '{}'
    })
    const capped = await scanLumenProject(root, { cwd: base, limits: { maxFiles: 2 } })

    expect(capped.scan.truncated).toBe(true)
    expect(capped.scan.notes[0]).toBe(
      'Stopped early at the scan limits (2 files, 20000 directory entries, 24 MB); point path at the app directory to cover more of it.'
    )
    expect(buttonVariants(capped)).toEqual(['ghost'])

    const bounded = await scanLumenProject(root, { cwd: base, limits: { maxFileBytes: 200 } })

    expect(bounded.scan.truncated).toBe(false)
    expect(bounded.scan.files).toBe(2)
    expect(bounded.scan.notes).toContain('Skipped 1 file over 200 bytes: b.tsx.')
    expect(buttonVariants(bounded)).toEqual(['ghost', 'outline'])
  })

  it('throws a readable LumenProjectError for paths it cannot scan', async () => {
    const file = join(await fixture('file-app', { 'package.json': '{}' }), 'package.json')

    await expect(scanLumenProject('missing-app', { cwd: base })).rejects.toThrow(LumenProjectError)
    await expect(scanLumenProject('missing-app', { cwd: base })).rejects.toThrow(
      `Can't read the project at ${join(base, 'missing-app')}: it does not exist.`
    )
    await expect(scanLumenProject(file, { cwd: base })).rejects.toThrow('is not a directory.')
    await expect(scanLumenProject('a'.repeat(maxProjectPathLength + 1), { cwd: base })).rejects.toThrow(
      `The project path is longer than ${maxProjectPathLength} characters.`
    )
  })

  it('stays linear on adversarial source and style files', async () => {
    const root = await fixture('adversarial-app', {
      'a.ts': 'setAttribute('.repeat(18_000),
      'b.ts': 'document.documentElement.dataset.'.repeat(7_000),
      'c.ts': "classList.toggle('".repeat(13_000),
      'd.tsx': '<html data-theme='.repeat(14_000),
      'e.css': '[data-a'.repeat(35_000),
      'f.css': '/* a '.repeat(50_000),
      'g.css': '@import "'.repeat(25_000),
      'h.tsx': '<a b={<i c={'.repeat(20_000),
      'package.json': '{}'
    })
    const started = performance.now()

    await scanLumenProject(root, { cwd: base })
    expect(performance.now() - started).toBeLessThan(3_000)

    for (const code of ['{'.repeat(200_000), '('.repeat(200_000), '"'.repeat(200_000), 'body{--a:1;'.repeat(20_000)]) {
      const cssStarted = performance.now()

      scanCss(code)
      expect(performance.now() - cssStarted).toBeLessThan(1_500)
    }
  })
})

describe('readLumenProjectUsage', () => {
  it('checks a rare component even when 80 more common components fill the report', async () => {
    const imports = "import { Button } from '@santi020k/lumen-react'"
    const code = `${imports}\n<Button variant="secondary">Save</Button>`
    const root = await fixture('many-components', {
      'index.html': Array.from({ length: 80 }, (_, index) => `<lumen-item-${index} />`.repeat(2)).join('\n'),
      'package.json': '{}',
      'src/App.tsx': `${imports}\n<Button variant="ghost">Cancel</Button>`
    })
    const summary = await scanLumenProject(root, { cwd: base })
    const project = await readLumenProjectUsage(root, { code, cwd: base })
    const { issues } = validateCode({ code, framework: 'react', project }).data

    expect(summary.scan.truncated).toBe(true)
    expect(summary.scan.notes).toContain('Listed the 80 most used of 81 components.')
    expect(Object.keys(summary.components)).toHaveLength(80)
    expect(summary.components.Button).toBeUndefined()
    expect(project.truncated).toBe(false)
    expect(Object.keys(project.components)).toHaveLength(81)
    expect(issues).toContainEqual(expect.objectContaining({ component: 'Button', ruleId: 'new-variant' }))
  })

  it('leaves out files that hold exactly the code being validated', async () => {
    const root = await fixture('usage-app', {
      'package.json': '{}',
      'src/App.tsx': appFile,
      'src/New.tsx': 'import { Button } from \'@santi020k/lumen-react\'\n<Button variant="secondary" />\n'
    })
    const usage = await readLumenProjectUsage('.', {
      code: '  import { Button } from \'@santi020k/lumen-react\'\n<Button variant="secondary" />',
      cwd: root
    })

    expect(usage.root).toBe(root)
    expect(usage.excludedFiles).toEqual(['src/New.tsx'])
    expect(usage.truncated).toBe(false)
    expect(Object.keys(usage.components.Button?.props?.variant ?? {})).toEqual(['ghost'])
  })
})

describe('getProject', () => {
  it('distinguishes components omitted for size from an empty project', async () => {
    const root = await fixture('oversized-tag', {
      'index.html': `<lumen-${'a'.repeat(maxProjectReportCharacters)} />`,
      'package.json': '{}'
    })
    const summary = await scanLumenProject(root, { cwd: base })
    const text = formatLumenProjectSummary(summary)

    expect(summary.scan.truncated).toBe(true)
    expect(summary.components).toEqual({})
    expect(text).toContain('No components shown in this partial report.')
    expect(text).not.toContain('No Lumen components found.')
    expect(text).not.toContain('Page base: not found.')
    expect(projectContextLines(summary)).toContain('Partial project report.')
    expect(JSON.stringify(summary).length).toBeLessThanOrEqual(maxProjectReportCharacters)
    expect(text.length).toBeLessThanOrEqual(maxProjectReportCharacters)
  })

  it('bounds large reports without hiding infrequent values from project validation', async () => {
    const variants = Array.from({ length: 700 }, (_, index) => `option-${index}-${'a'.repeat(80)}`)
    const root = await fixture('large-variants', {
      'package.json': '{}',
      'src/App.tsx': [
        "import { Button } from '@santi020k/lumen-react'",
        '<Button variant="ghost" /><Button variant="ghost" />',
        ...variants.map(variant => `<Button variant="${variant}" />`)
      ].join('\n')
    })
    const result = await getProject({}, root)
    const summary = await scanLumenProject(root, { cwd: base })
    const usage = await readLumenProjectUsage(root, { code: '<Button />', cwd: base })

    expect(result.data).toEqual(summary)
    expect(summary.scan.truncated).toBe(true)
    expect(summary.components.Button?.count).toBe(702)
    expect(buttonVariants(summary)).toContain('ghost')
    expect(result.text).toContain('Partial report')
    expect(result.text.length).toBeLessThanOrEqual(maxProjectReportCharacters)
    expect(JSON.stringify(result.data).length).toBeLessThanOrEqual(maxProjectReportCharacters)
    expect(usage.truncated).toBe(false)
    expect(Object.keys(usage.components.Button?.props?.variant ?? {})).toHaveLength(701)
  })

  it('keeps repeated inline context small even if the full report fits', async () => {
    const root = await fixture('verbose-context', {
      ...reactApp,
      'src/List.tsx': [
        "import { Button } from '@santi020k/lumen-react'",
        ...Array.from({ length: 50 }, (_, index) => {
          const value = index < 10 ? String(index) : `${'a'.repeat(80)}${index}`

          return `<Button variant="${value}" />`
        })
      ].join('\n')
    })
    const summary = await scanLumenProject(root, { cwd: base })
    const context = projectContextLines(summary).join('\n')

    expect(summary.scan.truncated).toBe(false)
    expect(context.length).toBeLessThanOrEqual(maxProjectContextCharacters)
    expect(context).toContain('Partial context')
    expect(context).toContain('data-theme="dark"')
    expect(context).toContain('variant: ghost')
    expect(context).toContain('Card density: compact')
  })

  it('keeps inline text under the limit even when runtime setters fill the available space', async () => {
    const summary = await scanLumenProject(await fixture('long-paths', reactApp), { cwd: base })
    summary.appearance.runtime = Array.from({ length: 4 }, (_, index) => ({
      attribute: 'data-theme',
      code: 'document.documentElement.dataset.theme = theme',
      file: `${'nested/'.repeat(85)}page-${index}.tsx`,
      line: 1
    }))
    const context = projectContextLines(summary).join('\n')

    expect(context.length).toBeLessThanOrEqual(maxProjectContextCharacters)
    expect(context).toContain('Partial context')
    expect(context).toContain('variant: ghost')
  })

  it('returns the summary as data and a compact text report', async () => {
    const root = await fixture('text-app', reactApp)
    const result = await getProject({}, root)

    expect(result.isError).toBeUndefined()
    expect(lumenProjectOutputSchema.safeParse(result.data).success).toBe(true)
    expect(result.text).toContain('Lumen project fixture-app at')
    expect(result.text).toContain('Root document index.html:2: data-theme="dark" data-lumen-preset="studio".')
    expect(result.text).toContain('Runtime data-ui-density in src/main.tsx:6: document.documentElement.setAttribute')
    expect(result.text).toContain(
      'Lumen stylesheets in src/main.tsx:1: @santi020k/lumen-react/styles/foundation.css, 1 component stylesheet.'
    )
    expect(result.text).toContain(
      'Global CSS src/app.css: defines --app-gap; 1 ui-* override; selects data-ui-density=compact.'
    )
    expect(result.text).toContain('Button ×3 (src/App.tsx); size: icon 1; variant: ghost 2')
    expect(JSON.stringify(result.data).length).toBeLessThan(4_000)
    expect(result.data).toEqual(await scanLumenProject(root, { cwd: base }))
    expect(formatLumenProjectSummary(await scanLumenProject(root, { cwd: base }))).toBe(result.text)
  })

  it('returns a not-found error result instead of throwing', async () => {
    const result = await getProject({ path: 'missing-app' }, base)

    expect(result.isError).toBe(true)
    expect(result.data).toEqual({
      found: false,
      message: `Can't read the project at ${join(base, 'missing-app')}: it does not exist.`
    })
    expect(lumenProjectOutputSchema.safeParse(result.data).success).toBe(true)
  })
})
