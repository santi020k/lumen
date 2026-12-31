import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, normalize } from 'node:path'
import test from 'node:test'

import {
  changedPaths,
  ciRunsAccessibility,
  classifyApplePaths,
  classifyCanaryPaths,
  classifyChangedNpmPackages,
  classifyCiPaths,
  classifyPerformancePaths,
  defersAppleChecks,
  isCiPullRequest,
  requiresFullAppleChecks
} from './classify-workflow-paths.mjs'

test('Apple checks select web visuals without compiling unrelated native platforms', () => {
  assert.deepEqual(classifyApplePaths(['packages/astro/components/Button.astro']), {
    captures: false,
    'framework-visual': false,
    full: false,
    'react-native': false,
    reason: 'owned-inputs',
    swift: false,
    visual: true
  })

  assert.deepEqual(classifyApplePaths(['apps/docs/src/pages/docs/example.astro']), {
    captures: false,
    'framework-visual': false,
    full: false,
    'react-native': false,
    reason: 'owned-inputs',
    swift: false,
    visual: true
  })
})

test('Apple scope expands shared, unknown and classification inputs conservatively', () => {
  for (const path of [
    'tokens/lumen.tokens.json',
    'icons/lumen.icons.json',
    'flags/catalog.json',
    'registry/native-playground-catalog.json',
    'package.json',
    'quality.yml',
    'packages/core/src/index.ts',
    'scripts/classify-workflow-paths.mjs',
    'scripts/classify-workflow-paths.test.mjs',
    'scripts/workflow-scope.test.mjs',
    '.github/workflows/apple-native.yml',
    '.github/scripts/apple-capture-products.mjs',
    'scripts/lib/new-generator.mjs',
    'packages/new-adapter/index.ts',
    'new-toolchain.toml'
  ]) {
    const scope = classifyApplePaths([path])

    for (const check of ['swift', 'react-native', 'captures', 'visual', 'framework-visual']) {
      assert.equal(scope[check], true, `${path}: ${check}`)
    }
  }

  assert.equal(classifyApplePaths(['new-toolchain.toml']).reason, 'unmapped-input')
})

/** Files the Swift gate runs, taken from the root scripts that run-native-checks.sh calls. */
const swiftGateFiles = () => {
  const nativeChecks = readFileSync('apps/playground-apple/ci_scripts/run-native-checks.sh', 'utf8')
  const swiftPackage = nativeChecks.split('    swift-package)\n')[1].split('        ;;\n')[0]
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'))
  const names = [...swiftPackage.matchAll(/pnpm run ([\w:-]+)/gu)].map(match => match[1])

  assert.ok(names.length > 0)

  return names.flatMap(name => scripts[name].match(/\S+\.mjs/gu) ?? [])
}

test('locked npm dependencies select the capture comparator and skip the Swift gate', () => {
  for (const path of ['pnpm-lock.yaml', 'pnpm-workspace.yaml']) {
    const scope = classifyApplePaths([path])

    assert.equal(scope.swift, false, path)

    assert.equal(scope.captures, true, path)

    for (const check of ['react-native', 'visual', 'framework-visual']) assert.equal(scope[check], true, path)
  }

  // An npm import in a script the Swift gate runs would make the lockfile an input of that gate.
  const seen = new Set()
  const pending = swiftGateFiles()

  while (pending.length > 0) {
    const file = normalize(pending.pop())

    if (seen.has(file) || !existsSync(file)) continue

    seen.add(file)

    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(/(?:\bfrom|\bimport\(?)\s*'([^'\n]+)'/gu)) {
      if (specifier.startsWith('.')) pending.push(join(dirname(file), specifier))
      else assert.match(specifier, /^node:/u, `${file} imports ${specifier}`)
    }
  }

  assert.ok(seen.size > 10)

  const workflow = readFileSync('.github/workflows/apple-native.yml', 'utf8')
  const captures = workflow.slice(workflow.indexOf('\n  capture-build:\n'), workflow.indexOf('\n  captures:\n'))

  assert.match(captures, /setup-pnpm|pnpm install/u)
})

test('tests and spelling settings that no Apple gate reads select no Apple check', () => {
  for (const path of ['scripts/security-patches.test.mjs', 'scripts/quality-impact.test.mjs', 'tilde.toml']) {
    const scope = classifyApplePaths([path])

    assert.equal(scope.reason, 'owned-inputs', path)

    for (const check of ['swift', 'react-native', 'captures', 'visual', 'framework-visual'])
      assert.equal(scope[check], false, `${path}: ${check}`)
  }

  // Every test the Swift gate runs still selects it.
  for (const path of swiftGateFiles()) assert.equal(classifyApplePaths([path]).swift, true, path)
})

test('Rust crates select only the docs screenshots, because no Apple build compiles them', () => {
  for (const path of [
    'packages/dioxus/visual/Cargo.lock',
    'packages/gpui/Cargo.toml',
    'packages/gpui-ce/src/lib.rs',
    'packages/gpui-fonts/Cargo.toml',
    'packages/gpui-theme/themes/lumen.json'
  ]) {
    const scope = classifyApplePaths([path])

    assert.equal(scope.visual, true, path)

    for (const check of ['swift', 'react-native', 'captures', 'framework-visual'])
      assert.equal(scope[check], false, `${path}: ${check}`)
  }
})

