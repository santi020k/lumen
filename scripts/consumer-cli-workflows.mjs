import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { access, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export const checkCliWorkflows = async ({ consumerDirectory, temporaryRoot, icon, run }) => {
  const bin = join(consumerDirectory, 'node_modules/@santi020k/lumen/bin/lumen.mjs')
  const cli = (cwd, args, status = 0) => {
    const result = spawnSync(process.execPath, [bin, ...args, '--json'], { cwd, encoding: 'utf8' })
    const details = [
      `lumen ${args.join(' ')} --json (cwd ${cwd})`,
      `exit status ${result.status}${result.signal ? `, signal ${result.signal}` : ''}`,
      `stdout:\n${result.stdout || '(empty)'}`,
      `stderr:\n${result.stderr || '(empty)'}`
    ].join('\n')
    if (result.error) throw new Error(`Could not run ${details}`, { cause: result.error })
    assert.equal(result.status, status, details)
    try {
      return JSON.parse(result.stdout)
    } catch (error) {
      // An expected nonzero status can still come from a thrown error, which prints to stderr only.
      throw new Error(`Expected JSON on stdout from ${details}`, { cause: error })
    }
  }

  const app = join(temporaryRoot, 'records-app')
  await mkdir(app)
  const pkg = join(app, 'package.json')
  const dependencies = { '@santi020k/lumen-react': '^6.2.0', '@santi020k/lumen-core': '^6.2.0' }
  const original = JSON.stringify({ name: 'records-app', private: true, dependencies }, null, 2)
  await writeFile(pkg, original)
  const setup = cli(app, ['init'])
  assert.equal(setup.framework, 'react')
  assert.equal(setup.writesFiles, false)

  // Resolve the CLI's recommended import and styles from the installed consumer.
  const { react } = cli(app, ['inspect', 'Button']).frameworks
  const specifier = /from ['"]([^'"]+)['"]/u.exec(react.import)?.[1]
  assert.ok(specifier?.startsWith('@santi020k/lumen-react'))
  assert.ok(react.styles.length > 0)
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
    import { access } from 'node:fs/promises'
    const [specifier, ...styles] = process.argv.slice(1)
    if (!(await import(specifier)).Button) throw new Error('Missing Button export')
    for (const style of styles) await access(new URL(import.meta.resolve(style)))
  `,
      specifier,
      ...react.styles
    ],
    consumerDirectory
  )

  const add = [
    'add',
    'dashboard',
    'operational-records',
    'adaptive-overlay',
    'workspace-panels',
    'recoverable-form',
    'Button',
    '--target',
    'react'
  ]
  const preview = cli(app, [...add, '--dry-run'])
  await assert.rejects(access(join(app, 'src')), { code: 'ENOENT' })
  const installed = cli(app, add)
  assert.deepEqual(
    installed.items.map(item => item.files),
    preview.items.map(item => item.files)
  )
  for (const name of [
    'dashboard-shell',
    'operational-records',
    'records-workspace',
    'adaptive-overlay',
    'workspace-panels',
    'recoverable-form',
    'button'
  ]) {
    await access(join(app, 'src/lumen', `${name}.tsx`))
  }

  for (const file of ['workspace-panels.css', 'recoverable-form.css', 'recoverable-form-model.ts']) {
    await access(join(app, 'src/lumen', file))
  }

  // Exercise the installed recipes together in the consumer's existing Next.js build.
  // Its type checker and bundler resolve the model, React hooks and nested CSS imports.
  cli(consumerDirectory, ['add', 'workspace-panels', 'recoverable-form', '--target', 'react'])
  const route = join(consumerDirectory, 'src/app/recipes')
  await mkdir(route)
  await writeFile(
    join(route, 'page.tsx'),
    `import { RecoverableForm } from '../../lumen/recoverable-form'
import { WorkspacePanels } from '../../lumen/workspace-panels'

export default function Recipes() {
  return (
    <WorkspacePanels
      storageKey="sample-layout"
      primaryTitle="Project"
      primary={<RecoverableForm draftId="sample-project" />}
      secondaryTitle="Notes"
      secondary={<p>Notes for the project</p>}
      labels={{ hide: 'Hide notes', show: 'Show notes', resize: 'Resize', reset: 'Reset' }}
    />
  )
}
`
  )

  await writeFile(join(app, 'brand.json'), JSON.stringify({ name: 'Acme Smoke', primary: '#4f46e5' }))
  const theme = ['theme', 'import', 'brand.json']
  const plan = cli(app, [...theme, '--dry-run'])
  const css = join(app, 'src/styles/lumen-acme-smoke.css')
  await assert.rejects(access(css), { code: 'ENOENT' })
  assert.equal(cli(app, theme).status, 'created')
  assert.equal(await readFile(css, 'utf8'), plan.css)
  assert.ok(plan.css.includes('[data-lumen-palette="acme-smoke"]'))

  const asset = 'assets/button.js'
  const imports = [['./src/app.tsx', '@santi020k/lumen-react/dist/components/button.js']]
  await mkdir(join(app, 'dist/assets'), { recursive: true })
  await writeFile(join(app, 'dist', asset), 'x'.repeat(3072))
  await writeFile(join(app, 'report.json'), JSON.stringify({ schemaVersion: 1, assets: [{ path: asset, imports }] }))
  await writeFile(join(app, 'src/app.tsx'), "import './lumen/dashboard-shell'\n")
  const audit = cli(app, ['audit-unused', '--build-report', 'report.json', '--build-dir', 'dist'])
  assert.ok(audit.unusedWrappers.some(item => item.file === 'src/lumen/button.tsx'))
  assert.equal(audit.bundle.components.find(item => item.name === 'Button')?.estimatedBytes, 3072)

  // A moved phone export blocks the upgrade but still produces a local comparison.
  await writeFile(
    join(app, 'src/phone.ts'),
    "import { getLumenPhoneCountry } from '@santi020k/lumen-core'\nexport const country = getLumenPhoneCountry('US')\n"
  )
  // The CLI rejects one path for both screenshots, so compare two byte-identical copies.
  const screenshots = ['before.png', 'after.png']
  for (const screenshot of screenshots) await copyFile(icon, join(app, screenshot))
  const comparison = ['--before', screenshots[0], '--after', screenshots[1], '--out', 'diff.html']
  const upgrade = cli(app, ['upgrade', '--preview', ...comparison], 1)
  assert.ok(upgrade.source.some(step => step.rule === 'moved-phone-export' && step.blocking))
  assert.equal(upgrade.visualComparison.identicalBytes, true)
  assert.ok((await readFile(join(app, 'diff.html'), 'utf8')).includes('data:image/png;base64,'))
  assert.equal(await readFile(pkg, 'utf8'), original)

  const astro = join(temporaryRoot, 'doctor-astro')
  await mkdir(join(astro, 'src/layouts'), { recursive: true })
  await writeFile(
    join(astro, 'package.json'),
    JSON.stringify({ dependencies: { '@santi020k/lumen-astro': '^7.0.0', astro: '7.3.5' } })
  )
  const layout = join(astro, 'src/layouts/Base.astro')
  const style = "import '@santi020k/lumen-astro/styles.css'\n"
  const source = `---\n${style}${style}import UIPrimitives from '@santi020k/lumen-astro/runtime'\n---\n<html lang="en"><body>\n<UIPrimitives />\n<slot />\n<UIPrimitives />\n</body></html>\n`
  await writeFile(layout, source)
  await writeFile(
    join(astro, 'src/page.astro'),
    "---\nimport { Button } from '@santi020k/lumen-astro'\n---\n<Button>Save</Button>\n"
  )
  const doctor = cli(astro, ['doctor', '--fix', '--dry-run'], 1)
  assert.equal(await readFile(layout, 'utf8'), source)
  cli(astro, ['doctor', '--fix'], doctor.manual.some(item => item.severity === 'error') ? 1 : 0)
  const repaired = await readFile(layout, 'utf8')
  assert.equal(repaired.split(style).length, 2)
  assert.equal(repaired.split('<UIPrimitives />').length, 2)
  assert.ok(repaired.includes('<slot />'))
}
