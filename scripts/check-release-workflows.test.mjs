import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import test from 'node:test'

import { classifyCanaryPaths } from './classify-workflow-paths.mjs'
import { swiftApiBaselines } from './swift-api-products.mjs'

// cspell:words bootstatus mktemp simctl xlarge keyevent keyguard stayon shasum

const repositoryRoot = resolve(import.meta.dirname, '..')
const workflowDirectory = resolve(repositoryRoot, '.github', 'workflows')

const readWorkflow = name => readFile(resolve(workflowDirectory, name), 'utf8')

const allWorkflowSources = await Promise.all(
  (await readdir(workflowDirectory)).filter(name => name.endsWith('.yml') || name.endsWith('.yaml')).map(readWorkflow)
)

const [
  canaryWorkflow,
  ciWorkflow,
  composeWorkflow,
  npmWorkflow,
  playgroundAndroidWorkflow,
  playgroundAppleWorkflow,
  playgroundMacWorkflow,
  publishedNativeWorkflow
] = await Promise.all([
  readWorkflow('release-canary.yml'),
  readWorkflow('ci.yml'),
  readWorkflow('publish-compose.yml'),
  readWorkflow('release.yml'),
  readWorkflow('release-playground-android.yml'),
  readWorkflow('release-playground-apple.yml'),
  readWorkflow('release-playground-macos.yml'),
  readWorkflow('verify-native-release.yml')
])

const [nativeSmokeSource, npmProvenanceSource, xcodeCloudChecks, xcodeCloudMonitor] = await Promise.all([
  readFile(resolve(repositoryRoot, 'scripts', 'smoke-react-native-native-package.mjs'), 'utf8'),
  readFile(resolve(repositoryRoot, 'scripts', 'check-npm-release-provenance.mjs'), 'utf8'),
  readFile(resolve(repositoryRoot, 'apps', 'playground-apple', 'ci_scripts', 'run-native-checks.sh'), 'utf8'),
  readFile(resolve(repositoryRoot, '.github', 'scripts', 'monitor-xcode-cloud.mjs'), 'utf8')
])

const versionPackagesSource = await readFile(resolve(repositoryRoot, 'scripts', 'version-packages.mjs'), 'utf8')

const environmentExample = await readFile(resolve(repositoryRoot, '.env.example'), 'utf8')

const turboConfiguration = JSON.parse(await readFile(resolve(repositoryRoot, 'turbo.json'), 'utf8'))

const composeBuildSource = await readFile(resolve(repositoryRoot, 'packages', 'compose', 'build.gradle.kts'), 'utf8')

const frameworkPlaywrightConfigs = await Promise.all(
  ['playwright.conformance.config.ts', 'playwright.frameworks.config.ts'].map(name =>
    readFile(resolve(repositoryRoot, name), 'utf8')
  )
)

const docsPlaywrightConfigs = await Promise.all(
  ['playwright.a11y.config.ts', 'playwright.config.ts', 'playwright.interactions.config.ts'].map(name =>
    readFile(resolve(repositoryRoot, name), 'utf8')
  )
)

const assertSelectsCanary = (input, canary) => {
  assert.equal(classifyCanaryPaths([input])[canary], true, `${input} must select the ${canary} canary`)
}

const releaseInputs = [
  '.github/workflows/publish-compose.yml',
  '.github/workflows/publish-dioxus.yml',
  '.github/workflows/publish-gpui-ce.yml',
  '.github/workflows/publish-gpui-fonts.yml',
  '.github/workflows/publish-gpui-theme.yml',
  '.github/workflows/publish-gpui.yml',
  '.github/workflows/release.yml',
  '.github/workflows/verify-native-release.yml',
  'registry/compose-api-classification.json',
  'registry/lumen-6-contract.json',
  'registry/lumen-7-contract.json',
  'registry/native-api-baseline.json',
  ...Object.values(swiftApiBaselines),
  'registry/wear-api-classification.json',
  'registry/web-api-baseline.json',
  'registry/web-consumer-evidence.json',
  'scripts/check-web-api-baseline.mjs',
  'scripts/check-web-api-baseline.test.mjs',
  'scripts/check-web-consumer-evidence.mjs',
  'scripts/check-web-consumer-evidence.test.mjs',
  'scripts/stage-v7-consumers.mjs',
  'scripts/stage-v7-consumers.test.mjs',
  'scripts/check-approved-release-revision.mjs',
  'scripts/check-approved-release-revision.test.mjs',
  'scripts/check-coordinated-release-revision.mjs',
  'scripts/check-coordinated-release-revision.test.mjs',
  'scripts/generate-release-manifest.test.mjs',
  'scripts/contract-approval.mjs',
  'scripts/check-release-contract.mjs',
  'scripts/check-release-contract.test.mjs',
  'scripts/check-maven-release-artifacts.mjs',
  'scripts/check-maven-release-artifacts.test.mjs',
  'scripts/check-maven-pom-metadata.mjs',
  'scripts/check-maven-pom-metadata.test.mjs',
  'scripts/maven-pom-metadata.mjs',
  'scripts/check-npm-release-provenance.mjs',
  'scripts/check-npm-release-provenance.test.mjs',
  'scripts/check-published-package-family.mjs',
  'scripts/check-published-package-family.test.mjs',
  'scripts/check-package-majors.mjs',
  'scripts/check-package-majors.test.mjs',
  'scripts/check-release-workflows.test.mjs'
]

const swiftApiInputs = [
  ...Object.values(swiftApiBaselines),
  'scripts/check-swift-api-baseline.mjs',
  'scripts/smoke-swift-package-candidate.mjs',
  'scripts/swift-destination-builds.mjs',
  'scripts/swift-api-products.mjs',
  'scripts/swift-api-products.test.mjs'
]

const assertOrderedCommands = (workflow, workflowName, commands) => {
  let previousIndex = -1

  for (const command of commands) {
    const index = workflow.indexOf(command, previousIndex + 1)

    assert.ok(index >= 0, `${workflowName} must run ${command}`)

    assert.ok(index > previousIndex, `${workflowName} must run ${command} in release-gate order`)

    previousIndex = index
  }
}

test('release inputs trigger the workflow and select the web canary', () => {
  for (const input of releaseInputs) {
    assert.ok(canaryWorkflow.includes(`      - "${input}"`), `${input} must trigger the workflow`)

    assertSelectsCanary(input, 'web')
  }
})

test('Astro starter source and regression tests trigger browser canaries', () => {
  for (const [pattern, input] of [
    ['examples/astro-starter/**', 'examples/astro-starter/src/pages/index.astro'],
    ['tests/a11y/astro-starter.spec.ts', 'tests/a11y/astro-starter.spec.ts']
  ]) {
    assert.ok(canaryWorkflow.includes(`      - "${pattern}"`), `${input} must trigger the workflow`)

    assertSelectsCanary(input, 'browser')
  }
})

test('the web canary executes every release gate', () => {
  assertOrderedCommands(canaryWorkflow, 'release canary', [
    'pnpm run check:release-manifest',
    'node --test scripts/generate-release-manifest.test.mjs',
    'pnpm run check:web-api-baseline',
    'pnpm run test:web-api-baseline',
    'pnpm run check:web-consumer-evidence',
    'pnpm run test:web-consumer-evidence',
    'pnpm run test:swift-source-compatibility',
    'pnpm run check:release-contract',
    'pnpm run test:release-contract',
    'pnpm run test:approved-release-revision',
    'pnpm run test:coordinated-release-revision',
    'pnpm run test:maven-release-artifacts',
    'pnpm run test:npm-release-provenance',
    'pnpm run test:published-package-family',
    'pnpm run test:release-workflows',
    'uses: ./.github/actions/setup-playwright',
    'pnpm run test:a11y',
    'LUMEN_FRAMEWORK_CONFORMANCE_PROJECTS: chromium',
    'pnpm run test:framework-conformance'
  ])
})

test('Apple checks select the newest stable Xcode while signed delivery keeps its verified pin', async () => {
  const pinned = /DEVELOPER_DIR: \/Applications\/Xcode_\d/u
  const selection = 'node scripts/apple-toolchain.mjs github-env >> "$GITHUB_ENV"'

  for (const name of [
    'apple-native.yml',
    'ci-caches.yml',
    'dioxus.yml',
    'figma-plugin.yml',
    'gpui-theme.yml',
    'publish-gpui.yml',
    'publish-gpui-ce.yml',
    'verify-native-release.yml'
  ]) {
    const workflow = await readWorkflow(name)

    assert.doesNotMatch(workflow, pinned, name)

    assert.doesNotMatch(workflow, /SimRuntime\.(?:iOS|watchOS)-\d/u, name)

    for (const job of workflow.split('\njobs:\n')[1].split(/\n(?= {2}[a-z][a-z0-9-]*:\n)/u)) {
      if (!job.includes('xcode-27')) continue

      assert.ok(job.includes(selection), `${name}: ${job.split('\n')[0]}`)

      // The selection precedes every build, test and cache step that depends on Xcode.
      const selected = job.indexOf(selection)

      for (const step of [
        'xcodebuild',
        'swift build',
        'cargo ',
        'actions/cache',
        'run-native-checks.sh',
        'verify:native'
      ]) {
        const index = job.indexOf(step)

        if (index !== -1) assert.ok(selected < index, `${name}: ${step}`)
      }
    }
  }

  const appleWorkflow = await readWorkflow('apple-native.yml')

  assert.doesNotMatch(appleWorkflow, /-27\.2-/u, 'Swift cache keys name the selected Xcode build')

  assert.equal(appleWorkflow.split('apps/playground-apple/scripts/check-app-store-toolchain.sh').length - 1, 4)

  // Signed App Store delivery keeps its verified pin. Published consumers still require the guard.
  const delivery = await readWorkflow('apple-store-release.yml')

  assert.match(delivery, pinned)

  assert.match(delivery, /apps\/playground-apple\/scripts\/check-app-store-toolchain\.sh/u)

  assert.doesNotMatch(delivery, /apple-toolchain\.mjs/u)

  assert.ok(
    (await readWorkflow('verify-native-release.yml')).includes(
      'apps/playground-apple/scripts/check-app-store-toolchain.sh'
    )
  )
})

test('the React Native package smoke builds its package outside the release scope', () => {
  assertOrderedCommands(canaryWorkflow, 'React Native package canary', [
    'pnpm --filter @santi020k/lumen-react-native... run build',
    'pnpm run check:react-native-package'
  ])
})

