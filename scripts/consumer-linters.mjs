import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { access, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'

const repositoryRoot = resolve(import.meta.dirname, '..')

// Match the workspace catalog so the acceptance run uses the linters the plugins are developed against.
const linterDependencies = ['eslint@10.17.0', '@biomejs/biome@2.6.12']

const linterPackages = [
  { directory: 'eslint-plugin-lumen', name: '@santi020k/eslint-plugin-lumen' },
  { directory: 'lumen-biome', name: '@santi020k/lumen-biome' }
]

const privateSource = `import { Icon } from '@santi020k/lumen-react/dist/icons.js'

export const icons = [Icon]
`

const correctedSource = privateSource.replaceAll('/dist/icons.js', '/icons')

// Legitimate native controls and components that ship their own behavior must stay quiet.
const nativeSource = `import { Button } from '@santi020k/lumen-react'

export const NativeControls = ({ role, save }) => (
  <form>
    <button type="button" onClick={save}>Save draft</button>
    <a href="/help/">Help center</a>
    <input type="checkbox" role="switch" aria-label="Email alerts" />
    <div role={role}>Computed role</div>
    <Button onClick={save}>Publish</Button>
  </form>
)
`

const handBuiltSource = `export const HandBuilt = ({ save }) => (
  <section>
    <div role="button" tabIndex={0} onClick={save}>Save</div>
    <span role="switch" aria-checked="false" tabIndex={0}>Alerts</span>
  </section>
)
`

const fixtures = {
  'corrected.jsx': correctedSource,
  'hand-built.jsx': handBuiltSource,
  'native.jsx': nativeSource,
  'private.jsx': privateSource
}

const spawn = (args, cwd) => {
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })

  if (result.error) throw result.error

  return result
}

const fail = (label, result) => {
  process.stderr.write(result.stdout)
  process.stderr.write(result.stderr)

  return new Error(`${label} exited with status ${result.status}`)
}

const lintWithEslint = (bin, directory, files) => {
  const result = spawn([bin, '--format', 'json', ...files], directory)

  if (result.status !== 0 && result.status !== 1) throw fail('ESLint', result)

  return new Map(JSON.parse(result.stdout).map(entry => [basename(entry.filePath), entry.messages]))
}

const lintWithBiome = (bin, directory, files) => {
  const result = spawn([bin, 'lint', '--reporter=json', '--max-diagnostics=none', '--colors=off', ...files], directory)
  const start = result.stdout.indexOf('{')

  if (start < 0 || (result.status !== 0 && result.status !== 1)) throw fail('Biome', result)

  const findings = new Map(files.map(file => [file, []]))

  for (const item of JSON.parse(result.stdout.slice(start)).diagnostics) {
    // Built-in rules are off, so any other error means Biome could not read the plugin or a file.
    if (item.category !== 'plugin') {
      assert.ok(!['error', 'fatal'].includes(item.severity), `Biome ${item.category}: ${item.message}`)

      continue
    }

    findings.get(basename(item.location.path))?.push(item)
  }

  return { findings, status: result.status }
}

const ruleIds = messages => messages.map(message => message.ruleId).toSorted()

const checkEslint = async ({ bin, directory }) => {
  const results = lintWithEslint(bin, directory, Object.keys(fixtures))
  const [internal, ...others] = results.get('private.jsx')

  assert.equal(others.length, 0, 'ESLint reported more than the private import')
  assert.equal(internal.ruleId, 'lumen/no-internal-imports')
  assert.equal(internal.severity, 2)
  assert.match(internal.message, /'@santi020k\/lumen-react\/dist\/icons\.js' is not a public entry point/u)

  // The suggestion must name the public subpath, and applying it must produce code that lints clean.
  const [suggestion] = internal.suggestions ?? []

  assert.equal(suggestion?.desc, "Import '@santi020k/lumen-react/icons' instead.")

  const { range, text } = suggestion.fix
  const fixed = privateSource.slice(0, range[0]) + text + privateSource.slice(range[1])

  assert.equal(fixed, correctedSource)

  await writeFile(join(directory, 'suggested.jsx'), fixed)
  // Resolve the suggested named export against the same installation as the starter.
  const imported = spawn(['--input-type=module', '--eval', fixed], directory)
  if (imported.status !== 0) throw fail('Public import', imported)

  const suggested = lintWithEslint(bin, directory, ['suggested.jsx'])

  assert.deepEqual(suggested.get('suggested.jsx'), [], 'ESLint suggestion did not produce a clean import')
  assert.deepEqual(results.get('corrected.jsx'), [], 'ESLint flagged the corrected public import')
  assert.deepEqual(results.get('native.jsx'), [], 'ESLint flagged legitimate native controls')

  const handBuilt = results.get('hand-built.jsx')

  assert.deepEqual(ruleIds(handBuilt), ['lumen/prefer-primitives', 'lumen/prefer-primitives'])
  assert.ok(handBuilt.every(message => message.severity === 1))
  assert.ok(handBuilt.some(message => /<div role="button">.*Use Button/u.test(message.message)))
  assert.ok(handBuilt.some(message => /<span role="switch">.*Use Switch/u.test(message.message)))
}

