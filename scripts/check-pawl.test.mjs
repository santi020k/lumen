import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  buildRepositoryWorkspaceImports,
  evaluatePawl,
  repositoryFiles,
  repositoryWorkspaceImports,
  requiredEngines,
  runPawl
} from './check-pawl.mjs'
import { lintScopes, rootCheckedVariable, skipRootPass, untrackedRootFiles } from './lint-workspace.mjs'
import { sourceChecks } from './validation-source-checks.mjs'

// cspell:words baselined

const root = fileURLToPath(new URL('../', import.meta.url))
const sampleFile = 'scripts/sample.mjs'

test('scoped workflow lint builds the workspace declarations before running Pawl', async () => {
  for (const [workflow, scope] of [
    ['figma-plugin', 'apps/figma-plugin'],
    ['deploy-mcp', 'packages/mcp']
  ]) {
    const contents = await readFile(join(root, '.github/workflows', `${workflow}.yml`), 'utf8')
    const build = contents.indexOf("pnpm exec turbo run build --filter='./packages/*'")
    const lint = contents.indexOf(`pnpm exec pawl check ${scope}`)

    assert.ok(build >= 0 && lint > build, `${workflow} must build all package declarations before lint`)
  }
})

const clean = () => ({
  findings: [],
  setup: [],
  engines: [...requiredEngines],
  hasBaseline: false,
  baselined: 0,
  nothingToCheck: false,
  maxWarnings: 0
})

const finding = severity => ({
  file: sampleFile,
  line: 7,
  column: 13,
  rule: 'no-console',
  message: 'Do not use console.',
  severity
})

test('Pawl diagnostics retain severity, location, message and rule for Quality', () => {
  const result = evaluatePawl({ ...clean(), findings: [finding('error'), finding('warn')] })

  assert.equal(result.code, 1)

  assert.deepEqual(result.reports, [
    {
      filePath: sampleFile,
      messages: [
        { ruleId: 'no-console', message: 'Do not use console.', severity: 2, line: 7, column: 13 },
        { ruleId: 'no-console', message: 'Do not use console.', severity: 1, line: 7, column: 13 }
      ],
      errorCount: 1,
      warningCount: 1
    }
  ])

  assert.equal(evaluatePawl({ ...clean(), findings: [finding('warn')] }).code, 1)

  assert.deepEqual(evaluatePawl(clean()), { reports: [], code: 0 })

  assert.deepEqual(evaluatePawl({ ...clean(), engines: ['eslint', 'biome'] }), { reports: [], code: 0 })
})

test('Pawl setup failures remain exit 2 and structured error diagnostics', () => {
  const result = evaluatePawl({ ...clean(), setup: [{ code: 'engine-failed', message: 'Biome failed' }] })

  assert.equal(result.code, 2)

  assert.equal(result.reports[0].messages[0].ruleId, 'pawl/engine-failed')

  assert.equal(result.reports[0].messages[0].severity, 2)
})

test('malformed reports, empty scope, baseline, engine and warning-policy drift cannot pass', () => {
  for (const result of [
    null,
    {},
    { ...clean(), findings: null },
    { ...clean(), findings: [null] },
    { ...clean(), findings: [{ ...finding('warn'), line: 0 }] },
    { ...clean(), findings: [{ ...finding('warn'), severity: 'info' }] },
    { ...clean(), setup: [null] },
    { ...clean(), hasBaseline: true },
    { ...clean(), baselined: 1 },
    { ...clean(), nothingToCheck: true },
    { ...clean(), engines: ['biome'] },
    { ...clean(), engines: ['eslint'] },
    { ...clean(), engines: null },
    { ...clean(), maxWarnings: 1 }
  ])
    assert.throws(() => evaluatePawl(result))
})

test('the repository scope excludes workspace packages and keeps root tooling', () => {
  const files = repositoryFiles(root)

  assert.ok(files.includes('scripts/check-pawl.mjs'))

  assert.ok(files.includes('pawl.config.ts'))

  assert.ok(files.every(file => !file.startsWith('apps/') && !file.startsWith('packages/')))
})