test('public Apple checks use free standard GitHub runners and preserve every gate', async () => {
  const appleWorkflow = await readWorkflow('apple-native.yml')

  assert.match(appleWorkflow, /runs-on: xcode-27/u)

  assert.match(appleWorkflow, /needs\.classify\.outputs\[matrix\.check\] == 'true' && 'xcode-27' \|\| 'ubuntu-latest'/u)

  assert.match(appleWorkflow, /github.event.repository.private == false/u)

  assert.match(appleWorkflow, /check: \[react-native, visual, framework-visual\]/u)

  const swiftJobs = appleWorkflow.split('\n  swift-checks:\n')[1].split('\n  swift:\n')[0]

  assertOrderedCommands(swiftJobs, 'Swift package and watch jobs', [
    "if: github.event.repository.private == false && needs.classify.outputs.swift == 'true'",
    'runs-on: xcode-27',
    `timeout-minutes: \${{ matrix.check == 'swift-package' && 90 || 60 }}`,
    'fail-fast: false',
    `check: \${{ fromJSON(needs.classify.outputs.swift-lanes || '["swift-package","watch"]') }}`,
    'node scripts/apple-toolchain.mjs github-env >> "$GITHUB_ENV"',
    'apps/playground-apple/scripts/check-app-store-toolchain.sh',
    'xcodebuild -downloadPlatform watchOS',
    "if: matrix.check == 'watch'",
    'runtime="$(node scripts/apple-toolchain.mjs runtime watchOS)"',
    'LUMEN_WATCH_SIMULATOR_UDID=$device_id',
    `run: apps/playground-apple/ci_scripts/run-native-checks.sh "\${{ matrix.check }}"`,
    'apps/playground-apple/.build/watch-tests/Logs/Test'
  ])

  assert.doesNotMatch(swiftJobs, /continue-on-error|exclude:/u)

  assertOrderedCommands(xcodeCloudChecks, 'combined Swift checks for local and Xcode Cloud callers', [
    'for check in swift react-native captures visual framework-visual',
    'swift)',
    'LUMEN_NATIVE_SETUP_READY=1 "$0" swift-package',
    'LUMEN_NATIVE_SETUP_READY=1 "$0" watch',
    'swift-package)',
    'pnpm run check:swift-package-candidate --check-api-baseline',
    'watch)',
    'apps/playground-apple/scripts/test-watch-playground.sh'
  ])

  assert.match(
    appleWorkflow,
    /name: Apple captures[\s\S]*needs: \[classify, capture-build, capture-shards\][\s\S]*if: always\(\)/u
  )

  assert.match(appleWorkflow, /shard: .*needs\.classify\.outputs\.components && '\[0,1\]' \|\| '\[0,1,2,3\]'/u)

  assert.match(appleWorkflow, /capture-shards:[\s\S]*needs: \[classify, capture-build\]/u)

  assert.match(appleWorkflow, /CODE_SIGNING_ALLOWED=NO build-for-testing/u)

  assert.match(appleWorkflow, /name: apple-capture-products-\$\{\{ github\.run_attempt \}\}/u)

  assert.match(appleWorkflow, /apple-capture-products\.mjs verify/u)

  const captureShards = appleWorkflow.slice(
    appleWorkflow.indexOf('\n  capture-shards:'),
    appleWorkflow.indexOf('\n  captures:')
  )

  assertOrderedCommands(captureShards, 'per-group native comparison and evidence', [
    `PRODUCTS_DIGEST: \${{ needs.capture-build.outputs.products-digest }}`,
    'santi020k/quality/actions/setup-pnpm@',
    `name: \${{ needs.capture-build.outputs.products-artifact }}`,
    'test "$(shasum -a 256 "$archive" | cut -d \' \' -f 1)" = "$PRODUCTS_DIGEST"',
    'tar -xzf "$archive"',
    'navigation-only=true',
    'apple-capture-shard.mjs "$CAPTURE_SHARD" "$count"',
    "if: steps.capture.outputs.navigation-only != 'true'",
    'source scripts/native-capture-retry.sh',
    'retry_native_capture apple "$root" light 0.12 "$slugs"',
    'retry_native_capture apple "$root" dark 0.12 "$slugs"',
    'if: matrix.shard == 0 || matrix.shard == 1',
    'apple-capture-evidence.mjs record',
    'if: success()',
    `name: apple-capture-evidence-a\${{ github.run_attempt }}-s\${{ matrix.shard }}`,
    'id: pin',
    `ARTIFACT_ID: \${{ steps.upload-evidence.outputs.artifact-id }}`,
    `echo "evidence-\${CAPTURE_SHARD}=\${GITHUB_RUN_ATTEMPT}:\${ARTIFACT_ID}" >> "$GITHUB_OUTPUT"`,
    'if: failure()',
    `name: apple-capture-failure-a\${{ github.run_attempt }}-s\${{ matrix.shard }}`,
    'retention-days: 3'
  ])

  assert.doesNotMatch(captureShards, /apps\/playground-apple\/Screenshots\/\*\.png|apple-captures-/u)

  // Each group publishes its own pin, so a partial rerun replaces only the rerun groups.
  for (const shard of [0, 1, 2, 3])
    assert.ok(
      captureShards.includes(`evidence-${shard}: \${{ steps.pin.outputs.evidence-${shard} }}`),
      `capture group ${shard} must publish its evidence pin`
    )

  const capturesGate = appleWorkflow.slice(
    appleWorkflow.indexOf('\n  captures:'),
    appleWorkflow.indexOf('\n  qualification:')
  )

  assertOrderedCommands(capturesGate, 'native capture evidence gate', [
    'name: Apple captures',
    `CAPTURE_PINS: \${{ toJSON(needs.capture-shards.outputs) }}`,
    'test "$BUILD_RESULT" = success',
    'test "$CAPTURE_RESULT" = success',
    'apps/docs/src/data/native-component-captures.json',
    'apple-capture-evidence.mjs pins >> "$GITHUB_OUTPUT"',
    `artifact-ids: \${{ steps.evidence.outputs.ids }}`,
    `PRODUCTS_DIGEST: \${{ needs.capture-build.outputs.products-digest }}`,
    'apple-capture-evidence.mjs verify'
  ])

  // Reports come only from pinned artifact IDs, never from a name pattern or another run.
  assert.doesNotMatch(
    capturesGate,
    /setup-pnpm|sync-native-component-captures|apple-captures-|pattern: apple-capture-evidence|run-id:|github-token:/u
  )

  assertOrderedCommands(appleWorkflow, 'Components navigation on both device sizes', [
    'if: matrix.shard == 0 || matrix.shard == 1',
    'set -o pipefail',
    'device_id="$LUMEN_SIMULATOR_UDID"',
    'SimDeviceType.iPad-Air-11-inch-M4',
    'xcrun simctl boot "$device_id"',
    'xcrun simctl bootstatus "$device_id" -b',
    '-only-testing:LumenApplePlaygroundUITests/AdvancedInputTests/testOpenComponentsFromHome',
    'test-without-building 2>&1 | tee "$test_log"',
    'open_components || status=$?',
    'grep -Fq "Timed out while launching application via Xcode." "$test_log"',
    `! grep -Fq "Test Case '" "$test_log" && grep -Fq "before establishing connection" "$test_log"`,
    'exit "$status"'
  ])

  assert.match(appleWorkflow, /test "\$CAPTURE_RESULT" = success/u)

  assert.match(appleWorkflow, /set -o pipefail[\s\S]+retry_native_capture apple/u)

  assert.match(appleWorkflow.slice(0, appleWorkflow.indexOf('\n  checks:')), /fetch-depth: 0/u)

  assert.doesNotMatch(
    appleWorkflow.slice(appleWorkflow.indexOf('\n  checks:')),
    /fetch-depth: 0|LUMEN_CAPTURE_SETTLE_SECONDS/u
  )

  assert.match(appleWorkflow, /cancel-in-progress: true/u)

  assert.match(appleWorkflow, /fail-fast: false/u)

  assert.doesNotMatch(appleWorkflow, /id-token: write|secrets-action/u)

  for (const workflow of allWorkflowSources) assert.doesNotMatch(workflow, /runs-on: macos-.*(?:large|xlarge)/u)

  assert.match(playgroundAppleWorkflow, /public-release:[\s\S]*private == false[\s\S]*apple-store-release.yml/u)

  assert.match(playgroundMacWorkflow, /public-release:[\s\S]*private == false[\s\S]*apple-store-release.yml/u)

  assertOrderedCommands(xcodeCloudChecks, 'equivalent Apple checks', [
    'git fetch --no-tags --depth=1 origin',
    'pnpm run check:swift-assets',
    'pnpm run check:swift-version',
    'pnpm run test:swift-version',
    'swift test',
    'pnpm run check:swift-source-compatibility',
    'swift build --package-path apps/playground-apple',
    'pnpm run check:swift-package-candidate --check-api-baseline',
    'pnpm run check:react-native-native-package:ios',
    'bash scripts/verify-phone-captures.sh apple'
  ])

  assert.match(xcodeCloudChecks, /pnpm run "test:\$mode"/u)
})

test('Apple delivery callers allow canonical workflow checks before credentials', async () => {
  const delivery = await readWorkflow('apple-store-release.yml')

  for (const caller of [playgroundAppleWorkflow, playgroundMacWorkflow])
    assert.match(caller.slice(caller.indexOf('  public-release:')), /permissions:[\s\S]*actions: read/u)

  assert.match(delivery, /permissions:[\s\S]*actions: read/u)

  assert.ok(delivery.includes('node scripts/check-approved-release-revision.mjs --require-current-approval'))

  assertOrderedCommands(delivery, 'canonical workflow identity', [
    'actions/workflows/ci.yml',
    'actions/workflows/apple-native.yml',
    'node .github/scripts/check-apple-release-checks.mjs',
    'name: Inject Apple signing and delivery credentials'
  ])

  assert.ok(
    delivery.includes('"$source_sha" "$RUNNER_TEMP/apple-ci-workflow.json" "$RUNNER_TEMP/apple-native-workflow.json"')
  )
})

test('private Xcode Cloud launchers verify the approved release source before pushing a tag', () => {
  for (const [name, workflow] of [
    ['iOS Xcode Cloud launch', playgroundAppleWorkflow],
    ['macOS Xcode Cloud launch', playgroundMacWorkflow]
  ]) {
    const launch = workflow.slice(workflow.indexOf('  launch:'), workflow.indexOf('  monitor:'))

    assert.match(launch, /if: github\.event\.repository\.private == true/u)

    assertOrderedCommands(launch, name, [
      'fetch-depth: 0',
      'node-version: 22.x',
      'node scripts/check-approved-release-revision.mjs --require-current-approval',
      'node scripts/check-playground-apple-release.mjs',
      'git push origin "refs/tags/$RELEASE_TAG"'
    ])

    assert.ok(launch.includes('^[0-9]+\\.[0-9]+\\.[0-9]+$'), `${name} must require a three-part version`)
  }
})

test('iOS version bumps do not implicitly launch a macOS store upload', () => {
  assert.match(playgroundAppleWorkflow, /push:[\s\S]*apps\/playground-apple\/release\.json/u)

  assert.doesNotMatch(playgroundMacWorkflow, /push:/u)

  assert.match(playgroundMacWorkflow, /workflow_dispatch:/u)
})

test('only capture groups install the web workspace, for their own comparison', async () => {
  const workflow = await readWorkflow('apple-native.yml')
  const build = workflow.slice(workflow.indexOf('\n  capture-build:'), workflow.indexOf('\n  capture-shards:'))
  const shards = workflow.slice(workflow.indexOf('\n  capture-shards:'), workflow.indexOf('\n  captures:'))
  const gate = workflow.slice(workflow.indexOf('\n  captures:'), workflow.indexOf('\n  qualification:'))

  assert.equal(build.match(/uses: actions\/setup-node@/gu)?.length, 1)

  assert.doesNotMatch(build, /setup-pnpm|pnpm install/u)

  assert.equal(shards.match(/uses: santi020k\/quality\/actions\/setup-pnpm@/gu)?.length, 1)

  assert.doesNotMatch(shards, /actions\/setup-node@/u)

  assert.match(gate, /uses: actions\/setup-node@/u)

  assert.doesNotMatch(gate, /setup-pnpm|pnpm install/u)
})

