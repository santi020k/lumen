import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, test as it, test } from 'vitest'

import lumen7Contract from '../../../registry/lumen-7-contract.json' with { type: 'json' }

import { createLumenSetup, inspectLumenIntegration, type LumenDiagnosticFinding } from './integration-diagnostics.js'

describe('Lumen integration diagnostics', () => {
  it('warns when density is set only at run time with no default on <html>', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-appearance-'))

    try {
      await writeFile(
        join(root, 'index.html'),
        '<!doctype html>\n<html lang="en" data-theme="dark">\n<body></body>\n</html>\n'
      )
      await writeFile(
        join(root, 'density.ts'),
        "export const compact = () => document.documentElement.setAttribute('data-ui-density', 'compact')\n"
      )

      expect((await inspectLumenIntegration(root)).findings).toEqual([
        expect.objectContaining({ file: 'density.ts', rule: 'appearance-runtime-only', severity: 'advisory' })
      ])

      await writeFile(
        join(root, 'index.html'),
        '<!doctype html>\n<html lang="en" data-theme="dark" data-ui-density="compact">\n<body></body>\n</html>\n'
      )

      expect((await inspectLumenIntegration(root)).findings).toEqual([])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('follows cyclic CSS imports and reports only extra styles missing from a selective consumer', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-critical-selective-'))

    try {
      await writeFile(
        join(root, 'package.json'),
        JSON.stringify({ dependencies: { '@santi020k/lumen-react': '^7.0.0' } })
      )
      await writeFile(
        join(root, 'view.tsx'),
        "import { Card, Pill, Stack } from '@santi020k/lumen-react'\nimport './base.css'\n"
      )
      await writeFile(
        join(root, 'base.css'),
        "@import url(theme.css);@import '@santi020k/lumen-react/styles/components/stack.css';"
      )
      await writeFile(join(root, 'unused.css'), "@import '@santi020k/lumen-react/styles/components/pill.css';")
      const theme = "@import './base.css';@import url(@santi020k/lumen-react/styles/critical.css);"

      await writeFile(join(root, 'theme.css'), theme)
      const report = await inspectLumenIntegration(root)

      expect(report.findings).toHaveLength(1)
      expect(report.findings[0]).toMatchObject({ file: 'theme.css', rule: 'framework-critical-style-coverage' })
      expect(report.findings[0]?.message).toContain('components: Pill.')
      expect(report.findings[0]?.remediation).toContain('/styles/components/pill.css')

      await writeFile(join(root, 'theme.css'), `${theme}@import '@santi020k/lumen-react/styles/components/pill.css';`)
      expect((await inspectLumenIntegration(root)).healthy).toBe(true)

      await writeFile(join(root, 'base.css'), "/* @import 'theme.css'; */")
      expect((await inspectLumenIntegration(root)).findings.some(item => item.rule === 'framework-style-missing')).toBe(
        true
      )
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('follows a critical stylesheet through relative imports and flags uncovered components', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-critical-style-'))

    try {
      const page = join(root, 'index.astro')
      const content = (name: string): string =>
        `---\nimport { ${name} } from '@santi020k/lumen-astro'\nimport './global.css'\n---\n<${name} />\n`

      await writeFile(page, content('Card'))
      await writeFile(join(root, 'global.css'), '@import url("./library.css");\n')
      await writeFile(join(root, 'library.css'), '@import "@santi020k/lumen-astro/styles/critical.css";\n')

      expect((await inspectLumenIntegration(root)).healthy).toBe(true)

      await writeFile(page, content('Pill'))
      expect((await inspectLumenIntegration(root)).findings).toEqual([
        expect.objectContaining({ file: 'library.css', rule: 'framework-critical-style-coverage' })
      ])

      expect((await inspectLumenIntegration(root)).findings[0]?.message).toContain('Pill')

      await writeFile(join(root, 'global.css'), '')
      expect((await inspectLumenIntegration(root)).findings).toEqual([
        expect.objectContaining({ rule: 'framework-style-missing' })
      ])

      await writeFile(join(root, 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      expect((await inspectLumenIntegration(root)).healthy).toBe(true)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('distinguishes static Astro use from missing interactive runtime setup', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      await writeFile(join(root, 'src', 'page.astro'), "import { Card } from '@santi020k/lumen-astro'\n<Card />\n")

      expect((await inspectLumenIntegration(root)).healthy).toBe(true)

      await writeFile(
        join(root, 'src', 'page.astro'),
        "import { Card, Dialog } from '@santi020k/lumen-astro'\n<Card /><Dialog />\n"
      )

      const report = await inspectLumenIntegration(root)

      expect(report.healthy).toBe(false)
      expect(report.runtimeComponents).toContain('Dialog')
      expect(report.findings).toContainEqual(expect.objectContaining({ rule: 'astro-runtime-missing' }))
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it.each([
    ['import Runtime from', 'Runtime'],
    ['import { default as Runtime } from', 'Runtime'],
    ['import $Runtime from', '$Runtime']
  ])('recognizes Astro runtime bindings using %s', async (clause, local) => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-alias-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      const file = join(root, 'src', 'page.astro')
      const header = `---\nimport { Dialog } from '@santi020k/lumen-astro'\n${clause} '@santi020k/lumen-astro/runtime'\n---\n`

      await writeFile(file, `${header}<Dialog /><${local} />\n`)
      await expect(inspectLumenIntegration(root)).resolves.toMatchObject({ healthy: true })
      await writeFile(file, `${header}<Dialog /><${local} /><${local} />\n`)
      const report = await inspectLumenIntegration(root)

      expect(report.healthy).toBe(false)
      expect(report.findings).toContainEqual(expect.objectContaining({ rule: 'astro-runtime-duplicate' }))
      expect(report.findings).not.toContainEqual(expect.objectContaining({ rule: 'astro-runtime-missing' }))
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  describe('with SiteDocument from @santi020k/site', () => {
    const shellImport = "import SiteDocument from '@santi020k/site/astro/components/SiteDocument.astro'\n"
    const runtimeImport = "import UIPrimitives from '@santi020k/lumen-astro/runtime'\n"
    const shell = '<SiteDocument page={page} site={site}><slot /></SiteDocument>'

    const inspectSite = async (files: Record<string, string>): Promise<LumenDiagnosticFinding[]> => {
      const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-site-document-'))

      try {
        await mkdir(join(root, 'src', 'layouts'), { recursive: true })
        await mkdir(join(root, 'src', 'pages'), { recursive: true })
        await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
        await writeFile(
          join(root, 'src', 'pages', 'index.astro'),
          "---\nimport { Dialog } from '@santi020k/lumen-astro'\nimport BaseLayout from '../layouts/BaseLayout.astro'\n---\n<BaseLayout><Dialog /></BaseLayout>\n"
        )

        for (const [name, source] of Object.entries(files)) await writeFile(join(root, 'src', name), source)

        return (await inspectLumenIntegration(root)).findings
      } finally {
        await rm(root, { force: true, recursive: true })
      }
    }

    it('counts the runtime the document shell mounts', async () => {
      expect(await inspectSite({ 'layouts/BaseLayout.astro': `---\n${shellImport}---\n${shell}\n` })).toEqual([])
    })

    it('follows a renamed import and accepts two separate documents', async () => {
      const renamed = shellImport.replace('import SiteDocument', 'import Shell')

      expect(
        await inspectSite({
          'layouts/BaseLayout.astro': `---\n${renamed}---\n<Shell page={page}><slot /></Shell>\n`,
          'pages/legal.astro': `---\n${shellImport}---\n${shell}\n`
        })
      ).toEqual([])
    })

    it('still reports a missing runtime when the shell is only imported or comes from elsewhere', async () => {
      const missing = [expect.objectContaining({ rule: 'astro-runtime-missing' })]

      expect(await inspectSite({ 'layouts/BaseLayout.astro': `---\n${shellImport}---\n<slot />\n` })).toEqual(missing)
      expect(
        await inspectSite({
          'layouts/BaseLayout.astro': `---\nimport SiteDocument from './SiteDocument.astro'\n---\n${shell}\n`
        })
      ).toEqual(missing)
    })

    it('reports a second mount beside the shell or in a route under it', async () => {
      expect(
        await inspectSite({
          'layouts/BaseLayout.astro': `---\n${shellImport}${runtimeImport}---\n<SiteDocument><UIPrimitives /></SiteDocument>\n`
        })
      ).toEqual([
        expect.objectContaining({
          file: join('src', 'layouts', 'BaseLayout.astro'),
          message: 'UIPrimitives is mounted in a file that renders SiteDocument, which mounts it already.',
          rule: 'astro-runtime-duplicate'
        })
      ])

      expect(
        await inspectSite({
          'layouts/BaseLayout.astro': `---\n${shellImport}---\n${shell}\n`,
          'pages/about.astro': `---\n${runtimeImport}---\n<UIPrimitives />\n`
        })
      ).toEqual([
        expect.objectContaining({ file: join('src', 'pages', 'about.astro'), rule: 'astro-runtime-duplicate' })
      ])
    })
  })

  it('does not count type-only runtime bindings or similarly prefixed tags', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-alias-boundary-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      const file = join(root, 'src', 'page.astro')
      const componentImport = "import { Dialog } from '@santi020k/lumen-astro'\n"

      for (const local of ['Runtime', 'UIPrimitives']) {
        await writeFile(
          file,
          `---\n${componentImport}import type ${local} from '@santi020k/lumen-astro/runtime'\n---\n<Dialog /><${local} />`
        )
        expect((await inspectLumenIntegration(root)).findings).toContainEqual(
          expect.objectContaining({ rule: 'astro-runtime-missing' })
        )
      }
      await writeFile(
        file,
        `---\n${componentImport}import Runtime from '@santi020k/lumen-astro/runtime'\n---\n<Dialog />${'<RuntimeExtra />'.repeat(20_000)}`
      )
      expect((await inspectLumenIntegration(root)).findings).toContainEqual(
        expect.objectContaining({ rule: 'astro-runtime-missing' })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('does not treat Astro frontmatter strings, comments, or attribute examples as runtime mounts', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-alias-comments-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      const file = join(root, 'src', 'page.astro')
      const source =
        "---\nimport { Dialog } from '@santi020k/lumen-astro'\nimport Runtime from '@santi020k/lumen-astro/runtime'\nconst example = '<Runtime />'\n---\n<Dialog /><!-- <Runtime /> --><pre data-example=\"<Runtime />\" />"

      await writeFile(file, source)
      expect((await inspectLumenIntegration(root)).findings).toContainEqual(
        expect.objectContaining({ rule: 'astro-runtime-missing' })
      )
      await writeFile(file, `${source}<Runtime />`)
      await expect(inspectLumenIntegration(root)).resolves.toMatchObject({ healthy: true })
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it.each([
    '<script>const example = "<Runtime />";</script>',
    '<style>.example::after { content: "<Runtime />"; }</style>',
    '{"<Runtime />"}',
    '{new /<Runtime>/.constructor("x").test("x")}',
    '{(() => { for (const item of /<Runtime>/.source) {} })()}',
    '{(() => { for (const item of /* iterable */ /<Runtime>/.source) {} })()}',
    '{(async () => { for await (const item of /<Runtime>/.source) {} })()}',
    "{'<Runtime />'}",
    '{`<Runtime />`}',
    '{/* <Runtime /> */ null}',
    '{// <Runtime />\n null}',
    '{/<Runtime>/.test("x")}',
    '{(() => { return /<Runtime\\s*\\/>/ })()}',
    '{(() => { throw /<Runtime\\s*\\/>/ })()}',
    '{(() => { switch (value) { case /<Runtime\\s*\\/>/: break } })()}',
    '{(function* () { yield /<Runtime\\s*\\/>/ })()}',
    '{(()=>{returnValue / 2; return /<Runtime\\s*\\/>/})()}',
    '{/[<Runtime>\\/]/.test("x")}'
  ])('ignores runtime examples in raw text and expressions: %s', async example => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-runtime-example-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      const file = join(root, 'src', 'page.astro')
      const header =
        "---\nimport { Dialog } from '@santi020k/lumen-astro'\nimport Runtime from '@santi020k/lumen-astro/runtime'\n---\n"

      await writeFile(file, `${header}<Dialog />${example}`)
      expect((await inspectLumenIntegration(root)).findings).toContainEqual(
        expect.objectContaining({ rule: 'astro-runtime-missing' })
      )
      await writeFile(file, `${header}<Dialog />${example}{true && <Runtime />}`)
      await expect(inspectLumenIntegration(root)).resolves.toMatchObject({ healthy: true })
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it.each([
    ['Runtime', `<script>const text = "${'\u0130'.repeat(20)}";</script><Runtime />`, true],
    ['Runtime', '{1 < 2 && <Runtime />}', true],
    ['Runtime', '{a<b && <Runtime />}', true],
    ['Runtime', '{object.return / 2 && <Runtime />}', true],
    ['Runtime', '{of / 2 && <Runtime />}', true],
    ['Runtime', '{object.of / 2 && <Runtime />}', true],
    ['Runtime', `{${String.fromCodePoint(0x03c0)}return / 2 && <Runtime />}`, true],
    ['Runtime', `{${String.fromCodePoint(0x10400)}return / 2 && <Runtime />}`, true],
    ['Runtime', '{a < b && <Runtime />}', true],
    ['Script', '<Script /><Script />', false],
    ['Style', '<Style /><Style />', false]
  ])('preserves real mounts with %s and %s', async (local, markup, healthy) => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-runtime-boundary-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      await writeFile(
        join(root, 'src', 'page.astro'),
        `---\nimport { Dialog } from '@santi020k/lumen-astro'\nimport ${local} from '@santi020k/lumen-astro/runtime'\n---\n<Dialog />${markup}`
      )
      const report = await inspectLumenIntegration(root)

      expect(report.healthy).toBe(healthy)
      expect(report.findings).not.toContainEqual(expect.objectContaining({ rule: 'astro-runtime-missing' }))

      expect(report.findings.some(item => item.rule === 'astro-runtime-duplicate')).toBe(!healthy)
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('detects aliased runtime mounts shared between a layout and a route', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-alias-layout-'))

    try {
      await mkdir(join(root, 'src', 'layouts'), { recursive: true })
      await mkdir(join(root, 'src', 'pages'), { recursive: true })
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      await writeFile(
        join(root, 'src', 'layouts', 'Base.astro'),
        "---\nimport Runtime from '@santi020k/lumen-astro/runtime'\n---\n<Runtime /><slot />"
      )
      await writeFile(
        join(root, 'src', 'pages', 'index.astro'),
        "---\nimport { Dialog } from '@santi020k/lumen-astro'\nimport AppRuntime from '@santi020k/lumen-astro/runtime'\n---\n<Dialog /><AppRuntime />"
      )
      const report = await inspectLumenIntegration(root)

      expect(report.findings).toContainEqual(
        expect.objectContaining({ file: 'src/pages/index.astro', rule: 'astro-runtime-duplicate' })
      )
      expect(report.findings).not.toContainEqual(expect.objectContaining({ rule: 'astro-runtime-missing' }))
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('scopes styles and runtime mounts to workspace application boundaries', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-workspace-'))

    try {
      await writeFile(join(root, 'package.json'), '{"name":"workspace"}\n')

      for (const application of ['docs', 'marketing']) {
        const applicationRoot = join(root, 'apps', application)

        await mkdir(join(applicationRoot, 'src', 'pages'), { recursive: true })
        await writeFile(join(applicationRoot, 'package.json'), `{"name":"${application}"}\n`)
        await writeFile(join(applicationRoot, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
        await writeFile(
          join(applicationRoot, 'src', 'pages', 'index.astro'),
          "import { Dialog } from '@santi020k/lumen-astro'\nimport UIPrimitives from '@santi020k/lumen-astro/runtime'\n<Dialog /><UIPrimitives />\n"
        )
      }

      const report = await inspectLumenIntegration(root)

      expect(report.healthy).toBe(true)
      expect(report.findings).not.toContainEqual(
        expect.objectContaining({
          rule: 'astro-runtime-duplicate'
        })
      )
      expect(report.findings).not.toContainEqual(
        expect.objectContaining({
          rule: 'framework-style-duplicate'
        })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('allows one page-local runtime mount per mutually exclusive Astro route', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-routes-'))

    try {
      await mkdir(join(root, 'src', 'pages'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')

      for (const page of ['index', 'gallery']) {
        await writeFile(
          join(root, 'src', 'pages', `${page}.astro`),
          "import { Dialog } from '@santi020k/lumen-astro'\nimport UIPrimitives from '@santi020k/lumen-astro/runtime'\n<Dialog /><UIPrimitives />\n"
        )
      }

      await expect(inspectLumenIntegration(root)).resolves.toMatchObject({
        healthy: true
      })
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('reports a route runtime mount when the application layout already mounts it', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-layout-'))

    try {
      await mkdir(join(root, 'src', 'layouts'), { recursive: true })
      await mkdir(join(root, 'src', 'pages'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      await writeFile(
        join(root, 'src', 'layouts', 'Base.astro'),
        "import UIPrimitives from '@santi020k/lumen-astro/runtime'\n<UIPrimitives />\n"
      )
      await writeFile(
        join(root, 'src', 'pages', 'index.astro'),
        "import { Dialog } from '@santi020k/lumen-astro'\nimport UIPrimitives from '@santi020k/lumen-astro/runtime'\n<Dialog /><UIPrimitives />\n"
      )

      const report = await inspectLumenIntegration(root)

      expect(report.healthy).toBe(false)
      expect(report.findings).toContainEqual(
        expect.objectContaining({
          file: 'src/pages/index.astro',
          rule: 'astro-runtime-duplicate'
        })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('reports duplicate adapter styles across an application boundary', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-style-layout-'))

    try {
      await mkdir(join(root, 'src', 'layouts'), { recursive: true })
      await mkdir(join(root, 'src', 'pages'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(
        join(root, 'src', 'layouts', 'Base.astro'),
        'import "@santi020k/lumen-astro/styles.css"\n<slot />\n'
      )
      await writeFile(
        join(root, 'src', 'pages', 'index.astro'),
        'import "@santi020k/lumen-astro/styles.css"\nimport { Card } from \'@santi020k/lumen-astro\'\n<Card />\n'
      )

      const report = await inspectLumenIntegration(root)

      expect(report.healthy).toBe(false)
      expect(report.findings).toContainEqual(
        expect.objectContaining({
          file: 'src/pages/index.astro',
          rule: 'framework-style-duplicate'
        })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('counts only live adapter stylesheet imports when it looks for repeats in one file', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-style-examples-'))
    const live = "import '@santi020k/lumen-react/styles.css'"

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"app"}\n')
      await writeFile(
        join(root, 'src', 'main.tsx'),
        [
          '/*',
          live,
          '*/',
          `// ${live}`,
          `const snippet = \`\n${live}\n\``,
          `const quoted = "${live.replaceAll("'", '\\"')}"`,
          live,
          "import { Button } from '@santi020k/lumen-react'",
          'export const App = () => <Button>{snippet}{quoted}</Button>',
          ''
        ].join('\n')
      )
      await writeFile(
        join(root, 'src', 'app.css'),
        "/* @import '@santi020k/lumen-react/styles.css'; */\n.example::before { content: \"@import '@santi020k/lumen-react/styles.css'\"; }\n"
      )

      const inFile = (await inspectLumenIntegration(root)).findings.filter(
        item => item.rule === 'framework-style-duplicate' && item.message.includes('more than once in this file')
      )

      expect(inFile).toEqual([])

      await writeFile(
        join(root, 'src', 'main.tsx'),
        `${live}\n/* ${live} */\n${live};\nimport { Button } from '@santi020k/lumen-react'\nexport const App = () => <Button />\n`
      )

      expect((await inspectLumenIntegration(root)).findings).toContainEqual(
        expect.objectContaining({
          file: join('src', 'main.tsx'),
          message: 'The react stylesheet is loaded more than once in this file.'
        })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('propagates shared package requirements to Astro and React application boundaries', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-shared-ui-'))

    try {
      await writeFile(join(root, 'package.json'), '{"name":"workspace","private":true}\n')

      const astroLibrary = join(root, 'packages', 'astro-ui')
      const reactLibrary = join(root, 'packages', 'react-ui')
      const astroApplication = join(root, 'apps', 'docs')
      const reactApplication = join(root, 'apps', 'dashboard')

      await mkdir(join(astroLibrary, 'src'), { recursive: true })
      await mkdir(join(reactLibrary, 'src'), { recursive: true })
      await mkdir(join(astroApplication, 'src', 'layouts'), { recursive: true })
      await mkdir(join(reactApplication, 'src', 'app'), { recursive: true })
      await writeFile(
        join(astroLibrary, 'package.json'),
        '{"name":"@example/astro-ui","peerDependencies":{"@santi020k/lumen-astro":"^2.0.0"}}\n'
      )
      await writeFile(
        join(reactLibrary, 'package.json'),
        '{"name":"@example/react-ui","peerDependencies":{"@santi020k/lumen-react":"^2.0.0"}}\n'
      )
      await writeFile(
        join(astroLibrary, 'src', 'Dialog.astro'),
        "import { Dialog } from '@santi020k/lumen-astro'\n<Dialog />\n"
      )
      await writeFile(
        join(reactLibrary, 'src', 'Card.tsx'),
        "import { Card } from '@santi020k/lumen-react'\nexport const SharedCard = () => <Card />\n"
      )
      await writeFile(
        join(astroApplication, 'package.json'),
        '{"name":"docs","private":true,"dependencies":{"@example/astro-ui":"workspace:*"}}\n'
      )
      await writeFile(
        join(reactApplication, 'package.json'),
        '{"name":"dashboard","private":true,"dependencies":{"@example/react-ui":"workspace:*"}}\n'
      )
      await writeFile(
        join(astroApplication, 'src', 'layouts', 'Base.astro'),
        "import UIPrimitives from '@santi020k/lumen-astro/runtime'\nimport '@santi020k/lumen-astro/styles.css'\n<UIPrimitives /><slot />\n"
      )
      await writeFile(
        join(reactApplication, 'src', 'app', 'layout.tsx'),
        "import '@santi020k/lumen-react/styles.css'\nexport default function Layout({ children }: { children: React.ReactNode }) { return children }\n"
      )

      const report = await inspectLumenIntegration(root)

      expect(report.healthy).toBe(true)
      expect(report.frameworks).toEqual(expect.arrayContaining(['astro', 'react']))
      expect(report.findings).not.toContainEqual(
        expect.objectContaining({
          rule: 'framework-style-missing'
        })
      )

      await writeFile(join(reactLibrary, 'src', 'styles.css'), '@import "@santi020k/lumen-react/styles.css";\n')

      const styleReport = await inspectLumenIntegration(root)

      expect(styleReport.healthy).toBe(true)
      expect(styleReport.findings).toContainEqual(
        expect.objectContaining({
          rule: 'shared-library-adapter-style',
          severity: 'advisory'
        })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('supports an explicit library boundary for private wrapper packages', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-private-library-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(
        join(root, 'package.json'),
        '{"name":"@example/private-ui","private":true,"lumen":{"integrationBoundary":"library"}}\n'
      )
      await writeFile(join(root, 'src', 'index.tsx'), 'export { Card } from "@santi020k/lumen-react"\n')

      const report = await inspectLumenIntegration(root)

      expect(report.healthy).toBe(true)
      expect(report.findings).toEqual([])
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('ignores generated output and package-name strings that are not imports', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-generated-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await mkdir(join(root, '.open-next', 'assets'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(
        join(root, 'src', 'catalog.ts'),
        "export const packages = ['@santi020k/lumen-elements', '@santi020k/lumen-react']\n"
      )
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      await writeFile(join(root, 'src', 'page.astro'), "import { Card } from '@santi020k/lumen-astro'\n<Card />\n")
      await writeFile(
        join(root, '.open-next', 'assets', 'compiled.css'),
        '.ui-internal { color: red; }\n/* @santi020k/lumen-react */\n'
      )

      const report = await inspectLumenIntegration(root)

      expect(report.frameworks).toEqual(['astro'])
      expect(report.healthy).toBe(true)
      expect(report.findings).toEqual([])
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('validates Tailwind order only in a Lumen stylesheet entry', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-tailwind-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await mkdir(join(root, 'fixtures'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(
        join(root, 'src', 'global.css'),
        '@import "@santi020k/lumen-astro/layers.css";\n@import "tailwindcss";\n@import "@santi020k/lumen-astro/styles.css";\n'
      )
      await writeFile(join(root, 'src', 'prose.css'), '/* This builds on @tailwindcss/typography. */\n')
      await writeFile(join(root, 'fixtures', 'tailwind.css'), '@import "tailwindcss";\n')
      await writeFile(join(root, 'src', 'page.astro'), "import { Card } from '@santi020k/lumen-astro'\n<Card />\n")

      await expect(inspectLumenIntegration(root)).resolves.toMatchObject({
        findings: [],
        healthy: true
      })

      await writeFile(
        join(root, 'src', 'global.css'),
        '@import "tailwindcss";\n@import "@santi020k/lumen-astro/styles.css";\n'
      )

      expect((await inspectLumenIntegration(root)).findings).toContainEqual(
        expect.objectContaining({ rule: 'tailwind-layer-order' })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('reports adapter styles that do not match component imports', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-adapter-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-react/styles.css";\n')
      await writeFile(join(root, 'src', 'page.astro'), "import { Card } from '@santi020k/lumen-astro'\n<Card />\n")

      const report = await inspectLumenIntegration(root)

      expect(report.frameworks).toEqual(['astro'])
      expect(report.findings).toContainEqual(
        expect.objectContaining({
          rule: 'adapter-style-mismatch'
        })
      )
      expect(report.findings).toContainEqual(
        expect.objectContaining({
          rule: 'framework-style-missing'
        })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('does not require UIPrimitives for application-controlled toggles', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-controlled-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-astro/styles.css";\n')
      await writeFile(
        join(root, 'src', 'page.astro'),
        "import { Toggle } from '@santi020k/lumen-astro'\n<Toggle controlled pressed>Preview</Toggle>\n"
      )

      const controlledReport = await inspectLumenIntegration(root)

      expect(controlledReport.healthy).toBe(true)
      expect(controlledReport.runtimeComponents).not.toContain('Toggle')

      await writeFile(
        join(root, 'src', 'page.astro'),
        "import { Toggle } from '@santi020k/lumen-astro'\n<Toggle pressed>Preview</Toggle>\n"
      )

      const uncontrolledReport = await inspectLumenIntegration(root)

      expect(uncontrolledReport.healthy).toBe(false)
      expect(uncontrolledReport.findings).toContainEqual(
        expect.objectContaining({
          file: 'src/page.astro',
          rule: 'astro-runtime-missing'
        })
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('deduplicates repeated internal selector advisories', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-selectors-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, 'src', 'global.css'), '.ui-private {}\n.wrapper .ui-private {}\n')

      const report = await inspectLumenIntegration(root)

      expect(report.findings.filter(item => item.rule === 'internal-selector')).toHaveLength(1)
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('provides component-aware internal selector remediation for Astro', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-astro-selectors-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(
        join(root, 'src', 'page.astro'),
        "import { Badge, Card } from '@santi020k/lumen-astro'\n<Badge /><Card />\n"
      )
      await writeFile(
        join(root, 'src', 'global.css'),
        '.ui-badge {}\n.ui-card--glass {}\n.ui-card__header {}\n.ui-private {}\n.ui-timeline-item__dot {}\n.ui-theme-toggle__sun {}\n.ui-world-map__zoom-controls {}\n'
      )

      const findings = (await inspectLumenIntegration(root)).findings.filter(item => item.rule === 'internal-selector')
      const badge = findings.find(item => item.message.includes('.ui-badge'))
      const cardModifier = findings.find(item => item.message.includes('.ui-card--glass'))
      const cardPart = findings.find(item => item.message.includes('.ui-card__header'))
      const unknown = findings.find(item => item.message.includes('.ui-private'))

      expect(badge?.message).toContain('Badge component')
      expect(badge?.remediation).toContain('public class prop in Astro')
      expect(badge?.remediation).not.toContain('[data-slot=')
      expect(cardModifier?.remediation).toContain('[data-slot="card"]')
      expect(cardPart?.remediation).toContain('[data-slot="card-header"]')
      expect(unknown?.message).not.toContain('most likely targets')
      expect(unknown?.remediation).not.toContain('[data-slot=')
      for (const [selector, slot] of [
        ['.ui-timeline-item__dot', 'timeline-item-dot'],
        ['.ui-theme-toggle__sun', 'theme-toggle-sun'],
        ['.ui-world-map__zoom-controls', 'world-map-zoom-controls']
      ] as const) {
        expect(findings.find(item => item.message.includes(selector))?.remediation).toContain(`[data-slot="${slot}"]`)
      }
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it.each([
    {
      expected: 'public className prop in React',
      packageName: '@santi020k/lumen-react',
      sourceFile: 'component.tsx'
    },
    {
      expected: 'class attribute on the Elements host',
      packageName: '@santi020k/lumen-elements/define',
      sourceFile: 'elements.ts'
    }
  ])('uses adapter-specific class guidance for $packageName', async fixture => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-adapter-selectors-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(
        join(root, 'src', fixture.sourceFile),
        `import { Icon } from '${fixture.packageName}'\nvoid Icon\n`
      )
      await writeFile(join(root, 'src', 'global.css'), '.ui-icon {}\n')

      const icon = (await inspectLumenIntegration(root)).findings.find(item => item.rule === 'internal-selector')

      expect(icon?.message).toContain('Icon component')
      expect(icon?.remediation).toContain(fixture.expected)
      expect(icon?.remediation).not.toContain('[data-slot=')
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('suggests Lumen primitives for common hand-built behavior without blocking the audit', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-duplication-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(
        join(root, 'src', 'custom-ui.tsx'),
        `
          import { Card } from '@santi020k/lumen-react'
          const theme = localStorage.getItem('theme')
          document.documentElement.dataset.theme = theme ?? 'light'
          const onDialogKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Tab') document.querySelector('button')?.focus()
          }
          const onMenuKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'ArrowDown') document.querySelector('[role="menuitem"]')?.focus()
          }
          export const CustomUi = () => <>
            <details className="account-dropdown"><summary>Account</summary><div role="menu" onKeyDown={onMenuKeyDown} /></details>
            <div role="dialog" aria-modal="true" onKeyDown={onDialogKeyDown} />
          </>
        `
      )
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-react/styles.css";\n')

      const report = await inspectLumenIntegration(root)
      const rules = report.findings.map(item => item.rule)

      expect(report.healthy).toBe(true)
      expect(rules).toEqual(
        expect.arrayContaining([
          'hand-built-dialog-focus',
          'hand-built-dropdown',
          'hand-built-menu-keyboard',
          'hand-built-theme-persistence'
        ])
      )
      expect(report.findings.every(item => item.severity === 'advisory')).toBe(true)
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('does not suggest replacements when the matching Lumen primitives are imported', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-primitives-'))

    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(
        join(root, 'src', 'page.tsx'),
        `
          import { Dialog, DropdownMenu, ThemeToggle } from '@santi020k/lumen-react'
          const persistedTheme = localStorage.getItem('theme')
          document.documentElement.dataset.theme = persistedTheme ?? 'light'
          export const Page = () => <><details className="dropdown" /><div role="dialog" aria-modal="true" onKeyDown={event => event.key === 'Tab' && event.currentTarget.focus()} /><div role="menu" onKeyDown={event => event.key === 'ArrowDown'} /><Dialog /><DropdownMenu /><ThemeToggle /></>
        `
      )
      await writeFile(join(root, 'src', 'global.css'), '@import "@santi020k/lumen-react/styles.css";\n')

      const report = await inspectLumenIntegration(root)

      expect(report.findings.some(item => item.rule.startsWith('hand-built-'))).toBe(false)
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('prints deterministic framework and Tailwind setup', () => {
    expect(createLumenSetup('react', true)).toContain('@import "tailwindcss";')
    expect(createLumenSetup('astro')).toContain('<UIPrimitives />')
    expect(createLumenSetup('elements')).toContain('/styles/foundation.css')
    expect(createLumenSetup('elements')).not.toContain('defineLumenElements()')
    expect(createLumenSetup('react')).toContain('background: hsl(var(--canvas));')

    for (const framework of ['astro', 'elements', 'react'] as const)
      expect(createLumenSetup(framework)).toContain('<html lang="en" data-theme="light" data-ui-density="comfortable">')
  })
})

test.each([
  [
    'core',
    "import { Button } from '@santi020k/lumen-react/components/button'\nimport '@santi020k/lumen-core/styles/foundation.css'\nimport '@santi020k/lumen-core/styles/components/button.css'",
    true
  ],
  [
    'comment',
    "// import '@santi020k/lumen-react/styles.css'\nimport { Button } from '@santi020k/lumen-react/components/button'",
    false
  ],
  [
    'helper',
    "import { defineLumenButton } from '@santi020k/lumen-elements/components/button'\nimport '@santi020k/lumen-elements/styles/foundation.css'\ndefineLumenButton()",
    false
  ],
  [
    'appearance-comments',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\n// glass surfaces can be optional\nconst glass = false; const View = () => <Card title=\"glass surfaces\" glass={false} />",
    true
  ],
  [
    'appearance',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"paper\"><Card glass>Preview</Card></section>",
    false
  ],
  [
    'paper-missing',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"paper\"><Card>Preview</Card></section>",
    false
  ],
  [
    'paper-imported',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nimport '@santi020k/lumen-react/styles/themes/paper.css'\nconst View = () => <section data-lumen-preset=\"paper\"><Card>Preview</Card></section>",
    true
  ],
  [
    'luminous-missing',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"luminous\"><Card>Preview</Card></section>",
    false
  ],
  [
    'luminous-imported',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nimport '@santi020k/lumen-react/styles/themes/luminous.css'\nconst View = () => <section data-lumen-preset=\"luminous\"><Card>Preview</Card></section>",
    true
  ],
  [
    'voltage-missing',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"voltage\"><Card>Preview</Card></section>",
    false
  ],
  [
    'voltage-imported',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nimport '@santi020k/lumen-react/styles/themes/voltage.css'\nconst View = () => <section data-lumen-preset=\"voltage\"><Card>Preview</Card></section>",
    true
  ],
  [
    'studio-missing',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"studio\"><Card>Preview</Card></section>",
    false
  ],
  [
    'studio-imported',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nimport '@santi020k/lumen-react/styles/themes/studio.css'\nconst View = () => <section data-lumen-preset=\"studio\"><Card>Preview</Card></section>",
    true
  ],
  [
    'dots-missing',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"dots\"><Card>Preview</Card></section>",
    false
  ],
  [
    'dots-imported',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nimport '@santi020k/lumen-react/styles/themes/dots.css'\nconst View = () => <section data-lumen-preset=\"dots\"><Card>Preview</Card></section>",
    true
  ],
  [
    'mono-missing',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"mono\"><Card>Preview</Card></section>",
    false
  ],
  [
    'mono-imported',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nimport '@santi020k/lumen-react/styles/themes/mono.css'\nconst View = () => <section data-lumen-preset=\"mono\"><Card>Preview</Card></section>",
    true
  ],
  [
    'signal-missing',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"signal\"><Card>Preview</Card></section>",
    false
  ],
  [
    'signal-imported',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nimport '@santi020k/lumen-react/styles/themes/signal.css'\nconst View = () => <section data-lumen-preset=\"signal\"><Card>Preview</Card></section>",
    true
  ],
  [
    'classic-missing',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nconst View = () => <section data-lumen-preset=\"classic\"><Card>Preview</Card></section>",
    false
  ],
  [
    'classic-imported',
    "import { Card } from '@santi020k/lumen-react/components/card'\nimport '@santi020k/lumen-react/styles/foundation.css'\nimport '@santi020k/lumen-react/styles/components/card.css'\nimport '@santi020k/lumen-react/styles/themes/classic.css'\nconst View = () => <section data-lumen-preset=\"classic\"><Card>Preview</Card></section>",
    true
  ],
  [
    'html-comments',
    '<script type="module">\nimport {defineLumenCard} from "@santi020k/lumen-elements/components/card"\nimport "@santi020k/lumen-elements/styles/foundation.css"\nimport "@santi020k/lumen-elements/styles/components/card.css"\n</script><!-- <lumen-card glass>Example only</lumen-card> --><lumen-card>Continue</lumen-card>',
    true
  ],
  [
    'html',
    '<script type="module">\nimport {defineLumenButton} from "@santi020k/lumen-elements/components/button"\n</script><lumen-button>Continue</lumen-button>',
    false
  ]
])('selective diagnostics validate %s consumer setup', async (kind, source, healthy) => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-style-review-'))

  try {
    await writeFile(
      join(root, 'package.json'),
      JSON.stringify({ dependencies: { '@santi020k/lumen-react': '5.0.0', '@santi020k/lumen-elements': '5.0.0' } })
    )
    await writeFile(join(root, kind.startsWith('html') ? 'index.html' : 'view.tsx'), source)
    expect((await inspectLumenIntegration(root)).healthy).toBe(healthy)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

describe('Lumen 6 removed surfaces', () => {
  const inspectFile = async (name: string, source: string): Promise<LumenDiagnosticFinding[]> => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-v6-'))

    try {
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, name), source)

      return (await inspectLumenIntegration(root)).findings
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  }

  const rules = async (name: string, source: string): Promise<string[]> => {
    const findings = await inspectFile(name, source)

    return findings.map(item => item.rule)
  }

  it('reports removed theme imports as errors and static presets as advisory migration findings', async () => {
    const source =
      'import "@santi020k/lumen-react/styles/themes/kinjar.css"; const View = () => <main data-lumen-preset="kinjar" />'
    const findings = (await inspectFile('view.tsx', source)).filter(item => item.rule.startsWith('removed-theme-'))

    expect(findings).toEqual([
      expect.objectContaining({ file: 'view.tsx', rule: 'removed-theme-import', severity: 'error' }),
      expect.objectContaining({ file: 'view.tsx', rule: 'removed-theme-preset', severity: 'advisory' })
    ])

    for (const item of findings) {
      expect(item.remediation).toContain('lumenPaletteStarters.kinjar.seeds')
      expect(item.remediation).toContain('over Luminous')
      expect(item.remediation).toContain('Verify light/dark')
    }
  })

  it('checks CSS imports without reporting comments or preserved themes', async () => {
    const source = [
      '/* @import "@santi020k/lumen/styles/themes/field.css"; */',
      '@import "@santi020k/lumen/styles/themes/classic.css";',
      '@import url("@santi020k/lumen/styles/themes/studio.css");',
      '@import url("@santi020k/lumen/styles/themes/clay.css");'
    ].join('\n')
    const findings = (await inspectFile('theme.css', source)).filter(item => item.rule === 'removed-theme-import')

    expect(findings).toEqual([expect.objectContaining({ file: 'theme.css', severity: 'error' })])
    expect(findings[0]?.remediation).toContain('lumenPaletteStarters.clay.seeds')
    expect(findings[0]?.message).toContain('clay')
  })

  it('accepts the Studio product theme while reporting its retired factory and native provider presets', async () => {
    const source = [
      'import "@santi020k/lumen-react/styles/themes/studio.css"',
      'import { createThemePreset } from "@santi020k/lumen-core"',
      'import { LumenProvider } from "@santi020k/lumen-react-native"',
      'const oldPreset = createThemePreset("studio")',
      'export const View = () => <main data-lumen-preset="studio"><LumenProvider preset="studio" /></main>'
    ].join('\n')
    const findings = (await inspectFile('view.tsx', source)).filter(item => item.rule.startsWith('removed-theme-'))

    expect(findings).toHaveLength(2)

    for (const item of findings) {
      expect(item).toMatchObject({ rule: 'removed-theme-preset', severity: 'advisory' })
      expect(item.message).toContain('color-only Studio preset removed')
      expect(item.remediation).toContain('lumenPaletteStarters.studio.seeds')
      expect(item.remediation).toContain('#retired-field-clay-and-kinjar-themes-and-the-studio-preset')
    }
  })

  it.each([
    ['page.astro', '---\nimport { Card } from \'@santi020k/lumen-astro\'\n---\n<Card variant="glass">Hi</Card>\n'],
    [
      'page.astro',
      "---\nimport Panel from '@santi020k/lumen-astro/components/Card.astro'\n---\n<Panel title=\"x\" variant='glass' />\n"
    ],
    [
      'view.tsx',
      'import { Card as Panel } from \'@santi020k/lumen-react\'\nexport const View = () => <Panel {...props} variant={"glass"}>Hi</Panel>\n'
    ],
    [
      'view.tsx',
      'import { Card } from \'@santi020k/lumen-react/components/card\'\nexport const View = () => <Card onClick={() => a > b} variant="glass" />\n'
    ],
    ['index.html', '<lumen-card variant="glass">Hi</lumen-card>\n'],
    ['index.html', '<LUMEN-CARD variant=glass>Hi</LUMEN-CARD>\n']
  ])('flags Card variant="glass" in %s', async (name, source) => {
    const findings = await inspectFile(name, source)
    const removed = findings.find(item => item.rule === 'removed-card-glass-variant')

    expect(removed).toMatchObject({ file: name, severity: 'advisory' })
    expect(removed?.remediation).toContain('glass="subtle"')
  })

  it.each([
    [
      'page.astro',
      '---\nimport { Card, Stat } from \'@santi020k/lumen-astro\'\n---\n<Stat variant="glass" /><Card variant="outline" /><Card glass>Hi</Card>\n'
    ],
    [
      'view.tsx',
      'import { Stat, Card } from \'@santi020k/lumen-react\'\nexport const View = () => <><Stat variant="glass" /><Card variant="elevated" /><Card.Header variant="glass" /></>\n'
    ],
    ['view.tsx', 'import { Card } from \'./local-card\'\nexport const View = () => <Card variant="glass" />\n'],
    [
      'index.html',
      '<lumen-stat variant="glass"></lumen-stat><lumen-card variant="outline"></lumen-card><!-- <lumen-card variant="glass"> -->\n'
    ]
  ])('does not flag Stat, other Card variants, comments, or non-Lumen Cards in %s', async (name, source) => {
    expect(await rules(name, source)).not.toContain('removed-card-glass-variant')
  })

  it.each([
    [
      'page.astro',
      '---\nimport { PhoneInput } from \'@santi020k/lumen-astro\'\n---\n<PhoneInput name="phone" countries={["US", "CO"]} />\n'
    ],
    [
      'page.astro',
      "---\nimport Phone from '@santi020k/lumen-astro/components/PhoneInput.astro'\n---\n<Phone countries={codes} />\n"
    ],
    [
      'view.tsx',
      "import { PhoneInput as Phone } from '@santi020k/lumen-react'\nexport const View = () => <Phone countries={codes} />\n"
    ]
  ])('flags the PhoneInput countries prop in %s', async (name, source) => {
    const removed = (await inspectFile(name, source)).find(item => item.rule === 'removed-phone-countries')

    expect(removed).toMatchObject({ file: name, severity: 'advisory' })
    expect(removed?.remediation).toContain('countryOptions')
    expect(removed?.remediation).toContain('LumenPhoneCountry[]')
  })

  it('does not flag countryOptions or unrelated countries props', async () => {
    const source =
      "import { PhoneInput } from '@santi020k/lumen-react'\nimport { Map } from './map'\nexport const View = () => <><PhoneInput countryOptions={options} /><Map countries={codes} /></>\n"

    expect(await rules('view.tsx', source)).not.toContain('removed-phone-countries')
  })

  it.each([
    [
      'view.tsx',
      "import { Trash2, Trash } from '@santi020k/lumen-react/icons'\n",
      'Trash2',
      'Trash',
      'import { Trash }'
    ],
    [
      'icons.ts',
      'import { CircleAlert as Warn } from "@santi020k/lumen-core/icon-data"\n',
      'CircleAlert',
      'CircleExclamationPoint',
      'import { CircleExclamationPoint as Warn }'
    ],
    [
      'page.astro',
      "---\nimport { TriangleAlert } from '@santi020k/lumen-core/icon-data'\n---\n<p>Alert</p>\n",
      'TriangleAlert',
      'TriangleExclamationPoint',
      'import { TriangleExclamationPoint }'
    ],
    [
      'index.ts',
      "export { Music2 } from '@santi020k/lumen-react/icons'\n",
      'Music2',
      'EighthNote',
      'import { EighthNote }'
    ]
  ])('flags renamed icon exports in %s', async (name, source, removed, replacement, remediation) => {
    const findings = (await inspectFile(name, source)).filter(item => item.rule === 'removed-icon-export')

    expect(findings).toHaveLength(1)
    expect(findings[0]).toMatchObject({ file: name, severity: 'error' })
    expect(findings[0]?.message).toContain(removed)
    expect(findings[0]?.remediation).toContain(replacement)
    expect(findings[0]?.remediation).toContain(remediation)
  })

  it('does not flag renamed icon names from unrelated modules or plain identifiers', async () => {
    const source =
      "import { Trash2, CircleAlert } from 'lucide-react'\nimport { Heading } from '@santi020k/lumen-react'\nconst Music = 1\nexport const View = () => <Trash2 />\n"

    expect(await rules('view.tsx', source)).not.toContain('removed-icon-export')
  })

  it.each([
    [
      'tokens.ts',
      "import { lumenColors } from '@santi020k/lumen-core'\n",
      'lumenColors',
      "import { lumenCssColorTokens } from '@santi020k/lumen-core'. Replace lumenColors with lumenCssColorTokens.light."
    ],
    [
      'chart.ts',
      'import { lumenDarkChart as dark } from "@santi020k/lumen-core/tokens"\n',
      'lumenDarkChart',
      "import { lumenChartCssColorTokens } from '@santi020k/lumen-core/tokens'. Replace dark with lumenChartCssColorTokens.dark."
    ],
    [
      'dates.ts',
      "import { resolveLumenDateLocale, type LumenDateLocale } from '@santi020k/lumen'\n",
      'resolveLumenDateLocale',
      "import { resolveLumenLocale } from '@santi020k/lumen-core'. Update references to resolveLumenDateLocale as well."
    ],
    [
      'figma.ts',
      "export { exportThemeFigmaVariables as toFigma } from '@santi020k/lumen-core/figma'\n",
      'exportThemeFigmaVariables',
      "import { exportLumenThemePackFigma as toFigma } from '@santi020k/lumen-core'. exportLumenThemePackFigma takes a LumenThemePack"
    ],
    [
      'page.astro',
      "---\nimport { lumenDateLocales } from '@santi020k/lumen-core'\n---\n<p>Dates</p>\n",
      'lumenDateLocales',
      'import { lumenLocales }'
    ]
  ])('flags removed core aliases in %s', async (name, source, removed, remediation) => {
    const findings = (await inspectFile(name, source)).filter(item => item.rule === 'removed-core-export')

    expect(findings[0]).toMatchObject({ file: name, severity: 'error' })
    expect(findings[0]?.message).toContain(removed)
    expect(findings[0]?.remediation).toContain(remediation)
  })

  it('flags every removed core alias and type import from one statement', async () => {
    const source =
      "import { lumenColors, lumenDarkColors, lumenChart, lumenDarkChart, lumenDateLocales, type LumenDateLocale, resolveLumenDateLocale, exportThemeFigmaVariables } from '@santi020k/lumen-core'\n"
    const findings = (await inspectFile('all.ts', source)).filter(item => item.rule === 'removed-core-export')

    expect(findings).toHaveLength(8)
    expect(findings.find(item => item.message.includes('deprecated LumenDateLocale '))?.remediation).toContain(
      "import { type LumenLocale } from '@santi020k/lumen-core'"
    )
  })

  it('does not flag current core exports, unrelated modules or plain identifiers', async () => {
    const source =
      "import { lumenCssColorTokens, lumenLocales } from '@santi020k/lumen-core'\nimport { lumenColors } from './local-tokens'\nimport { lumenChart } from '@santi020k/lumen-core/charts'\nconst resolveLumenDateLocale = 1\n"

    expect(await rules('tokens.ts', source)).not.toContain('removed-core-export')
  })

  it.each([
    [
      'page.astro',
      '---\nimport { Icon } from \'@santi020k/lumen-astro\'\n---\n<Icon name="trash-2" />\n',
      'Icon',
      'name',
      'trash-2',
      'trash'
    ],
    [
      'page.astro',
      '---\nimport { Button } from \'@santi020k/lumen-astro\'\n---\n<Button icon="alert-circle">Warn</Button>\n',
      'Button',
      'icon',
      'alert-circle',
      'circle-exclamation-point'
    ],
    [
      'view.tsx',
      "import { Icon as Glyph } from '@santi020k/lumen-react'\nexport const View = () => <Glyph name={'alarm-check'} />\n",
      'Glyph',
      'name',
      'alarm-check',
      'alarm-clock-check'
    ],
    [
      'view.tsx',
      'import { Button } from \'@santi020k/lumen-react\'\nexport const View = () => <Button icon="AlertCircle" />\n',
      'Button',
      'icon',
      'alert-circle',
      'circle-exclamation-point'
    ],
    [
      'index.html',
      '<lumen-icon name="trash-2" label="Delete"></lumen-icon>\n',
      'lumen-icon',
      'name',
      'trash-2',
      'trash'
    ],
    [
      'index.html',
      "<lumen-button icon='alarm-check'>Wake</lumen-button>\n",
      'lumen-button',
      'icon',
      'alarm-check',
      'alarm-clock-check'
    ],
    [
      'page.astro',
      '---\nimport { Icon } from \'@santi020k/lumen-astro\'\n---\n<Icon name="brand:x" />\n',
      'Icon',
      'name',
      'brand:x',
      'brand:x-twitter'
    ]
  ])('flags removed icon alias names in %s', async (name, source, tag, attribute, removed, replacement) => {
    const findings = (await inspectFile(name, source)).filter(item => item.rule === 'removed-icon-name')

    expect(findings).toHaveLength(1)
    expect(findings[0]).toMatchObject({ file: name, severity: 'advisory' })
    expect(findings[0]?.message).toContain(`<${tag} ${attribute}="${removed}">`)
    expect(findings[0]?.remediation).toContain(`${attribute}="${replacement}"`)
  })

  it('does not flag canonical, prefixed, dynamic or non-Lumen icon names', async () => {
    const astro =
      "---\nimport { Icon, Button } from '@santi020k/lumen-astro'\nimport Other from './Other.astro'\nconst glyph = 'trash-2'\n---\n" +
      '<Icon name="trash" /><Icon name="brand:x-twitter" /><Icon name="brand:github" /><Icon name={glyph} /><Button name="trash-2" />\n' +
      '<Other icon="trash-2" /><span icon="trash-2"></span><lumen-button name="trash-2"></lumen-button>\n' +
      '<!-- <Icon name="trash-2" /> -->\n'
    const react = `import { Icon } from '@santi020k/lumen-react'\nexport const View = () => <><Icon name={\`trash-\${2}\`} /><Icon name={"x"} /></>\n`

    expect(await rules('page.astro', astro)).not.toContain('removed-icon-name')
    expect(await rules('view.tsx', react)).not.toContain('removed-icon-name')
  })

  it.each([
    [
      'page.astro',
      `---\nimport { Card, PhoneInput } from '@santi020k/lumen-astro'\n---\n${'<Card variant="'.repeat(10_000)}${"<PhoneInput countries='".repeat(5_000)}`
    ],
    [
      'icons.astro',
      `---\nimport { Icon } from '@santi020k/lumen-astro'\n---\n${'<Icon name="trash-2" icon={\''.repeat(8_000)}${'<lumen-icon name='.repeat(8_000)}`
    ],
    [
      'icons.tsx',
      `import { Icon } from '@santi020k/lumen-react'\n${'<Icon name={"'.repeat(20_000)}${'<lumen-x icon="a_B '.repeat(10_000)}`
    ],
    ['view.tsx', `import { Card } from '@santi020k/lumen-react'\n${'<Card {'.repeat(20_000)}${'<'.repeat(20_000)}`],
    ['index.html', `${'<lumen-card variant="glass" title="'.repeat(4_000)}${'<!--'.repeat(5_000)}`]
  ])('completes adversarial %s input quickly', async (name, source) => {
    expect(source.length).toBeGreaterThan(100_000)

    const started = performance.now()

    await inspectFile(name, source)
    expect(performance.now() - started).toBeLessThan(2_000)
  })
})

describe('Lumen 7 retired and moved exports', () => {
  const inspectFile = async (name: string, source: string): Promise<LumenDiagnosticFinding[]> => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-v7-'))

    try {
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, name), source)

      return (await inspectLumenIntegration(root)).findings
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  }

  it.each(['import', 'export'])('reports every v7 contract removal in aliased %s declarations', async keyword => {
    const entries = lumen7Contract.removedExports.map(entry => {
      const separator = entry.indexOf('#')

      return { moduleName: entry.slice(0, separator), name: entry.slice(separator + 1) }
    })
    const source = entries
      .map(({ moduleName, name }, index) => `${keyword} { ${name} as legacy${index} } from '${moduleName}'`)
      .join('\n')
    const findings = (await inspectFile('legacy.ts', source)).filter(
      item => item.rule.startsWith('moved-') || item.rule === 'retired-migration-export'
    )

    expect(findings).toHaveLength(entries.length)
    for (const [index, { moduleName, name }] of entries.entries()) {
      expect(findings[index]?.severity).toBe('error')
      expect(findings[index]?.message).toContain(`${name} `)
      expect(findings[index]?.message).toContain(`${moduleName} `)
    }
  })

  it('directs retired migration APIs to the Lumen 6 CLI and ignores unrelated bindings', async () => {
    const source = [
      "import type { LumenVersionMigrationReport as Report } from '@santi020k/lumen'",
      'export { type LumenMigrationVersion, migrateLumenVersion as migrate } from "@santi020k/lumen"',
      "export type { LumenVersionMigrationOptions as Options } from '@santi020k/lumen'",
      "import { inspectLumenIntegration as migrateLumenVersion } from '@santi020k/lumen'",
      "export { formatLumenVersionMigration } from './local'",
      "export { LumenVersionMigrationFinding } from '@santi020k/lumen/registry'",
      "// import { LumenVersionSourceMigration } from '@santi020k/lumen'"
    ].join('\n')
    const findings = (await inspectFile('legacy.mts', source)).filter(item => item.rule === 'retired-migration-export')

    expect(findings.map(item => item.message.split(' ')[0])).toEqual([
      'LumenVersionMigrationReport',
      'LumenMigrationVersion',
      'migrateLumenVersion',
      'LumenVersionMigrationOptions'
    ])
    for (const item of findings) {
      expect(item.remediation).toContain('npx @santi020k/lumen@6 migrate v5 --dry-run')
      expect(item.remediation).toContain('lumen audit-consumer . --version 7.0.0')
    }
  })

  it('points each root phone import at the phone subpath and keeps type and alias bindings', async () => {
    const source =
      "import { getLumenPhoneCountry, resolveLumenPhoneNumber as resolve, type LumenPhoneNumber } from '@santi020k/lumen-core'\n"
    const findings = (await inspectFile('phone.ts', source)).filter(item => item.rule === 'moved-phone-export')

    expect(findings).toHaveLength(3)
    expect(findings[0]).toMatchObject({ file: 'phone.ts', severity: 'error' })
    expect(findings.map(item => item.remediation).sort()).toEqual([
      "Import it from the phone subpath instead: import { getLumenPhoneCountry } from '@santi020k/lumen-core/phone'.",
      "Import it from the phone subpath instead: import { resolveLumenPhoneNumber as resolve } from '@santi020k/lumen-core/phone'.",
      "Import it from the phone subpath instead: import { type LumenPhoneNumber } from '@santi020k/lumen-core/phone'."
    ])
  })

  it.each([
    ['flag.ts', "import { getLumenPhoneFlagSource } from '@santi020k/lumen-core'\n"],
    [
      'flag.astro',
      "---\nimport { getLumenPhoneFlagSource as flag } from '@santi020k/lumen-core/phone'\n---\n<img src={flag('CO')} />\n"
    ]
  ])('sends getLumenPhoneFlagSource in %s to the lazy loader or the eager map', async (name, source) => {
    const findings = (await inspectFile(name, source)).filter(item => item.rule === 'moved-phone-flag-source')

    expect(findings).toHaveLength(1)
    expect(findings[0]?.remediation).toContain("from '@santi020k/lumen-core/phone-flags'")
    expect(findings[0]?.remediation).toContain("from '@santi020k/lumen-core/phone-flag-sources'")
  })

  it('points root icon catalog imports at the catalog subpath and the loader', async () => {
    const source = [
      "import { getLumenIcon, registerLumenIconPack, renderLumenIconSvg as svg } from '@santi020k/lumen-core'",
      'export { lumenIconNames } from "@santi020k/lumen-core"',
      ''
    ].join('\n')
    const findings = (await inspectFile('icons.ts', source)).filter(item => item.rule === 'moved-icon-catalog-export')

    expect(findings.map(item => item.message.split(' ')[0]).sort()).toEqual([
      'getLumenIcon',
      'lumenIconNames',
      'renderLumenIconSvg'
    ])
    expect(findings[0]).toMatchObject({ file: 'icons.ts', severity: 'error' })
    expect(findings.map(item => item.remediation)).toContainEqual(
      expect.stringContaining("import { renderLumenIconSvg as svg } from '@santi020k/lumen-core/icons'")
    )
    expect(findings[0]?.remediation).toContain("from '@santi020k/lumen-core/icon-loader'")
  })

  it('does not flag the new subpaths or unrelated modules', async () => {
    const source = [
      "import { getLumenPhoneCountry, type LumenPhoneNumber } from '@santi020k/lumen-core/phone'",
      "import { loadLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flags'",
      "import { getLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flag-sources'",
      "import { getLumenIcon, lumenIcons } from '@santi020k/lumen-core/icons'",
      "import { loadLumenIcon } from '@santi020k/lumen-core/icon-loader'",
      "import { registerLumenIconPack, type LumenIconData } from '@santi020k/lumen-core'",
      "import { resolveLumenPhoneNumber } from './local-phone'",
      ''
    ].join('\n')
    const rules = (await inspectFile('ok.ts', source)).map(item => item.rule)

    expect(rules).not.toContain('moved-phone-export')
    expect(rules).not.toContain('moved-phone-flag-source')
    expect(rules).not.toContain('moved-icon-catalog-export')
  })
})

describe('Lumen 7.1 deprecated Particles', () => {
  const inspectFile = async (name: string, source: string) => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-particles-'))

    try {
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, name), source)

      const report = await inspectLumenIntegration(root)

      return report.findings.filter(item => item.rule === 'deprecated-particles')
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  }

  it.each([
    ['@santi020k/lumen-astro', 'Particles'],
    ['@santi020k/lumen-elements', 'LumenParticlesElement'],
    ['@santi020k/lumen-elements/define', 'LumenParticlesElement'],
    ['@santi020k/lumen-react', 'Particles'],
    ['@santi020k/lumen-react', 'ParticlesProps'],
    ['@santi020k/lumen-react/server', 'Particles']
  ])('suggests DotField for an aliased %s %s import without failing the check', async (moduleName, name) => {
    const findings = await inspectFile('page.ts', `import { ${name} as Dust } from '${moduleName}'\n`)

    expect(findings).toHaveLength(1)
    expect(findings[0]?.severity).toBe('advisory')
    expect(findings[0]?.message).toContain('still works')
    expect(findings[0]?.remediation).toContain('DotField')
  })

  it('finds the direct Astro import, the element and the stylesheet', async () => {
    const astro = "---\nimport Dust from '@santi020k/lumen-astro/components/Particles.astro'\n---\n<Dust />\n"

    expect(await inspectFile('page.astro', astro)).toHaveLength(1)

    const elements = await inspectFile('page.html', '<lumen-particles density="low"></lumen-particles>')

    expect(elements).toMatchObject([{ file: 'page.html' }])
    expect(elements[0]?.remediation).toContain('lumen-dot-field')

    const sheets = await inspectFile('app.css', "@import '@santi020k/lumen-react/styles/components/particles.css';")

    expect(sheets).toHaveLength(1)
    expect(sheets[0]?.remediation).toContain('dot-field.css')
  })

  it('leaves the replacement and other particle libraries alone', async () => {
    const source = [
      "import { DotField } from '@santi020k/lumen-react'",
      "import { Particles } from '@tsparticles/react'",
      "import './styles/components/particles.css'",
      'export const Hero = () => <lumen-particles-hero />'
    ].join('\n')

    expect(await inspectFile('hero.tsx', source)).toEqual([])
  })
})

describe('Lumen 7 moved Elements imports', () => {
  const inspectFile = async (name: string, source: string): Promise<LumenDiagnosticFinding[]> => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-v7-elements-'))

    try {
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, name), source)

      return (await inspectLumenIntegration(root)).findings
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  }

  it('points chart and phone constructors at their subpaths and keeps alias bindings', async () => {
    const source = [
      "import { defineLumenElements, LumenBarChartElement as BarChart } from '@santi020k/lumen-elements'",
      "import { LumenPhoneInputElement } from '@santi020k/lumen-elements/define'",
      ''
    ].join('\n')
    const findings = (await inspectFile('elements.ts', source)).filter(item => item.rule === 'moved-elements-export')

    expect(findings).toHaveLength(2)
    expect(findings[0]).toMatchObject({ file: 'elements.ts', severity: 'error' })
    expect(findings.map(item => item.remediation)).toEqual([
      expect.stringContaining("import { LumenBarChartElement as BarChart } from '@santi020k/lumen-elements/charts'"),
      expect.stringContaining("import { LumenPhoneInputElement } from '@santi020k/lumen-elements/phone'")
    ])
  })

  it('does not flag the new subpaths or elements that stayed in the root entry', async () => {
    const source = [
      "import { defineLumenElements, LumenButtonElement, LumenChartElement } from '@santi020k/lumen-elements'",
      "import { defineLumenChartElements, LumenBarChartElement } from '@santi020k/lumen-elements/charts'",
      "import { LumenPhoneInputElement } from '@santi020k/lumen-elements/phone'",
      ''
    ].join('\n')
    const rules = (await inspectFile('ok.ts', source)).map(item => item.rule)

    expect(rules).not.toContain('moved-elements-export')
  })
})

describe('Lumen 7 moved React Native imports', () => {
  const inspectFile = async (name: string, source: string): Promise<LumenDiagnosticFinding[]> => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-v7-react-native-'))

    try {
      await writeFile(join(root, 'package.json'), '{"name":"app"}\n')
      await writeFile(join(root, name), source)

      return (await inspectLumenIntegration(root)).findings
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  }

  it('points catalog, phone and resolver imports at the modules that serve them', async () => {
    const source = [
      'import {',
      '  LumenButton,',
      '  lumenIcons as icons,',
      '  type LumenIconName,',
      '  LumenPhoneInput,',
      '  type LumenPhoneNumber,',
      '  resolveLumenPhoneNumber',
      "} from '@santi020k/lumen-react-native'",
      "export { getLumenPhoneCountry } from '@santi020k/lumen-react-native'",
      ''
    ].join('\n')
    const findings = (await inspectFile('App.tsx', source)).filter(item => item.rule === 'moved-react-native-export')

    expect(findings.map(item => item.message.split(' ')[0]).sort()).toEqual([
      'LumenIconName',
      'LumenPhoneInput',
      'LumenPhoneNumber',
      'getLumenPhoneCountry',
      'lumenIcons',
      'resolveLumenPhoneNumber'
    ])
    expect(findings[0]).toMatchObject({ file: 'App.tsx', severity: 'error' })

    const remediation = findings.map(item => item.remediation)

    expect(remediation).toContainEqual(expect.stringContaining('lumen codemod react-native-icons --dry-run'))
    expect(remediation).toContainEqual(
      expect.stringContaining("import { lumenIcons as icons } from '@santi020k/lumen-react-native/icons'")
    )
    expect(remediation).toContainEqual(
      expect.stringContaining("import { type LumenIconName } from '@santi020k/lumen-react-native/icons'")
    )
    expect(remediation).toContainEqual(
      expect.stringContaining("import { LumenPhoneInput } from '@santi020k/lumen-react-native/phone'")
    )
    expect(remediation).toContainEqual(
      expect.stringContaining("import { type LumenPhoneNumber } from '@santi020k/lumen-react-native/phone'")
    )
    expect(remediation).toContainEqual(
      expect.stringContaining("import { resolveLumenPhoneNumber } from '@santi020k/lumen-core/phone'")
    )
  })

  it('does not flag the subpaths or names that stayed in the root entry', async () => {
    const source = [
      "import { LumenIcon, LumenProvider, LumenToggleButton } from '@santi020k/lumen-react-native'",
      "import { LumenIcon as NamedIcon, lumenIcons } from '@santi020k/lumen-react-native/icons'",
      "import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'",
      "import { LumenPhoneInput, type LumenPhoneNumber } from '@santi020k/lumen-react-native/phone'",
      "import { lumenIcons as webIcons } from '@santi020k/lumen-core/icons'",
      ''
    ].join('\n')
    const rules = (await inspectFile('App.tsx', source)).map(item => item.rule)

    expect(rules).not.toContain('moved-react-native-export')
  })
})

describe('components deprecated in Lumen 7.1', () => {
  const inspectFile = async (name: string, source: string): Promise<LumenDiagnosticFinding[]> => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-doctor-deprecated-components-'))

    try {
      await writeFile(join(root, 'package.json'), '{"name":"site"}\n')
      await writeFile(join(root, name), source)

      const report = await inspectLumenIntegration(root)

      return report.findings.filter(item => item.rule === 'deprecated-component')
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  }

  it.each([
    ['@santi020k/lumen-astro', 'Marker', 'StatusDot'],
    ['@santi020k/lumen-react', 'Note', 'Callout'],
    ['@santi020k/lumen-react', 'AffixProps', 'position: sticky'],
    ['@santi020k/lumen-react/server', 'Direction', 'dir attribute'],
    ['@santi020k/lumen-elements', 'LumenAnimatedPortraitElement', 'Image with Badge'],
    ['@santi020k/lumen-elements/components/foundations', 'LumenDirectionElement', 'dir attribute']
  ])('suggests a replacement for an aliased %s %s import without failing the check', async (moduleName, name, hint) => {
    const findings = await inspectFile('page.ts', `import { ${name} as Old } from '${moduleName}'\n`)

    expect(findings).toHaveLength(1)
    expect(findings[0]?.severity).toBe('advisory')
    expect(findings[0]?.message).toContain('still works')
    expect(findings[0]?.remediation).toContain(hint)
  })

  it('finds the direct Astro import, the element and the stylesheet', async () => {
    const astro = "---\nimport Aside from '@santi020k/lumen-astro/components/Note.astro'\n---\n<Aside />\n"

    expect(await inspectFile('page.astro', astro)).toHaveLength(1)
    expect(await inspectFile('page.html', '<lumen-affix offset="8"></lumen-affix>')).toHaveLength(1)
    expect(await inspectFile('app.css', "@import '@santi020k/lumen-react/styles/components/marker.css';")).toHaveLength(
      1
    )
  })

  it('leaves the replacements, other elements and other libraries alone', async () => {
    const source = [
      "import { Badge, Callout, StatusDot } from '@santi020k/lumen-react'",
      "import { Marker } from 'react-map-gl'",
      "import { Direction } from './compass'",
      'export const view = <lumen-note-card />',
      ''
    ].join('\n')

    expect(await inspectFile('page.tsx', source)).toEqual([])
  })
})