test('Apple native owners and capture baselines select their dependent checks', () => {
  const swift = classifyApplePaths(['packages/swift/Sources/LumenUI/Button.swift'])
  const reactNative = classifyApplePaths(['packages/react-native/src/Button.tsx'])
  const capture = classifyApplePaths(['apps/docs/public/native-components/apple/button.png'])

  assert.equal(swift.swift, true)

  assert.equal(swift.captures, true)

  assert.equal(swift['react-native'], false)

  assert.equal(reactNative['react-native'], true)

  assert.equal(reactNative.visual, true)

  assert.equal(reactNative.swift, false)

  assert.equal(capture.captures, true)

  assert.equal(capture.visual, true)
})

test('manual and same-repository release branches retain every Apple gate', () => {
  const repository = 'santi020k/lumen'

  for (const context of [
    { eventName: 'workflow_dispatch' },
    { eventName: 'pull_request', headRef: 'release/v5.3.0', headRepository: repository, repository },
    { eventName: 'pull_request', headRef: 'release/next', headRepository: repository, repository }
  ]) {
    const full = requiresFullAppleChecks(context)

    assert.equal(full, true)

    const scope = classifyApplePaths(['.changeset/note.md'], { full })

    assert.equal(scope.reason, 'release-or-manual')

    for (const check of ['swift', 'react-native', 'captures', 'visual', 'framework-visual'])
      assert.equal(scope[check], true)
  }

  assert.equal(
    requiresFullAppleChecks({ headRef: 'release/v5.3.0', headRepository: 'contributor/lumen', repository }),
    false
  )

  assert.equal(requiresFullAppleChecks({ headRef: 'feature/button', headRepository: repository, repository }), false)

  assert.equal(requiresFullAppleChecks({ headRef: 'release/v5.3.0' }), false)
})

test('a draft release pull request waits for review before its macOS qualification', () => {
  const repository = 'santi020k/lumen'
  const release = { eventName: 'pull_request', headRef: 'release/v7.0.0', headRepository: repository, repository }

  assert.equal(defersAppleChecks({ ...release, draft: true }), true)

  const deferred = classifyApplePaths(['packages/swift/Sources/LumenUI/Button.swift', 'new-toolchain.toml'], {
    deferred: true,
    full: true
  })

  assert.equal(deferred.reason, 'draft-release')

  for (const check of ['swift', 'react-native', 'captures', 'visual', 'framework-visual', 'full'])
    assert.equal(deferred[check], false, check)

  // Ready for review, a manual run, any other pull request, and a fork's release branch keep their gates.
  for (const context of [
    { ...release, draft: false },
    { ...release },
    { eventName: 'workflow_dispatch', draft: true },
    { eventName: 'pull_request', draft: true, headRef: 'feature/button', headRepository: repository, repository },
    { ...release, draft: true, headRepository: 'contributor/lumen' }
  ])
    assert.equal(defersAppleChecks(context), false, JSON.stringify(context))
})

test('Git scope includes both rename sides, deletions and unusual names from the merge base', () => {
  const directory = mkdtempSync(join(tmpdir(), 'lumen-workflow-scope-'))
  const original = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.startsWith('GIT_')))
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const git = args => execFileSync('git', args, { cwd: directory, env, encoding: 'utf8', stdio: 'pipe' })

  try {
    git(['init', '--quiet', '-b', 'main'])

    git(['config', 'user.name', 'CI fixture'])

    git(['config', 'user.email', 'ci@example.test'])

    mkdirSync(join(directory, 'packages/swift'), { recursive: true })

    writeFileSync(join(directory, 'packages/swift/moved.swift'), 'source')

    writeFileSync(join(directory, 'packages/swift/deleted.swift'), 'source')

    git(['add', '.'])

    git(['commit', '-m', 'fixture'])

    git(['branch', 'feature'])

    writeFileSync(join(directory, 'base-only'), 'unrelated base change')

    git(['add', '.'])

    git(['commit', '-m', 'base changes'])

    git(['switch', 'feature'])

    mkdirSync(join(directory, 'docs'))

    git(['mv', 'packages/swift/moved.swift', 'docs/moved.md'])

    git(['rm', 'packages/swift/deleted.swift'])

    writeFileSync(join(directory, 'docs/line\nbreak.md'), 'unusual name')

    git(['add', '.'])

    git(['commit', '-m', 'feature changes'])

    Object.assign(process.env, { GIT_DIR: '/missing/git', GIT_WORK_TREE: '/missing/tree' })

    const paths = changedPaths('main', 'HEAD', directory)

    assert.deepEqual(paths, [
      'docs/line\nbreak.md',
      'docs/moved.md',
      'packages/swift/deleted.swift',
      'packages/swift/moved.swift'
    ])

    assert.equal(classifyCiPaths(paths).apple, true)

    assert.equal(classifyCanaryPaths(paths).swift, true)

    assert.equal(classifyApplePaths(paths).swift, true)

    assert.equal(classifyApplePaths(paths).captures, true)

    assert.throws(() => changedPaths('missing-revision', 'HEAD', directory))
  } finally {
    for (const key of Object.keys(process.env).filter(key => key.startsWith('GIT_'))) delete process.env[key]

    Object.assign(process.env, original)

    rmSync(directory, { recursive: true, force: true })
  }
})