test('watch tests share one deadline and retry only before any test has started', async () => {
  const watch = await readFile(
    resolve(repositoryRoot, 'apps/playground-apple/scripts/test-watch-playground.sh'),
    'utf8'
  )

  assertOrderedCommands(watch, 'watch test deadline', [
    'CODE_SIGNING_ALLOWED=NO build-for-testing',
    `test_budget="\${LUMEN_WATCH_TEST_SECONDS:-2400}"`,
    'test_deadline=$((SECONDS + test_budget))',
    'local limit=$((test_deadline - SECONDS))',
    'CODE_SIGNING_ALLOWED=NO test-without-building',
    'wait "$run" || status=$?',
    'run_watch_tests || status=$?',
    `if ! grep -q "before establishing connection" "$test_log" || grep -q "Test Case '" "$test_log"; then`,
    'exit "$status"',
    'xcrun simctl bootstatus "$watch_device" -b',
    'run_watch_tests'
  ])

  assert.equal(watch.match(/^test_deadline=/gmu)?.length, 1)
})

test('the combined Swift gate checks all API baselines from disposable consumer builds', async () => {
  const consumer = await readFile(resolve(repositoryRoot, 'scripts/smoke-swift-package-candidate.mjs'), 'utf8')

  assertOrderedCommands(consumer, 'clean Swift consumer API coverage', [
    "run('swift', ['build'], consumerDirectory)",
    'if (checkApiBaseline)',
    'createSwiftApiProducts(appProducts, widgetProducts)',
    'scripts/check-swift-api-baseline.mjs',
    "'--products-manifest',"
  ])

  assert.doesNotMatch(xcodeCloudChecks, /pnpm run check:swift-api-baseline/u)
})

test('Android signing requires approved main before fetching production credentials', () => {
  assert.ok(playgroundAndroidWorkflow.includes("require('./apps/playground-android/release.json').version"))

  assert.ok(!playgroundAndroidWorkflow.includes('apps/playground-apple/release.json'))

  assert.ok(playgroundAndroidWorkflow.includes("if: github.ref == 'refs/heads/main'"))

  assert.ok(playgroundAndroidWorkflow.includes('fetch-depth: 0'))

  assert.ok(playgroundAndroidWorkflow.includes('node-version: 22.x'))

  assert.ok(
    playgroundAndroidWorkflow.includes('node scripts/check-approved-release-revision.mjs --require-current-approval')
  )

  const approval = playgroundAndroidWorkflow.indexOf('node scripts/check-approved-release-revision.mjs')
  const credentials = playgroundAndroidWorkflow.indexOf('name: Fetch Android release secrets from Infisical')

  assert.ok(approval >= 0 && credentials > approval, 'validate approved source before injecting signing credentials')
})

test('Android uploads permit automatic Google Play review submission', () => {
  assert.match(playgroundAndroidWorkflow, /changesNotSentForReview: false/u)
})

test('release pull requests run source checks and social-image regressions', async () => {
  const sourceCheck = ciWorkflow.split('      - name: Run CI checks\n')[1]?.split('      - name:')[0]

  assert.ok(sourceCheck, 'CI must retain its source validation step')

  assert.doesNotMatch(sourceCheck, /\n\s+if:/u, 'source validation must also run for release branches')

  const shell = sourceCheck.split('        run: |\n')[1]

  assert.ok(shell, 'source validation must expose an executable shell block')

  for (const release of ['true', 'false']) {
    for (const [nodeLine, tasks] of [
      ['22.x', ['build', 'typecheck', 'test']],
      ['24.x', ['build', 'test']]
    ]) {
      const result = spawnSync('bash', ['-e', '-c', `pnpm() { printf "%s\\n" "$@"; }\n${shell}`], {
        encoding: 'utf8',
        env: { ...process.env, IS_RELEASE_PR: release, NODE_LINE: nodeLine }
      })

      assert.equal(result.status, 0, result.stderr)

      // Release lint runs in its own matrix, outside both Node builds.
      assert.deepEqual(result.stdout.trim().split('\n'), [
        'exec',
        'turbo',
        'run',
        ...tasks,
        '--filter=!@santi020k/lumen-arkui',
        '--filter=!@santi020k/lumen-playground-harmony',
        ...(release === 'false' ? ['--affected'] : []),
        '--concurrency=50%'
      ])
    }
  }

  const lintJob = ciWorkflow.split('  release-lint:\n')[1]?.split('  build:\n')[0]
  assert.ok(lintJob, 'CI must retain the release lint matrix')
  assert.ok(lintJob.includes("if: needs.classify.outputs.release-pr == 'true'"))
  assert.ok(lintJob.includes('scope: [apps, packages]'))
  assertOrderedCommands(lintJob, 'build declarations before each scoped lint', [
    "pnpm exec turbo run build --filter='./packages/*'",
    `SCOPE: \${{ matrix.scope }}`,
    'pnpm run lint "$SCOPE"'
  ])
  assert.ok(ciWorkflow.includes(`LINT_RESULT: \${{ needs.release-lint.result }}`))

  assert.match(sourceCheck, /NODE_LINE: \$\{\{ matrix\.node-version \}\}/u)

  assert.ok(
    ciWorkflow.includes(`''["22.x"]'' || ''["22.x","24.x"]''`),
    'the full task set must stay on the 22.x line that every pull request runs'
  )

  const buildJob = ciWorkflow.split('  build:\n')[1]

  assert.ok(buildJob, 'CI must retain its build job')

  // Workspace package tests run without a browser; the accessibility job installs its own Chromium.
  assert.doesNotMatch(buildJob, /setup-playwright|test:a11y/u)

  const accessibilityJob = ciWorkflow.split('  accessibility:\n')[1]?.split('\n  mcp-node-20:')[0]

  assert.ok(accessibilityJob, 'CI must keep the accessibility job')
  assertOrderedCommands(accessibilityJob, 'browser setup before the accessibility suites', [
    'uses: ./.github/actions/setup-playwright',
    'pnpm run test:a11y --shard=',
    'pnpm run test:editorial --project=chromium',
    'pnpm run test:product-workflows --project=chromium',
    'pnpm run test:portable-editorial --project=chromium',
    'pnpm run test:rendered-audit --project=chromium'
  ])
  assert.ok(accessibilityJob.includes(`matrix: \${{ fromJSON(needs.classify.outputs.matrix).accessibility }}`))
  const policy = JSON.parse(await readFile(resolve(repositoryRoot, 'scripts/incremental-ci.json'), 'utf8'))
  assert.deepEqual(
    Object.values(policy.jobs.accessibility.lanes).map(lane => lane.matrix.shard),
    [1, 2]
  )
  assert.match(accessibilityJob, /test:a11y --shard=\$\{\{ matrix\.shard \}\}\/2\n/u)
  assert.match(
    accessibilityJob,
    /if: needs\.classify\.outputs\.release-pr != 'true' && needs\.classify\.outputs\.run-accessibility == 'true'\n/u
  )

  const motion = JSON.parse(await readFile(resolve(repositoryRoot, 'apps/motion/package.json'), 'utf8'))

  assert.doesNotMatch(motion.scripts.test, /playwright/u, 'Turbo package tests must not need a browser')
  assert.match(motion.scripts['test:browser'], /^playwright test$/u)

  // Only the matrix decides Node coverage; the job timeout may still scale with release pull requests.
  const nodeMatrix = buildJob.split('    strategy:\n')[1]?.split('    env:')[0]

  assert.ok(nodeMatrix, 'CI must keep the build job Node matrix')
  assert.ok(!nodeMatrix.includes('release-pr'), 'release source checks must retain Node compatibility coverage')
  assert.match(
    buildJob.split('    strategy:\n')[0],
    /timeout-minutes: \$\{\{ needs\.classify\.outputs\.release-pr == 'true' && 45 \|\| 30 \}\}/u,
    'release pull requests need more than the 30-minute default'
  )

  for (const job of ['browser-contracts', 'react-native-captures', 'mcp-node-20']) {
    const definition = ciWorkflow.split(`  ${job}:\n`)[1]?.split('    steps:')[0]

    assert.ok(definition, `missing ${job} job`)

    assert.ok(!definition.includes('release-pr'), `${job} must also cover release source changes`)
  }

  const mcpJob = ciWorkflow.split('  mcp-node-20:\n')[1]?.split('\n  build:')[0]
  assert.ok(mcpJob, 'missing MCP consumer job')
  assert.match(mcpJob, /node-version: 20\.20\.x[\s\S]+MCP_NODE_20=[\s\S]+node-version: 22\.x/u)
  assert.ok(mcpJob.includes('"$MCP_NODE_20" packages/mcp/scripts/smoke-package.mjs'))

  const manifest = JSON.parse(await readFile(resolve(repositoryRoot, 'package.json'), 'utf8'))

  assert.ok(manifest.scripts['ci:preflight'].includes('pnpm run test:og-urls'))

  const turbo = JSON.parse(await readFile(resolve(repositoryRoot, 'turbo.json'), 'utf8'))

  assert.ok(turbo.tasks.test.passThroughEnv.includes('PLAYWRIGHT_BROWSERS_PATH'))
})

test('the local Turborepo cache stays bounded and skips temporary docs builds', async () => {
  const turbo = JSON.parse(await readFile(resolve(repositoryRoot, 'turbo.json'), 'utf8'))
  const docsTurbo = JSON.parse(await readFile(resolve(repositoryRoot, 'apps/docs/turbo.json'), 'utf8'))
  const docsOutputs = docsTurbo.tasks.build.outputs

  assert.equal(turbo.cacheMaxAge, '7d')
  assert.equal(turbo.cacheMaxSize, '3GB')
  assert.equal(turbo.remoteCache.uploadTimeout, 180)
  assert.ok(turbo.tasks.build.outputs.includes('dist/**'))
  assert.ok(turbo.tasks.build.outputs.includes('.astro/**'))
  assert.ok(docsOutputs.includes('$TURBO_EXTENDS$'))
  assert.ok(docsOutputs.includes('.og-cache.json'))
  assert.ok(docsOutputs.includes('!.astro/*-dist-*/**'), 'temporary preview builds stay out of the cache')
  assert.ok(docsOutputs.includes('!.astro/lighthouse/**'), 'Lighthouse reports stay out of the cache')
  assert.ok(docsOutputs.includes('!.astro/shared-docs/**'), 'shared docs builds stay out of the cache')
})

test('pull-request compatibility checks reuse the affected build outputs', () => {
  assertOrderedCommands(ciWorkflow, 'pull-request compatibility checks', [
    `pnpm exec turbo run "\${tasks[@]}" "\${scope[@]}"`,
    'pnpm run build:release-scope',
    'pnpm run check:bundle-size',
    'pnpm run check:publish-dry-run',
    'pnpm run check:consumer-packages'
  ])
})

test("framework browser checks keep the managed server inside Playwright's process group", () => {
  for (const config of frameworkPlaywrightConfigs) {
    assert.ok(
      config.includes('node apps/next-smoke/node_modules/next/dist/bin/next start apps/next-smoke'),
      'the Next.js server must run directly instead of escaping through a package-manager wrapper'
    )

    assert.ok(
      config.includes("gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 }"),
      'the framework server must have a bounded graceful shutdown'
    )
  }
})

