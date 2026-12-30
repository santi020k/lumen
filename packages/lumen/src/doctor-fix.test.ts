import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import { fixLumenDiagnostics, formatLumenDoctorFixes } from './doctor-fix.js'
import type { LumenDiagnosticFinding, LumenDiagnosticReport } from './integration-diagnostics.js'

let root = ''

const write = async (path: string, source: string) => {
  await mkdir(dirname(join(root, path)), { recursive: true })
  await writeFile(join(root, path), source)
}

const report = (findings: LumenDiagnosticFinding[]): LumenDiagnosticReport => ({
  catalogFingerprint: '',
  findings,
  frameworks: ['react'],
  generatedAt: new Date(0).toISOString(),
  healthy: findings.every(item => item.severity !== 'error'),
  repository: root,
  runtimeComponents: []
})

const duplicateStyles = (file: string): LumenDiagnosticFinding => ({
  file,
  message: 'The react stylesheet is loaded more than once in this file.',
  remediation: 'Keep one stylesheet import in the application root.',
  rule: 'framework-style-duplicate',
  severity: 'error'
})

const duplicateRuntime = (file: string): LumenDiagnosticFinding => ({
  file,
  message: 'UIPrimitives is mounted more than once in this file.',
  remediation: 'Keep one mount in the application root layout.',
  rule: 'astro-runtime-duplicate',
  severity: 'error'
})

const particles = (file: string): LumenDiagnosticFinding => ({
  file,
  message: '@santi020k/lumen-react/styles/components/particles.css still works, but Lumen 7.1 deprecated it.',
  remediation: 'Import styles/components/dot-field.css instead.',
  rule: 'deprecated-particles',
  severity: 'advisory'
})

const manual: LumenDiagnosticFinding = {
  file: 'src',
  message: 'No @santi020k/lumen-react/styles.css import was found in this application boundary.',
  remediation: 'Load the matching adapter stylesheet once in the application root.',
  rule: 'framework-style-missing',
  severity: 'error'
}

const stylesSource = [
  "import '@santi020k/lumen-react/styles.css'",
  "import { App } from './app'",
  "import '@santi020k/lumen-react/styles.css';",
  "import '@santi020k/lumen-react/styles/components/particles.css'",
  ''
].join('\n')

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'lumen-doctor-fix-'))
})

afterEach(async () => {
  await rm(root, { force: true, recursive: true })
})