test('Git scope keeps the final native path when the release diff exceeds one MiB', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'lumen-workflow-release-'))
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const git = (args, input = '') => execFileSync('git', args, { cwd, env, input, encoding: 'utf8' }).trim()

  try {
    git(['init', '--quiet'])
    git(['config', 'user.name', 'CI fixture'])
    git(['config', 'user.email', 'ci@example.test'])
    git(['commit', '--quiet', '--allow-empty', '-m', 'base'])

    // Populate the index directly so the fixture needs only one blob and no working files.
    const blob = git(['hash-object', '-w', '--stdin'])
    const section = 'a'.repeat(210)
    const paths = Array.from({ length: 5000 }, (_, index) => `docs/${section}${String(index).padStart(4, '0')}.md`)

    paths.push('packages/swift/Release.swift')
    git(['update-index', '--index-info'], paths.map(path => `100644 ${blob}\t${path}\n`).join(''))
    const head = git(['commit-tree', git(['write-tree']), '-p', 'HEAD', '-m', 'release'])
    const changed = changedPaths('HEAD', head, cwd)

    assert.deepEqual(changed, paths)
    assert.equal(classifyCanaryPaths(changed).swift, true)
  } finally {
    rmSync(cwd, { force: true, recursive: true })
  }
})

test('Figma plugin sources and browser regressions select browser coverage', () => {
  for (const path of ['apps/figma-plugin/src/plugin.ts', 'tests/figma/plugin.spec.ts']) {
    const classification = classifyCiPaths([path])

    assert.equal(classification.playwright, true)

    assert.equal(classification.apple, false)

    assert.equal(classification.android, false)
  }
})

test('motion source changes select browser coverage without native jobs', () => {
  const classification = classifyCiPaths(['apps/motion/src/scripts/timeline.ts'])

  assert.equal(classification.playwright, true)

  assert.equal(classification.apple, false)

  assert.equal(classification.android, false)
})

test('Astro starter changes select docs browser coverage without selecting packages or native jobs', () => {
  for (const path of ['examples/astro-starter/src/pages/index.astro', 'examples/astro-starter/pnpm-lock.yaml']) {
    const ci = classifyCiPaths([path])
    const canary = classifyCanaryPaths([path])

    assert.equal(ci.playwright, true, path)

    assert.equal(canary.browser, true, path)

    assert.equal(canary.web, true, path)

    assert.equal(ci.apple, false, path)

    assert.equal(ci.android, false, path)

    assert.equal(canary.native, false, path)

    assert.deepEqual(classifyChangedNpmPackages([path]), [], path)
  }
})

test('primitive motion regressions select CI and release browser coverage', () => {
  for (const path of ['tests/motion/playground.spec.ts', 'playwright.motion.config.ts']) {
    const ci = classifyCiPaths([path])
    const canary = classifyCanaryPaths([path])

    assert.equal(ci.playwright, true, path)

    assert.equal(canary.browser, true, path)

    assert.equal(ci.apple, false, path)

    assert.equal(ci.android, false, path)
  }
})

test('editorial consumer regressions select browser coverage', () => {
  for (const path of [
    'tests/editorial/editorial.spec.ts',
    'tests/fixtures/editorial/index.astro.template',
    'packages/lumen/scripts/prepare-editorial-consumer.mjs',
    'playwright.editorial.config.ts'
  ]) {
    assert.equal(classifyCiPaths([path]).playwright, true, path)

    assert.equal(classifyCanaryPaths([path]).browser, true, path)
  }
})

test('product workflow consumer regressions select browser coverage', () => {
  for (const path of [
    'tests/product-workflows/workflows.spec.ts',
    'tests/fixtures/product-workflows/index.astro.template',
    'tests/fixtures/product-workflows/captions.vtt',
    'packages/lumen/scripts/prepare-product-workflow-consumer.mjs',
    'playwright.product-workflows.config.ts'
  ]) {
    assert.equal(classifyCiPaths([path]).playwright, true, path)

    assert.equal(classifyCanaryPaths([path]).browser, true, path)

    assert.equal(classifyCiPaths([path]).apple, false, path)

    assert.equal(classifyCiPaths([path]).android, false, path)
  }
})

test('rendered audit regressions select browser coverage without native jobs', () => {
  for (const path of ['tests/rendered-audit/audit.spec.ts', 'playwright.rendered-audit.config.ts']) {
    assert.equal(classifyCiPaths([path]).playwright, true, path)

    assert.equal(classifyCanaryPaths([path]).browser, true, path)

    assert.equal(classifyCiPaths([path]).apple, false, path)

    assert.equal(classifyCiPaths([path]).android, false, path)
  }
})

test('a web package change skips every native platform job', () => {
  const classification = classifyCiPaths(['packages/react/src/Button.tsx'])

  assert.equal(classification.compatibility, true)

  assert.equal(classification.playwright, true)

  assert.equal(classification['bundle-size'], true)

  assert.equal(classification['consumer-packages'], true)

  assert.equal(classification['framework-contracts'], true)

  assert.equal(classification.apple, false)

  assert.equal(classification.android, false)

  assert.equal(classification['react-native-captures'], false)

  assert.equal(classification['native-contracts'], false)
})