test("docs browser checks keep Astro preview inside Playwright's process group", () => {
  for (const config of docsPlaywrightConfigs) {
    assert.ok(
      config.includes('node apps/docs/node_modules/astro/bin/astro.mjs preview --root apps/docs --ignore-lock'),
      'Astro preview must run directly in the foreground without a package-manager wrapper'
    )

    assert.ok(
      config.includes("gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 }"),
      'the Astro preview server must have a bounded graceful shutdown'
    )

    assert.ok(
      !config.includes('ASTRO_PREVIEW_BACKGROUND'),
      "Astro's automatic background mode must not escape Playwright's managed process group"
    )
  }
})

test('docs browser servers that build the site allow time for the build', async () => {
  for (const name of ['playwright.interactions.config.ts', 'playwright.motion.config.ts']) {
    const config = await readFile(resolve(repositoryRoot, name), 'utf8')

    assert.ok(config.includes('exec astro build'), `${name} must build the docs before serving them`)

    assert.ok(config.includes('timeout: 240_000,'), `${name} must give the docs build more than the default minute`)
  }
})

test('coordinated revision checks select both release decision canaries', () => {
  for (const input of [
    'scripts/check-approved-release-revision.mjs',
    'scripts/check-approved-release-revision.test.mjs',
    'scripts/check-coordinated-release-revision.mjs',
    'scripts/check-coordinated-release-revision.test.mjs'
  ]) {
    assertSelectsCanary(input, 'web')

    assertSelectsCanary(input, 'compose')
  }
})

test('changes to any Swift API baseline select the Swift canary', () => {
  assertSelectsCanary('packages/swift-widget/Sources/LumenWidgetUI/WidgetComponents.swift', 'swift')

  for (const input of swiftApiInputs) {
    assert.ok(canaryWorkflow.includes(`      - "${input}"`), `${input} must trigger the workflow`)

    assertSelectsCanary(input, 'swift')
  }

  assert.ok(
    xcodeCloudChecks.includes('pnpm run check:swift-package-candidate --check-api-baseline'),
    'Apple CI must validate every Swift module'
  )

  assert.ok(
    xcodeCloudChecks.includes(
      'swift_compatibility_baseline="$(node scripts/check-swift-source-compatibility.mjs --print-baseline)"'
    ),
    'Xcode Cloud must fetch the Swift source-compatibility baseline used by the checker'
  )
})

test('npm publication validates the contract and current stability ledger', () => {
  assert.ok(
    npmWorkflow.includes("if: github.ref == 'refs/heads/main'"),
    'npm publication must refuse manual dispatches outside main'
  )

  assert.ok(npmWorkflow.includes('runs-on: ubuntu-latest'), 'npm trusted publishing must run on a GitHub-hosted runner')

  assert.ok(npmWorkflow.includes('environment: npm'), 'npm trusted publishing must use the configured npm environment')

  assert.ok(
    npmWorkflow.includes('id-token: write'),
    'npm trusted publishing must be allowed to request a short-lived OIDC token'
  )

  assert.doesNotMatch(
    npmWorkflow,
    /\b(?:NPM_TOKEN|NODE_AUTH_TOKEN):/u,
    'npm trusted publishing must not fall back to a long-lived registry token'
  )

  assert.doesNotMatch(
    environmentExample,
    /^(?:NPM_TOKEN|NODE_AUTH_TOKEN)=/mu,
    'the environment example must not ask maintainers to provision a registry token'
  )

  assert.ok(
    !turboConfiguration.globalEnv.some(name => ['NPM_TOKEN', 'NODE_AUTH_TOKEN'].includes(name)),
    'Turbo must not treat obsolete registry tokens as supported global inputs'
  )

  assertOrderedCommands(npmWorkflow, 'npm publication', [
    'node scripts/check-approved-release-revision.mjs',
    'node scripts/check-release-contract.mjs --require-approved',
    'pnpm run check:web-consumer-evidence'
  ])
})

test('major release contract changes trigger canaries and are checked before publication', async () => {
  const packageManifest = JSON.parse(await readFile(resolve(repositoryRoot, 'package.json'), 'utf8'))

  for (const path of [
    'registry/lumen-6-contract.json',
    'registry/lumen-7-contract.json',
    'scripts/check-release-contract.mjs',
    'scripts/check-release-contract.test.mjs'
  ]) {
    assert.ok(canaryWorkflow.includes(`      - "${path}"`), `${path} must trigger the canary`)

    assertSelectsCanary(path, 'web')
  }

  for (const command of ['pnpm run check:release-contract', 'pnpm run test:release-contract']) {
    assert.ok(packageManifest.scripts['validate:repo'].includes(command))

    assert.ok(canaryWorkflow.includes(command))
  }

  for (const retired of ['check-lumen-4-contract', 'check:lumen-4-contract', 'v4-migration']) {
    assert.ok(!JSON.stringify(packageManifest.scripts).includes(retired), `package scripts must not run ${retired}`)

    for (const [name, workflow] of [
      ['npm', npmWorkflow],
      ['Compose', composeWorkflow],
      ['canary', canaryWorkflow]
    ]) {
      assert.ok(!workflow.includes(retired), `${name} workflow must not run ${retired}`)
    }
  }

  assertOrderedCommands(npmWorkflow, 'npm publication', [
    'node scripts/check-release-contract.mjs --require-approved',
    'name: Publish unreleased versions'
  ])

  assertOrderedCommands(composeWorkflow, 'Compose publication', [
    'node scripts/check-release-contract.mjs --require-approved',
    'name: Validate publication credentials',
    'name: Upload to Maven Central'
  ])
})

test('npm publication accepts a prior Swift pin only from its original release', () => {
  assertOrderedCommands(npmWorkflow, 'Swift release tag', [
    'name: Verify the Swift package tag before publication',
    'if [[ "$swift_tag" != "$repository_tag" ]]',
    `git rev-parse --verify "refs/tags/\${swift_tag}^{commit}"`,
    'git merge-base --is-ancestor "$swift_revision" "$GITHUB_SHA"',
    'git show "$swift_revision:registry/release-manifest.json"',
    '.release.swift.tag == $tag',
    'name: Publish unreleased versions'
  ])
})

test('only a synced stable Swift package produces a public install summary', async () => {
  const workflow = await readWorkflow('sync-swift-package.yml')

  assertOrderedCommands(workflow, 'Swift package mirror', [
    "github.event.workflow_run.conclusion == 'success'",
    'gh release list --exclude-drafts --exclude-pre-releases',
    'git merge-base --is-ancestor "$revision" HEAD',
    'if (( major < 7 ))',
    'if [[ "$latest" != "$RELEASE_TAG" ]]',
    'bash .github/scripts/sync-swift-package.sh',
    'echo "synced=true" >> "$GITHUB_OUTPUT"',
    "if: steps.publish.outputs.synced == 'true'",
    'node scripts/stage-swift-package.mjs --summary',
    '>> "$GITHUB_STEP_SUMMARY"'
  ])
})

test('initial npm publication verifies the complete family before tagging', () => {
  assertOrderedCommands(npmWorkflow, 'npm publication', [
    'name: Verify published npm package family',
    'node scripts/check-published-package-family.mjs',
    'release_audit_directory="$(mktemp -d)"',
    'cd "$release_audit_directory"',
    'npm init --yes',
    `node "$published_installer" "\${published_package_specs[@]}"`,
    '--lockfile "$release_audit_directory/package-lock.json"',
    'pnpm run check:npm-release-provenance',
    '--revision "$audit_revision"',
    'if [[ "$package_name" == "@santi020k/lumen" ]]',
    '"$package_name" "$package_version" "$audit_registry" "$audit_revision" >> "$GITHUB_OUTPUT"',
    'name: Create repository version tag and GitHub Release'
  ])

  const auditStep = npmWorkflow.slice(
    npmWorkflow.indexOf('      - name: Verify published npm package family'),
    npmWorkflow.indexOf('      - name: Create repository version tag and GitHub Release')
  )

  assert.ok(
    !auditStep.includes('steps.publish.outputs'),
    'coordinated registry audits must run even when Quality publishes no new packages'
  )

  assert.ok(auditStep.includes('--audit-packages'))

  assert.ok(
    auditStep.includes("if: steps.publish.outcome == 'success'"),
    'release pull request preparation must not be treated as a publication attempt'
  )

  assertOrderedCommands(auditStep, 'immutable publication source', [
    'audit_revision="$GITHUB_SHA"',
    'if [[ "$audit_version" =~ ^[0-9]+\\.0\\.0$ ]]',
    `git ls-remote --exit-code --tags origin "refs/tags/v\${audit_version}"`,
    `git fetch origin "refs/tags/v\${audit_version}:refs/tags/v\${audit_version}"`,
    `audit_revision="$(git rev-list -n 1 "v\${audit_version}")"`,
    'if [[ "$audit_revision" != "$GITHUB_SHA" ]]',
    'git merge-base --is-ancestor "$audit_revision" "$GITHUB_SHA"',
    'audit_args+=(--after-major-release)',
    'audit_revision="$GITHUB_SHA"',
    `git rev-parse --verify --quiet "\${GITHUB_SHA}^1"`,
    `git ls-tree --name-only "\${GITHUB_SHA}^1" -- registry/release-manifest.json`,
    `git show "\${GITHUB_SHA}^1:registry/release-manifest.json" >"$previous_release_manifest"`,
    `echo '{}' >"$previous_release_manifest"`,
    'audit_args+=(--previous-release-manifest "$previous_release_manifest")',
    `node scripts/check-published-package-family.mjs --audit-packages "\${audit_args[@]}"`,
    'pnpm run check:npm-release-provenance',
    '--revision "$audit_revision"'
  ])

  assert.equal(
    auditStep.slice(auditStep.indexOf('previous_release_manifest=')).includes('2>/dev/null'),
    false,
    'a failed previous manifest read must fail the audit rather than widen or empty it'
  )

  assert.equal(
    auditStep.includes('<<<"$PUBLISHED_PACKAGES"'),
    false,
    "recovery must audit cumulative registry packages rather than this attempt's output"
  )

  assertOrderedCommands(npmWorkflow, 'existing repository release', [
    `git ls-remote --exit-code --tags origin "refs/tags/\${RELEASE_TAG}"`,
    'release_commit="$(git rev-list -n 1 "$RELEASE_TAG")"',
    'gh release view "$RELEASE_TAG"',
    'already exists; skipping'
  ])

  assertOrderedCommands(npmWorkflow, 'recoverable repository tag', [
    `npm view "@santi020k/lumen@\${VERSION}" version`,
    `if [[ "$VERIFIED_UMBRELLA" == "@santi020k/lumen@\${VERSION} $registry $release_commit" ]]; then`,
    'else',
    'repository_tag_audit_directory="$(mktemp -d)"',
    'cd "$repository_tag_audit_directory"',
    'npm init --yes',
    'npm install \\',
    'pnpm run check:npm-release-provenance',
    '--revision "$release_commit"',
    'git tag -a "$RELEASE_TAG"',
    'git push origin "$RELEASE_TAG"',
    'if [[ "$VERSION" == *-* ]]',
    'release_type_arguments+=(--prerelease)',
    'gh release create "$RELEASE_TAG"',
    '--verify-tag',
    '--generate-notes'
  ])

  assert.ok(
    npmWorkflow.includes(`GH_TOKEN: \${{ github.token }}`),
    'repository release recovery must authenticate the GitHub CLI'
  )

  assertOrderedCommands(npmWorkflow, 'Compose release launch', [
    'name: Create repository version tag and GitHub Release',
    'name: Create and launch Compose release',
    'shell: bash',
    `COMPOSE_TAG="compose-v\${COMPOSE_VERSION}"`,
    `git ls-remote --exit-code --tags origin "refs/tags/\${COMPOSE_TAG}"`,
    'git merge-base --is-ancestor "$existing_commit" "$GITHUB_SHA"',
    'git show "$existing_commit:packages/compose/gradle.properties"',
    'grep -Fx "lumenComposeVersion=$COMPOSE_VERSION"',
    'git diff --exit-code --name-only "$existing_commit" "$GITHUB_SHA" -- packages/compose',
    "':(exclude)packages/compose/README.md' ':(exclude)packages/compose/wear/README.md'",
    'node scripts/check-maven-release-artifacts.mjs --version "$COMPOSE_VERSION"',
    'exit 0',
    'gh run list',
    '--json status,headSha',
    'if [[ "$publication_state" == "attempted" ]]; then',
    'node scripts/check-maven-release-artifacts.mjs --version "$COMPOSE_VERSION"',
    'already published; keeping its immutable tag and artifacts.',
    'if [[ "$publication_state" == "active" ]]; then',
    'A tag pushed with GITHUB_TOKEN does not trigger another workflow run',
    'gh workflow run publish-compose.yml',
    '--ref "$COMPOSE_TAG"',
    '--field publishing-type=AUTOMATIC'
  ])

  assert.ok(npmWorkflow.includes('actions: write'), 'npm publication must be allowed to dispatch the Compose workflow')

  assert.doesNotMatch(
    npmWorkflow,
    /name: Create (?:repository version tag and GitHub Release|and launch Compose release)\n\s+if: steps\.publish\./u,
    'release tag recovery must not depend on this run publishing a new version'
  )
})