describe('lumen doctor --fix', () => {
  it('previews safe fixes without writing, and lists the findings that need a person', async () => {
    await write('src/main.tsx', stylesSource)

    const result = await fixLumenDiagnostics(
      report([duplicateStyles('src/main.tsx'), particles('src/main.tsx'), manual]),
      {
        dryRun: true
      }
    )

    expect(await readFile(join(root, 'src/main.tsx'), 'utf8')).toBe(stylesSource)
    expect(result.fixes.map(fix => [fix.kind, fix.status])).toEqual([
      ['duplicate-stylesheet-import', 'planned'],
      ['particles-stylesheet', 'planned']
    ])
    expect(result.fixes[0]?.changes).toEqual([{ before: "import '@santi020k/lumen-react/styles.css';", line: 3 }])
    expect(result.fixes[1]?.changes[0]?.after).toBe("import '@santi020k/lumen-react/styles/components/dot-field.css'")
    expect(result.manual).toEqual([manual])
    expect(formatLumenDoctorFixes(result)).toContain('Dry run: no files changed.')
  })

  it('applies every fix for one file on the latest content', async () => {
    await write('src/main.tsx', stylesSource)

    const result = await fixLumenDiagnostics(report([duplicateStyles('src/main.tsx'), particles('src/main.tsx')]), {
      dryRun: false
    })

    expect(result.fixes.every(fix => fix.status === 'applied')).toBe(true)
    expect(await readFile(join(root, 'src/main.tsx'), 'utf8')).toBe(
      [
        "import '@santi020k/lumen-react/styles.css'",
        "import { App } from './app'",
        "import '@santi020k/lumen-react/styles/components/dot-field.css'",
        ''
      ].join('\n')
    )
  })

  it('leaves a preexisting temporary file it does not own in place', async () => {
    const stale = `.main.tsx.lumen-fix-${process.pid}.tmp`

    await write('src/main.tsx', stylesSource)
    await write(`src/${stale}`, 'not ours')

    const result = await fixLumenDiagnostics(report([duplicateStyles('src/main.tsx')]), { dryRun: false })

    expect(result.fixes[0]?.status).toBe('applied')
    expect(await readFile(join(root, 'src', stale), 'utf8')).toBe('not ours')
    expect((await readdir(join(root, 'src'))).sort()).toEqual([stale, 'main.tsx'].sort())
  })

  it('keeps the first runtime mount and preserves CRLF line endings', async () => {
    const layout =
      '---\r\nimport UIPrimitives from "@santi020k/lumen-astro/runtime"\r\n---\r\n<UIPrimitives />\r\n<slot />\r\n  <UIPrimitives />\r\n'

    await write('src/layouts/Base.astro', layout)

    await fixLumenDiagnostics(report([duplicateRuntime('src/layouts/Base.astro')]), { dryRun: false })

    expect(await readFile(join(root, 'src/layouts/Base.astro'), 'utf8')).toBe(
      '---\r\nimport UIPrimitives from "@santi020k/lumen-astro/runtime"\r\n---\r\n<UIPrimitives />\r\n<slot />\r\n'
    )
  })

  it.each([
    '{flag ? (\n<UIPrimitives />\n) : (\n<UIPrimitives />\n)}',
    '<Left>\n<UIPrimitives />\n</Left>\n<Right>\n<UIPrimitives />\n</Right>',
    '<!--\n<UIPrimitives />\n<UIPrimitives />\n-->',
    '---\nconst example = `\n<UIPrimitives />\n<UIPrimitives />\n`\n---\n<UIPrimitives />'
  ])('leaves ambiguous runtime mounts untouched in %s', async source => {
    const file = 'src/layouts/Base.astro'
    await write(file, source)
    const result = await fixLumenDiagnostics(report([duplicateRuntime(file)]), { dryRun: false })
    expect(result.fixes[0]?.status).toBe('skipped')
    expect(await readFile(join(root, file), 'utf8')).toBe(source)
  })

  it('leaves imports with bindings or media queries for a person', async () => {
    const source = "@import '@santi020k/lumen-react/styles.css';\n@import '@santi020k/lumen-react/styles.css' screen;\n"

    await write('src/app.css', source)

    const result = await fixLumenDiagnostics(report([duplicateStyles('src/app.css')]), { dryRun: false })

    expect(result.fixes[0]).toMatchObject({ status: 'skipped', severity: 'error' })
    expect(await readFile(join(root, 'src/app.css'), 'utf8')).toBe(source)
  })

  const reactStyles = "import '@santi020k/lumen-react/styles.css'"
  const cssStyles = "@import '@santi020k/lumen-react/styles.css';"

  it.each([
    ['src/main.tsx', `/*\n${reactStyles}\n*/\n${reactStyles}\n`],
    ['src/main.tsx', `// ${reactStyles}\n${reactStyles}\n`],
    ['src/main.tsx', `const example = \`\n${reactStyles}\n\`\n${reactStyles}\n`],
    ['src/main.tsx', `const example = "${reactStyles.replaceAll("'", '\\"')}"\n${reactStyles}\n`],
    ['src/main.ts', `${reactStyles}\nconst example = \`\n${reactStyles}\n\`\n`],
    ['src/app.css', `/*\n${cssStyles}\n*/\n${cssStyles}\n`],
    ['src/app.css', `.a::before { content: "\\\n${cssStyles}"; }\n${cssStyles}\n`],
    ['src/layouts/Base.astro', `---\n${reactStyles}\n---\n<!--\n${reactStyles}\n-->\n<pre>\n${reactStyles}\n</pre>\n`],
    ['src/layouts/Base.astro', `---\nconst example = \`\n${reactStyles}\n\`\n${reactStyles}\n---\n<slot />\n`]
  ])('keeps the live import when the only other copy is an example in %s', async (file, source) => {
    await write(file, source)

    const result = await fixLumenDiagnostics(report([duplicateStyles(file)]), { dryRun: false })

    expect(result.fixes[0]?.status).toBe('skipped')
    expect(await readFile(join(root, file), 'utf8')).toBe(source)
  })

  it('removes a true duplicate after a commented example and keeps exact lines and CRLF', async () => {
    const source = [
      '/*',
      reactStyles,
      '*/',
      reactStyles,
      "import { App } from './app'",
      `  ${reactStyles};`,
      `${reactStyles} // keep: shares its line`,
      `const example = \`${reactStyles}\``,
      reactStyles
    ].join('\r\n')

    await write('src/main.tsx', source)

    const result = await fixLumenDiagnostics(report([duplicateStyles('src/main.tsx')]), { dryRun: false })

    expect(result.fixes[0]).toMatchObject({
      changes: [
        { before: `  ${reactStyles};`, line: 6 },
        { before: reactStyles, line: 9 }
      ],
      status: 'applied'
    })
    expect(await readFile(join(root, 'src/main.tsx'), 'utf8')).toBe(
      [
        '/*',
        reactStyles,
        '*/',
        reactStyles,
        "import { App } from './app'",
        `${reactStyles} // keep: shares its line`,
        `const example = \`${reactStyles}\``
      ].join('\r\n')
    )
  })

  it('keeps bindings and conditional imports, and keeps the first unconditional one', async () => {
    const script = [
      "import styles from '@santi020k/lumen-react/styles.css'",
      reactStyles,
      "import '@santi020k/lumen-react/styles.css' with { type: 'css' }",
      reactStyles,
      ''
    ].join('\n')
    const css = ["@import '@santi020k/lumen-react/styles.css' screen;", cssStyles, ''].join('\n')

    await write('src/main.tsx', script)
    await write('src/app.css', css)

    const result = await fixLumenDiagnostics(
      report([duplicateStyles('src/main.tsx'), duplicateStyles('src/app.css')]),
      {
        dryRun: false
      }
    )

    expect(result.fixes.map(fix => [fix.file, fix.status])).toEqual([
      ['src/app.css', 'skipped'],
      ['src/main.tsx', 'applied']
    ])
    expect(await readFile(join(root, 'src/main.tsx'), 'utf8')).toBe(
      [
        "import styles from '@santi020k/lumen-react/styles.css'",
        reactStyles,
        "import '@santi020k/lumen-react/styles.css' with { type: 'css' }",
        ''
      ].join('\n')
    )
    expect(await readFile(join(root, 'src/app.css'), 'utf8')).toBe(css)
  })

  it('removes a repeated Astro front matter import without touching markup', async () => {
    const source = `---\n${reactStyles}\n${reactStyles}\n---\n<pre>\n${reactStyles}\n</pre>\n`

    await write('src/layouts/Base.astro', source)

    const result = await fixLumenDiagnostics(report([duplicateStyles('src/layouts/Base.astro')]), { dryRun: false })

    expect(result.fixes[0]?.changes).toEqual([{ before: reactStyles, line: 3 }])
    expect(await readFile(join(root, 'src/layouts/Base.astro'), 'utf8')).toBe(
      `---\n${reactStyles}\n---\n<pre>\n${reactStyles}\n</pre>\n`
    )
  })

  it('refuses symbolic links and paths outside the project', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'lumen-doctor-outside-'))

    try {
      await writeFile(join(outside, 'main.tsx'), stylesSource)
      await mkdir(join(root, 'src'))
      await symlink(join(outside, 'main.tsx'), join(root, 'src/linked.tsx'))

      const result = await fixLumenDiagnostics(
        report([duplicateStyles('src/linked.tsx'), duplicateStyles(join('..', 'outside.tsx'))]),
        { dryRun: false }
      )

      expect(result.fixes.map(fix => fix.status)).toEqual(['skipped', 'skipped'])
      expect(await readFile(join(outside, 'main.tsx'), 'utf8')).toBe(stylesSource)
    } finally {
      await rm(outside, { force: true, recursive: true })
    }
  })
})