const withFixture = async callback => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-pawl-'))

  try {
    await symlink(join(root, 'node_modules'), join(directory, 'node_modules'), 'dir')

    await writeFile(join(directory, '.gitignore'), 'node_modules\n')

    for (const file of [
      'pawl.config.ts',
      'biome.json',
      '.pawl/biome-overrides.json',
      'eslint.config.js',
      '.pawl/rules/zod.grit',
      'tsconfig.base.json'
    ]) {
      await mkdir(dirname(join(directory, file)), { recursive: true })

      await copyFile(join(root, file), join(directory, file))
    }

    await writeFile(join(directory, 'package.json'), '{ "name": "pawl-fixture", "private": true, "type": "module" }\n')

    await mkdir(join(directory, 'scripts'), { recursive: true })

    await writeFile(join(directory, sampleFile), `export const greeting = name => \`Hello, \${name}\`\n`)

    execFileSync('git', ['init', '--quiet'], { cwd: directory })

    // The fixture uses fewer technologies than the repository, so its generated Biome config differs.
    execFileSync(join(root, 'node_modules/.bin/pawl'), ['sync'], { cwd: directory, encoding: 'utf8' })

    await callback(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

test('installed Pawl checks real files with both engines and reports introduced violations', async () => {
  await withFixture(async directory => {
    const passing = await runPawl(directory, [sampleFile])

    assert.equal(passing.code, 0, JSON.stringify(passing.reports))

    await writeFile(join(directory, sampleFile), 'console.log("violation");\n')

    const failed = await runPawl(directory, [sampleFile])
    const messages = failed.reports.flatMap(report => report.messages)

    assert.equal(failed.code, 1, JSON.stringify(failed.reports))

    assert.ok(messages.some(message => message.ruleId.endsWith('no-console')))

    assert.ok(messages.some(message => message.ruleId === 'pawl/format' || message.ruleId === 'biome:format'))
  })
})

test('runner rejects a baseline, even an empty one, and an empty file scope', async () => {
  await withFixture(async directory => {
    const baseline = join(directory, '.pawl/baseline.json')

    await writeFile(baseline, '{}')

    assert.equal((await runPawl(directory, [sampleFile])).code, 2)

    await rm(baseline)

    assert.equal((await runPawl(directory, [])).code, 2)
  })
})

test('builds every workspace package that repository TypeScript imports', async () => {
  const workspaceNames = new Set()

  for (const entry of await readdir(join(root, 'packages'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue

    const manifest = join(root, 'packages', entry.name, 'package.json')

    try {
      workspaceNames.add(JSON.parse(await readFile(manifest, 'utf8')).name)
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }

  const imported = new Set()

  // pawl.config.ts ignores the recorded benchmark apps and harness, so their imports aren't linted.
  const linted = repositoryFiles(root).filter(
    file => /\.(?:[cm]?ts|tsx)$/u.test(file) && !/^examples\/ai-benchmark\/(?:apps|harness)\//u.test(file)
  )

  for (const file of linted) {
    const source = await readFile(join(root, file), 'utf8')

    for (const [, name] of source.matchAll(/(?:from |import\(|import )'(@santi020k\/[a-z0-9-]+)(?:\/[^']*)?'/gu))
      if (workspaceNames.has(name)) imported.add(name)
  }

  assert.ok(imported.size > 0, 'Expected the Astro starter to import a workspace package')

  assert.deepEqual([...imported].sort(), [...repositoryWorkspaceImports].sort())
})

test('reports a failed workspace build as a setup failure', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-pawl-build-'))

  try {
    const result = buildRepositoryWorkspaceImports(directory, ['@santi020k/missing-package'])

    assert.equal(result?.code, 2)

    assert.equal(result.reports[0]?.messages[0]?.ruleId, 'pawl/setup')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('skips the workspace build when no package needs it', () => {
  assert.equal(buildRepositoryWorkspaceImports(root, []), undefined)
})

test('canonical validation and Quality run the Pawl gate', async () => {
  const { scripts } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  const quality = await readFile(join(root, 'quality.yml'), 'utf8')
  const pawlTask = quality.split('  pawl:\n')[1]?.split('\n  repository-check:')[0]
  const repositoryTask = quality.split('  repository-check:\n')[1]?.split('\nhooks:')[0]

  // Local lint entry points share a Node bytecode cache for faster startup; it never stores lint results.
  const compileCache = 'NODE_COMPILE_CACHE=node_modules/.cache/lumen-lint'

  assert.equal(scripts['check:pawl'], `${compileCache} node scripts/check-pawl.mjs`)

  assert.equal(scripts['pre-commit'], `${compileCache} lint-staged`)

  assert.equal(scripts['test:pawl'], 'node --test scripts/check-pawl.test.mjs')

  assert.equal(
    scripts.lint,
    `${compileCache} NODE_OPTIONS=--max-old-space-size=12288 node scripts/lint-workspace.mjs check`
  )
  assert.equal(
    scripts['lint:fix'],
    `${compileCache} NODE_OPTIONS=--max-old-space-size=12288 node scripts/lint-workspace.mjs fix`
  )

  // The stamp brackets every gate, so pushing a validated tree can reuse workspace validation. Formatting
  // needs no build, so it fails before the repository lint builds the core package. Only the run that
  // follows check:pawl tells the full lint that the repository-level files are already linted.
  assert.equal(
    scripts.validate,
    'node scripts/validation-stamp.mjs begin && pnpm run check:format && pnpm run check:pawl && ' +
      'VALIDATION_ROOT_PAWL_CHECKED=1 pnpm run validate:repo && node scripts/validation-stamp.mjs record'
  )

  for (const [name, script] of Object.entries(scripts)) {
    if (name !== 'validate') assert.doesNotMatch(script, /VALIDATION_ROOT_PAWL_CHECKED/u, name)
  }

  // A check-only Biome run over the whole repository, with the configuration Pawl generates.
  assert.equal(scripts['check:format'], 'biome format .')

  assert.doesNotMatch(scripts['check:format'], /--write|--fix|--unsafe/u)

  assert.ok(scripts['ci:preflight'].startsWith('pnpm run check:format && '))

  assert.ok(scripts['validate:repo'].startsWith('pnpm run test:pawl && pnpm run lint:spell && '))

  // Spelling reads only text, so it runs once and before the build.
  assert.equal(scripts['validate:repo'].split('pnpm run lint:spell').length, 2)

  assert.ok(
    scripts['validate:repo'].indexOf('pnpm run lint:spell') < scripts['validate:repo'].indexOf('pnpm run build')
  )

  const chain = scripts['validate:repo'].split(' && ')
  const sourceRunner = 'node scripts/validation-source-checks.mjs'

  // One fixed runner runs typecheck, tests with coverage, lint, Astro Doctor and Knip, in that order.
  assert.deepEqual(sourceChecks, ['typecheck', 'test:validate', 'lint', 'lint:astro', 'lint:knip'])

  assert.equal(chain.filter(command => command === sourceRunner).length, 1)

  assert.ok(chain.includes('pnpm run build'), 'Missing canonical build')

  assert.ok(
    chain.indexOf('pnpm run build') < chain.indexOf(sourceRunner),
    'Typed lint rules need the built workspace packages'
  )

  for (const command of ['lint', 'typecheck', 'test:validate']) {
    assert.ok(sourceChecks.includes(command), `Missing canonical ${command}`)

    assert.ok(!chain.includes(`pnpm run ${command}`), `${command} runs once, through the source-check runner`)
  }

  assert.match(scripts['ci:preflight'], /pnpm run test:pawl/u)

  assert.match(scripts['ci:preflight'], /pnpm run check:pawl/u)

  for (const script of Object.values(scripts)) assert.doesNotMatch(script, /(?:^|\s)eslint\s/u)

  assert.match(
    pawlTask,
    /command: node\n\s+args: \[scripts\/check-pawl\.mjs\]\n\s+required: true\n\s+parser: eslint-json/u
  )

  assert.match(repositoryTask, /command: pnpm\n\s+args:\n\s+- run\n\s+- validate:repo/u)
})

test('the full lint skips the root pass only after check:pawl read every repository-level file', async () => {
  const marked = { [rootCheckedVariable]: '1' }

  assert.deepEqual(lintScopes([], { skipRoot: true }), [['apps'], ['packages']])

  // Explicit targets are never narrowed.
  assert.deepEqual(lintScopes(['scripts/a.mjs'], { skipRoot: true }), [['scripts/a.mjs']])

  assert.equal(
    skipRootPass(marked, () => []),
    true
  )

  // An unmarked run, such as a standalone `pnpm run lint` or `validate:repo`, keeps the root pass.
  for (const env of [{}, { [rootCheckedVariable]: '' }, { [rootCheckedVariable]: 'true' }])
    assert.equal(
      skipRootPass(env, () => []),
      false
    )

  // check:pawl reads tracked files only, so an untracked root file restores the root pass.
  assert.equal(
    skipRootPass(marked, () => ['scripts/new.mjs']),
    false
  )

  const directory = await mkdtemp(join(tmpdir(), 'lumen-lint-root-'))

  try {
    const git = (...args) => execFileSync('git', args, { cwd: directory, stdio: 'ignore' })

    git('init', '--quiet', '--initial-branch=main')

    await mkdir(join(directory, 'apps/docs'), { recursive: true })

    await mkdir(join(directory, 'packages/core'), { recursive: true })

    await mkdir(join(directory, 'scripts'))

    await writeFile(join(directory, '.gitignore'), 'ignored.mjs\n')

    await writeFile(join(directory, 'tracked.mjs'), '')

    git('add', '.gitignore', 'tracked.mjs')

    for (const file of ['ignored.mjs', 'apps/docs/a.ts', 'packages/core/b.ts', 'scripts/new.mjs'])
      await writeFile(join(directory, file), '')

    assert.deepEqual(untrackedRootFiles(directory), ['scripts/new.mjs'])

    // The full root pass covers files that check:pawl does not: tracked files outside apps and packages.
    assert.deepEqual(repositoryFiles(directory).sort(), ['.gitignore', 'tracked.mjs'])
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})

test('validation runs every Vitest project once and enforces the web coverage thresholds', async () => {
  const { scripts } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  const projects = (script, negated) =>
    [...script.matchAll(negated ? /--project='!([\w-]+)'/gu : /--project (\w[\w-]*)/gu)].map(match => match[1]).sort()
  const [coverage, rest, ...extra] = scripts['test:validate'].split(' && ')

  assert.equal(coverage, 'pnpm run test:web-coverage')

  assert.deepEqual(extra, [])

  assert.match(rest, /^vitest run /u)

  assert.doesNotMatch(rest, /--coverage/u)

  const web = projects(scripts['test:web-coverage'], false)

  assert.deepEqual(web, ['astro', 'core', 'elements', 'react'])

  // The second run excludes what `pnpm run test` excludes, plus the projects coverage already ran.
  assert.deepEqual(projects(rest, true), [...projects(scripts.test, true), ...web].sort())

  assert.equal(projects(scripts.test, false).length, 0)
})