test('an older Compose tag requires verified Maven artifacts and never dispatches another upload', () => {
  const launch = npmWorkflow.split('      - name: Create and launch Compose release\n')[1]?.split('      - name:')[0]
  const shell = launch?.split('          COMPOSE_TAG=')[1]

  assert.ok(shell)

  const commands = `
    git() {
      case "$1" in
        ls-remote|fetch) return 0 ;;
        rev-list) echo older ;;
        merge-base) test "$FAILURE" != ancestry ;;
        show) echo "lumenComposeVersion=$COMPOSE_VERSION" ;;
        diff) test "$FAILURE" != source ;;
        *) exit 90 ;;
      esac
    }
    gh() { exit 91; }
    node() {
      echo "$*"
      test "$FAILURE" != artifacts
    }
    COMPOSE_TAG=${shell}
  `

  for (const failure of ['', 'ancestry', 'source', 'artifacts']) {
    const result = spawnSync('bash', ['-eo', 'pipefail', '-c', commands], {
      encoding: 'utf8',
      env: { COMPOSE_VERSION: '6.1.0', FAILURE: failure, GITHUB_SHA: 'current' }
    })

    assert.equal(result.status, failure ? 1 : 0, result.stderr)
    assert.equal(
      result.stdout.includes('scripts/check-maven-release-artifacts.mjs --version 6.1.0'),
      !failure || failure === 'artifacts'
    )
  }
})

test('PR title validation uses the unprivileged pull request event', async () => {
  const workflow = await readWorkflow('pr-title.yml')

  assert.match(workflow, /^ {2}pull_request:$/mu)
  assert.match(workflow, /^permissions: \{\}$/mu)
  assert.doesNotMatch(workflow, /pull_request_target:|actions\/checkout/u)
})

test('Compose publication validates approved release contracts', () => {
  assertOrderedCommands(composeWorkflow, 'Compose publication', [
    'node scripts/check-approved-release-revision.mjs',
    'node scripts/check-release-contract.mjs --require-approved'
  ])

  for (const retired of ['check-graduated-release-revision', 'check-lumen-2-contract', 'check-lumen-3-contract']) {
    assert.ok(!composeWorkflow.includes(retired), `Compose publication must not run ${retired}`)

    assert.ok(!npmWorkflow.includes(retired), `npm publication must not run ${retired}`)
  }

  assert.ok(!composeWorkflow.includes('pnpm run'), 'Compose publication must not invoke pnpm before installing it')

  assert.ok(
    !composeWorkflow.includes('node scripts/check-native-stable-readiness.mjs'),
    'Compose publication must not restore removed platform qualification checks'
  )
})

test('initial Compose publication verifies the shared release commit before credentials', () => {
  assertOrderedCommands(composeWorkflow, 'Compose publication', [
    'fetch-depth: 0',
    'filter: blob:none',
    'if [[ "$GITHUB_REF" != "refs/tags/compose-v$LUMEN_COMPOSE_VERSION" ]]; then',
    'git merge-base --is-ancestor "$GITHUB_SHA" origin/main',
    'name: Verify coordinated release revision',
    'node scripts/check-coordinated-release-revision.mjs',
    ' --candidate-ref "$GITHUB_SHA"',
    'name: Verify approved release candidate',
    'node scripts/check-approved-release-revision.mjs',
    `refs/tags/v\${umbrella_version}^{commit}`,
    '--require-current-approval --candidate-ref "$GITHUB_SHA"',
    'name: Validate publication credentials',
    'name: Upload to Maven Central'
  ])
})

test('Compose publication scopes signing and Maven Central secrets to the steps that use them', () => {
  const stepsIndex = composeWorkflow.indexOf('\n    steps:\n')

  assert.ok(stepsIndex >= 0, 'Compose publication must declare its steps')

  assert.ok(
    !composeWorkflow.slice(0, stepsIndex).includes('secrets.'),
    'Compose publication must not give secrets to every step through workflow or job env'
  )

  const steps = composeWorkflow
    .slice(stepsIndex)
    .split(/\n(?= {6}- )/u)
    .slice(1)
    .map(source => ({ name: /^ {6}- (?:name|uses): (.+)$/mu.exec(source)?.[1], source }))

  const findStep = name => {
    const step = steps.find(candidate => candidate.name === name)

    assert.ok(step, `Compose publication must run the ${name} step`)

    return step
  }

  const stepsUsing = secret => steps.filter(step => step.source.includes(`secrets.${secret}`)).map(step => step.name)

  for (const secret of ['MAVEN_SIGNING_KEY', 'MAVEN_SIGNING_PASSWORD']) {
    assert.deepEqual(
      stepsUsing(secret),
      ['Validate publication credentials', 'Build signed Central Portal bundle'],
      `${secret} must reach only the signing step`
    )
  }

  for (const secret of ['MAVEN_CENTRAL_USERNAME', 'MAVEN_CENTRAL_PASSWORD']) {
    assert.deepEqual(
      stepsUsing(secret),
      ['Validate publication credentials', 'Upload to Maven Central', 'Wait for Maven Central validation'],
      `${secret} must reach only the Maven Central requests`
    )
  }

  assert.doesNotMatch(
    findStep('Validate publication credentials').source,
    /\$\{\{ secrets\.\w+ \}\}/u,
    'the credential check must receive only whether each secret is set'
  )

  const checks = findStep('Test and check Compose').source

  assert.ok(checks.includes('run: ./gradlew clean test lint apiCheck\n'), 'tests and lint must run before signing')

  assert.ok(!checks.includes('secrets.'), 'tests and lint must run without publication secrets')

  assert.match(
    findStep('Build signed Central Portal bundle').source,
    /^ {8}run: \.\/gradlew --no-daemon centralPortalBundle$/mu,
    'the signing step must build only the bundle, in a Gradle process that exits with the step'
  )

  assertOrderedCommands(composeWorkflow, 'Compose publication', [
    'name: Validate publication credentials',
    'name: Test and check Compose',
    'name: Build signed Central Portal bundle',
    'name: Upload to Maven Central',
    'name: Wait for Maven Central validation'
  ])
})

test('Dioxus publication verifies the approved release commit before crates.io credentials', async () => {
  const dioxusWorkflow = await readWorkflow('publish-dioxus.yml')

  assertOrderedCommands(dioxusWorkflow, 'Dioxus publication', [
    'fetch-depth: 0',
    'filter: blob:none',
    'if [[ "$GITHUB_REF" != "refs/tags/dioxus-v$LUMEN_DIOXUS_VERSION" ]]; then',
    'git merge-base --is-ancestor "$GITHUB_SHA" origin/main',
    'name: Verify approved release candidate',
    `refs/tags/v\${umbrella_version}^{commit}`,
    '--require-current-approval --candidate-ref "$GITHUB_SHA"',
    'node scripts/check-release-contract.mjs --require-approved',
    'node scripts/sync-dioxus-version.mjs --check',
    'cargo clippy --all-targets --locked -- -D warnings',
    'cargo test --locked --features brand-icons',
    'cargo test --locked --no-default-features --lib',
    'cargo test --locked --features fonts --test styles',
    'cargo package --locked',
    'name: Authenticate with crates.io Trusted Publishing',
    'rust-lang/crates-io-auth-action@',
    'cargo publish --locked --no-verify',
    'name: Smoke-test the published crate',
    `cargo add "lumen-dioxus@=\${LUMEN_DIOXUS_VERSION}"`
  ])

  assert.match(dioxusWorkflow, /id-token: write/u, 'Trusted Publishing needs an OIDC token')

  const verifyJob = dioxusWorkflow.slice(dioxusWorkflow.indexOf('  verify:'), dioxusWorkflow.indexOf('  publish:'))

  assert.ok(verifyJob.includes('cargo test --locked'), 'the verify job must run the crate tests')
  assert.ok(!verifyJob.includes('id-token'), 'build scripts and tests must run without an OIDC token')
  assert.ok(dioxusWorkflow.includes('crates.io answered HTTP'), 'unexpected registry answers must fail the publication')

  const publishJob = dioxusWorkflow.slice(dioxusWorkflow.indexOf('  publish:'), dioxusWorkflow.indexOf('  smoke:'))
  const smokeJob = dioxusWorkflow.slice(dioxusWorkflow.indexOf('  smoke:'))

  assert.ok(publishJob.includes('cargo publish --locked --no-verify'), 'the token job must not build dependencies')
  assert.ok(!publishJob.includes('cargo run'), 'the smoke test must not run in the token job')
  assert.ok(smokeJob.includes('cargo run --quiet'), 'the smoke test must run the published crate')
  assert.ok(!smokeJob.includes('id-token'), 'the smoke test must run without an OIDC token')

  assert.ok(!dioxusWorkflow.includes('secrets.'), 'Dioxus publication must not use long-lived registry secrets')

  assert.ok(!dioxusWorkflow.includes('pnpm run'), 'Dioxus publication must not invoke pnpm before installing it')
})

