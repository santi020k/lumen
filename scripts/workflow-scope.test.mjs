import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, matchesGlob, resolve } from 'node:path'
import test from 'node:test'

import { readClaudeReleaseSnapshot } from './check-claude-plugin-release.mjs'
import { readPublicPackages } from './release-scope.mjs'

// cspell:words predev vnext

const repositoryRoot = resolve(import.meta.dirname, '..')
const readRepositoryFile = path => readFile(resolve(repositoryRoot, path), 'utf8')
const appleWorkflow = await readRepositoryFile('.github/workflows/apple-native.yml')

const appleGateScript = name => {
  const section = appleWorkflow.split(`      - name: ${name}\n`)[1]?.split(/\n(?= {2}\S| {6}- )/u)[0]

  assert.ok(section, `Missing Apple scope gate: ${name}`)

  const script = section.split('        run: |\n')[1]

  assert.ok(script, `Missing executable Apple scope gate: ${name}`)

  return script.replace(/^ {10}/gmu, '')
}

test('Apple required check identities stay present while unaffected modes use Linux', () => {
  assert.match(appleWorkflow, /check: \[react-native, visual, framework-visual\]/u)

  assert.match(appleWorkflow, /check: .*needs\.classify\.outputs\.swift-lanes \|\| '\["swift-package","watch"\]'/u)

  assert.match(appleWorkflow, /name: Apple swift\n {4}needs: \[classify, swift-checks\]\n {4}if: always\(\)/u)

  assert.match(appleWorkflow, /name: Apple \$\{\{ matrix\.check \}\}/u)

  assert.match(appleWorkflow, /name: Apple captures/u)

  assert.match(appleWorkflow, /needs\.classify\.outputs\[matrix\.check\] == 'true' && 'xcode-27' \|\| 'ubuntu-latest'/u)

  assert.match(appleWorkflow, /node scripts\/classify-workflow-paths\.mjs apple/u)

  assert.match(appleWorkflow, /HEAD_REF: \$\{\{ github\.head_ref \}\}/u)

  assert.match(appleWorkflow, /HEAD_REPOSITORY: \$\{\{ github\.event\.pull_request\.head\.repo\.full_name \}\}/u)

  const gate = appleWorkflow.split('      - name: Run equivalent Apple gate\n')[1]?.split('      - name:')[0]

  assert.ok(gate)

  assert.match(gate, /if: needs\.classify\.outputs\[matrix\.check\] == 'true'/u)

  assert.match(gate, /run-native-checks\.sh/u)
})

test('Apple check gates reject failed classification and missing or malformed selection', () => {
  const script = appleGateScript('Require a valid Apple scope')

  for (const classification of ['success', 'failure', 'cancelled', 'skipped', '']) {
    for (const selected of ['true', 'false', '', 'unexpected']) {
      const result = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
        encoding: 'utf8',
        env: { ...process.env, CLASSIFICATION_RESULT: classification, SELECTED: selected, SCOPE_REASON: 'owned-inputs' }
      })

      assert.equal(
        result.status === 0,
        classification === 'success' && ['true', 'false'].includes(selected),
        `${classification}/${selected}`
      )
    }
  }
})

test('Apple swift requires both selected jobs or an unaffected plan with no Swift jobs', () => {
  const script = appleGateScript('Require Swift package and watch results')

  for (const classification of ['success', 'failure', 'cancelled', 'skipped', '']) {
    for (const selected of ['true', 'false', '', 'unexpected']) {
      for (const result of ['success', 'failure', 'cancelled', 'skipped', '']) {
        const run = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
          encoding: 'utf8',
          env: { ...process.env, CLASSIFICATION_RESULT: classification, SELECTED: selected, SWIFT_RESULT: result }
        })
        const expected =
          classification === 'success' &&
          ((selected === 'true' && result === 'success') || (selected === 'false' && result === 'skipped'))

        assert.equal(run.status === 0, expected, [classification, selected, result].join('/'))
      }
    }
  }
})

test('Apple capture gate requires complete selected shards or a verified unaffected plan', () => {
  const script = appleGateScript('Require every selected native capture group')

  for (const selected of ['true', 'false', '', 'unexpected']) {
    for (const buildResult of ['success', 'failure', 'cancelled', 'skipped']) {
      for (const captureResult of ['success', 'failure', 'cancelled', 'skipped']) {
        for (const classification of ['success', 'failure']) {
          const result = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
            encoding: 'utf8',
            env: {
              ...process.env,
              CLASSIFICATION_RESULT: classification,
              SELECTED: selected,
              BUILD_RESULT: buildResult,
              CAPTURE_RESULT: captureResult
            }
          })

          const expectedStatus = { true: 'success', false: 'skipped' }[selected]
          const expected =
            classification === 'success' && [buildResult, captureResult].every(status => status === expectedStatus)

          assert.equal(result.status === 0, expected, `${classification}/${selected}/${buildResult}/${captureResult}`)
        }
      }
    }
  }
})

test('signing eligibility requires executed Apple surfaces and successful aggregates', () => {
  const script = appleGateScript('Require every Apple surface before signing eligibility')

  const valid = {
    CLASSIFICATION_RESULT: 'success',
    CHECKS_RESULT: 'success',
    SWIFT_RESULT: 'success',
    CAPTURES_RESULT: 'success',
    SWIFT_SELECTED: 'true',
    REACT_NATIVE_SELECTED: 'true',
    CAPTURES_SELECTED: 'true',
    VISUAL_SELECTED: 'true',
    FRAMEWORK_VISUAL_SELECTED: 'true'
  }

  const run = environment =>
    spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
      encoding: 'utf8',
      env: { ...process.env, ...environment }
    })

  assert.equal(run(valid).status, 0)

  for (const key of Object.keys(valid)) {
    for (const value of ['', 'false', 'skipped', 'failure', 'cancelled']) {
      assert.notEqual(run({ ...valid, [key]: value }).status, 0, `${key}/${value}`)
    }
  }

  const qualification = appleWorkflow.slice(appleWorkflow.indexOf('\n  qualification:'))

  assert.match(qualification, /needs: \[classify, checks, swift, captures\]/u)

  assert.ok(qualification.includes(`SWIFT_RESULT: \${{ needs.swift.result }}`))

  assert.match(qualification, /if: always\(\).*needs\.classify\.outputs\.full == 'true'/u)
})

test('Apple CLI keeps manual and release qualification full with no changed files', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-apple-scope-'))
  const script = resolve(repositoryRoot, 'scripts/classify-workflow-paths.mjs')

  try {
    for (const context of [
      { event: 'workflow_dispatch', branch: '', base: '', full: true },
      { event: 'pull_request', branch: 'release/v5.3.0', base: 'HEAD', full: true },
      { event: 'pull_request', branch: 'release/next', base: 'HEAD', full: true },
      { event: 'pull_request', branch: 'feature/button', base: 'HEAD', full: false },
      { event: 'pull_request', branch: 'release/next', base: 'HEAD', draft: 'true', preview: 'true', full: false },
      { event: 'pull_request', branch: 'release/next', base: 'HEAD', draft: 'false', preview: 'true', full: true },
      // A draft release pull request defers every Apple gate until it is ready for review.
      { event: 'pull_request', branch: 'release/v7.0.0', base: 'HEAD', draft: 'true', full: false }
    ]) {
      const outputPath = join(directory, crypto.randomUUID())

      const result = spawnSync(
        process.execPath,
        [script, 'apple', '--base', context.base, '--head', context.base, '--output', outputPath],
        {
          cwd: repositoryRoot,
          encoding: 'utf8',
          env: {
            ...process.env,
            GITHUB_EVENT_NAME: context.event,
            HEAD_REF: context.branch,
            GITHUB_REPOSITORY: 'santi020k/lumen',
            HEAD_REPOSITORY: 'santi020k/lumen',
            APPLE_PREVIEW: context.preview ?? 'false',
            PULL_REQUEST_DRAFT: context.draft ?? 'false'
          }
        }
      )

      assert.equal(result.status, 0, result.stderr)

      const outputs = Object.fromEntries(
        (await readFile(outputPath, 'utf8'))
          .trim()
          .split('\n')
          .map(line => line.split('='))
      )

      if (context.preview === 'true')
        assert.equal(outputs.reason, context.draft === 'true' ? 'owned-inputs' : 'release-or-manual')
      for (const check of ['swift', 'react-native', 'captures', 'visual', 'framework-visual', 'full']) {
        assert.equal(outputs[check], String(context.full), `${context.branch}/${check}`)
      }
    }
  } finally {
    await rm(directory, { recursive: true })
  }
})

test('motion browser tests wait for their preview build and inherit the browser cache path', () => {
  const result = spawnSync(
    process.execPath,
    [
      resolve(repositoryRoot, 'node_modules/turbo/bin/turbo'),
      'run',
      'test',
      '--filter=@santi020k/lumen-motion',
      '--dry=json',
      '--no-daemon'
    ],
    { cwd: repositoryRoot, encoding: 'utf8', timeout: 30_000 }
  )

  assert.equal(result.status, 0, result.stderr)

  const task = JSON.parse(result.stdout).tasks.find(item => item.taskId === '@santi020k/lumen-motion#test')

  assert.ok(task, 'The task graph must include the motion browser suite')

  assert.ok(task.dependencies.includes('@santi020k/lumen-motion#build'))

  assert.ok(task.resolvedTaskDefinition.passThroughEnv.includes('PLAYWRIGHT_BROWSERS_PATH'))

  assert.ok(task.resolvedTaskDefinition.passThroughEnv.includes('LUMEN_MOTION_PORT'))
})