test('each playground selects only its owning expensive surface', () => {
  const apple = classifyCiPaths(['apps/playground-apple/Sources/App.swift'])
  const android = classifyCiPaths(['apps/playground-android/app/src/main/Main.kt'])
  const reactNative = classifyCiPaths(['apps/playground-react-native/App.tsx'])

  assert.equal(apple.apple, true)

  assert.equal(apple.android, false)

  assert.equal(android.android, true)

  assert.equal(android.apple, false)

  assert.equal(reactNative['react-native-captures'], true)

  assert.equal(reactNative.apple, false)

  assert.equal(reactNative.android, false)
})

test('the experimental HarmonyOS playground selects no default React Native, Apple or Android checks', () => {
  for (const path of [
    'apps/playground-harmony/index.ts',
    'apps/playground-harmony/metro.config.js',
    'apps/playground-harmony/package.json',
    'apps/playground-harmony/harmony/entry/src/main/ets/pages/Index.ets'
  ]) {
    const classification = classifyCiPaths([path])

    assert.equal(classification['react-native-captures'], false, path)

    assert.equal(classification['native-contracts'], false, path)

    assert.equal(classification.apple, false, path)

    assert.equal(classification.android, false, path)

    assert.deepEqual(
      classifyApplePaths([path]),
      {
        captures: false,
        'framework-visual': false,
        full: false,
        'react-native': false,
        reason: 'owned-inputs',
        swift: false,
        visual: false
      },
      path
    )
  }

  for (const path of [
    'packages/react-native/src/Button.tsx',
    'apps/playground-react-native/src/App.tsx',
    'pnpm-workspace.yaml',
    '.github/workflows/ci.yml'
  ]) {
    assert.equal(classifyCiPaths([path])['react-native-captures'], true, path)
  }
})

test('ArkUI package changes run native contracts and its experimental playground selects no default jobs', () => {
  for (const path of [
    'apps/playground-arkui/harmony/entry/src/main/ets/pages/Index.ets',
    'apps/playground-arkui/scripts/build-native.mjs',
    'apps/playground-arkui/scripts/prepare-native.test.mjs'
  ]) {
    const classification = classifyCiPaths([path])

    assert.equal(classification['native-contracts'], false, path)

    assert.equal(classification.apple, false, path)

    assert.equal(classification.android, false, path)
  }

  for (const path of [
    'packages/arkui/Index.ets',
    'packages/arkui/src/main/ets/components/LumenButton.ets',
    'packages/arkui/src/main/ets/tokens/Tokens.generated.ts',
    'packages/arkui/tests/styles.test.ts'
  ]) {
    const classification = classifyCiPaths([path])

    assert.equal(classification['native-contracts'], true, path)

    assert.equal(classification.apple, false, path)

    assert.equal(classification.android, false, path)

    assert.equal(classifyApplePaths([path]).full, false, path)
  }

  assert.equal(classifyCiPaths(['registry/native-components.json'])['native-contracts'], true)
})

test('Apple release automation selects its dedicated CI and canary coverage', () => {
  for (const path of [
    'scripts/check-playground-apple-release.mjs',
    'scripts/check-playground-apple-release.test.mjs',
    '.github/scripts/monitor-xcode-cloud.mjs',
    '.github/scripts/monitor-xcode-cloud.test.mjs',
    '.github/workflows/release-playground-apple.yml',
    '.github/workflows/monitor-playground-apple.yml',
    '.github/workflows/release-playground-macos.yml',
    '.github/workflows/monitor-playground-macos.yml'
  ]) {
    assert.equal(classifyCiPaths([path]).apple, true, path)

    assert.equal(classifyCanaryPaths([path]).swift, true, path)
  }
})

test('a version-only release lockfile does not fan out to platforms', () => {
  const classification = classifyCiPaths(['packages/react/package.json', 'pnpm-lock.yaml'], {
    releasePullRequest: true
  })

  assert.equal(classification.compatibility, true)

  assert.equal(classification.dependencies, false)

  assert.equal(classification.apple, false)

  assert.equal(classification.android, false)

  assert.equal(classification['react-native-captures'], false)
})

test('shared native foundations intentionally select every native adapter', () => {
  const classification = classifyCiPaths(['packages/tokens/src/index.ts'])

  assert.equal(classification.apple, true)

  assert.equal(classification.android, true)

  assert.equal(classification['react-native-captures'], true)

  assert.equal(classification['native-contracts'], true)
})

test('retired Lumen 2 and 3 contract paths no longer select contract gates', () => {
  for (const path of ['registry/lumen-2-contract.json', 'registry/lumen-3-contract.json']) {
    const ci = classifyCiPaths([path])
    const canary = classifyCanaryPaths([path])

    assert.equal(ci.apple, false, path)

    assert.equal(ci['native-contracts'], false, path)

    assert.equal(canary.native, false, path)

    assert.equal(canary.web, false, path)
  }
})

test('the Swift package mirror selects the native release gates', () => {
  for (const path of [
    '.github/scripts/stage-swift-package.sh',
    '.github/scripts/sync-swift-package.sh',
    '.github/workflows/sync-swift-package.yml',
    'scripts/stage-swift-package.mjs',
    'scripts/stage-swift-package.test.mjs'
  ]) {
    assert.equal(classifyCanaryPaths([path]).native, true, path)
  }
})