test('npm releases launch the Dioxus release from the tagged release commit', () => {
  assertOrderedCommands(npmWorkflow, 'Dioxus release launch', [
    'name: Create and launch Compose release',
    'name: Create and launch Dioxus release',
    `release_commit="$(git rev-list -n 1 "v\${VERSION}")"`,
    'DIOXUS_VERSION="$(node scripts/sync-dioxus-version.mjs --print)"',
    `DIOXUS_TAG="dioxus-v\${DIOXUS_VERSION}"`,
    `"https://crates.io/api/v1/crates/lumen-dioxus/\${DIOXUS_VERSION}"`,
    'is already on crates.io; keeping its immutable tag and crate.',
    'crates.io answered HTTP',
    'follow docs/dioxus-release.md for the initial publication',
    'git diff --quiet "$DIOXUS_TAG" "$GITHUB_SHA" -- packages/dioxus',
    'git tag -a "$DIOXUS_TAG"',
    'A tag pushed with GITHUB_TOKEN does not trigger another workflow run',
    'gh workflow run publish-dioxus.yml --ref "$DIOXUS_TAG"'
  ])
})

test('Dioxus screenshot comparison is opt-in and keeps artifacts on threshold failure', async () => {
  const workflow = await readWorkflow('dioxus-visual.yml')

  assert.doesNotMatch(workflow, /^ {2}(?:push|pull_request|schedule):|secrets\.|id-token:/mu)
  assertOrderedCommands(workflow, 'Dioxus visual reporting', [
    'workflow_dispatch:',
    'limits:',
    'persist-credentials: false',
    'pnpm exec playwright install --with-deps chromium',
    `CARGO_TARGET_DIR: \${{ runner.temp }}/dioxus-visual-target`,
    `LUMEN_GALLERY_LIMITS: \${{ inputs.limits }}`,
    'manifest=packages/dioxus/visual/Cargo.toml',
    'test --locked --manifest-path "$manifest"',
    'run --locked --manifest-path "$manifest"',
    'if: always()',
    'uses: actions/upload-artifact@',
    'gallery/*.png',
    'gallery/report.json'
  ])
})

test('Rust dependency audit covers every checked-in lockfile without registry credentials', async () => {
  const workflow = await readWorkflow('rust-audit.yml')

  assertOrderedCommands(workflow, 'Rust dependency audit', [
    'schedule:',
    'persist-credentials: false',
    "git ls-files -z -- '**/Cargo.lock'",
    'cargo +stable install cargo-audit --version',
    'cargo +stable audit --file "$GITHUB_WORKSPACE/$lock" || failed=1',
    'exit "$failed"',
    'bash scripts/check-zbus-backports.sh'
  ])

  assert.doesNotMatch(workflow, /id-token|secrets\./u)
})

test('GPUI CI packages the unpublished font dependency and keeps fonts out of the theme archive', async () => {
  const workflow = await readWorkflow('gpui-theme.yml')

  assertOrderedCommands(workflow, 'GPUI crate packaging', [
    'working-directory: packages/gpui-fonts',
    'cargo test --locked',
    'cargo package --locked',
    'cargo package --locked --workspace --all-features',
    'tar -tzf target/package/lumen-gpui-theme-*.crate',
    'The theme archive must leave font files in lumen-gpui-fonts.'
  ])
})

test('GPUI fonts publication verifies the approved release commit before crates.io credentials', async () => {
  const gpuiWorkflow = await readWorkflow('publish-gpui-fonts.yml')

  assertOrderedCommands(gpuiWorkflow, 'GPUI fonts publication', [
    'fetch-depth: 0',
    'filter: blob:none',
    'if [[ "$GITHUB_REF" != "refs/tags/gpui-fonts-v$LUMEN_GPUI_FONTS_VERSION" ]]; then',
    'git merge-base --is-ancestor "$GITHUB_SHA" origin/main',
    'name: Verify approved release candidate',
    `refs/tags/v\${umbrella_version}^{commit}`,
    '--require-current-approval --candidate-ref "$GITHUB_SHA"',
    'node scripts/check-release-contract.mjs --require-approved',
    'node scripts/sync-gpui-version.mjs --check',
    'cargo fmt --check',
    'cargo clippy --all-targets --all-features --locked -- -D warnings',
    'cargo test --all-features --locked',
    'cargo package --locked',
    'name: Authenticate with crates.io Trusted Publishing',
    'rust-lang/crates-io-auth-action@',
    'cargo publish --locked --no-verify',
    'name: Smoke-test the published crate',
    `cargo add "lumen-gpui-fonts@=\${LUMEN_GPUI_FONTS_VERSION}"`
  ])

  assert.match(gpuiWorkflow, /id-token: write/u, 'Trusted Publishing needs an OIDC token')

  const verifyJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  verify:'), gpuiWorkflow.indexOf('  publish:'))

  assert.ok(verifyJob.includes('cargo test --all-features --locked'), 'the verify job must run the crate tests')
  assert.ok(!verifyJob.includes('id-token'), 'build scripts and tests must run without an OIDC token')
  assert.ok(gpuiWorkflow.includes('crates.io answered HTTP'), 'unexpected registry answers must fail the publication')

  const publishJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  publish:'), gpuiWorkflow.indexOf('  smoke:'))
  const smokeJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  smoke:'))

  assert.ok(publishJob.includes('cargo publish --locked --no-verify'), 'the token job must not build dependencies')
  assert.ok(!publishJob.includes('cargo run'), 'the smoke test must not run in the token job')
  assert.ok(smokeJob.includes('cargo run --quiet'), 'the smoke test must run the published crate')
  assert.ok(!smokeJob.includes('id-token'), 'the smoke test must run without an OIDC token')

  assert.ok(!gpuiWorkflow.includes('secrets.'), 'GPUI fonts publication must not use long-lived registry secrets')

  assert.ok(!gpuiWorkflow.includes('pnpm run'), 'GPUI fonts publication must not invoke pnpm before installing it')
})

test('GPUI theme publication verifies the approved release commit before crates.io credentials', async () => {
  const gpuiWorkflow = await readWorkflow('publish-gpui-theme.yml')

  assertOrderedCommands(gpuiWorkflow, 'GPUI theme publication', [
    'fetch-depth: 0',
    'filter: blob:none',
    'if [[ "$GITHUB_REF" != "refs/tags/gpui-theme-v$LUMEN_GPUI_VERSION" ]]; then',
    'git merge-base --is-ancestor "$GITHUB_SHA" origin/main',
    'name: Verify approved release candidate',
    `refs/tags/v\${umbrella_version}^{commit}`,
    '--require-current-approval --candidate-ref "$GITHUB_SHA"',
    'node scripts/check-release-contract.mjs --require-approved',
    'node scripts/sync-gpui-version.mjs --check',
    'cargo fmt --check',
    'cargo clippy --all-targets --all-features --locked -- -D warnings',
    'cargo test --all-features --locked',
    'name: Wait for lumen-gpui-fonts on crates.io',
    'LUMEN_GPUI_FONTS_VERSION="$(node scripts/sync-gpui-version.mjs --print --crate lumen-gpui-fonts)"',
    `"https://crates.io/api/v1/crates/lumen-gpui-fonts/\${LUMEN_GPUI_FONTS_VERSION}"`,
    'Publish lumen-gpui-fonts first (docs/gpui-release.md)',
    'name: Package the crate against published dependencies',
    'working-directory: packages/gpui-theme',
    'run: cargo package --locked --all-features',
    'name: Authenticate with crates.io Trusted Publishing',
    'rust-lang/crates-io-auth-action@',
    'cargo publish --locked --no-verify',
    'name: Smoke-test the published crate',
    `cargo add "lumen-gpui-theme@=\${LUMEN_GPUI_VERSION}" --features fonts,icons`
  ])

  assert.match(gpuiWorkflow, /id-token: write/u, 'Trusted Publishing needs an OIDC token')

  const verifyJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  verify:'), gpuiWorkflow.indexOf('  publish:'))

  assert.ok(verifyJob.includes('cargo test --all-features --locked'), 'the verify job must run the crate tests')
  assert.ok(!verifyJob.includes('id-token'), 'build scripts and tests must run without an OIDC token')
  assert.ok(gpuiWorkflow.includes('crates.io answered HTTP'), 'unexpected registry answers must fail the publication')

  const publishJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  publish:'), gpuiWorkflow.indexOf('  smoke:'))
  const smokeJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  smoke:'))

  assert.ok(publishJob.includes('cargo publish --locked --no-verify'), 'the token job must not build dependencies')
  assert.ok(!publishJob.includes('cargo run'), 'the smoke test must not run in the token job')
  assert.ok(smokeJob.includes('cargo run --quiet'), 'the smoke test must run the published crate')
  assert.ok(!smokeJob.includes('id-token'), 'the smoke test must run without an OIDC token')

  assert.ok(!gpuiWorkflow.includes('secrets.'), 'GPUI theme publication must not use long-lived registry secrets')

  assert.ok(!gpuiWorkflow.includes('pnpm run'), 'GPUI theme publication must not invoke pnpm before installing it')
})

test('npm releases launch the GPUI theme release from the tagged release commit', () => {
  assertOrderedCommands(npmWorkflow, 'GPUI theme release launch', [
    'name: Create and launch Dioxus release',
    'name: Create and launch GPUI fonts release',
    'GPUI_FONTS_VERSION="$(node scripts/sync-gpui-version.mjs --print --crate lumen-gpui-fonts)"',
    `GPUI_FONTS_TAG="gpui-fonts-v\${GPUI_FONTS_VERSION}"`,
    `"https://crates.io/api/v1/crates/lumen-gpui-fonts/\${GPUI_FONTS_VERSION}"`,
    'git diff --quiet "$GPUI_FONTS_TAG" "$GITHUB_SHA" -- packages/gpui-fonts',
    'git tag -a "$GPUI_FONTS_TAG"',
    'gh workflow run publish-gpui-fonts.yml --ref "$GPUI_FONTS_TAG"',
    'name: Create and launch GPUI theme release',
    `release_commit="$(git rev-list -n 1 "v\${VERSION}")"`,
    'GPUI_VERSION="$(node scripts/sync-gpui-version.mjs --print)"',
    `GPUI_TAG="gpui-theme-v\${GPUI_VERSION}"`,
    `"https://crates.io/api/v1/crates/lumen-gpui-theme/\${GPUI_VERSION}"`,
    'is already on crates.io; keeping its immutable tag and crate.',
    'crates.io answered HTTP',
    'follow docs/gpui-release.md for the initial publication',
    'git diff --quiet "$GPUI_TAG" "$GITHUB_SHA" -- packages/gpui-theme',
    'git tag -a "$GPUI_TAG"',
    'A tag pushed with GITHUB_TOKEN does not trigger another workflow run',
    'gh workflow run publish-gpui-theme.yml --ref "$GPUI_TAG"'
  ])
})