const checkBiome = ({ bin, companion, directory }) => {
  const { findings, status } = lintWithBiome(bin, directory, Object.keys(fixtures))
  const internal = findings.get('private.jsx')

  assert.equal(status, 1, 'Biome must fail on a private Lumen import')
  assert.equal(internal.length, 1, 'Biome reported more than the private import')
  assert.equal(internal[0].severity, 'error')
  assert.match(internal[0].message, /^\[lumen\/no-internal-imports\] .*subpath listed in the exports field/su)

  const clean = lintWithBiome(bin, directory, ['corrected.jsx', 'native.jsx'])

  assert.equal(clean.status, 0)
  assert.deepEqual(clean.findings.get('corrected.jsx'), [], 'Biome flagged the corrected public import')
  assert.deepEqual(clean.findings.get('native.jsx'), [], 'Biome flagged legitimate native controls')

  const handBuilt = findings.get('hand-built.jsx').map(item => item.message)

  assert.equal(handBuilt.length, 2)
  assert.ok(findings.get('hand-built.jsx').every(item => item.severity === 'warning'))
  assert.ok(handBuilt.some(message => message.startsWith('[lumen/prefer-primitives] Consider Lumen Button ')))
  assert.ok(handBuilt.some(message => message.startsWith('[lumen/prefer-primitives] Consider Lumen Switch ')))

  // The companion command adds full-tree contract checks; it must not invent findings for these files.
  const result = spawn([companion, '--json', '--', 'corrected.jsx', 'native.jsx', 'hand-built.jsx'], directory)

  if (result.status !== 0) throw fail('lumen-biome', result)

  assert.deepEqual(JSON.parse(result.stdout).findings, [], 'lumen-biome flagged the clean fixtures')
}

/**
 * Installs the packed ESLint and Biome plugins into the generated React starters and checks the
 * documented examples: a private import with its public replacement, and native controls beside
 * hand-built equivalents.
 */
export const checkConsumerLinters = async ({ temporaryRoot, requestedPackages, run }) => {
  const starters = join(temporaryRoot, 'starters')
  const project = join(starters, 'saas')
  const archiveDirectory = join(temporaryRoot, 'linter-archives')
  const directory = join(project, 'lint-acceptance')

  await access(join(starters, 'node_modules', '@santi020k', 'lumen-react', 'package.json'))
  await Promise.all([mkdir(archiveDirectory), mkdir(directory)])

  const specs = []

  for (const { directory: packageDirectory, name } of linterPackages) {
    const source = join(repositoryRoot, 'packages', packageDirectory)

    if (requestedPackages && !requestedPackages.has(name)) {
      const { version } = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'))

      specs.push(`${name}@${version}`)

      continue
    }

    run('pnpm', ['pack', '--pack-destination', archiveDirectory], source)
  }

  const archives = (await readdir(archiveDirectory)).filter(name => name.endsWith('.tgz'))

  specs.push(...archives.map(name => join(archiveDirectory, name)))

  // Add the linters beside the starter dependencies without rewriting the shared starter manifest.
  run(
    'npm',
    ['install', '--no-save', '--ignore-scripts', '--no-audit', '--no-fund', ...specs, ...linterDependencies],
    starters
  )

  const modules = join(starters, 'node_modules')

  await Promise.all([
    ...Object.entries(fixtures).map(([name, source]) => writeFile(join(directory, name), source)),
    writeFile(
      join(directory, 'eslint.config.mjs'),
      `import lumen from '@santi020k/eslint-plugin-lumen'

export default [
  {
    files: ['**/*.jsx'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } }
  },
  lumen.configs.recommended
]
`
    ),
    // The README form: a plugin path relative to biome.json, with built-in rules off to isolate Lumen findings.
    writeFile(
      join(directory, 'biome.json'),
      `${JSON.stringify(
        {
          root: true,
          linter: { rules: { preset: 'none' } },
          plugins: ['../../node_modules/@santi020k/lumen-biome/recommended.grit']
        },
        null,
        2
      )}\n`
    )
  ])

  await checkEslint({ bin: join(modules, 'eslint', 'bin', 'eslint.js'), directory })

  checkBiome({
    bin: join(modules, '@biomejs', 'biome', 'bin', 'biome'),
    companion: join(modules, '@santi020k', 'lumen-biome', 'bin.mjs'),
    directory
  })

  process.stdout.write('Installed ESLint and Biome plugins passed starter acceptance checks\n')
}