test('the Lumen 6 and 7 contracts select native and publication qualification gates', () => {
  for (const path of ['registry/lumen-6-contract.json', 'registry/lumen-7-contract.json']) {
    const ci = classifyCiPaths([path])
    const canary = classifyCanaryPaths([path])

    assert.equal(ci.apple, true, path)

    assert.equal(ci['native-contracts'], true, path)

    assert.equal(canary.native, true, path)

    assert.equal(canary.swift, true, path)
  }
})

test('canaries isolate web, Swift, and Compose package changes', () => {
  const react = classifyCanaryPaths(['packages/react/src/Button.tsx'])
  const swift = classifyCanaryPaths(['packages/swift/Sources/LumenUI/Button.swift'])
  const compose = classifyCanaryPaths(['packages/compose/src/commonMain/Button.kt'])

  assert.equal(react.web, true)

  assert.equal(react.swift, false)

  assert.equal(react.compose, false)

  assert.equal(react.browser, true)

  assert.equal(react['web-contracts'], true)

  assert.equal(react.native, false)

  assert.equal(swift.web, false)

  assert.equal(swift.swift, true)

  assert.equal(swift.compose, false)

  assert.equal(compose.web, false)

  assert.equal(compose.swift, false)

  assert.equal(compose.compose, true)
})

test('packed React Native canary helper changes select every required remote gate', () => {
  const classification = classifyCanaryPaths(['scripts/prepare-packed-react-native-canary.mjs'])

  assert.equal(classification.web, true)

  assert.equal(classification.native, true)

  assert.equal(classification['react-native'], true)
})

test('manual canary dispatch remains the explicit full matrix', () => {
  const classification = classifyCanaryPaths([], { manual: true })

  assert.equal(classification.web, true)

  assert.equal(classification.swift, true)

  assert.equal(classification.compose, true)

  assert.equal(classification.browser, true)

  assert.equal(classification.native, true)

  assert.equal(classification['react-native'], true)
})

test('consumer staging changes select the web evidence checks', () => {
  for (const path of ['scripts/stage-v7-consumers.mjs', 'scripts/stage-v7-consumers.test.mjs']) {
    const canary = classifyCanaryPaths([path])

    assert.equal(canary.web, true)
    assert.equal(canary['web-contracts'], true)
  }
})

test('publish dry runs target only changed packages unless shared tooling changed', () => {
  assert.deepEqual(classifyChangedNpmPackages(['packages/react/src/Button.tsx']), ['@santi020k/lumen-react'])

  assert.deepEqual(classifyChangedNpmPackages(['packages/dots/src/index.ts']), ['@santi020k/lumen-dots'])
  assert.deepEqual(classifyChangedNpmPackages(['apps/dots/src/pages/index.astro']), [])
  assert.deepEqual(
    classifyChangedNpmPackages(['packages/eslint-plugin-lumen/index.js', 'packages/lumen-biome/recommended.grit']),
    ['@santi020k/eslint-plugin-lumen', '@santi020k/lumen-biome']
  )
  assert.equal(classifyChangedNpmPackages(['package.json']).length, 13)

  for (const path of [
    'scripts/check-bundle-size.mjs',
    'scripts/check-bundle-size.test.mjs',
    'scripts/lib/bundle-size.mjs',
    'scripts/smoke-consumer-packages.mjs',
    'scripts/react-hook-form-consumer.mjs',
    'scripts/classify-workflow-paths.mjs'
  ]) {
    assert.equal(classifyChangedNpmPackages([path]).length, 13, path)
  }
})

test('packed consumer helpers select the same release and CI gates as their runner', () => {
  const runner = ['scripts/smoke-consumer-packages.mjs']
  assert.equal(classifyCiPaths(runner).playwright, true)
  for (const path of [
    'scripts/consumer-cli-workflows.mjs',
    'scripts/consumer-mcp-recipes.mjs',
    'scripts/consumer-focus-browser.mjs',
    'scripts/consumer-linters.mjs',
    'scripts/consumer-records-browser.mjs',
    'scripts/starter-consumer.mjs',
    'scripts/react-hook-form-consumer.mjs'
  ]) {
    assert.deepEqual(classifyCiPaths([path]), classifyCiPaths(runner), path)
    assert.deepEqual(classifyCanaryPaths([path]), classifyCanaryPaths(runner), path)
    assert.deepEqual(classifyChangedNpmPackages([path]), classifyChangedNpmPackages(runner), path)
  }
})

test('MCP changes skip unrelated bundle, browser, and packed UI consumer gates', () => {
  const ci = classifyCiPaths(['packages/mcp/src/index.ts'])
  const canary = classifyCanaryPaths(['packages/mcp/src/index.ts'])

  assert.equal(ci.compatibility, true)

  assert.equal(ci['bundle-size'], false)

  assert.equal(ci['consumer-packages'], false)

  assert.equal(ci['framework-contracts'], false)

  assert.equal(canary.web, true)

  assert.equal(canary.browser, false)

  assert.equal(canary['consumer-packages'], false)

  assert.equal(canary['web-contracts'], false)
})