test('lumen-gpui publication waits for its theme dependency before crates.io credentials', async () => {
  const gpuiWorkflow = await readWorkflow('publish-gpui.yml')

  assertOrderedCommands(gpuiWorkflow, 'lumen-gpui publication', [
    'fetch-depth: 0',
    'filter: blob:none',
    'LUMEN_GPUI_VERSION="$(node scripts/sync-gpui-version.mjs --print --crate lumen-gpui)"',
    'if [[ "$GITHUB_REF" != "refs/tags/gpui-v$LUMEN_GPUI_VERSION" ]]; then',
    'git merge-base --is-ancestor "$GITHUB_SHA" origin/main',
    'name: Verify approved release candidate',
    `refs/tags/v\${umbrella_version}^{commit}`,
    '--require-current-approval --candidate-ref "$GITHUB_SHA"',
    'node scripts/check-release-contract.mjs --require-approved',
    'node scripts/sync-gpui-version.mjs --check',
    'cargo fmt --check',
    'cargo clippy --all-targets --all-features --locked -- -D warnings',
    'cargo clippy --lib --no-default-features --locked -- -D warnings',
    'cargo test --all-features --locked',
    'name: Wait for lumen-gpui-theme on crates.io',
    'LUMEN_GPUI_THEME_VERSION="$(node scripts/sync-gpui-version.mjs --print)"',
    `"https://crates.io/api/v1/crates/lumen-gpui-theme/\${LUMEN_GPUI_THEME_VERSION}"`,
    'Publish lumen-gpui-theme first (docs/gpui-release.md)',
    'name: Package the crate against published dependencies',
    'working-directory: packages/gpui',
    'run: cargo package --locked',
    'name: Authenticate with crates.io Trusted Publishing',
    'rust-lang/crates-io-auth-action@',
    'cargo publish --locked --no-verify',
    'name: Smoke-test the published crate',
    `cargo add "lumen-gpui@=\${LUMEN_GPUI_VERSION}"`,
    'cargo add gpui-kit@1.0',
    'cargo run --quiet'
  ])

  assert.match(gpuiWorkflow, /id-token: write/u, 'Trusted Publishing needs an OIDC token')

  const verifyJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  verify:'), gpuiWorkflow.indexOf('  publish:'))

  assert.ok(verifyJob.includes('runs-on: xcode-27'), 'gpui-kit builds on a standard GitHub-hosted macOS runner')
  assert.ok(verifyJob.includes('cargo test --all-features --locked'), 'the verify job must run the crate tests')
  assert.ok(
    verifyJob.includes('crates.io/api/v1/crates/lumen-gpui-theme/'),
    'the verify job must wait for lumen-gpui-theme before cargo package resolves it'
  )
  assert.ok(!verifyJob.includes('id-token'), 'build scripts, tests, and the dependency wait must run without OIDC')
  assert.ok(gpuiWorkflow.includes('crates.io answered HTTP'), 'unexpected registry answers must fail the publication')

  const publishJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  publish:'), gpuiWorkflow.indexOf('  smoke:'))
  const smokeJob = gpuiWorkflow.slice(gpuiWorkflow.indexOf('  smoke:'))

  assert.ok(publishJob.includes('cargo publish --locked --no-verify'), 'the token job must not build dependencies')
  assert.ok(!publishJob.includes('cargo run'), 'the smoke test must not run in the token job')
  assert.ok(smokeJob.includes('runs-on: xcode-27'), 'the smoke test must build gpui-kit on macOS')
  assert.ok(smokeJob.includes('cargo run --quiet'), 'the smoke test must run the published crate')
  assert.ok(!smokeJob.includes('id-token'), 'the smoke test must run without an OIDC token')
  assert.doesNotMatch(smokeJob, /open_window|application\(\)/u, 'the CI smoke test must not open a window')

  assert.ok(!gpuiWorkflow.includes('secrets.'), 'lumen-gpui publication must not use long-lived registry secrets')

  assert.ok(!gpuiWorkflow.includes('pnpm run'), 'lumen-gpui publication must not invoke pnpm before installing it')
})

test('npm releases launch the lumen-gpui release after the GPUI theme release', () => {
  assertOrderedCommands(npmWorkflow, 'lumen-gpui release launch', [
    'name: Create and launch GPUI theme release',
    'gh workflow run publish-gpui-theme.yml --ref "$GPUI_TAG"',
    'name: Create and launch lumen-gpui release',
    `release_commit="$(git rev-list -n 1 "v\${VERSION}")"`,
    'GPUI_CRATE_VERSION="$(node scripts/sync-gpui-version.mjs --print --crate lumen-gpui)"',
    `GPUI_CRATE_TAG="gpui-v\${GPUI_CRATE_VERSION}"`,
    `"https://crates.io/api/v1/crates/lumen-gpui/\${GPUI_CRATE_VERSION}"`,
    'is already on crates.io; keeping its immutable tag and crate.',
    'crates.io answered HTTP',
    'lumen-gpui is not on crates.io yet; follow docs/gpui-release.md for the initial publication',
    'git diff --quiet "$GPUI_CRATE_TAG" "$GITHUB_SHA" -- packages/gpui',
    'git tag -a "$GPUI_CRATE_TAG"',
    'A tag pushed with GITHUB_TOKEN does not trigger another workflow run',
    'gh workflow run publish-gpui.yml --ref "$GPUI_CRATE_TAG"'
  ])
})

test('lumen-gpui-ce publication waits for its theme dependency before crates.io credentials', async () => {
  const gpuiCeWorkflow = await readWorkflow('publish-gpui-ce.yml')

  assertOrderedCommands(gpuiCeWorkflow, 'lumen-gpui-ce publication', [
    'fetch-depth: 0',
    'filter: blob:none',
    'LUMEN_GPUI_CE_VERSION="$(node scripts/sync-gpui-version.mjs --print --crate lumen-gpui-ce)"',
    'if [[ "$GITHUB_REF" != "refs/tags/gpui-ce-v$LUMEN_GPUI_CE_VERSION" ]]; then',
    'git merge-base --is-ancestor "$GITHUB_SHA" origin/main',
    'name: Verify approved release candidate',
    `refs/tags/v\${umbrella_version}^{commit}`,
    '--require-current-approval --candidate-ref "$GITHUB_SHA"',
    'node scripts/check-release-contract.mjs --require-approved',
    'node scripts/sync-gpui-version.mjs --check',
    'cmp packages/gpui/src/ai/state.rs packages/gpui-ce/src/ai/state.rs',
    'cmp packages/gpui/src/form/state.rs packages/gpui-ce/src/form/state.rs',
    'working-directory: packages/gpui-ce',
    'cargo fmt --check',
    'cargo clippy --all-targets --all-features --locked -- -D warnings',
    'cargo clippy --lib --no-default-features --locked -- -D warnings',
    'cargo test --all-features --locked',
    'name: Wait for lumen-gpui-theme on crates.io',
    'LUMEN_GPUI_THEME_VERSION="$(node scripts/sync-gpui-version.mjs --print)"',
    `"https://crates.io/api/v1/crates/lumen-gpui-theme/\${LUMEN_GPUI_THEME_VERSION}"`,
    'Publish lumen-gpui-theme first (docs/gpui-release.md)',
    'name: Package the crate against published dependencies',
    'working-directory: packages/gpui-ce',
    'run: cargo package --locked',
    'name: Authenticate with crates.io Trusted Publishing',
    'rust-lang/crates-io-auth-action@',
    'working-directory: packages/gpui-ce',
    'cargo publish --locked --no-verify',
    'name: Smoke-test the published crate',
    `cargo add "lumen-gpui-ce@=\${LUMEN_GPUI_CE_VERSION}"`,
    'cargo add gpui-ce@0.3 --rename gpui',
    'cargo run --quiet'
  ])

  assert.match(gpuiCeWorkflow, /^ {6}- gpui-ce-v\*$/mu, 'the workflow must run from gpui-ce-v<version> tags')
  assert.doesNotMatch(gpuiCeWorkflow, /^ {6}- gpui-v\*$/mu, 'lumen-gpui tags must not start this publication')
  assert.match(gpuiCeWorkflow, /id-token: write/u, 'Trusted Publishing needs an OIDC token')

  const verifyJob = gpuiCeWorkflow.slice(gpuiCeWorkflow.indexOf('  verify:'), gpuiCeWorkflow.indexOf('  publish:'))

  assert.ok(verifyJob.includes('runs-on: xcode-27'), 'gpui-ce builds on a standard GitHub-hosted macOS runner')
  assert.ok(verifyJob.includes('cargo test --all-features --locked'), 'the verify job must run the crate tests')
  assert.ok(
    verifyJob.includes('crates.io/api/v1/crates/lumen-gpui-theme/'),
    'the verify job must wait for lumen-gpui-theme before cargo package resolves it'
  )
  assert.ok(!verifyJob.includes('id-token'), 'build scripts, tests, and the dependency wait must run without OIDC')
  assert.ok(gpuiCeWorkflow.includes('crates.io answered HTTP'), 'unexpected registry answers must fail the publication')

  const publishJob = gpuiCeWorkflow.slice(gpuiCeWorkflow.indexOf('  publish:'), gpuiCeWorkflow.indexOf('  smoke:'))
  const smokeJob = gpuiCeWorkflow.slice(gpuiCeWorkflow.indexOf('  smoke:'))

  assert.ok(
    publishJob.includes(`"https://crates.io/api/v1/crates/lumen-gpui-ce/\${LUMEN_GPUI_CE_VERSION}"`),
    'the token job must check the lumen-gpui-ce release, not another crate'
  )
  assert.ok(publishJob.includes('cargo publish --locked --no-verify'), 'the token job must not build dependencies')
  assert.ok(!publishJob.includes('cargo run'), 'the smoke test must not run in the token job')
  assert.ok(smokeJob.includes('runs-on: xcode-27'), 'the smoke test must build gpui-ce on macOS')
  assert.ok(smokeJob.includes('cargo run --quiet'), 'the smoke test must run the published crate')
  assert.ok(!smokeJob.includes('id-token'), 'the smoke test must run without an OIDC token')
  assert.doesNotMatch(smokeJob, /open_window|application\(\)/u, 'the CI smoke test must not open a window')
  assert.ok(!gpuiCeWorkflow.includes('gpui-kit'), 'lumen-gpui-ce publication must not build gpui-kit')

  assert.ok(!gpuiCeWorkflow.includes('secrets.'), 'lumen-gpui-ce publication must not use long-lived registry secrets')

  assert.ok(!gpuiCeWorkflow.includes('pnpm run'), 'lumen-gpui-ce publication must not invoke pnpm before installing it')
})

test('npm releases launch the lumen-gpui-ce release after the lumen-gpui release', () => {
  assertOrderedCommands(npmWorkflow, 'lumen-gpui-ce release launch', [
    'name: Create and launch lumen-gpui release',
    'gh workflow run publish-gpui.yml --ref "$GPUI_CRATE_TAG"',
    'name: Create and launch lumen-gpui-ce release',
    `release_commit="$(git rev-list -n 1 "v\${VERSION}")"`,
    'GPUI_CE_VERSION="$(node scripts/sync-gpui-version.mjs --print --crate lumen-gpui-ce)"',
    `GPUI_CE_TAG="gpui-ce-v\${GPUI_CE_VERSION}"`,
    `"https://crates.io/api/v1/crates/lumen-gpui-ce/\${GPUI_CE_VERSION}"`,
    'is already on crates.io; keeping its immutable tag and crate.',
    'crates.io answered HTTP',
    'lumen-gpui-ce is not on crates.io yet; follow docs/gpui-release.md for the initial publication',
    'git diff --quiet "$GPUI_CE_TAG" "$GITHUB_SHA" -- packages/gpui-ce',
    'git tag -a "$GPUI_CE_TAG"',
    'A tag pushed with GITHUB_TOKEN does not trigger another workflow run',
    'gh workflow run publish-gpui-ce.yml --ref "$GPUI_CE_TAG"'
  ])
})