test('docs builds cache the social image manifest and track imported Markdown', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-docs-build-inputs-'))

  try {
    await mkdir(join(directory, 'apps/docs'), { recursive: true })

    await mkdir(join(directory, 'docs'))
    const docs = join(directory, 'apps/docs')
    await writeFile(join(directory, '.gitignore'), 'node_modules/\n.turbo/\ndist/\n.astro/\n')
    await mkdir(join(docs, 'scripts'))
    await writeFile(
      join(docs, 'scripts/prepare-docs-assets.mjs'),
      await readRepositoryFile('apps/docs/scripts/prepare-docs-assets.mjs')
    )
    const assets = ['launch', 'native-components']
    for (const asset of assets) {
      await mkdir(join(docs, 'public', asset), { recursive: true })
      await writeFile(join(docs, 'public', asset, 'sample'), asset)
    }
    await writeFile(
      join(docs, 'fixture.mjs'),
      `
      import { mkdirSync, writeFileSync } from 'node:fs'
      // A cache restore must not overwrite the tracked assets with these markers.
      for (const asset of ['launch', 'native-components']) writeFileSync('dist/' + asset + '/sample', 'cached')
      for (const path of ['dist', '.astro/visual-dist-4322', '.astro/lighthouse']) {
        mkdirSync(path, { recursive: true })
        writeFileSync(path + '/index.html', 'built')
      }
    `
    )

    await writeFile(
      join(directory, 'package.json'),
      JSON.stringify({
        name: 'docs-cache-fixture',
        private: true,
        packageManager: JSON.parse(await readRepositoryFile('package.json')).packageManager
      })
    )

    await writeFile(join(directory, 'pnpm-workspace.yaml'), 'packages:\n  - apps/*\n')

    await writeFile(join(directory, 'pnpm-lock.yaml'), "lockfileVersion: '9.0'\nimporters:\n  .: {}\n  apps/docs: {}\n")

    await writeFile(join(directory, 'turbo.json'), await readRepositoryFile('turbo.json'))

    await writeFile(join(directory, 'apps/docs/turbo.json'), await readRepositoryFile('apps/docs/turbo.json'))

    await writeFile(
      join(directory, 'apps/docs/package.json'),
      JSON.stringify({
        name: '@santi020k/lumen-docs',
        version: '0.0.0',
        scripts: {
          build: 'node fixture.mjs',
          'prepare:docs-assets': JSON.parse(await readRepositoryFile('apps/docs/package.json')).scripts[
            'prepare:docs-assets'
          ]
        }
      })
    )

    const markdown = join(directory, 'docs/release.md')

    await writeFile(markdown, '# Release\nBefore\n')

    const buildHash = () => {
      const result = spawnSync(
        process.execPath,
        [
          resolve(repositoryRoot, 'node_modules/turbo/bin/turbo'),
          'run',
          'build',
          '--filter=@santi020k/lumen-docs',
          '--dry=json',
          '--no-daemon'
        ],
        { cwd: directory, encoding: 'utf8', timeout: 30_000 }
      )

      assert.equal(result.status, 0, result.stderr)

      const task = JSON.parse(result.stdout).tasks.find(item => item.taskId === '@santi020k/lumen-docs#build')

      assert.ok(task, 'The fixture must resolve the docs build task')
      assert.ok(task.outputs.includes('.og-cache.json'), 'A cache hit must restore the OG fingerprints')

      return task.hash
    }

    const before = buildHash()
    const runFixture = () =>
      execFileSync(
        process.execPath,
        [resolve(repositoryRoot, 'node_modules/turbo/bin/turbo'), 'run', 'build', '--cache=local:rw'],
        {
          cwd: directory,
          encoding: 'utf8',
          env: {
            ...process.env,
            TURBO_FORCE: 'false',
            LUMEN_DOCS_OUT_DIR: 'dist',
            TURBO_CACHE_DIR: join(directory, '.turbo/cache')
          },
          stdio: 'pipe'
        }
      )
    runFixture()
    await rm(join(docs, 'dist'), { recursive: true })
    await rm(join(docs, '.astro'), { recursive: true })
    assert.match(runFixture(), /cache hit/u)
    assert.equal(await readFile(join(docs, 'dist/index.html'), 'utf8'), 'built')
    for (const asset of assets) {
      assert.equal(await readFile(join(docs, 'dist', asset, 'sample'), 'utf8'), asset)
    }
    for (const path of ['visual-dist-4322', 'lighthouse']) {
      await assert.rejects(readFile(join(docs, '.astro', path, 'index.html')), { code: 'ENOENT' })
    }

    await writeFile(markdown, '# Release\nAfter\n')

    assert.notEqual(buildHash(), before, 'Imported Markdown must invalidate cached HTML')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

const [ci, canary, release, docsManifestSource, versionPackages] = await Promise.all([
  readRepositoryFile('.github/workflows/ci.yml'),
  readRepositoryFile('.github/workflows/release-canary.yml'),
  readRepositoryFile('.github/workflows/release.yml'),
  readRepositoryFile('apps/docs/package.json'),
  readRepositoryFile('scripts/version-packages.mjs')
])

test('primitive motion has browser coverage for ordinary and release pull requests', () => {
  const ciBrowser = ci.slice(ci.indexOf('\n  browser-contracts:\n'), ci.indexOf('\n  react-native-captures:\n'))
  const releaseBrowser = canary.slice(canary.indexOf('\n  browser:\n'))
  const trigger = canary.slice(canary.indexOf('  pull_request:'), canary.indexOf('  workflow_dispatch:'))

  assert.match(ciBrowser, /run: pnpm run test:motion/u)

  assert.ok(
    ciBrowser.includes(
      "matrix.lane == 'motion' && 'chromium firefox webkit' || matrix.lane == 'motion-webkit' && 'chromium webkit'"
    )
  )

  assert.match(releaseBrowser, /browsers: chromium firefox webkit/u)

  assert.match(
    releaseBrowser,
    /if: matrix\.shard == 1 && needs\.classify\.outputs\.ci-browser != 'true'\n\s+run: pnpm run test:motion/u
  )

  assert.match(trigger, /- "tests\/motion\/\*\*"/u)

  assert.match(trigger, /- "playwright\.motion\.config\.ts"/u)
})

test('prepared package versions trigger publication without pending Changesets', async () => {
  const pushConfiguration = release.slice(release.indexOf('  push:'), release.indexOf('  workflow_dispatch:'))

  assert.match(pushConfiguration, /branches: \[main\]/u)

  const patterns = pushConfiguration
    .split('\n')
    .filter(line => line.trimStart().startsWith('- '))
    .map(line => JSON.parse(line.trim().slice(2)))

  const manifest = JSON.parse(await readRepositoryFile('registry/release-manifest.json'))
  const packages = Object.keys(manifest.release.npm.packages)

  const packagePaths = new Map(
    (await readPublicPackages()).map(({ name, directory }) => [name, `packages/${directory}/package.json`])
  )

  assert.ok(packages.length > 0, 'The release manifest must list npm packages')

  for (const name of packages) {
    const path = packagePaths.get(name)

    assert.ok(path, `${name} must match a public package manifest under packages/`)

    assert.ok(
      patterns.some(pattern => matchesGlob(path, pattern)),
      `${path} must trigger publication`
    )
  }

  for (const path of [
    '.changeset/release-note.md',
    'registry/release-manifest.json',
    '.github/workflows/release.yml'
  ]) {
    assert.ok(
      patterns.some(pattern => matchesGlob(path, pattern)),
      `${path} must trigger publication`
    )
  }

  assert.ok(!patterns.some(pattern => matchesGlob('apps/docs/src/pages/index.astro', pattern)))
})

test('CI delegates path decisions and keeps package-family gates independent', () => {
  assert.match(ci, /node scripts\/classify-workflow-paths\.mjs ci/u)

  assert.match(ci, /HEAD_REPOSITORY: \$\{\{ github\.event\.pull_request\.head\.repo\.full_name \}\}/u)

  assert.match(ci, /\[\[ "\$HEAD_REPOSITORY" == "\$REPOSITORY" \]\]/u)

  assert.match(ci, /needs\.classify\.outputs\.bundle-size/u)

  assert.match(ci, /needs\.classify\.outputs\.framework-contracts/u)

  assert.match(ci, /needs\.classify\.outputs\.consumer-packages/u)

  assert.match(
    ci,
    /bundle-size[\s\S]*?consumer-packages[\s\S]*?pnpm run build:release-scope[\s\S]*?pnpm run check:bundle-size/u
  )

  assert.match(ci, /consumer-packages[\s\S]*?pnpm run check:consumer-packages/u)

  assert.doesNotMatch(
    ci,
    /if \[\[ "\$\{\{ needs\.classify\.outputs\.compatibility \}\}" == "true" \]\]; then\n[\s\S]*?pnpm run build\n/u
  )

  const changeFileGate = /- name: Require a change file\n([\s\S]*?)\n\s+- name: Run CI checks/u.exec(ci)

  assert.ok(changeFileGate, 'CI must define the change file gate')

  assert.match(changeFileGate[1], /needs\.classify\.outputs\.release-pr != 'true'/u)

  assert.match(changeFileGate[1], /quality release status --since origin\/main/u)

  assert.ok(
    ci.indexOf('uses: santi020k/quality/actions/setup-quality@') < ci.indexOf('- name: Require a change file'),
    'CI must install the pinned Quality release before it checks change files'
  )
})

test('workflow action steps have readable names in the run log', async () => {
  for (const file of await readdir(resolve(repositoryRoot, '.github/workflows'))) {
    if (!/\.ya?ml$/u.test(file)) continue
    const workflow = await readRepositoryFile(`.github/workflows/${file}`)
    for (const step of workflow.split(/^ {6}- /gmu).slice(1)) {
      const action = /^(?: {8})?uses: (\S+)/mu.exec(step)
      if (action) assert.match(step, /^(?: {8})?name: \S/mu, `${file} needs a name for ${action[1]}`)
    }
  }
})

test('release pull request detection trusts only same-repository release branches', async () => {
  const match =
    /- name: Detect release pull request[\s\S]*?\n\s+run: \|\n([\s\S]*?)\n\n\s+- name: [^\n]+\n\s+uses: actions\/checkout/u.exec(
      ci
    )

  assert.ok(match, 'CI must define executable release pull request detection')

  const script = match[1].replace(/^ {10}/gmu, '')
  const directory = await mkdtemp(join(tmpdir(), 'lumen-release-detection-'))

  const runDetection = async ({ headRef, headRepository, skipRequested = 'false' }) => {
    const outputPath = join(directory, `output-${crypto.randomUUID()}`)

    const result = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_OUTPUT: outputPath,
        HEAD_REF: headRef,
        HEAD_REPOSITORY: headRepository,
        REPOSITORY: 'santi020k/lumen',
        SKIP_CHANGELOG_REQUESTED: skipRequested
      }
    })

    assert.equal(result.status, 0, result.stderr)

    return Object.fromEntries(
      (await readFile(outputPath, 'utf8'))
        .trim()
        .split('\n')
        .map(line => line.split('='))
    )
  }

  try {
    assert.deepEqual(
      await runDetection({
        headRef: 'release/v2.2.0',
        headRepository: 'santi020k/lumen'
      }),
      { value: 'true', 'skip-changelog': 'true' }
    )

    assert.deepEqual(
      await runDetection({
        headRef: 'release/v2.2.0',
        headRepository: 'contributor/lumen'
      }),
      { value: 'false', 'skip-changelog': 'false' }
    )

    assert.deepEqual(
      await runDetection({
        headRef: 'release/vnext',
        headRepository: 'santi020k/lumen'
      }),
      { value: 'false', 'skip-changelog': 'false' }
    )

    assert.deepEqual(
      await runDetection({
        headRef: 'release/next',
        headRepository: 'santi020k/lumen'
      }),
      { value: 'true', 'skip-changelog': 'true' }
    )
  } finally {
    await rm(directory, { recursive: true })
  }
})

test('release canaries keep manual full-matrix coverage and scope pull requests', () => {
  assert.match(canary, /workflow_dispatch: \{\}/u)

  assert.match(canary, /node scripts\/classify-workflow-paths\.mjs canary/u)

  assert.match(canary, /pnpm run build:release-scope/u)

  assert.match(canary, /needs\.classify\.outputs\.browser/u)

  assert.match(canary, /needs\.classify\.outputs\.react-native/u)

  assert.match(canary, /node scripts\/prepare-packed-react-native-canary\.mjs/u)

  assert.match(canary, /- "scripts\/prepare-packed-react-native-canary\.mjs"/u)

  assert.match(canary, /needs\.classify\.outputs\.native/u)
})

test('release canary classification checks out merge-base history', () => {
  const checkout = canary.split('      - name: Classify changed paths')[0]

  assert.match(checkout, /fetch-depth: 0/u)
})

test('manual release canaries classify every surface without a pull request base', async () => {
  const classifyStep = /- name: Classify changed paths[\s\S]*?\n\s+run: >-\n([\s\S]*?)\n\n/u.exec(canary)

  assert.ok(classifyStep, 'The canary must define executable path classification')

  const directory = await mkdtemp(join(tmpdir(), 'lumen-manual-canary-'))

  try {
    const outputPath = join(directory, 'outputs')
    const script = classifyStep[1]
      .trim()
      .split('\n')
      .map(line => line.trim())
      .join(' ')

    const result = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        BASE_SHA: '',
        GITHUB_EVENT_NAME: 'workflow_dispatch',
        GITHUB_OUTPUT: outputPath,
        HEAD_SHA: ''
      }
    })

    assert.equal(result.status, 0, result.stderr)

    const outputs = Object.fromEntries(
      (await readFile(outputPath, 'utf8'))
        .trim()
        .split('\n')
        .map(line => line.split('='))
    )

    for (const surface of [
      'browser',
      'compose',
      'consumer-packages',
      'native',
      'react-native',
      'swift',
      'web',
      'web-contracts'
    ]) {
      assert.equal(outputs[surface], 'true', `${surface} must run for a manual canary`)
    }

    assert.equal(JSON.parse(outputs['npm-packages']).length, 13)
  } finally {
    await rm(directory, { recursive: true })
  }
})

test('npm release resolves and forwards the exact publication scope', () => {
  assert.match(
    release,
    /git update-ref refs\/heads\/main "\$GITHUB_SHA"[\s\S]*node scripts\/release-scope\.mjs --github-output/u
  )

  assert.match(release, /node scripts\/release-scope\.mjs --github-output/u)

  assert.match(release, /LUMEN_RELEASE_PACKAGES: \$\{\{ steps\.scope\.outputs\.packages \}\}/u)

  assert.match(release, /LUMEN_RELEASE_PREPARED: "true"/u)

  assert.match(release, /pnpm run build:release-scope/u)

  assert.doesNotMatch(release, /pnpm run build &&/u)
})

test('version preparation scopes native and Swift updates and always refreshes the MCP snapshot', () => {
  assert.match(versionPackages, /if \(classification\.native\)/u)

  assert.match(versionPackages, /if \(includesUmbrella\)/u)

  assert.doesNotMatch(versionPackages, /if \(classification\.mcp\)/u)

  assert.match(versionPackages, /generate:release-manifest[\s\S]*@santi020k\/lumen-mcp', 'run', 'generate'/u)

  assert.match(versionPackages, /if \(classification\.mcpPackage\)/u)
})

test('Turbo owns the docs dependency build without a duplicate prebuild invocation', () => {
  const docsManifest = JSON.parse(docsManifestSource)

  assert.equal(docsManifest.scripts.prebuild, 'pnpm run prepare:native-live-previews')

  assert.match(docsManifest.scripts.predev, /lumen-playground-react-native/u)
})

test('MCP deployment skips unpublished and stale-tag revisions before production approval', async () => {
  const workflow = await readRepositoryFile('.github/workflows/deploy-mcp.yml')
  const [publication, deployment] = workflow.split('  deploy:\n')

  assert.ok(publication && deployment)

  assert.doesNotMatch(publication, /environment: production/u)

  assert.match(publication, /verify:\n +needs: publication/u)

  assert.match(deployment, /needs: \[publication, verify\]/u)

  assert.match(deployment, /if: needs\.publication\.outputs\.published == 'true'/u)

  assert.match(deployment, /environment: production/u)

  // The tag check is the first script; the stale guard and hosted check follow it.
  const script = publication
    .split('        run: |\n')[1]
    ?.split('\n\n')[0]
    ?.trimEnd()
    .split('\n')
    .map(line => line.slice(10))
    .join('\n')

  assert.ok(script)

  for (const scenario of ['unpublished', 'published', 'stale', 'umbrella-only']) {
    const directory = await mkdtemp(join(tmpdir(), 'lumen-mcp-publication-'))

    try {
      const git = args => {
        const result = spawnSync(
          'git',
          ['-c', 'user.name=Release test', '-c', 'user.email=release@example.com', ...args],
          {
            cwd: directory,
            encoding: 'utf8'
          }
        )

        assert.equal(result.status, 0, result.stderr)
      }

      git(['init', '--initial-branch=main'])

      await mkdir(join(directory, 'packages/lumen'), { recursive: true })

      await writeFile(join(directory, 'packages/lumen/package.json'), '{"version":"4.0.0"}')

      await mkdir(join(directory, 'packages/mcp'))

      await writeFile(join(directory, 'packages/mcp/package.json'), '{"version":"4.0.1"}')

      git(['add', '.'])

      git(['commit', '-m', 'fixture'])

      if (scenario === 'umbrella-only') git(['tag', '-a', 'v4.0.0', '-m', 'fixture release'])

      if (scenario === 'published' || scenario === 'stale') git(['tag', '@santi020k/lumen-mcp@4.0.1'])

      if (scenario === 'stale') git(['commit', '--allow-empty', '-m', 'next revision'])

      const output = join(directory, 'outputs')

      const result = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
        cwd: directory,
        encoding: 'utf8',
        env: { ...process.env, GITHUB_OUTPUT: output }
      })

      assert.equal(result.status, 0, result.stderr)

      assert.equal(await readFile(output, 'utf8'), `published=${scenario === 'published'}\n`)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  }
})