test('portable skill and plugin changes select MCP validation', () => {
  for (const path of [
    'skills/lumen-review/SKILL.md',
    'plugins/lumen-ui/plugin.json',
    'plugins/claude-directory/lumen-ui.md',
    '.github/workflows/sync-claude-plugin.yml',
    '.github/scripts/stage-claude-plugin.sh',
    '.github/scripts/sync-claude-plugin.sh',
    'scripts/check-claude-plugin-release.mjs',
    'scripts/stage-claude-plugin.mjs',
    'scripts/package-plugin.mjs',
    'scripts/package-plugin-release.mjs',
    'scripts/package-plugin.test.mjs',
    'scripts/package-plugin-release.test.mjs',
    'scripts/sync-plugin-mcp-version.mjs',
    'scripts/sync-plugin-mcp-version.test.mjs',
    'scripts/evaluate-ai-agents.mjs',
    'scripts/evaluate-ai-agents.test.mjs',
    'scripts/lib/plugin-archive.mjs',
    'scripts/lib/plugin-contract.mjs',
    'scripts/schemas/agent-plugin.schema.json',
    'registry/lumen-6-contract.json',
    'docs/ai-usage.md'
  ]) {
    assert.equal(classifyCiPaths([path]).mcp, true, path)
  }
})

test('lumen-dioxus reference sources select the MCP snapshot checks', () => {
  for (const path of [
    'packages/dioxus/docs/components/foundation.md',
    'packages/dioxus/README.md',
    'packages/dioxus/Cargo.toml',
    'scripts/lib/dioxus-catalog.mjs',
    'scripts/sync-dioxus-version.mjs',
    'packages/dioxus/src/theme.rs',
    'packages/dioxus/assets/lumen.css',
    'icons/lumen.icons.json',
    'fonts/lumen.fonts.json',
    'packages/icons-brand/package.json',
    'packages/react-native/src/primitives.tsx',
    'registry/native-components.json',
    'registry/release-manifest.json',
    'apps/docs/src/data/site-themes.ts'
  ]) {
    assert.equal(classifyCiPaths([path]).mcp, true, path)
  }

  assert.equal(classifyCiPaths(['packages/dioxus/tests/doc_examples.rs']).mcp, false)
})

test('lumen-gpui-theme reference sources select the MCP snapshot checks', () => {
  for (const path of [
    'packages/gpui-theme/Cargo.toml',
    'packages/gpui-theme/README.md',
    'packages/gpui-theme/themes/lumen-studio.json',
    'packages/gpui-theme/src/palette.rs',
    'scripts/sync-gpui-version.mjs'
  ]) {
    assert.equal(classifyCiPaths([path]).mcp, true, path)
  }

  assert.equal(classifyCiPaths(['packages/gpui-theme/tests/themes.rs']).mcp, false)

  // The generated installation guide reads the public crate entry and README.
  assert.equal(classifyCiPaths(['packages/gpui/src/lib.rs']).mcp, true)
  assert.equal(classifyCiPaths(['packages/gpui/src/form/state.rs']).mcp, false)
})

test('crate publication workflows select the web release canary without native jobs', () => {
  for (const path of [
    '.github/workflows/publish-dioxus.yml',
    '.github/workflows/publish-gpui-ce.yml',
    '.github/workflows/publish-gpui-fonts.yml',
    '.github/workflows/publish-gpui-theme.yml',
    '.github/workflows/publish-gpui.yml'
  ]) {
    const canary = classifyCanaryPaths([path])

    assert.equal(canary.web, true, path)

    assert.equal(canary.native, false, path)

    assert.equal(canary.swift, false, path)

    assert.equal(canary.compose, false, path)
  }
})

test('hosted MCP deployment changes select protocol validation without native platform jobs', () => {
  for (const path of [
    '.github/workflows/deploy-mcp.yml',
    'scripts/check-hosted-mcp.mjs',
    'scripts/check-hosted-mcp.test.mjs'
  ]) {
    const classification = classifyCiPaths([path])

    assert.equal(classification.mcp, true, path)

    assert.equal(classification.apple, false, path)

    assert.equal(classification.android, false, path)
  }
})

test('browser setup action changes select browser CI and canaries', () => {
  const paths = ['.github/actions/setup-playwright/action.yml']

  assert.equal(classifyCiPaths(paths).playwright, true)

  assert.equal(classifyCanaryPaths(paths).browser, true)

  assert.equal(classifyCanaryPaths(paths).web, true)

  assert.equal(classifyCanaryPaths(paths).compose, false)
})

test('canary scheduling changes exercise browser shards', () => {
  assert.equal(classifyCanaryPaths(['.github/workflows/release-canary.yml']).browser, true)
})

test('bundle policy helpers and regression tests select builds and size checks', () => {
  for (const path of ['scripts/lib/bundle-size.mjs', 'scripts/check-bundle-size.test.mjs']) {
    const classification = classifyCiPaths([path])

    assert.equal(classification['bundle-size'], true, path)

    assert.equal(classification.compatibility, true, path)
  }
})