test('canonical package commands enforce release gates before publication', async () => {
  const packageManifest = JSON.parse(await readFile(resolve(repositoryRoot, 'package.json'), 'utf8'))

  assertOrderedCommands(packageManifest.scripts['validate:repo'], 'validation', [
    'pnpm run test:approved-release-revision',
    'pnpm run test:coordinated-release-revision',
    'pnpm run test:maven-release-artifacts',
    'pnpm run test:npm-release-provenance',
    'pnpm run test:published-package-family',
    'pnpm run test:release-workflows'
  ])

  assertOrderedCommands(packageManifest.scripts.release, 'direct release', [
    'pnpm run validate',
    'node scripts/check-approved-release-revision.mjs',
    'quality release publish'
  ])

  assertOrderedCommands(versionPackagesSource, 'npm version preparation', [
    "['run', 'sync:compose-version']",
    "['install', '--lockfile-only']",
    "['run', 'generate:release-manifest']"
  ])

  assert.ok(!versionPackagesSource.includes('changeset'), 'Quality writes versions before version-packages runs')

  assert.equal(packageManifest.scripts['version-packages'], 'quality release version')

  assert.equal(packageManifest.scripts['publish-packages'], undefined)

  for (const retired of ['@changesets/cli', '@changesets/changelog-github']) {
    assert.equal(packageManifest.devDependencies[retired], undefined, `${retired} must not return`)
  }
})

test('Quality versions and publishes npm packages through the repository release gates', async () => {
  const qualityConfiguration = await readFile(resolve(repositoryRoot, 'quality.yml'), 'utf8')
  const releaseSection = qualityConfiguration.slice(qualityConfiguration.indexOf('\nrelease:\n'))

  assertOrderedCommands(releaseSection, 'Quality release settings', [
    'repository: santi020k/lumen',
    'workspace: true',
    'after_version:',
    'args: [scripts/version-packages.mjs]',
    'before_publish:',
    'args: [scripts/prepare-publication.mjs]'
  ])

  assert.doesNotMatch(npmWorkflow, /changesets\/action/u)

  assertOrderedCommands(npmWorkflow, 'Quality release workflow', [
    'persist-credentials: false',
    'uses: santi020k/quality/actions/setup-quality@',
    'node scripts/release-scope.mjs --github-output',
    'node scripts/check-release-contract.mjs --require-approved',
    'pnpm run build:release-scope',
    'name: Let release steps push with their own token',
    'run: gh auth setup-git',
    'name: Prepare the release pull request',
    "if: hashFiles('.changeset/*.md', '!.changeset/README.md') != ''",
    'run: quality release pr',
    'name: Publish unreleased versions',
    "if: hashFiles('.changeset/*.md', '!.changeset/README.md') == ''",
    'LUMEN_RELEASE_PREPARED: "true"',
    'NPM_CONFIG_PROVENANCE: "true"',
    'run: quality release publish',
    'name: Verify published npm package family'
  ])
})

test('published native consumers verify each package at its own immutable revision', () => {
  const workflowPath = '.github/workflows/verify-native-release.yml'

  assertSelectsCanary(workflowPath, 'web')

  assertSelectsCanary(workflowPath, 'swift')

  assertSelectsCanary(workflowPath, 'compose')

  assertOrderedCommands(publishedNativeWorkflow, 'native package revisions', [
    'git show "$EXPECTED_REVISION:registry/release-manifest.json"',
    'resolve_tag_revision "v$SWIFT_VERSION"',
    'resolve_tag_revision "compose-v$COMPOSE_VERSION"',
    'resolve_tag_revision "@santi020k/lumen-react-native@$REACT_NATIVE_VERSION"',
    'git merge-base --is-ancestor "$revision" "$EXPECTED_REVISION"',
    'git show "$react_native_revision:packages/react-native/package.json"',
    'git show "$swift_revision:registry/release-manifest.json"',
    'git show "$compose_revision:packages/compose/gradle.properties"',
    'echo "react-native-revision=$react_native_revision" >> "$GITHUB_OUTPUT"'
  ])

  const revisionSource = `EXPECTED_REVISION: \${{ needs.metadata.outputs.react-native-revision }}`

  assert.equal(publishedNativeWorkflow.split(revisionSource).length - 1, 3)

  assert.equal(
    [...publishedNativeWorkflow.matchAll(/--revision "\$EXPECTED_REVISION"/gu)].length,
    1,
    'the Android consumer must pass the requested revision in GitHub'
  )

  assert.ok(
    !publishedNativeWorkflow.includes(`ref: \${{ inputs.revision }}`),
    'published-release verification must use current hardened tooling instead of executing scripts from an older release'
  )

  assert.match(
    publishedNativeWorkflow,
    /apple-cloud:[\s\S]*?runs-on: ubuntu-latest[\s\S]*?xcode-native-verify-rn-/u,
    'private Apple verification retains its Cloud launcher'
  )

  assert.match(
    publishedNativeWorkflow,
    /monitor-apple-cloud:[\s\S]*?XCODE_CLOUD_WORKFLOW_NAME: Published Native Release Checks[\s\S]*?monitor-xcode-cloud\.mjs/u,
    'private Apple verification retains its Cloud monitor'
  )

  assert.ok(
    xcodeCloudMonitor.includes("completionStatus === 'SUCCEEDED'"),
    'the Xcode Cloud monitor must fail closed on unsuccessful builds'
  )

  assert.match(publishedNativeWorkflow, /apple-public:[\s\S]*private == false[\s\S]*runs-on: xcode-27/u)

  const publicAppleJob = publishedNativeWorkflow.split('  apple-public:\n')[1]
  assert.doesNotMatch(publicAppleJob, /^\s*SWIFT_VERSION\s*:/mu, 'Xcode owns the Swift language version')
  assertOrderedCommands(publicAppleJob, 'published Apple package versions', [
    `LUMEN_SWIFT_PACKAGE_VERSION: \${{ inputs.swift-version }}`,
    'run-native-checks.sh published "$REACT_NATIVE_VERSION" "$LUMEN_SWIFT_PACKAGE_VERSION" "$EXPECTED_REVISION"'
  ])

  assertOrderedCommands(xcodeCloudChecks, 'published Apple checks', [
    'published)',
    'check:react-native-native-release:ios',
    'swift_url=https://github.com/santi020k/lumen\n',
    'if [[ "$swift_version" != [0-6].* && "$swift_version" != *-* ]]',
    'swift_url=https://github.com/santi020k/lumen-swift',
    'smoke-swift-package-candidate.mjs',
    '--url "$swift_url"',
    '--version "$swift_version"'
  ])

  assert.ok(
    nativeSmokeSource.includes('check:npm-release-provenance'),
    'the published npm consumer must validate provenance'
  )

  assert.match(
    nativeSmokeSource,
    /runStreaming\(\s*['"]xcodebuild/u,
    'the iOS consumer must stream verbose xcodebuild output without a fixed buffer'
  )

  assert.ok(
    nativeSmokeSource.includes("stdio: 'inherit'"),
    'the native smoke test must expose streamed build diagnostics'
  )

  assert.ok(
    npmProvenanceSource.includes("['audit', 'signatures', '--json']"),
    'the provenance checker must verify npm signatures'
  )

  assert.ok(
    npmProvenanceSource.includes('resolvedDependencies'),
    'the provenance checker must inspect the signed source revision'
  )
})

test('published Compose artifacts bind checksums and POM metadata to the release tag', () => {
  assert.ok(
    publishedNativeWorkflow.includes('node scripts/check-maven-release-artifacts.mjs'),
    'the published-native workflow must verify Maven artifacts'
  )

  assert.ok(
    publishedNativeWorkflow.includes('--version "$COMPOSE_VERSION"'),
    'the Maven verifier must use the requested Compose version'
  )

  assert.match(
    composeBuildSource,
    /tasks\.register<Zip>\("centralPortalBundle"\)[\s\S]*dependsOn\("verifyMavenPublication"\)/u,
    'the Central bundle must run local publication verification before upload'
  )

  assert.ok(
    composeBuildSource.includes('check-maven-pom-metadata.mjs'),
    'the local publication gate must use the structural POM metadata checker'
  )
})

test('release validation does not schedule removed native qualification checks', async () => {
  const manifest = JSON.parse(await readFile(resolve(repositoryRoot, 'package.json'), 'utf8'))
  const releaseScope = await readFile(resolve(repositoryRoot, 'scripts/release-scope.mjs'), 'utf8')
  const ciWorkflow = await readFile(resolve(repositoryRoot, '.github/workflows/ci.yml'), 'utf8')
  const removed =
    /(?:check|test)(?::|-)native-(?:consumer-evidence|consumer-readiness|device-evidence|device-readiness|stability-soak|stability-readiness|stable-readiness)/u

  for (const name of Object.keys(manifest.scripts)) assert.doesNotMatch(name, removed)

  for (const surface of [
    manifest.scripts.validate,
    manifest.scripts['validate:repo'],
    releaseScope,
    ciWorkflow,
    canaryWorkflow,
    npmWorkflow,
    composeWorkflow
  ]) {
    assert.doesNotMatch(surface, removed)
  }
})

test('Compose instrumentation prepares an awake unlocked emulator before real Back input', () => {
  assertOrderedCommands(ciWorkflow, 'Compose emulator input readiness', [
    'if [[ "$booted" != "true" ]]',
    '"$adb" shell svc power stayon true',
    '"$adb" shell settings put system screen_off_timeout 2147483647',
    '"$adb" shell input keyevent 224',
    '"$adb" shell wm dismiss-keyguard',
    "run_phase 'Compose instrumentation' ./gradlew connectedDebugAndroidTest"
  ])

  assert.ok(ciWorkflow.includes(`\${{ runner.temp }}/lumen-emulator.log`))

  assert.ok(ciWorkflow.includes(`\${{ runner.temp }}/lumen-emulator-power.log`))
})

test('the starter refresh follows npm verification and proposes only a reviewed update', async () => {
  const workflow = await readWorkflow('astro-starter.yml')
  assert.doesNotMatch(workflow, /task-cache-(?:path|key):/u)
  const verification = npmWorkflow.indexOf('Verify published npm package family')
  const dispatch = npmWorkflow.indexOf('gh workflow run astro-starter.yml')

  assert.ok(verification >= 0 && dispatch > verification)
  assert.match(npmWorkflow.slice(verification, dispatch), /if: steps\.publish\.outcome == 'success'/u)
  assert.match(workflow, /github\.ref == 'refs\/heads\/main'/u)
  assert.match(workflow, /registry\/release-manifest\.json/u)
  assert.match(workflow, /npm view --prefer-online/u)
  assert.match(workflow, /pnpm install --frozen-lockfile[\s\S]+pnpm run check[\s\S]+pnpm run build/u)
  assert.ok(workflow.includes('pnpm run build\n          pnpm run audit:site'))
  assert.match(workflow, /capture-astro-starter\.mjs[\s\S]+actions\/upload-artifact@[\s\S]+gh pr create --base main/u)
  assert.doesNotMatch(workflow, /gh pr merge|git push origin main|prepare-astro-listing/u)
})