test('Claude directory sync checks the stable release and hosted catalog before using the mirror key', async () => {
  const workflow = await readRepositoryFile('.github/workflows/sync-claude-plugin.yml')
  const [selection, sync] = workflow.split('  sync:\n')

  assert.match(selection, /workflows: \[Deploy MCP\]\n +branches: \[main\]/u)
  assert.match(selection, /github\.event\.workflow_run\.conclusion == 'success'/u)
  assert.match(selection, /github\.event\.workflow_run\.head_repository\.full_name == github\.repository/u)
  assert.match(selection, /github\.event_name == 'workflow_dispatch'/u)
  assert.match(selection, /DEPLOY_REVISION: \$\{\{ github\.event\.workflow_run\.head_sha \}\}/u)
  assert.ok(selection.includes('git merge-base --is-ancestor "$revision" HEAD'))
  assert.ok(selection.includes('[[ -n "$DEPLOY_REVISION" && "$revision" != "$DEPLOY_REVISION" ]]'))
  assert.ok(selection.includes('gh run list --workflow release.yml --branch main --commit "$revision"'))
  assert.match(selection, /--status success/u)
  assert.ok(selection.includes('node scripts/check-claude-plugin-release.mjs "$RELEASE_TAG"'))
  assert.doesNotMatch(selection, /id-token: write|CLAUDE_PLUGIN_DEPLOY_KEY/u)
  assert.match(sync, /needs: release\n +if: needs\.release\.outputs\.tag != ''/u)
  assert.ok(sync.includes(`test "$(git rev-parse "refs/tags/\${RELEASE_TAG}^{commit}")" = "$RELEASE_REVISION"`))
  assert.ok(sync.includes('if [[ "$latest" != "$RELEASE_TAG" ]]'))

  const mirror = await readRepositoryFile('.github/scripts/sync-claude-plugin.sh')
  const rollback = mirror.indexOf('skipping older $tag')

  assert.ok(rollback > 0 && rollback < mirror.indexOf('git push'))
})

test('Claude sync reads only the approved snapshot published at the pinned ancestral MCP tag', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'lumen-claude-release-'))
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=Release test', '-c', 'user.email=release@example.com', ...args], {
      cwd,
      encoding: 'utf8'
    })
  const pin = '@santi020k/lumen-mcp@7.0.0'
  const config = spec => JSON.stringify({ mcpServers: { lumen: { command: 'npx', args: ['-y', spec] } } })
  const snapshot = {
    meta: { serverVersion: '7.0.0', catalogHash: 'published' },
    migrationV7: { status: 'approved' }
  }
  const writeSnapshot = data => writeFile(join(cwd, 'packages/mcp/data/lumen-data.json'), JSON.stringify(data))
  const releaseTag = tag => {
    git('add', '.')
    git('commit', '-m', tag)
    git('tag', '-a', tag, '-m', tag)
  }

  try {
    git('init', '--initial-branch=main')
    await mkdir(join(cwd, 'packages/mcp/data'), { recursive: true })
    await mkdir(join(cwd, 'plugins/lumen-ui'), { recursive: true })
    await writeFile(join(cwd, 'packages/mcp/package.json'), '{"version":"7.0.0"}')
    await writeFile(join(cwd, 'plugins/lumen-ui/mcp.json'), config(pin))
    await writeFile(join(cwd, 'plugins/lumen-ui/.mcp.json'), config(pin))
    await writeSnapshot({ ...snapshot, migrationV7: { status: 'draft' } })
    releaseTag('v7.0.0')
    git('tag', pin)

    assert.throws(() => readClaudeReleaseSnapshot('v7.0.0', cwd), /must be approved/u)

    await writeSnapshot(snapshot)
    releaseTag('v7.0.1')
    git('tag', '-f', pin)

    assert.throws(() => readClaudeReleaseSnapshot('v7.0.0', cwd), /merge-base/u)
    assert.deepEqual(readClaudeReleaseSnapshot('v7.0.1', cwd), snapshot)

    // A later Lumen release can change the embedded manifest without deploying a new MCP.
    await writeSnapshot({ ...snapshot, meta: { ...snapshot.meta, catalogHash: 'workspace' } })
    releaseTag('v7.1.0')
    assert.deepEqual(readClaudeReleaseSnapshot('v7.1.0', cwd), snapshot)

    await writeFile(join(cwd, 'plugins/lumen-ui/.mcp.json'), config('@santi020k/lumen-mcp@latest'))
    releaseTag('v7.1.1')
    assert.throws(() => readClaudeReleaseSnapshot('v7.1.1', cwd), /must pin/u)
    assert.throws(() => readClaudeReleaseSnapshot('main', cwd), /stable Lumen tag/u)
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
})

test('experimental HarmonyOS checks stay out of default CI, validation and pre-push', async () => {
  const [packageJson, prePushReactNative, publishArkui] = await Promise.all([
    readRepositoryFile('package.json'),
    readRepositoryFile('scripts/pre-push-react-native.sh'),
    readRepositoryFile('.github/workflows/publish-arkui.yml')
  ])
  const { scripts } = JSON.parse(packageJson)
  const job = ci.split('  react-native-captures:\n')[1]?.split(/\n {2}[a-z][a-z-]*:\n/u)[0]

  assert.ok(job, 'CI must preserve the React Native job')

  assert.match(job, /runs-on: ubuntu-latest/u)
  const build = job.indexOf('pnpm --filter @santi020k/lumen-react-native... run build')
  const packed = job.indexOf('node scripts/prepare-packed-react-native-canary.mjs')
  assert.ok(build !== -1 && packed > build, 'Build React Native before the packed canary')

  const compatibility = await readRepositoryFile('scripts/pre-push-web.sh')
  for (const name of ['arkui', 'playground-harmony']) {
    assert.ok(scripts.test.includes(`--project='!${name}'`))
    const filter = `--filter='!@santi020k/lumen-${name}'`
    assert.ok(scripts.typecheck.includes(filter))
    assert.ok(compatibility.includes(filter))
  }
  assert.doesNotMatch(scripts['check:native-contracts'], /check:arkui/u)
  for (const task of ['check:arkui-examples', 'check:arkui-qr-fixtures', 'test:arkui-harness']) {
    assert.ok(scripts['check:arkui'].includes(task))
  }

  for (const [name, source] of [
    ['ci.yml', ci],
    ['validate', scripts.validate],
    ['validate:repo', scripts['validate:repo']],
    ['pre-push-react-native.sh', prePushReactNative]
  ]) {
    assert.doesNotMatch(source, /check:harmony-bundle|test:arkui-harness|playground-arkui\/scripts/u, name)
  }

  // The manual scripts remain available for explicit HarmonyOS work.
  assert.ok(scripts['check:harmony-bundle'])
  assert.ok(scripts['test:arkui-harness'])

  // An explicit ArkUI publication still tests its harness before requesting licensed runners.
  const revision = publishArkui.split('\n  revision:\n')[1]?.split('\n  candidate:\n')[0]

  assert.ok(revision, 'The ArkUI workflow must keep its revision gate')

  const approval = revision.indexOf('--require-current-approval')
  const harness = revision.indexOf('pnpm run check:arkui')

  assert.ok(approval !== -1 && harness > approval, 'The ArkUI harness must run after the approval check')
})

test('early failures block every expensive CI and release canary lane', () => {
  const expensiveJobs = {
    ci: [
      'release-lint',
      'native-android',
      'native-android-device',
      'browser-contracts',
      'react-native-captures',
      'mcp-node-20'
    ],
    canary: ['web', 'compose', 'react-native-android', 'browser']
  }

  for (const [name, source] of [
    ['ci', ci],
    ['canary', canary]
  ]) {
    for (const job of expensiveJobs[name]) {
      const section = source.split(`  ${job}:\n`)[1]?.split(/\n {2}[a-z][a-z-]*:\n/u)[0]

      assert.ok(section, `${name} must preserve ${job}`)

      assert.match(section, /needs: \[classify, preflight\]/u)

      assert.doesNotMatch(section, /^ {4}if:.*always\(\)/mu)
    }
  }

  assert.match(ci, /quality\/\.github\/workflows\/reusable-pnpm-ci\.yml@[a-f0-9]{40}/u)

  assert.match(canary, /Check repository and dependency security before builds/u)
})

test('release preflight fetches the history required by release revision checks', () => {
  const preflight = canary.split('  preflight:\n')[1]?.split('  web:\n')[0]

  assert.ok(preflight)

  assert.match(preflight, /actions\/checkout@[a-f0-9]{40}[^\n]*\n\s+with:\n\s+fetch-depth: 0/u)

  assert.match(preflight, /pnpm run test:approved-release-revision/u)
})

test('browser sharding covers the entire suite and native consumers run independently', () => {
  const browser = canary.split('  browser:\n')[1]

  assert.match(browser, /fail-fast: false/u)

  assert.ok(browser.includes(`name: release-browser-\${{ matrix.shard }}-\${{ github.run_attempt }}`))

  assert.ok(browser.includes(`matrix: \${{ fromJSON(needs.classify.outputs.browser-matrix) }}`))
  assert.ok(browser.includes("needs.classify.outputs.run-browser == 'true'"))
  assert.ok(browser.includes(`name: \${{ matrix.name }}`))
  assert.ok(canary.includes(`PLANNED_MATRIX: \${{ steps.plan.outputs.matrix }}`))
  assert.ok(canary.includes('run: node scripts/canary-browser-matrix.mjs'))
  assert.ok(!browser.includes('strategy.job-total'))

  for (const suite of ['a11y', 'editorial', 'product-workflows', 'portable-editorial', 'rendered-audit']) {
    assert.ok(browser.includes(`test:${suite} --shard=\${{ matrix.shard }}/\${{ matrix.total }} --max-failures=1`))
  }

  assert.match(browser, /if: matrix\.shard == 1/u)

  assert.match(browser, /pnpm run test:framework-conformance/u)

  const compose = canary.split('  compose:\n')[1].split('  react-native-android:\n')[0]

  assert.match(compose, /gradlew test lint apiCheck verifyMavenPublication/u)

  assert.doesNotMatch(compose, /check:react-native-native-package:android/u)

  assert.match(canary.split('  react-native-android:\n')[1], /check:react-native-native-package:android/u)
})

test('browser caches follow the Playwright version and cache hits retain operating-system prerequisites', async () => {
  const action = await readRepositoryFile('.github/actions/setup-playwright/action.yml')
  const step = name => action.split(`- name: ${name}\n`)[1]?.split('\n    - name: ')[0]

  // A lockfile update that keeps the Playwright version keeps the browser and package caches.
  assert.doesNotMatch(action, /hashFiles\('pnpm-lock\.yaml'\)/u)

  assert.match(step('Restore Playwright browser binaries'), /key: [^\n]+-\$\{\{ steps\.keys\.outputs\.version \}\}$/mu)

  // System packages follow the runner image. Any older entry still restores the files apt can reuse.
  const restore = step('Restore browser system packages')

  assert.match(
    restore,
    /key: [^\n]+-\$\{\{ steps\.keys\.outputs\.version \}\}-\$\{\{ steps\.keys\.outputs\.image \}\}$/mu
  )

  assert.match(restore, /restore-keys: \|\n\s+playwright-apt-\$\{\{ runner\.arch \}\}-\$\{\{ inputs\.browsers \}\}-$/mu)

  assert.match(step('Resolve the browser and system package cache keys'), /\$\{ImageVersion:-unknown\}/u)

  assert.match(step('Install missing browsers'), /if: steps\.browsers\.outputs\.cache-hit != 'true'/u)

  assert.match(step('Install missing browsers'), /pnpm exec playwright install "\$\{browsers\[@\]\}"/u)

  // Every Linux job installs the system packages, handing apt the restored package files.
  const system = step('Install browser system packages')

  assert.match(system, /if: runner\.os == 'Linux'\n/u)

  assert.match(
    system,
    /install-system-packages\.sh" "\$GITHUB_WORKSPACE\/\.cache\/playwright-apt" "\$\{browsers\[@\]\}"/u
  )

  assert.doesNotMatch(action, /--with-deps/u)

  assert.match(canary, /task-cache-path: \.turbo\/cache/u)

  // The required build reads task outputs from Turbo's remote cache, not from a cache this pull request saves.
  const build = ci.split('  build:\n')[1]

  assert.doesNotMatch(build, /task-cache-(?:path|key):/u)

  assert.match(build, /TURBO_TOKEN: \$\{\{ secrets\.TURBO_TOKEN \}\}/u)

  for (const source of [ci, canary]) {
    assert.match(source, /uses: \.\/\.github\/actions\/compose-gradle-cache\n/u)
  }
})