test('v5 delivery and portable fixtures select browser coverage', () => {
  for (const path of [
    'tests/fixtures/portable-editorial/react-app.tsx.template',
    'tests/fixtures/delivery/dialog.astro.template',
    'scripts/measure-route-delivery.mjs',
    'scripts/check-route-runtime.mjs',
    'scripts/check-component-css-rendering.mjs'
  ]) {
    assert.equal(classifyCiPaths([path]).playwright, true, path)

    assert.equal(classifyCanaryPaths([path]).browser, true, path)
  }
})

test('the Lumen 6 and 7 contracts select contract and MCP checks', () => {
  for (const path of ['registry/lumen-6-contract.json', 'registry/lumen-7-contract.json']) {
    assert.equal(classifyCiPaths([path]).mcp, true, path)

    assert.equal(classifyCanaryPaths([path]).web, true, path)
  }
})

test('canaries defer shared gates to CI only for pull requests CI validates', () => {
  assert.equal(isCiPullRequest({ baseRef: 'main', eventName: 'pull_request' }), true)

  assert.equal(isCiPullRequest({ baseRef: 'release/v5.4.0', eventName: 'pull_request' }), false)

  assert.equal(isCiPullRequest({ baseRef: 'main', eventName: 'workflow_dispatch' }), false)

  assert.equal(isCiPullRequest({}), false)

  const paths = ['packages/react/src/Button.tsx', 'packages/compose/src/commonMain/Button.kt']

  for (const classification of [
    classifyCanaryPaths(paths),
    classifyCanaryPaths([], { manual: true }),
    classifyCanaryPaths(paths, { ciPullRequest: true, manual: true })
  ]) {
    assert.equal(classification['ci-accessibility'], false)

    assert.equal(classification['ci-browser'], false)

    assert.equal(classification['ci-compose'], false)

    assert.equal(classification['ci-preflight'], false)
  }

  const shared = classifyCanaryPaths(paths, { ciPullRequest: true })

  assert.equal(shared['ci-browser'], true)

  assert.equal(shared['ci-compose'], true)

  assert.equal(shared['ci-preflight'], true)

  // The canary keeps a gate whenever CI's own path scope would not schedule it.
  for (const path of [
    '.github/workflows/release-canary.yml',
    'packages/tokens/src/index.ts',
    'packages/compose/src/commonMain/Button.kt'
  ]) {
    const canary = classifyCanaryPaths([path], { ciPullRequest: true })
    const ci = classifyCiPaths([path])

    assert.equal(canary['ci-browser'], ci.playwright, path)

    assert.equal(canary['ci-compose'], ci.android, path)
  }

  assert.equal(classifyCanaryPaths(['packages/tokens/src/index.ts'], { ciPullRequest: true })['ci-browser'], false)

  assert.equal(classifyCanaryPaths(['packages/tokens/src/index.ts'], { ciPullRequest: true }).browser, true)
})

test('canaries skip the accessibility suite only when CI runs it for the same pull request', () => {
  const repository = 'santi020k/lumen'
  const pullRequest = {
    baseRef: 'main',
    eventName: 'pull_request',
    headRef: 'fix/button',
    headRepository: repository,
    repository
  }

  assert.equal(ciRunsAccessibility(pullRequest), true)

  // CI treats a fork's release branch as an ordinary pull request.
  assert.equal(
    ciRunsAccessibility({ ...pullRequest, headRef: 'release/v7.1.0', headRepository: 'contributor/lumen' }),
    true
  )

  for (const context of [
    { ...pullRequest, headRef: 'release/v7.1.0' },
    { ...pullRequest, headRef: 'release/next' },
    { ...pullRequest, baseRef: 'release/v7.1.0' },
    { ...pullRequest, eventName: 'workflow_dispatch' },
    { ...pullRequest, headRef: undefined },
    { ...pullRequest, headRepository: '' },
    { ...pullRequest, repository: undefined },
    {}
  ]) {
    assert.equal(ciRunsAccessibility(context), false, JSON.stringify(context))
  }

  for (const path of ['packages/react/src/Button.tsx', 'packages/tokens/src/index.ts', 'pnpm-lock.yaml']) {
    const canary = classifyCanaryPaths([path], { ciAccessibility: true, ciPullRequest: true })

    assert.equal(canary['ci-accessibility'], classifyCiPaths([path]).playwright, path)
  }

  assert.equal(
    classifyCanaryPaths(['packages/react/src/Button.tsx'], { ciPullRequest: true })['ci-accessibility'],
    false
  )
})

test('development scopes can cover all surfaces without authorizing release qualification', () => {
  const paths = ['packages/core/src/index.ts']
  assert.equal(classifyApplePaths(paths).full, false)
  assert.equal(classifyApplePaths(paths, { full: true }).full, true)
  assert.equal(classifyApplePaths(['unknown.cfg']).full, true)
})