test('the required build context fails instead of skipping after failed preflight', () => {
  const build = ci.split('  build:\n')[1]

  assert.match(build, /if: always\(\)/u)

  const assertion = build
    .split('        run: |\n')[1]
    ?.split('\n\n')[0]
    .replace(/^ {10}/gmu, '')

  assert.ok(assertion)

  for (const classification of ['success', 'failure', 'cancelled', 'skipped']) {
    for (const preflight of ['success', 'failure', 'cancelled', 'skipped']) {
      const result = spawnSync('bash', ['-euo', 'pipefail', '-c', assertion], {
        encoding: 'utf8',
        env: { ...process.env, CLASSIFICATION_RESULT: classification, PREFLIGHT_RESULT: preflight }
      })

      assert.equal(result.status, classification === 'success' && preflight === 'success' ? 0 : 1)
    }
  }

  assert.ok(build.indexOf('Require successful preflight') < build.indexOf('actions/checkout@'))
})

test('the required build check reports workspace builds, release lint and accessibility shards', async () => {
  const gate = ci.split('  build-result:\n')[1]

  assert.ok(gate)

  const required = /name: Build and validate \(22\.x\)\n {4}needs:\s*\[([^\]]+)\]\n {4}if: always\(\)/u.exec(gate)
  assert.ok(required)
  assert.deepEqual(
    required[1]
      .split(',')
      .map(name => name.trim())
      .filter(Boolean),
    [
      'classify',
      'build',
      'release-lint',
      'accessibility',
      'native-android',
      'native-android-device',
      'browser-contracts',
      'react-native-captures',
      'mcp-node-20'
    ]
  )

  // GitHub matches required checks by name, so no other job may report this one.
  assert.equal(ci.match(/name: Build and validate/gu).length, 1)

  const script = gate.split('        run: |\n')[2].replace(/^ {10}/gmu, '')
  const results = ['success', 'failure', 'cancelled', 'skipped', '']

  assert.match(ci, /scope: \[apps, packages\]/u)
  assert.match(ci, /Validate portable AI plugin artifacts\s+if: matrix\.node-version == '22\.x'/u)
  assert.ok(ci.includes('command: pnpm run ci:preflight'))
  const { scripts } = JSON.parse(await readRepositoryFile('package.json'))
  assert.ok(scripts['ci:preflight'].includes('pnpm run check:security'))
  assert.ok(!ci.includes('pnpm run check:security'))
  for (const lint of results.slice(1)) {
    const result = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
      env: {
        ...process.env,
        ACCESSIBILITY_RESULT: 'skipped',
        BUILD_RESULT: 'success',
        CLASSIFICATION_RESULT: 'success',
        LINT_RESULT: lint,
        PLAYWRIGHT_SELECTED: 'true',
        RELEASE_PR: 'true'
      }
    })
    assert.equal(result.status, 1, lint)
  }

  for (const classification of results) {
    for (const build of results) {
      for (const accessibility of results) {
        for (const [release, playwright, expected] of [
          ['false', 'true', 'success'],
          ['false', 'false', 'skipped'],
          ['true', 'true', 'skipped'],
          ['true', 'false', 'skipped'],
          ['', '', undefined]
        ]) {
          // Only a passing build needs a shell to judge the accessibility result.
          if ((classification !== 'success' || build !== 'success') && accessibility !== 'success') continue

          const result = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
            encoding: 'utf8',
            env: {
              ...process.env,
              ACCESSIBILITY_RESULT: accessibility,
              BUILD_RESULT: build,
              LINT_RESULT: release === 'true' ? 'success' : 'skipped',
              CLASSIFICATION_RESULT: classification,
              PLAYWRIGHT_SELECTED: playwright,
              RELEASE_PR: release
            }
          })

          assert.equal(
            result.status === 0,
            classification === 'success' && build === 'success' && accessibility === expected,
            JSON.stringify({ accessibility, build, classification, playwright, release })
          )
        }
      }
    }
  }
})

test('canaries skip the accessibility suite only when CI shards it for the same revision', () => {
  const browser = canary.split('  browser:\n')[1]
  const step = browser.split('- name: Verify release-candidate accessibility\n')[1].split('      - name:')[0]

  assert.match(step, /outputs\.browser == 'true' && needs\.classify\.outputs\.ci-accessibility != 'true'\n/u)

  assert.match(canary, /ci-accessibility: \$\{\{ steps\.paths\.outputs\.ci-accessibility \}\}/u)

  assert.match(canary, /HEAD_REF: \$\{\{ github\.head_ref \}\}/u)

  assert.match(canary, /HEAD_REPOSITORY: \$\{\{ github\.event\.pull_request\.head\.repo\.full_name \}\}/u)
})

test('browser setup bounds Linux mirror waits and propagates configuration failures', async () => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-apt-test-'))
  const bin = join(root, 'bin')
  const config = join(root, 'apt.conf')
  const log = join(root, 'sudo.log')
  const script = resolve(repositoryRoot, '.github/actions/setup-playwright/configure-apt.sh')

  try {
    await mkdir(bin)

    await writeFile(
      join(bin, 'sudo'),
      `#!/bin/bash
printf '%s\\n' "$@" > "$MOCK_APT_LOG"
if [[ "$MOCK_APT_FAILURE" == true ]]; then exit 1; fi
if [[ "$1" == cp ]]; then cp "$2" "$3"; else cat > "$MOCK_APT_CONFIG"; fi
`,
      { mode: 0o755 }
    )

    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, MOCK_APT_CONFIG: config, MOCK_APT_LOG: log }
    const skipped = spawnSync('bash', [script], { encoding: 'utf8', env: { ...env, RUNNER_OS: 'macOS' } })

    assert.equal(skipped.status, 0, skipped.stderr)

    await assert.rejects(readFile(config), { code: 'ENOENT' })

    const mirrors = join(root, 'apt-mirrors.txt')

    await writeFile(
      mirrors,
      'http://azure.archive.ubuntu.com/ubuntu/ priority:1\nhttps://archive.ubuntu.com/ubuntu/ priority:2\nhttps://security.ubuntu.com/ubuntu/ priority:3\n'
    )

    const installed = spawnSync('bash', [script, mirrors], { encoding: 'utf8', env: { ...env, RUNNER_OS: 'Linux' } })

    assert.equal(installed.status, 0, installed.stderr)

    assert.equal(
      await readFile(mirrors, 'utf8'),
      'https://archive.ubuntu.com/ubuntu/ priority:2\nhttps://security.ubuntu.com/ubuntu/ priority:3\n'
    )

    assert.equal(await readFile(log, 'utf8'), 'tee\n/etc/apt/apt.conf.d/99-lumen-network\n')

    assert.equal(
      await readFile(config, 'utf8'),
      'Acquire::http::Timeout "30";\nAcquire::https::Timeout "30";\nAcquire::Retries "2";\n'
    )

    const unchangedMirrors = await readFile(mirrors, 'utf8')
    const repeated = spawnSync('bash', [script, mirrors], { encoding: 'utf8', env: { ...env, RUNNER_OS: 'Linux' } })

    assert.equal(repeated.status, 0, repeated.stderr)

    assert.equal(await readFile(mirrors, 'utf8'), unchangedMirrors)

    const secureMirrors =
      'https://archive.ubuntu.com/ubuntu priority:2\nhttps://us-east-2.ec2.archive.ubuntu.com/ubuntu/ priority:3\nhttps://security.ubuntu.com/ubuntu/ priority:4\nhttp://mirror.example.com/ubuntu/ priority:5\nhttp://azure.archive.ubuntu.com.example.com/ubuntu/ priority:6\nhttp://azureXarchiveXubuntuXcom/ubuntu priority:7\nhttp://us-east-2Xec2XarchiveXubuntuXcom/ubuntu/ priority:8\nhttp://us-east-2.ec2.archive.ubuntu.com.example.com/ubuntu/ priority:9\n'

    await writeFile(
      mirrors,
      `http://us-east-2.ec2.archive.ubuntu.com/ubuntu/ priority:1\nhttp://eu-west-1.ec2.archive.ubuntu.com/ubuntu priority:1\n${secureMirrors}`
    )

    const cloudFallback = spawnSync('bash', [script, mirrors], {
      encoding: 'utf8',
      env: { ...env, RUNNER_OS: 'Linux' }
    })

    assert.equal(cloudFallback.status, 0, cloudFallback.stderr)

    assert.equal(await readFile(mirrors, 'utf8'), secureMirrors)

    await writeFile(mirrors, 'http://azure.archive.ubuntu.com/ubuntu/ priority:1\n')

    const noFallback = spawnSync('bash', [script, mirrors], { encoding: 'utf8', env: { ...env, RUNNER_OS: 'Linux' } })

    assert.equal(noFallback.status, 0, noFallback.stderr)

    assert.equal(await readFile(mirrors, 'utf8'), 'http://azure.archive.ubuntu.com/ubuntu/ priority:1\n')

    await writeFile(mirrors, 'http://us-east-2.ec2.archive.ubuntu.com/ubuntu/ priority:1\n')

    const noCloudFallback = spawnSync('bash', [script, mirrors], {
      encoding: 'utf8',
      env: { ...env, RUNNER_OS: 'Linux' }
    })

    assert.equal(noCloudFallback.status, 0, noCloudFallback.stderr)

    assert.equal(await readFile(mirrors, 'utf8'), 'http://us-east-2.ec2.archive.ubuntu.com/ubuntu/ priority:1\n')

    const failed = spawnSync('bash', [script, mirrors], {
      encoding: 'utf8',
      env: { ...env, RUNNER_OS: 'Linux', MOCK_APT_FAILURE: 'true' }
    })

    assert.notEqual(failed.status, 0)

    const withFallback =
      'http://azure.archive.ubuntu.com/ubuntu/ priority:1\nhttps://archive.ubuntu.com/ubuntu/ priority:2\n'

    await writeFile(mirrors, withFallback)

    const failedRewrite = spawnSync('bash', [script, mirrors], {
      encoding: 'utf8',
      env: { ...env, RUNNER_OS: 'Linux', MOCK_APT_FAILURE: 'true' }
    })

    assert.notEqual(failedRewrite.status, 0)

    assert.equal(await readFile(mirrors, 'utf8'), withFallback)

    const action = await readRepositoryFile('.github/actions/setup-playwright/action.yml')

    assert.match(action, /if: runner.os == 'Linux'/u)

    assert.ok(action.indexOf('configure-apt.sh') < action.indexOf('install-system-packages.sh'))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('browser system packages reuse cached package files and keep what apt fetched', async () => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-system-packages-test-'))
  const bin = join(root, 'bin')
  const cache = join(root, 'cache')
  const archives = join(root, 'archives')
  const config = join(root, 'apt.conf')
  const log = join(root, 'calls.log')
  const seen = join(root, 'seen.txt')
  const script = resolve(repositoryRoot, '.github/actions/setup-playwright/install-system-packages.sh')

  try {
    await mkdir(bin)

    // Privileged calls run as the test user.
    await writeFile(
      join(bin, 'sudo'),
      `#!/bin/bash
printf 'sudo %s\\n' "$*" >> "$MOCK_LOG"
exec "$@"
`,
      { mode: 0o755 }
    )

    // autoclean removes the files the refreshed package index no longer lists.
    await writeFile(
      join(bin, 'apt-get'),
      `#!/bin/bash
for name in $MOCK_STALE; do rm -f "$LUMEN_APT_ARCHIVES/$name"; done
`,
      { mode: 0o755 }
    )

    // Playwright's apt run finds the restored files in the configured directory and adds what it fetched.
    await writeFile(
      join(bin, 'pnpm'),
      `#!/bin/bash
printf 'pnpm %s\\n' "$*" >> "$MOCK_LOG"
if [[ "$MOCK_INSTALL_FAILURE" == true ]]; then exit 1; fi
grep -qF "Dir::Cache::Archives \\"$LUMEN_APT_ARCHIVES/\\";" "$LUMEN_APT_CONFIG" || exit 3
ls "$LUMEN_APT_ARCHIVES" > "$MOCK_SEEN"
for name in $MOCK_FETCHED; do printf deb > "$LUMEN_APT_ARCHIVES/$name"; done
`,
      { mode: 0o755 }
    )

    const env = {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
      LUMEN_APT_ARCHIVES: archives,
      LUMEN_APT_CONFIG: config,
      MOCK_LOG: log,
      MOCK_SEEN: seen
    }
    const run = async (extra = {}) => {
      await rm(log, { force: true })

      await rm(seen, { force: true })

      const result = spawnSync('bash', [script, cache, 'chromium', 'webkit'], {
        encoding: 'utf8',
        env: { ...env, ...extra }
      })
      const calls = await readFile(log, 'utf8').catch(() => '')

      return { ...result, calls }
    }
    const listed = async directory => (await readdir(directory)).sort().join(' ')

    assert.equal(spawnSync('bash', [script, cache], { encoding: 'utf8', env }).status, 2)

    // A first run installs through Playwright and keeps every file apt fetched.
    const first = await run({ MOCK_FETCHED: 'beta_2_amd64.deb alpha_1_amd64.deb' })

    assert.equal(first.status, 0, first.stderr)

    assert.match(first.calls, /^pnpm exec playwright install-deps chromium webkit$/mu)

    assert.match(first.stdout, /^Restored 0 cached package files\.$/mu)

    assert.equal(await listed(cache), 'alpha_1_amd64.deb beta_2_amd64.deb')

    await assert.rejects(readFile(config), { code: 'ENOENT' })

    // A later run hands apt only the restored files, then keeps what it fetched minus what autoclean dropped.
    await writeFile(join(archives, 'leftover_0_amd64.deb'), 'deb')

    const later = await run({ MOCK_FETCHED: 'gamma_3_amd64.deb', MOCK_STALE: 'alpha_1_amd64.deb' })

    assert.equal(later.status, 0, later.stderr)

    assert.equal(await readFile(seen, 'utf8'), 'alpha_1_amd64.deb\nbeta_2_amd64.deb\n')

    assert.ok(later.calls.indexOf('pnpm exec playwright install-deps') < later.calls.indexOf('sudo apt-get autoclean'))

    assert.equal(await listed(cache), 'beta_2_amd64.deb gamma_3_amd64.deb')

    await assert.rejects(readFile(config), { code: 'ENOENT' })

    // A failed install fails the job and leaves apt's configuration as it was.
    const failed = await run({ MOCK_INSTALL_FAILURE: 'true' })

    assert.notEqual(failed.status, 0)

    await assert.rejects(readFile(config), { code: 'ENOENT' })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('shared Quality actions use the published immutable v6.0.0 revision', async () => {
  for (const name of await readdir(resolve(repositoryRoot, '.github/workflows'))) {
    if (!name.endsWith('.yml')) continue

    const workflow = await readRepositoryFile(`.github/workflows/${name}`)

    for (const reference of workflow.matchAll(/santi020k\/quality[^\s]*@([a-f0-9]+|v[0-9.]+)( # v[0-9.]+)?/gu)) {
      assert.equal(reference[1], 'f7607c02b5cb73387f4c689429cb3a1be291c6a5', name)
      assert.equal(reference[2], ' # v6.0.0', name)
    }
  }
})

test('workflows install the Quality release that .quality-version pins', async () => {
  const pinned = (await readRepositoryFile('.quality-version')).trim()
  const workflow = await readRepositoryFile('.github/workflows/ci.yml')
  const step = workflow.split('uses: santi020k/quality/actions/setup-quality@')[1]?.split('\n      - ')[0]

  assert.equal(pinned, '6.0.0')
  assert.ok(step)
  assert.ok(step.includes(`# v${pinned}`))
  // Omitting version and version-file selects .quality-version from the checkout.
  assert.doesNotMatch(step, /^(?: +)version(?:-file)?:/mu)
})

test('Quality impact remains shadow planning with explicit full release selection', async () => {
  const workflow = await readRepositoryFile('.github/workflows/quality-impact.yml')

  assert.match(workflow, /fetch-depth: 0/u)

  assert.match(workflow, /persist-credentials: false/u)

  assert.match(workflow, /uses: santi020k\/quality\/actions\/setup-quality@/u)

  assert.match(workflow, /quality impact plan --full --head HEAD/u)

  assert.match(workflow, /quality impact plan --base "\$BASE_SHA" --head HEAD/u)

  assert.match(workflow, /workflow_dispatch/u)

  assert.match(workflow, /head\.repo\.full_name == github\.repository/u)

  assert.match(workflow, /startsWith\(github\.head_ref, 'release\/'\)/u)

  assert.match(workflow, /node --test scripts\/quality-impact\.test\.mjs/u)

  assert.match(workflow, /Invalid impact selector or missing pull request base/u)

  assert.doesNotMatch(ci, /needs:[^\n]*impact/u)
})

test('docs deployment runs for a Quality change or a changed live Dots switch', async () => {
  const workflow = await readRepositoryFile('.github/workflows/deploy-docs.yml')
  const quality = await readRepositoryFile('quality.yml')
  const plan = workflow.split('  plan:\n')[1].split('  build:\n')[0]
  const build = workflow.split('  build:\n')[1].split('  deploy:\n')[0]
  const deploy = workflow.split('\n  deploy:\n')[1]

  assert.doesNotMatch(workflow.split('jobs:')[0], /paths:/u, 'quality.yml lists the docs inputs, not a paths filter')

  assert.match(plan, /deployments: read/u)

  assert.match(plan, /uses: santi020k\/quality\/actions\/setup-quality@[a-f0-9]{40}/u)

  assert.match(plan, /args=\(--target=docs --github-output\)/u)

  assert.match(plan, /quality deploy plan "\$\{args\[@\]\}"/u)

  assert.match(plan, /FORCE: \$\{\{ inputs\.force \|\| false \}\}/u)

  assert.match(plan, /id: dots\n\s+run: node \.github\/scripts\/docs-dots-switch\.mjs plan "\$PUBLIC_SITE_URL"/u)

  assert.match(
    plan,
    /deploy: \$\{\{ steps\.guard\.outputs\.action == 'deploy' && \(steps\.plan\.outputs\.any == 'true' \|\| steps\.dots\.outputs\.changed == 'true'\) \}\}/u
  )

  // The history holds gigabytes of old images and generated files that the plan never reads.
  assert.match(plan, /fetch-depth: 0\n\s+filter: blob:none\n/u)

  assert.match(plan, /sparse-checkout-cone-mode: false/u)
  for (const input of [
    '/*',
    '!/*/',
    '**/package.json',
    '**/turbo.json',
    '**/turbo.jsonc',
    '/.github/scripts/docs-dots-switch.mjs'
  ]) {
    assert.ok(plan.includes(`            ${input}\n`), input)
  }

  assert.doesNotMatch(plan, /setup-pnpm|secrets\./u, 'the plan must finish before any install or secret')

  for (const job of [build, deploy]) {
    assert.match(job, /needs\.plan\.outputs\.deploy == 'true'/u)
  }

  assert.match(deploy, /deployments: write/u)

  assert.match(deploy, /quality deploy run --target docs --skip-build --force --require-revision-check\n/u)

  assert.match(quality, /\n {4}docs:\n {6}package: "@santi020k\/lumen-docs"/u)

  assert.match(quality, /build: false/u)

  assert.match(quality, /revision_file: apps\/docs\/cloudflare\/dist\/release\.json/u)

  assert.match(quality, /wrangler pages deploy apps\/docs\/cloudflare\/dist/u)

  assert.match(quality, /revision_url: https:\/\/lumen\.santi020k\.com\/release\.json/u)

  for (const path of ['/', '/docs', '/starters/astro', '/downloads/lumen-astro-starter.zip']) {
    assert.ok(quality.includes(`- https://lumen.santi020k.com${path}\n`), `the deploy check must request ${path}`)
  }
})

test('docs deployment inspects the live metadata with the OG version the catalog pins', async () => {
  const workflow = await readRepositoryFile('.github/workflows/deploy-docs.yml')
  const workspace = await readRepositoryFile('pnpm-workspace.yaml')
  const deploy = workflow.split('\n  deploy:\n')[1]
  const inspection = deploy.split('- name: Inspect the live docs metadata\n')[1]
  const catalogVersion = /\n {2}"@santi020k\/og": (\S+)\n/u.exec(workspace)?.[1]

  assert.ok(inspection, 'the deploy job must inspect the live docs metadata')

  assert.ok(deploy.indexOf('quality deploy run') < deploy.indexOf('inspect-metadata'))

  assert.match(inspection, /uses: santi020k\/quality\/actions\/inspect-metadata@[a-f0-9]{40} # v\d+\.\d+\.\d+\n/u)

  assert.match(inspection, /urls: https:\/\/lumen\.santi020k\.com\/\n/u)

  assert.match(inspection, /sitemap: true\n/u)

  assert.ok(catalogVersion, 'pnpm-workspace.yaml must pin @santi020k/og')

  assert.ok(inspection.includes(`og-version: ${catalogVersion}\n`), 'the inspection must run the catalog OG version')
})

test('CI checks the santi020k tool stack with the pinned Quality release', () => {
  const step = /- name: Check the santi020k tool stack\n([\s\S]*?)\n\n/u.exec(ci)

  assert.ok(step, 'CI must check the tool stack')

  assert.match(step[1], /run: quality stack check$/mu)

  assert.ok(ci.indexOf('uses: santi020k/quality/actions/setup-quality@') < ci.indexOf('quality stack check'))
})

test('docs deployment retries restore the same verified archive without rebuilding', async () => {
  const workflow = await readRepositoryFile('.github/workflows/deploy-docs.yml')
  const build = workflow.split('  build:\n')[1].split('  deploy:\n')[0]
  const deploy = workflow.split('\n  deploy:\n')[1]

  const steps = [
    'pnpm --filter @santi020k/lumen-docs run prepare:native-live-previews',
    'pnpm --filter @santi020k/lumen-docs exec astro build',
    'pnpm --filter @santi020k/lumen-docs run generate:og',
    'pnpm --filter @santi020k/lumen-docs run postbuild',
    'pnpm --filter @santi020k/lumen-docs run prepare:cloudflare',
    'docs-deployment-artifact.mjs record'
  ]
  let previous = -1
  for (const step of steps) {
    const position = build.indexOf(step)
    assert.ok(position > previous, `Expected ${step} in the fresh docs build sequence`)
    previous = position
  }

  assert.match(build, /docs-deployment-artifact\.mjs record/u)

  assert.match(build, /name: docs-deployment-\$\{\{ github\.run_attempt \}\}/u)

  assert.match(build, /artifact-id: \$\{\{ steps\.upload\.outputs\.artifact-id \}\}/u)

  assert.match(workflow, /cancel-in-progress: false/u)

  assert.match(build, /retention-days: 7/u)

  assert.match(build, /if: github\.ref == 'refs\/heads\/main'/u)

  assert.match(build, /environment: production/u)

  assert.doesNotMatch(build, /secrets\./u)

  assert.match(deploy, /needs: \[plan, build\]/u)

  assert.match(deploy, /name: Deploy docs/u)

  assert.match(deploy, /environment: production/u)

  assert.match(deploy, /actions\/download-artifact@[a-f0-9]{40}/u)

  assert.match(deploy, /artifact-ids: \$\{\{ needs\.build\.outputs\.artifact-id \}\}/u)

  assert.match(deploy, /EXPECTED_ARCHIVE_SHA256: \$\{\{ needs\.build\.outputs\.archive-sha256 \}\}/u)

  assert.doesNotMatch(deploy, /run-id:|github-token:|docs:build|turbo run build/u)

  assert.ok(deploy.indexOf('docs-deployment-artifact.mjs verify') < deploy.indexOf('tar -xzf'))

  assert.ok(deploy.indexOf('check-approved-release-revision.mjs') < deploy.indexOf('quality deploy run'))

  assert.ok(deploy.indexOf('tar -xzf') < deploy.indexOf('quality deploy run'))
})

test('parallel browser suites share an environment-driven worker count', async () => {
  const { resolvePlaywrightWorkers } = await import('../playwright.shared.config.ts')

  assert.equal(resolvePlaywrightWorkers({}, 8), 2)

  assert.equal(resolvePlaywrightWorkers({ CI: 'true' }, 8), 4)

  assert.equal(resolvePlaywrightWorkers({ CI: 'true' }, 3), 3)

  assert.equal(resolvePlaywrightWorkers({ CI: 'true', LUMEN_PLAYWRIGHT_WORKERS: '6' }, 2), 6)

  assert.equal(resolvePlaywrightWorkers({ LUMEN_PLAYWRIGHT_WORKERS: '' }, 8), 2)

  const apple = { CI: 'true', RUNNER_OS: 'macOS' }

  assert.equal(resolvePlaywrightWorkers(apple, 3), 3)

  assert.equal(resolvePlaywrightWorkers(apple, 3, 'docs-visual'), 2)

  assert.equal(resolvePlaywrightWorkers(apple, 1, 'docs-visual'), 1)

  assert.equal(resolvePlaywrightWorkers({ ...apple, LUMEN_PLAYWRIGHT_WORKERS: '3' }, 3, 'docs-visual'), 3)

  assert.equal(resolvePlaywrightWorkers({ CI: 'true', RUNNER_OS: 'Linux' }, 4, 'docs-visual'), 4)

  for (const invalid of ['0', '-1', '1.5', 'four', '1000']) {
    assert.throws(() => resolvePlaywrightWorkers({ LUMEN_PLAYWRIGHT_WORKERS: invalid }, 8), /positive integer/u)
  }

  const configurations = (await readdir(repositoryRoot)).filter(
    name => /^playwright(?:\.[^.]+)?\.config\.ts$/u.test(name) && name !== 'playwright.shared.config.ts'
  )

  // The Figma and rendered-audit suites stay serial by design.
  const serial = new Set(['playwright.figma.config.ts', 'playwright.rendered-audit.config.ts'])

  for (const name of configurations) {
    const source = await readRepositoryFile(name)

    if (serial.has(name)) assert.match(source, /workers: 1\b/u, name)
    else if (name === 'playwright.config.ts') assert.match(source, /workers: docsVisualWorkers\b/u, name)
    else if (name === 'playwright.motion.config.ts')
      assert.match(source, /workers: process\.env\.CI \? 1 : playwrightWorkers/u, name)
    else assert.match(source, /workers: playwrightWorkers\b/u, name)
  }

  const vitest = await readRepositoryFile('vitest.config.ts')

  assert.match(vitest, /process\.env\.LUMEN_VITEST_MAX_WORKERS/u)

  assert.match(vitest, /maxWorkers: suiteWorkers/u)
})

test('release canaries skip only the gates CI runs for the same revision', () => {
  const section = name => canary.split(`  ${name}:\n`)[1]?.split(/\n {2}[a-z][a-z-]*:\n/u)[0]
  const ciBrowser = ci.slice(ci.indexOf('\n  browser-contracts:\n'), ci.indexOf('\n  react-native-captures:\n'))
  const ciCompose = ci.slice(ci.indexOf('\n  native-android:\n'), ci.indexOf('\n  browser-contracts:\n'))

  assert.match(ci, /pull_request:\n\s+branches: \[main\]/u)

  assert.match(canary, /BASE_REF: \$\{\{ github\.base_ref \}\}/u)

  assert.match(
    section('preflight'),
    /if: needs\.classify\.outputs\.ci-preflight != 'true'\n\s+run: pnpm run ci:preflight/u
  )

  assert.match(ci, /command: pnpm run ci:preflight/u)

  assert.match(
    section('compose'),
    /if: needs\.classify\.outputs\.compose == 'true' && needs\.classify\.outputs\.ci-compose != 'true'/u
  )

  // Every command of a skipped canary gate must still run in the CI job that replaces it.
  for (const command of section('compose').matchAll(
    /(?:run: (?:>-\n\s+)?|^\s+)((?:\.\/gradlew|\.\/packages\/compose\/gradlew|pnpm run check:compose|node scripts\/check-wear)[^\n]*)/gmu
  )) {
    if (command[1].startsWith('./gradlew ')) {
      for (const task of command[1].split(' ').slice(1))
        assert.match(ciCompose, new RegExp(`gradlew [^\\n]*\\b${task}\\b`, 'u'), task)
    } else {
      assert.ok(ciCompose.includes(command[1]), command[1])
    }
  }

  assert.match(ciCompose, /assembleDebug :app:verifyLumenArtifactIsolation/u)

  const skipped = [
    ...section('browser').matchAll(
      /if: matrix\.shard == 1 && needs\.classify\.outputs\.ci-browser != 'true'\n(?:\s+env:\n\s+[^\n]+\n)?\s+run: ([^\n]+)/gu
    )
  ].flatMap(match => match[1].split(' && '))

  assert.deepEqual(skipped, [
    'pnpm run test:framework-conformance',
    'pnpm run test:motion',
    'pnpm run check:route-delivery',
    'pnpm run measure:subscribe-form'
  ])

  for (const command of skipped) assert.ok(ciBrowser.includes(command), command)

  assert.doesNotMatch(ciBrowser.split('    steps:')[0] + ciCompose.split('    steps:')[0], /release-pr/u)
})

test('path classification uses a partial checkout that still contains its only inputs', async () => {
  const classifier = await readRepositoryFile('scripts/classify-workflow-paths.mjs')

  // The sparse checkout holds the scripts directory only, so the classifier must stay self-contained.
  for (const [, specifier] of classifier.matchAll(/^import [^\n]* from '([^']+)'$/gmu)) {
    assert.match(specifier, /^node:/u, specifier)
  }

  for (const [name, source] of [
    ['ci', ci],
    ['canary', canary],
    ['apple', appleWorkflow]
  ]) {
    const checkout = source.split('  classify:\n')[1].split(`node scripts/classify-workflow-paths.mjs ${name}`)[0]

    assert.match(
      checkout,
      /fetch-depth: 0\n(?:\s+#[^\n]*\n)*\s+filter: blob:none\n\s+sparse-checkout: (?:scripts|\|\n +scripts\n +apps\/playground-apple\/scripts)\n/u,
      name
    )
  }

  // Full-tree jobs that compare against the merge base keep every commit but skip old file contents.
  for (const source of [ci.split('  build:\n')[1], canary.split('  preflight:\n')[1]]) {
    for (const [checkout] of source.matchAll(/fetch-depth: 0\n(?:[^\n]*\n){0,3}/gu)) {
      assert.match(checkout, /filter: blob:none/u)

      assert.doesNotMatch(checkout, /sparse-checkout/u)
    }
  }
})

test('mobile budgets run independently and the lighthouse gate requires both sites', async () => {
  const performance = await readRepositoryFile('.github/workflows/docs-performance.yml')
  const [matrix, gate] = performance.split('\n  lighthouse:\n')

  assert.match(matrix, /fail-fast: false\s+matrix:\s+site: \[docs, dots\]/u)
  assert.match(
    matrix,
    /if: needs\.plan\.outputs\[matrix\.site\] == 'true' && matrix\.site == 'docs'\s+run: pnpm run docs:build/u
  )
  assert.match(
    matrix,
    /if: needs\.plan\.outputs\[matrix\.site\] == 'true' && matrix\.site == 'docs'\s+run: pnpm run check:docs-performance/u
  )
  assert.match(
    matrix,
    /if: needs\.plan\.outputs\[matrix\.site\] == 'true' && matrix\.site == 'dots'\s+run: \|\s+pnpm exec turbo run build --filter=@santi020k\/lumen-dots-site\s+pnpm run check:dots-performance/u
  )
  assert.ok(matrix.includes(`name: \${{ matrix.site }}-lighthouse-\${{ github.run_attempt }}`))
  assert.match(gate, /needs: budgets\s+if: always\(\)/u)
  assert.ok(gate.includes(`BUDGET_RESULT: \${{ needs.budgets.result }}`))
  const script = gate.split('run: ')[1]
  for (const result of ['success', 'skipped', 'cancelled', 'failure', '']) {
    const check = spawnSync('bash', ['-ec', script], { env: { BUDGET_RESULT: result } })
    assert.equal(check.status, result === 'success' ? 0 : 1, result)
  }
})

test('docs performance reuses cached builds while deployments always build fresh', async () => {
  const deployBuild = (await readRepositoryFile('.github/workflows/deploy-docs.yml'))
    .split('  build:\n')[1]
    .split('  deploy:\n')[0]
  const performance = await readRepositoryFile('.github/workflows/docs-performance.yml')

  assert.doesNotMatch(deployBuild, /TURBO_TOKEN|TURBO_TEAM/u)

  assert.match(deployBuild, /task-cache-key: docs-dependencies-main/u)

  assert.match(deployBuild, /pnpm exec turbo run build --filter='@santi020k\/lumen-docs\^\.\.\.'/u)

  assert.match(deployBuild, /pnpm --filter @santi020k\/lumen-docs exec astro build/u)

  // Every deployment saves the index it wrote, so the next one never compares against an older index.
  assert.match(deployBuild, /path: apps\/docs\/\.og-cache\.json\n/u)

  assert.match(
    deployBuild,
    /key: docs-og-v2-[^\n]*\$\{\{ steps\.card-renderer\.outputs\.digest \}\}-\$\{\{ github\.sha \}\}\n/u
  )

  assert.match(
    deployBuild,
    /restore-keys: docs-og-v2-[^\n]*\$\{\{ steps\.card-renderer\.outputs\.digest \}\}-\n/u,
    'an index may only be reused with the same renderer'
  )

  const renderer = spawnSync(process.execPath, ['apps/docs/scripts/social-card-renderer-versions.mjs'], {
    cwd: repositoryRoot,
    encoding: 'utf8'
  })

  assert.equal(renderer.status, 0, renderer.stderr)

  for (const name of ['@santi020k/og', '@resvg/resvg-js', 'satori', 'sharp']) {
    assert.ok(
      renderer.stdout.split('\n').some(line => line.startsWith(`${name}@`)),
      `the card cache key must include the version of ${name}`
    )
  }

  assert.doesNotMatch(deployBuild, /path: apps\/docs\/dist\/?\s*$/mu)

  assert.match(
    performance,
    /TURBO_TOKEN: \$\{\{ secrets\.TURBO_TOKEN \}\}\n\s+TURBO_TEAM: \$\{\{ secrets\.TURBO_TEAM \}\}/u
  )

  assert.ok(performance.indexOf('QUALITY_TASK_RUNTIME=$(node --version)') > 0)

  assert.ok(performance.indexOf('QUALITY_TASK_RUNTIME=$(node --version)') < performance.indexOf('pnpm run docs:build'))
})

test('Figma evidence requires a passed adapter step for the exact PR merge commit', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'lumen-figma-evidence-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const step = 'Verify exports against all supported web adapters'
  const workflow = await readRepositoryFile('.github/workflows/figma-plugin.yml')
  assert.ok(workflow.includes(`${step} (\${{ github.sha }})`))
  await writeFile(join(dir, 'gh'), '#!/bin/sh\ncase "$2" in *workflows*) echo "$RUNS" ;; *) echo "$JOBS" ;; esac\n', {
    mode: 0o755
  })
  const output = join(dir, 'output')
  const run = {
    id: 42,
    event: 'pull_request',
    head_sha: 'head',
    display_title: 'Build and verify the Figma plugin · PR #7'
  }
  for (const [sha, status, job, available, expected, title = run.display_title] of [
    ['merge', 'success', 'success', true, true],
    // Another PR whose number shares a prefix must not supply evidence.
    ['merge', 'success', 'success', true, false, 'Build and verify the Figma plugin · PR #70'],
    ['old', 'success', 'success', true, false],
    ['merge', 'skipped', 'success', true, false],
    ['merge', 'success', 'failure', true, false],
    ['merge', 'success', 'success', false, false]
  ]) {
    await writeFile(output, '')
    const result = spawnSync('bash', ['.github/scripts/figma-evidence.sh'], {
      cwd: repositoryRoot,
      env: {
        ...process.env,
        PATH: `${dir}:${process.env.PATH}`,
        GITHUB_OUTPUT: output,
        GITHUB_SHA: 'merge',
        GITHUB_REPOSITORY: 'test/repo',
        PR_HEAD: 'head',
        PR_NUMBER: '7',
        RUNS: JSON.stringify({ workflow_runs: available ? [{ ...run, display_title: title }] : [] }),
        JOBS: JSON.stringify({
          jobs: [
            { name: 'Figma web adapters', conclusion: job, steps: [{ name: `${step} (${sha})`, conclusion: status }] }
          ]
        })
      }
    })
    assert.equal(result.status, 0, result.stderr.toString())
    assert.equal(await readFile(output, 'utf8'), expected ? 'verified=true\n' : '')
  }
})

test('CI browser contracts run every suite exactly once across parallel lanes', async () => {
  const job = ci.slice(ci.indexOf('\n  browser-contracts:\n'), ci.indexOf('\n  react-native-captures:\n'))
  const manifest = JSON.parse(await readRepositoryFile('package.json'))

  assert.ok(job.includes(`matrix: \${{ fromJSON(needs.classify.outputs.matrix)['browser-contracts'] }}`))
  const policy = JSON.parse(await readRepositoryFile('scripts/incremental-ci.json'))
  assert.deepEqual(Object.keys(policy.jobs['browser-contracts'].lanes), [
    'interactions-1',
    'interactions-2',
    'frameworks',
    'frameworks-other',
    'motion',
    'motion-webkit',
    'coverage'
  ])
  assert.match(
    job,
    /RUN_BROWSER_LANE: .*matrix\.lane != 'frameworks-other' \|\| needs\.classify\.outputs\.chromium-only != 'true'/u
  )
  assert.match(job, /Set up pnpm workspace\n\s+if: env\.RUN_BROWSER_LANE == 'true'/u)
  assert.match(job, /Install Playwright browsers\n\s+if: matrix\.lane != 'coverage'/u)

  assert.match(job, /fail-fast: false/u)

  // The packed consumer in the motion lane launches all three browsers, even for Chromium-only changes.
  const browsers = job.split('browsers: ')[1].split('\n')[0]
  assert.ok(
    browsers.startsWith(
      "${{ matrix.lane == 'motion' && 'chromium firefox webkit' || matrix.lane == 'motion-webkit' && 'chromium webkit' ||"
    )
  )
  assert.ok(
    browsers.endsWith(
      "(matrix.lane == 'frameworks' || needs.classify.outputs.chromium-only == 'true') && 'chromium' || 'chromium firefox webkit' }}"
    )
  )

  const motionConfig = await readRepositoryFile('playwright.motion.config.ts')

  assert.doesNotMatch(motionConfig, /firefox|Desktop Firefox/u)

  assert.match(motionConfig, /Desktop Chrome/u)

  assert.match(motionConfig, /Desktop Safari/u)

  const steps = job
    .split('    steps:\n')[1]
    .split(/\n\n(?= {6}- )/u)
    .filter(step => step.includes('        run: pnpm'))
  const lanes = Object.fromEntries(steps.map(step => [/run: ([^\n]+)/u.exec(step)[1], /if: ([^\n]+)/u.exec(step)?.[1]]))

  assert.deepEqual(lanes, {
    'pnpm run test:interactions --shard="$SHARD"': "startsWith(matrix.lane, 'interactions-')",
    'pnpm run test:framework-conformance':
      "matrix.lane == 'frameworks' || (matrix.lane == 'frameworks-other' && needs.classify.outputs.chromium-only != 'true')",
    'pnpm run test:figma-plugin': "matrix.lane == 'frameworks' && steps.figma.outputs.verified != 'true'",
    'pnpm exec turbo run build --filter=@santi020k/lumen-motion --concurrency=2 && pnpm --filter @santi020k/lumen-motion test && pnpm --filter @santi020k/lumen-motion test:browser':
      "matrix.lane == 'motion'",
    'pnpm run test:motion --project=webkit': "matrix.lane == 'motion-webkit'",
    'pnpm run test:motion --project=chromium --project=mobile-chromium && pnpm run check:route-delivery':
      "matrix.lane == 'motion'",
    'pnpm run measure:subscribe-form': "matrix.lane == 'motion'",
    'pnpm exec turbo run build --filter=@santi020k/lumen-core && pnpm run test:web-coverage':
      "matrix.lane == 'coverage'"
  })

  assert.match(
    job,
    /LUMEN_FRAMEWORK_CONFORMANCE_PROJECTS: .*'chromium,mobile-chromium' \|\| 'firefox,webkit,mobile-webkit'/u
  )
  // Both halves of the split suite must be scheduled, and nothing else may be sharded.
  assert.match(job, /SHARD: \$\{\{ matrix\.lane == 'interactions-1' && '1\/2' \|\| '2\/2' \}\}/u)

  assert.equal(job.match(/--shard/gu).length, 1)

  assert.match(job, /TURBO_TOKEN: \$\{\{ secrets\.TURBO_TOKEN \}\}/u)

  assert.ok(job.indexOf('QUALITY_TASK_RUNTIME=') < job.indexOf('pnpm run test:interactions'))

  // Browser servers build their packages through Turbo so those lanes can reuse cached outputs.
  assert.match(manifest.scripts['prepare:docs-browser'], /^turbo run build (?:--filter=\S+ )+--concurrency=2$/u)
})

test('local browser suites share a keyed preview and keep separate fresh defaults', async () => {
  const { sharedDocsPreview } = await import('../playwright.shared.config.ts')
  const directory = `.astro/shared-docs/${'f'.repeat(64)}`
  assert.equal(sharedDocsPreview('4322', {}), undefined)
  assert.throws(() => sharedDocsPreview('4322', { LUMEN_SHARED_DOCS_OUT_DIR: '../dist' }))
  assert.ok(
    sharedDocsPreview('4322', { LUMEN_SHARED_DOCS_OUT_DIR: directory }).includes(
      `ensure ${directory} && LUMEN_DOCS_OUT_DIR=${directory}`
    )
  )
  for (const suite of ['motion', 'interactions', 'a11y', 'visual']) {
    const config = await readRepositoryFile(
      suite === 'visual' ? 'playwright.config.ts' : `playwright.${suite}.config.ts`
    )
    assert.match(config, /sharedDocsPreview\(port\) \?\?/u)
    assert.ok(config.includes(`.astro/${suite}-dist-`))
    assert.match(config, /reuseExistingServer: false/u)
  }
  for (const name of ['apple', 'web']) {
    assert.ok(
      (await readRepositoryFile(`scripts/pre-push-${name}.sh`)).includes('node scripts/shared-docs-build.mjs dir')
    )
  }
})

test('motion uses a fresh production preview and browser failures retain their diagnostics', async () => {
  const config = await readRepositoryFile('playwright.motion.config.ts')
  const job = ci.slice(ci.indexOf('\n  browser-contracts:\n'), ci.indexOf('\n  react-native-captures:\n'))

  assert.match(
    config,
    /prepare:docs-browser && LUMEN_DOCS_OUT_DIR=\.astro\/motion-dist-\$\{port\} pnpm --filter @santi020k\/lumen-docs exec astro build && LUMEN_DOCS_OUT_DIR=\.astro\/motion-dist-\$\{port\} node apps\/docs\/node_modules\/astro\/bin\/astro\.mjs preview/u
  )

  assert.match(config, /reuseExistingServer: false/u)

  assert.match(config, /workers: process\.env\.CI \? 1 : playwrightWorkers/u)

  assert.doesNotMatch(config, /astro dev|retries:/u)

  const diagnostics = job.split('      - name: Preserve browser failure diagnostics\n')[1]

  assert.ok(diagnostics)

  assert.match(diagnostics, /if: failure\(\)/u)

  assert.match(diagnostics, /name: browser-contracts-\$\{\{ matrix\.lane \}\}-diagnostics/u)

  for (const path of [
    'test-results/',
    'playwright-report/',
    'apps/motion/test-results/',
    'apps/motion/playwright-report/'
  ]) {
    assert.ok(diagnostics.split('\n').some(line => line.trim() === path))
  }
})

test('the isolated CI motion lane builds core exports before its preview', () => {
  const step = ci.split('      - name: Check local motion previews\n')[1]?.split('      - name:')[0]
  const command = /run: (.+?) && /u.exec(step ?? '')?.[1]

  assert.ok(command, 'The motion preview must be built before browser tests run')

  assert.ok(command.startsWith('pnpm exec turbo '), 'Workspace build dependencies must be scheduled')

  const result = spawnSync(
    process.execPath,
    [
      resolve(repositoryRoot, 'node_modules/turbo/bin/turbo'),
      ...command.slice('pnpm exec turbo '.length).split(' '),
      '--dry=json',
      '--no-daemon'
    ],
    { cwd: repositoryRoot, encoding: 'utf8', timeout: 30_000 }
  )

  assert.equal(result.status, 0, result.stderr)

  const { tasks } = JSON.parse(result.stdout)
  const preview = tasks.find(task => task.taskId === '@santi020k/lumen-motion#build')

  assert.ok(preview)

  for (const dependency of ['@santi020k/lumen-core#build', '@santi020k/lumen-astro#build']) {
    assert.ok(preview.dependencies.includes(dependency), `Preview must wait for ${dependency}`)

    assert.ok(
      tasks.some(task => task.taskId === dependency),
      `${dependency} must be scheduled`
    )
  }
})

test('Compose library gates and device checks run as independent jobs', async () => {
  const library = ci.slice(ci.indexOf('\n  native-android:\n'), ci.indexOf('\n  native-android-device:\n'))
  const device = ci.slice(ci.indexOf('\n  native-android-device:\n'), ci.indexOf('\n  browser-contracts:\n'))
  const settings = await readRepositoryFile('apps/playground-android/settings.gradle.kts')

  assert.match(library, /run: \.\/gradlew test lint apiCheck verifyMavenPublication\n/u)

  assert.match(
    library,
    /-PlumenComposeRepository=\.\.\/\.\.\/packages\/compose\/build\/central-staging\n\s+assembleDebug :app:verifyLumenArtifactIsolation/u
  )

  assert.doesNotMatch(library, /emulator|connectedDebugAndroidTest/u)

  // The device job never reads the staged artifact: without the repository property the
  // playground consumes the library as an included source build.
  assert.doesNotMatch(device, /lumenComposeRepository|central-staging/u)

  assert.match(
    settings,
    /if \(!lumenComposeRepository\.isPresent\) \{\n\s+includeBuild\("\.\.\/\.\.\/packages\/compose"\)/u
  )

  for (const command of [
    '"system-images;android-35;google_apis;x86_64"',
    "run_phase 'Compose instrumentation' ./gradlew connectedDebugAndroidTest",
    "run_phase 'Android consumer install' ./gradlew -p ../../apps/playground-android :app:assembleDebug :app:installDebug",
    'bash ../../scripts/verify-phone-captures.sh android "$APPEARANCE"',
    'if [[ "$SUITE" != "captures-$APPEARANCE" ]]; then',
    `APPEARANCE: \${{ matrix.appearance }}`,
    `LUMEN_CAPTURE_COMPONENTS: \${{ needs.classify.outputs.android-capture-components }}`,
    "if: failure() && startsWith(matrix.suite, 'captures-')",
    `name: android-capture-failure-\${{ matrix.appearance }}`,
    'path: test-results/android-captures.*',
    'name: compose-android-test-reports'
  ]) {
    assert.ok(device.includes(command), command)
  }

  assert.ok(
    device.includes("if: matrix.suite != 'instrumentation'\n        uses: santi020k/quality/actions/setup-pnpm@")
  )
  // Both builds overlap boot. Neither suite may use the device until all readiness checks pass.
  let previous = -1
  for (const command of [
    'emulator_pid=$!',
    'if ! timeout 240 "$adb" wait-for-device',
    'lumen-emulator-power.log',
    'prepare_device &',
    'ready_pid=$!',
    'trap cleanup EXIT',
    "run_phase 'Compose instrumentation build' ./gradlew assembleDebugAndroidTest",
    "run_phase 'Android consumer build' ./gradlew -p ../../apps/playground-android :app:assembleDebug",
    'wait "$ready_pid"',
    "run_phase 'Compose instrumentation' ./gradlew connectedDebugAndroidTest",
    "run_phase 'Android consumer install'",
    'bash ../../scripts/verify-phone-captures.sh android'
  ]) {
    const index = device.indexOf(command)
    assert.ok(index > previous, command)
    previous = index
  }

  // The component scope comes from the whole pull request diff, and release or full runs keep the catalog.
  assert.ok(ci.includes(`android-capture-components: \${{ steps.android-captures.outputs.components }}`))
  const scope = ci.slice(ci.indexOf('- name: Scope Android captures'), ci.indexOf('- name: Check earlier CI jobs'))
  for (const line of [
    `IS_RELEASE_PR: \${{ steps.release.outputs.value }}`,
    `FULL_REQUESTED: \${{ contains(github.event.pull_request.labels.*.name, 'ci:full') }}`,
    'node scripts/android-capture-scope.mjs',
    '--base "$BASE_SHA"'
  ])
    assert.ok(scope.includes(line), line)

  // Instrumentation and each capture appearance boot their own emulator, so the three suites run
  // side by side. The planner supplies the suites as lanes, so a follow-up reruns only what it needs.
  assert.ok(device.includes(`matrix: \${{ fromJSON(needs.classify.outputs.matrix)['native-android-device'] }}`))
  assert.match(device, /fail-fast: false/u)
  assert.match(device, /name: Compose device checks \(\$\{\{ matrix\.suite \}\}\)/u)
  const devicePolicy = JSON.parse(await readRepositoryFile('scripts/incremental-ci.json')).jobs['native-android-device']
  assert.deepEqual(
    Object.entries(devicePolicy.lanes).map(([id, lane]) => [id, lane.name, lane.matrix.suite, lane.matrix.appearance]),
    [
      ['instrumentation', 'Compose device checks (instrumentation)', 'instrumentation', undefined],
      ['captures-light', 'Compose device checks (captures-light)', 'captures-light', 'light'],
      ['captures-dark', 'Compose device checks (captures-dark)', 'captures-dark', 'dark']
    ]
  )
  // Both appearances read the same inputs, so neither can reuse a result the other would rerun.
  assert.deepEqual(devicePolicy.lanes['captures-light'].paths, devicePolicy.lanes['captures-dark'].paths)

  assert.match(device, /name: compose-android-test-reports-\$\{\{ matrix\.suite \}\}/u)

  for (const job of [library, device]) {
    const id = job === library ? 'native-android' : 'native-android-device'
    assert.ok(job.includes(`if: needs.classify.outputs.run-${id} == 'true'`))
    assert.ok(
      ci.includes(
        `run-${id}: \${{ steps.paths.outputs.android == 'true' && fromJSON(steps.incremental.outputs.jobs)['${id}'] }}`
      )
    )

    assert.match(job, /uses: \.\/\.github\/actions\/compose-gradle-cache\n/u)

    assert.doesNotMatch(job, /cache: gradle/u)
  }
})

test('Compose consumer build and install share one retry for a missing Compose compiler plugin', async () => {
  const device = ci.slice(ci.indexOf('\n  native-android-device:\n'), ci.indexOf('\n  browser-contracts:\n'))
  const start = device.indexOf('          set -o pipefail\n')
  const end = device.indexOf('\n          }\n', device.indexOf('          run_phase() {\n'))

  assert.ok(start !== -1 && end > start, 'The device job must define run_phase after enabling pipefail')

  const runPhase = device.slice(start, end + '\n          }'.length).replace(/^ {10}/gmu, '')
  const directory = await mkdtemp(join(tmpdir(), 'lumen-compose-install-retry-'))
  const stub = join(directory, 'gradlew')

  await writeFile(
    stub,
    `#!/bin/bash
attempt=$(( $(cat "$STUB_COUNT" 2>/dev/null || echo 0) + 1 ))
echo "$attempt" > "$STUB_COUNT"
IFS=, read -r -a outcomes <<< "$STUB_OUTCOMES"
case "\${outcomes[attempt - 1]}" in
  ok) echo 'BUILD SUCCESSFUL' ;;
  miss) echo "> Could not resolve plugin artifact 'org.jetbrains.kotlin.plugin.compose:org.jetbrains.kotlin.plugin.compose.gradle.plugin:2.2.0'" >&2; exit 1 ;;
  *) echo 'BUILD FAILED' >&2; exit 3 ;;
esac
`,
    { mode: 0o755 }
  )

  try {
    const build = 'Android consumer build'
    const install = 'Android consumer install'
    const captures = 'Android light component captures'

    const sharedCount = join(directory, crypto.randomUUID())
    const shared = spawnSync(
      'bash',
      ['-e', '-c', `${runPhase}\nrun_phase "${build}" "$STUB"\nrun_phase "${install}" "$STUB"`],
      {
        encoding: 'utf8',
        env: { ...process.env, STUB: stub, STUB_COUNT: sharedCount, STUB_OUTCOMES: 'miss,ok,miss,ok' }
      }
    )
    assert.equal(shared.status, 1, shared.stderr)
    assert.equal(Number(await readFile(sharedCount, 'utf8')), 3)

    for (const [label, outcomes, status, attempts] of [
      [build, 'miss,ok', 0, 2],
      [build, 'error', 3, 1],
      [build, 'miss,error', 3, 2],
      ['Compose instrumentation build', 'miss,ok', 1, 1],
      [install, 'ok', 0, 1],
      [install, 'error', 3, 1],
      [install, 'miss,ok', 0, 2],
      [install, 'miss,miss', 1, 2],
      [install, 'miss,error', 3, 2],
      [captures, 'miss,ok', 1, 1]
    ]) {
      // GitHub runs an unspecified Linux shell as `bash -e`; the step must not rely on caller options.
      for (const options of [['-e'], ['-euo', 'pipefail']]) {
        const count = join(directory, crypto.randomUUID())
        const result = spawnSync(
          'bash',
          [...options, '-c', `${runPhase}\nrun_phase "$PHASE" "$STUB" --flag\necho reached-end`],
          {
            encoding: 'utf8',
            env: { ...process.env, PHASE: label, STUB: stub, STUB_COUNT: count, STUB_OUTCOMES: outcomes }
          }
        )
        const scenario = `${label}/${outcomes}/${options.join(' ')}`

        assert.equal(result.status, status, `${scenario}: ${result.stderr}`)
        assert.equal(Number(await readFile(count, 'utf8')), attempts, scenario)
        assert.equal(result.stdout.includes('reached-end'), status === 0, scenario)
        assert.equal(
          result.stdout.includes('retrying once'),
          (label === install || label === build) && attempts === 2,
          scenario
        )
      }
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('main seeds the shared caches with the exact keys pull request jobs read', async () => {
  const seed = await readRepositoryFile('.github/workflows/ci-caches.yml')
  const keys = source => [...source.matchAll(/^ {10}key: (swift-[^\n]+)$/gmu)].map(match => match[1]).sort()

  assert.match(seed, /push:\n\s+branches: \[main\]/u)

  assert.doesNotMatch(seed, /pull_request/u)

  for (const job of seed.split('\njobs:\n')[1].split(/\n(?= {2}[a-z][a-z-]*:\n)/u)) {
    assert.match(job, /if: github\.ref == 'refs\/heads\/main'/u)
  }

  // Pull requests restore Swift builds and never write them.
  const appleSwift = appleWorkflow.slice(
    appleWorkflow.indexOf('- name: Restore Swift build cache'),
    appleWorkflow.indexOf('- name: Ensure watchOS simulator support')
  )

  assert.equal(appleSwift.match(/uses: actions\/cache\/restore@[a-f0-9]{40}/gu).length, 2)

  assert.doesNotMatch(appleWorkflow, /uses: actions\/cache(?:\/save)?@/u)

  assert.doesNotMatch(appleSwift, /github\.sha/u)

  assert.equal(keys(appleWorkflow).length, 2)

  assert.deepEqual([...new Set(keys(seed))], keys(appleWorkflow))

  for (const key of keys(appleWorkflow)) {
    assert.equal(seed.split(`key: ${key}\n`).length - 1, 2, 'each Swift cache needs one lookup and one save')
  }

  assert.equal(seed.match(/lookup-only: true/gu).length, 2)

  // Seeding and pull requests select the same newest stable Xcode, and the keys name its build.
  assert.ok(seed.includes('node scripts/apple-toolchain.mjs github-env >> "$GITHUB_ENV"'))

  assert.doesNotMatch(seed, /DEVELOPER_DIR: \/Applications\/Xcode_\d/u)

  for (const key of keys(appleWorkflow)) assert.match(key, /-\$\{\{ env\.LUMEN_XCODE_BUILD \}\}-/u)

  assert.match(seed, /github\.event\.repository\.private == false\n\s+runs-on: xcode-27/u)

  // Pull requests restore the Compose Gradle cache through one action, so every job computes the same key.
  // Only main saves it, under the key that action computes.
  const gradleAction = await readRepositoryFile('.github/actions/compose-gradle-cache/action.yml')
  const seedGradle = seed.split('  gradle:\n')[1].split('\n  apple:\n')[0]

  assert.match(gradleAction, /uses: actions\/cache\/restore@[a-f0-9]{40}/u)

  assert.doesNotMatch(gradleAction, /uses: actions\/cache(?:\/save)?@/u)

  assert.match(seedGradle, /uses: \.\/\.github\/actions\/compose-gradle-cache\n\s+with:\n\s+lookup-only: "true"\n/u)

  const saveGradle = seedGradle.split('      - name: ').find(step => step.includes('uses: actions/cache/save@'))

  assert.ok(saveGradle)
  assert.match(saveGradle, /uses: actions\/cache\/save@[a-f0-9]{40}/u)
  assert.match(saveGradle, /^[ \t]+key: \$\{\{ steps\.gradle\.outputs\.key \}\}$/mu)

  assert.doesNotMatch(seed, /cache: gradle/u)

  for (const job of [
    ci.split('  native-android:\n')[1].split('\n  native-android-device:\n')[0],
    ci.split('  native-android-device:\n')[1].split('\n  browser-contracts:\n')[0],
    canary.split('  compose:\n')[1].split('\n  react-native-android:\n')[0]
  ]) {
    assert.match(job, /uses: \.\/\.github\/actions\/compose-gradle-cache\n/u)

    assert.doesNotMatch(job, /cache: gradle|lookup-only/u)
  }

  // The Figma exports run on main too, so main saves their Gradle cache and pull requests only read it.
  const figma = await readRepositoryFile('.github/workflows/figma-plugin.yml')

  assert.match(
    figma,
    /cache: gradle\n(?:\s+#[^\n]*\n)*\s+cache-read-only: \$\{\{ github\.ref != 'refs\/heads\/main' \}\}\n/u
  )

  // No main run would save a cache for the packed React Native consumer.
  assert.doesNotMatch(canary, /cache: gradle/u)

  // Browsers follow the same rule: the action restores them, and only the seeding jobs ask it to save.
  const playwright = await readRepositoryFile('.github/actions/setup-playwright/action.yml')

  assert.doesNotMatch(playwright, /uses: actions\/cache@/u)

  assert.match(playwright, /if: inputs\.save-cache == 'true' && steps\.browsers\.outputs\.cache-hit != 'true'/u)

  assert.equal(seed.match(/save-cache: "true"/gu).length, 2)

  for (const name of await readdir(resolve(repositoryRoot, '.github/workflows'))) {
    if (name === 'ci-caches.yml') continue

    assert.doesNotMatch(await readRepositoryFile(`.github/workflows/${name}`), /save-cache:/u, name)
  }

  const seeded = /browsers: \[([^\]]+)\]/u.exec(seed)[1].split(', ')

  for (const name of ['ci.yml', 'release-canary.yml', 'docs-performance.yml']) {
    const workflow = await readRepositoryFile(`.github/workflows/${name}`)

    for (const [, browsers] of workflow.matchAll(/^ {10}browsers: ([^\n$]+)$/gmu)) {
      assert.ok(seeded.includes(browsers), `${name}: ${browsers}`)
    }
  }

  assert.match(seed.split('  apple:\n')[1], /setup-playwright\n\s+with:\n\s+browsers: chromium\n/u)

  // Daily Swift lookups use the current Xcode build without reinstalling Playwright or Gradle.
  assert.match(seed, /\n {2}schedule:\n {4}- cron: "[^"]+"\n/u)

  assert.doesNotMatch(seed.split('  node:\n')[1].split('    steps:')[0], /schedule/u)

  assert.match(seed.split('  gradle:\n')[1].split('    steps:')[0], /github\.event_name != 'schedule'/u)
  const appleSeed = seed.split('  apple:\n')[1]
  assert.doesNotMatch(appleSeed.split('    steps:')[0], /schedule/u)
  assert.match(appleSeed, /Set up Playwright\n\s+if: github\.event_name != 'schedule'/u)
  assert.match(appleSeed, /Build the Swift package and its tests\n\s+if: steps\.swift\.outputs\.cache-hit != 'true'/u)
  assert.match(appleSeed, /Build the playground Swift package\n\s+if: steps\.playground\.outputs\.cache-hit != 'true'/u)
})

test('draft release pull requests wait for review before any macOS job', async () => {
  const types = /pull_request:\n(?: {4}[^\n]+\n)*? {4}types: \[opened, synchronize, reopened, ready_for_review\]\n/u

  // Apple gates keep their required names and report the deferral from Linux.
  assert.match(appleWorkflow, types)

  assert.match(appleWorkflow, /PULL_REQUEST_DRAFT: \$\{\{ github\.event\.pull_request\.draft \}\}/u)

  const gate = `if: \${{ !(github.event.pull_request.draft && startsWith(github.head_ref, 'release/')) && !cancelled() &&`

  for (const name of ['dioxus.yml', 'gpui-theme.yml', 'figma-plugin.yml']) {
    const workflow = await readRepositoryFile(`.github/workflows/${name}`)

    assert.match(workflow, types, name)

    for (const job of workflow.split('\njobs:\n')[1].split(/\n(?= {2}[a-z][a-z0-9-]*:\n)/u)) {
      if (job.includes('runs-on: xcode-27')) assert.ok(job.includes(gate), `${name}: ${job.split('\n')[0]}`)
    }
  }
})

test('the required check rejects missing decisions, failed jobs and unexpected skips', async () => {
  const policy = JSON.parse(await readRepositoryFile('scripts/incremental-ci.json'))
  const gate = ci.split('  build-result:\n')[1].split('        run: |\n')[1].split('\n\n')[0]
  // Accessibility is checked separately against the release flag by the shell gate.
  const jobs = Object.keys(policy.jobs).filter(job => job !== 'accessibility' && job !== 'mcp-evaluation')
  const evaluate = (decision, result) => {
    const outputs = Object.fromEntries(jobs.map(job => [`run-${job}`, decision]))
    const needs = { classify: { outputs }, ...Object.fromEntries(jobs.map(job => [job, { result }])) }

    return spawnSync(process.execPath, ['-e', gate], {
      env: { ...process.env, CI_NEEDS: JSON.stringify(needs) }
    }).status
  }

  assert.equal(evaluate('true', 'success'), 0)
  assert.equal(evaluate('false', 'skipped'), 0)
  assert.equal(evaluate('true', 'skipped'), 1)
  assert.equal(evaluate('true', 'failure'), 1)
  assert.equal(evaluate('false', 'cancelled'), 1)
  assert.equal(evaluate(undefined, 'skipped'), 1)
})

test('card fingerprints can only come from successful main docs deployments with the same renderer', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'lumen-card-index-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  await mkdir(join(cwd, 'apps/docs'), { recursive: true })
  const digest = 'b'.repeat(64)
  const script = resolve(repositoryRoot, '.github/scripts/restore-card-index.sh')
  await writeFile(
    join(cwd, 'gh'),
    `#!/bin/bash
set -eu
case "$2" in
  *artifacts*) [[ "$2" == *"docs-card-index-$DIGEST&"* ]] && echo 123 ;;
  *runs/123) echo "$RUN" ;;
  download)
    [[ "$3" == 123 && "$5" == "docs-card-index-$DIGEST" ]]
    mkdir -p "$7"
    echo '{}' > "$7/.og-cache.json"
    ;;
  *) exit 1 ;;
esac
`,
    { mode: 0o755 }
  )
  const trusted = {
    path: '.github/workflows/deploy-docs.yml',
    head_repository: { full_name: 'owner/repo' },
    head_branch: 'main',
    event: 'push',
    conclusion: 'success'
  }
  const summary = join(cwd, 'summary.md')
  const restore = async overrides => {
    await writeFile(summary, '')
    const result = spawnSync('bash', [script, digest], {
      cwd,
      encoding: 'utf8',
      env: {
        PATH: `${cwd}:${process.env.PATH}`,
        GITHUB_REPOSITORY: 'owner/repo',
        GITHUB_STEP_SUMMARY: summary,
        DIGEST: digest,
        RUN: JSON.stringify({ ...trusted, ...overrides })
      }
    })
    assert.equal(result.status, 0, result.stderr)
    return readFile(summary, 'utf8')
  }
  for (const override of [
    { event: 'pull_request' },
    { head_branch: 'other' },
    { path: 'elsewhere' },
    { conclusion: 'failure' },
    { head_repository: { full_name: 'fork/repo' } }
  ]) {
    assert.match(await restore(override), /Social card index: No matching deployment index/u)
    assert.deepEqual(await readdir(join(cwd, 'apps/docs')), [])
  }
  assert.match(await restore({}), /Social card index: Restored the card index from docs deployment 123\./u)
  assert.equal((await readFile(join(cwd, 'apps/docs/.og-cache.json'), 'utf8')).trim(), '{}')
  // A cache-restored index is kept as is and reported as such.
  assert.match(
    await restore({ conclusion: 'failure' }),
    /Social card index: Reused the index restored from the Actions cache\./u
  )
  assert.equal((await readFile(join(cwd, 'apps/docs/.og-cache.json'), 'utf8')).trim(), '{}')
})