test('Apple development feedback isolates test targets and only known reference images', async () => {
  const { testScope, referenceSlugs } = await import('./apple-feedback.mjs')
  const watch = 'apps/playground-apple/WatchUITests/Home.swift'
  const phone = 'apps/playground-apple/UITests/Home.swift'
  const swift = 'packages/swift/Tests/LumenUITests/Theme.swift'
  assert.deepEqual(testScope([watch]), { swift: true, captures: false, 'swift-tests': '["watch"]' })
  assert.deepEqual(testScope([phone]), { swift: false, captures: true, 'swift-tests': '[]' })
  assert.deepEqual(testScope([swift, phone]), { swift: true, captures: true, 'swift-tests': '["swift-package"]' })
  assert.deepEqual(testScope([watch, 'Package.swift']), {})
  const image = 'apps/docs/public/native-components/apple/icon-button.webp'
  const manifest = 'apps/docs/src/data/native-component-captures.json'
  const catalog = 'Icon button\nTour\n'
  const before = { captures: [{ platform: 'apple', slug: 'icon-button', width: 100 }] }
  const after = { captures: [{ platform: 'apple', slug: 'icon-button', width: 110 }] }
  assert.equal(referenceSlugs([image], catalog), 'icon-button')
  assert.equal(referenceSlugs([image, manifest], catalog, before, after), 'icon-button')
  assert.equal(referenceSlugs([image, manifest], catalog, before, { ...after, schemaVersion: 9 }), '')
  assert.equal(referenceSlugs([image, 'Package.swift'], catalog), '')
  assert.equal(referenceSlugs([image.replace('icon-button', 'unknown')], catalog), '')
})

test('isolated Swift implementations select their documented consumers and shared edits expand coverage', async () => {
  const { implementationSlugs } = await import('./apple-feedback.mjs')
  const source = 'packages/swift/Sources/LumenUI/'
  const carousel = `${source}CarouselComponents.swift`
  assert.equal(implementationSlugs([carousel]), 'carousel')
  assert.equal(implementationSlugs([carousel, `${source}BreadcrumbComponents.swift`]), 'breadcrumb,carousel')
  for (const shared of ['tokens/lumen.tokens.json', `${source}CarouselModels.swift`, 'Package.swift']) {
    assert.equal(implementationSlugs([carousel, shared]), '')
  }
  assert.equal(classifyApplePaths(['apps/docs/scripts/capture-stable-frame.mjs']).captures, true)
})

test('mobile scopes narrow only changes owned by one site', () => {
  const docs = 'apps/docs/src/pages/guides/example.astro'
  const dots = 'apps/dots/src/pages/showcase.astro'
  assert.deepEqual(classifyPerformancePaths([docs, 'examples/astro-starter/src/app.ts']), { docs: true, dots: false })
  assert.deepEqual(classifyPerformancePaths([dots]), { docs: false, dots: true })
  for (const paths of [
    [],
    [docs, dots],
    ['apps/docs/src/pages/dots/embed.astro'],
    ['apps/dots/src/components/StudioRedirect.astro'],
    ['apps/dots/src/lib/studio-links.ts'],
    ['packages/core/src/index.ts'],
    ['unknown']
  ])
    assert.deepEqual(classifyPerformancePaths(paths), { docs: true, dots: true })
})

test('phone playground changes keep the package build without activating VoiceOver on watchOS', async () => {
  const { appleFeedback } = await import('./apple-feedback.mjs')
  const phone = 'apps/playground-apple/Sources/LumenApplePlayground/Home.swift'
  assert.deepEqual(appleFeedback([phone]), { 'swift-tests': '["swift-package"]' })
  for (const shared of [
    'Package.swift',
    'packages/swift/Sources/LumenUI/Button.swift',
    'apps/playground-apple/Sources/LumenWatchPlayground/App.swift'
  ])
    assert.deepEqual(appleFeedback([phone, shared]), {})
})

test('watch and phone app sources are independent while shared Swift changes keep both consumers', async () => {
  const { appleFeedback } = await import('./apple-feedback.mjs')
  const phone = 'apps/playground-apple/Sources/LumenApplePlayground/CarouselParityExample.swift'
  const watch = 'apps/playground-apple/Sources/LumenWatchPlayground/Home.swift'
  assert.deepEqual(appleFeedback([phone]), { 'swift-tests': '["swift-package"]', components: 'carousel' })
  assert.deepEqual(appleFeedback([watch]), { 'swift-tests': '["watch"]', captures: false })
  assert.deepEqual(appleFeedback([phone, watch]), {})
  assert.deepEqual(appleFeedback([phone, 'packages/swift/Sources/LumenUI/Theme.swift']), {})
})

test('development PRs reserve framework screenshots for the Next host and its inputs', () => {
  for (const path of [
    'apps/dots/src/pages/index.astro',
    'apps/motion/src/demo.ts',
    'tests/a11y/button.spec.ts',
    'tests/motion/picker.spec.ts',
    'apps/figma-plugin/src/convert.ts',
    'examples/astro-starter/src/pages/index.astro'
  ]) {
    const scope = classifyApplePaths([path])
    assert.equal(scope['framework-visual'], false, path)
    assert.equal(scope.visual, true, path)
    assert.equal(classifyApplePaths([path], { full: true })['framework-visual'], true, path)
  }
  for (const path of [
    'apps/next-smoke/app/layout.tsx',
    'packages/react/src/Button.tsx',
    'packages/elements/src/index.ts',
    'packages/lumen/styles.css',
    'tests/frameworks/framework-visual-hosts.spec.ts',
    'tests/visual/baselines.json',
    'playwright.shared.config.ts',
    'playwright.frameworks.config.ts'
  ]) {
    assert.equal(classifyApplePaths([path])['framework-visual'], true, path)
  }
})
