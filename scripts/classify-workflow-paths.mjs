import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { appendFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const sharedConfiguration =
  /^(package\.json|pnpm-workspace\.yaml|turbo\.json|quality\.yml|\.quality-version|scripts\/(?:classify-workflow-paths|release-scope|version-packages)(?:\.test)?\.mjs|scripts\/(?:prepare-publication|workflow-scope\.test)\.mjs)$/u
const dependencyFiles =
  /^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|apps\/[^/]+\/package\.json|packages\/[^/]+\/package\.json)$/u
const swiftApiBaseline = /^registry\/swift-(?:(?:fonts|icons|phone|tokens|widget)-)?api-baseline\.json$/u
const swiftApiTools =
  /^scripts\/(?:check-swift-api-baseline|swift-api-products(?:\.test)?|swift-destination-builds|smoke-swift-package-candidate)\.mjs$/u
const packedConsumer =
  /^scripts\/(?:smoke-consumer-packages|react-hook-form-consumer|starter-consumer|consumer-cli-workflows|consumer-mcp-recipes|consumer-records-browser|consumer-focus-browser|consumer-linters)\.mjs$/u
const nativeCaptureInput =
  /^(?:scripts\/(?:verify-phone-captures|native-capture-retry)\.sh$|apps\/docs\/(?:public\/native-components\/|scripts\/(?:sync-native-component-captures|capture-stable-frame|frame-stability)\.mjs$|src\/data\/(?:native-component-captures\.json|native-components\.ts|arkui-components\.generated\.ts)$))/u
const astroStarter = /^examples\/astro-starter\//u

const publicPackageNames = new Map([
  ['astro', '@santi020k/lumen-astro'],
  ['core', '@santi020k/lumen-core'],
  ['dots', '@santi020k/lumen-dots'],
  ['elements', '@santi020k/lumen-elements'],
  ['eslint-plugin-lumen', '@santi020k/eslint-plugin-lumen'],
  ['lumen-biome', '@santi020k/lumen-biome'],
  ['icons-brand', '@santi020k/lumen-icons-brand'],
  ['lumen', '@santi020k/lumen'],
  ['mcp', '@santi020k/lumen-mcp'],
  ['react', '@santi020k/lumen-react'],
  ['react-hook-form', '@santi020k/lumen-react-hook-form'],
  ['react-native', '@santi020k/lumen-react-native'],
  ['tokens', '@santi020k/lumen-tokens']
])

const matchesAny = (paths, patterns) => paths.some(path => patterns.some(pattern => pattern.test(path)))
const appleChecks = ['swift', 'react-native', 'captures', 'visual', 'framework-visual']
const webAppleChecks = ['visual', 'framework-visual']

/**
 * Inputs no Apple gate reads: the spelling configuration, and tests of repository scripts. Tests of the
 * workflow tooling, and tests whose name says that they cover Apple, native, release or screenshot code,
 * still select their gates.
 * @param {string} path
 */
const isOutsideAppleChecks = path =>
  path === 'tilde.toml' ||
  /^packages\/core\/src\/.+\.test\.ts$/u.test(path) ||
  path === 'scripts/canary-browser-matrix.mjs' ||
  path === 'scripts/incremental-release-canary.json' ||
  (/^scripts\/(?:[^/]+\/)*[^/]+\.test\.mjs$/u.test(path) &&
    !/apple|swift|xcode|app-store|playground|native|phone|capture|screenshot|visual|release|workflow/u.test(path))

// Shared tooling and unknown paths qualify every Apple surface. Only explicitly owned paths narrow it.
const appleScopeRules = [
  {
    // The simulator frame sampler and comparator both use the locked Sharp version.
    pattern: /^pnpm-(?:lock|workspace)\.yaml$/u,
    checks: ['captures', 'react-native', ...webAppleChecks]
  },
  {
    pattern:
      /^(?:package\.json|turbo\.json|quality\.yml|tsconfig[^/]*\.json|eslint\.config\.js|pawl\.config\.ts|biome\.json|vitest\.config\.ts)$/u,
    checks: appleChecks
  },
  { pattern: /^(?:\.github|scripts|registry|tokens|icons|flags|maps)\//u, checks: appleChecks },
  { pattern: /^packages\/(?:core|tokens)\//u, checks: appleChecks },
  {
    pattern: /^(?:Package\.(?:swift|resolved)|packages\/(?:swift|swift-widget)\/|apps\/playground-apple\/)/u,
    checks: ['swift', 'captures']
  },
  { pattern: /^apps\/docs\/package\.json$/u, checks: ['captures', ...webAppleChecks] },
  { pattern: /^(?:packages\/react-native\/|apps\/playground-react-native\/)/u, checks: ['react-native', 'visual'] },
  { pattern: /^(?:apps\/playground-(?:arkui|harmony)|packages\/arkui)\//u, checks: [] },
  {
    pattern: /^packages\/(?:elements|lumen|react)\//u,
    checks: webAppleChecks
  },
  { pattern: /^packages\/(?:astro|dots|icons-brand|react-hook-form|templates)\//u, checks: ['visual'] },
  {
    pattern: nativeCaptureInput,
    checks: ['captures', 'visual']
  },
  { pattern: /^docs\/(?:native-components|playgrounds|ai-usage)\.md$/u, checks: ['swift'] },
  { pattern: /^(?:apps\/docs\/|docs\/|[A-Z][A-Z_]*\.md$)/u, checks: ['visual'] },
  { pattern: /^apps\/next-smoke\//u, checks: ['framework-visual'] },
  // The framework screenshots build the Next host with React and Elements.
  // The two visual suites share their baseline pin and Playwright settings.
  {
    pattern:
      /^(?:tests\/frameworks\/|tests\/visual\/baselines\.json$|playwright(?:\.(?:frameworks|shared))?\.config\.ts$)/u,
    checks: webAppleChecks
  },
  {
    pattern:
      /^(?:apps\/(?:dots|figma-plugin|motion|templates)\/|examples\/astro-starter\/|figma\/|tests\/(?:a11y|editorial|figma|fixtures|frameworks|motion|product-workflows|rendered-audit|visual)\/|playwright(?:\.[^/]*)?\.config\.ts$)/u,
    checks: ['visual']
  },
  // The docs show the Compose and Rust packages; no Apple build compiles them.
  {
    pattern: /^(?:packages\/(?:compose|dioxus|gpui|gpui-ce|gpui-fonts|gpui-theme)\/|apps\/playground-android\/)/u,
    checks: ['visual']
  },
  {
    pattern: /^(?:packages\/mcp\/|skills\/|plugins\/|\.claude-plugin\/|\.changeset\/[^/]+\.md$|llms\.txt$|LICENSE$)/u,
    checks: []
  }
]

/** @param {readonly string[]} paths @param {{ full?: boolean, deferred?: boolean }} options */
export const classifyApplePaths = (paths, { full = false, deferred = false } = {}) => {
  const matches = paths
    .filter(path => !isOutsideAppleChecks(path))
    .map(path => appleScopeRules.filter(rule => rule.pattern.test(path)))
  const unknown = matches.some(rules => rules.length === 0)
  let selected = new Set(full || unknown ? appleChecks : matches.flat().flatMap(rule => rule.checks))
  let reason = 'owned-inputs'

  if (deferred) {
    selected = new Set()

    reason = 'draft-release'
  } else if (full) reason = 'release-or-manual'
  else if (unknown) reason = 'unmapped-input'

  return {
    captures: selected.has('captures'),
    'framework-visual': selected.has('framework-visual'),
    // A development PR may touch every surface. Its next delta can still be narrow.
    full: !deferred && (full || unknown),
    'react-native': selected.has('react-native'),
    reason,
    swift: selected.has('swift'),
    visual: selected.has('visual')
  }
}

/** @param {{ eventName?: string, headRef?: string, headRepository?: string, repository?: string }} context */
export const requiresFullAppleChecks = ({ eventName, headRef, headRepository, repository }) =>
  eventName === 'workflow_dispatch' ||
  Boolean(repository && headRepository === repository && /^release\//u.test(headRef ?? ''))

/**
 * A draft release pull request is still being assembled, and each push to it would start the full
 * macOS qualification again. It waits until the pull request is ready for review: that event, and
 * every push after it, runs every Apple gate on the revision that can merge. A draft can't merge.
 * @param {{ draft?: boolean, eventName?: string, headRef?: string, headRepository?: string, repository?: string }} context
 */
export const defersAppleChecks = context =>
  context.eventName === 'pull_request' && context.draft === true && requiresFullAppleChecks(context)

// Mirrors the CI workflow trigger: every pull request that targets main.
/** @param {{ eventName?: string, baseRef?: string }} context */
export const isCiPullRequest = ({ eventName, baseRef }) => eventName === 'pull_request' && baseRef === 'main'

/**
 * CI shards the accessibility suite for every pull request except a release, which leaves it to the
 * canaries. Without a known head branch, or on any same-repository `release/` branch, the canaries keep it.
 * @param {{ baseRef?: string, eventName?: string, headRef?: string, headRepository?: string, repository?: string }} context
 */
export const ciRunsAccessibility = context =>
  isCiPullRequest(context) &&
  Boolean(context.headRef && context.headRepository && context.repository) &&
  !requiresFullAppleChecks(context)

export const changedPaths = (base, head, cwd = process.cwd()) => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  // Generated assets and both sides of renames put major releases over Node's default 1 MiB.
  const git = args => execFileSync('git', args, { cwd, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const revision = ref => git(['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]).trim()
  const comparison = `${revision(base)}...${revision(head)}`

  return git(['diff', '--no-renames', '--name-only', '-z', comparison]).split('\0').filter(Boolean)
}

export const classifyChangedNpmPackages = paths => {
  const packages = new Set()

  const requiresEveryPackage = matchesAny(paths, [
    sharedConfiguration,
    /^package\.json$/u,
    /^pnpm-workspace\.yaml$/u,
    /^turbo\.json$/u,
    packedConsumer,
    /^scripts\/check-bundle-size(?:\.test)?\.mjs$/u,
    /^scripts\/lib\/bundle-size\.mjs$/u,
    /^scripts\/(check-publish-dry-run|sync-registry|validate-registry)\.mjs$/u,
    /^\.github\/workflows\/ci\.yml$/u
  ])

  if (requiresEveryPackage) return [...publicPackageNames.values()].sort()

  for (const path of paths) {
    const match = /^packages\/([^/]+)\//u.exec(path)
    const packageName = match ? publicPackageNames.get(match[1]) : undefined

    if (packageName) packages.add(packageName)
  }

  return [...packages].sort()
}

export const classifyCiPaths = (paths, { releasePullRequest = false } = {}) => {
  const compatibility = matchesAny(paths, [
    /^apps\/(next-smoke|templates)\//u,
    /^packages\/(astro|core|dots|elements|icons-brand|lumen|mcp|react|react-hook-form|templates|tokens)\//u,
    /^registry\//u,
    /^scripts\/lib\/bundle-size\.mjs$/u,
    packedConsumer,
    /^scripts\/(check-bundle-size(?:\.test)?|check-framework-contracts|check-publish-dry-run|sync-registry|validate-registry)\.mjs$/u,
    /^(?:eslint\.config\.js|pawl\.config\.ts|biome\.json)$/u,
    /^tsconfig[^/]*\.json$/u,
    /^vitest\.config\.ts$/u,
    sharedConfiguration,
    ...(releasePullRequest ? [] : [/^pnpm-lock\.yaml$/u])
  ])

  const mcp = matchesAny(paths, [
    /^\.github\/workflows\/(?:deploy-mcp|sync-claude-plugin)\.yml$/u,
    /^scripts\/check-(?:hosted-mcp(?:\.test)?|claude-plugin-release)\.mjs$/u,
    /^\.github\/scripts\/(?:stage|sync)-claude-plugin\.sh$/u,
    /^scripts\/(?:stage-claude-plugin|package-plugin(?:-release)?|sync-plugin-mcp-version)(?:\.test)?\.mjs$/u,
    /^(skills|plugins|\.claude-plugin)\//u,
    /^scripts\/(?:generate-plugin-package|check-plugin-package|plugin-contract\.test|evaluate-ai-agents(?:\.test)?)\.mjs$/u,
    /^scripts\/(?:lib\/plugin-(?:archive|contract)\.mjs|schemas\/agent-[^/]+\.json)$/u,
    /^docs\/(?:agent-benchmarks|ai-usage|claude-code-plugin|harmonyos)\.md$/u,
    /^registry\/lumen-[67]-contract\.json$/u,
    /^packages\/(astro|core|elements|lumen|mcp|react|tokens)\//u,
    // The MCP snapshot bundles native adapter sources, brand icons, and lumen-dioxus contracts from the
    // crate reference, README, manifest, sources, and stylesheet.
    /^packages\/(?:arkui|compose|icons-brand|react-native|swift|swift-widget)\//u,
    /^Package\.swift$/u,
    /^packages\/dioxus\/(?:Cargo\.toml|README\.md|docs\/components\/[^/]+\.md|src\/|assets\/)/u,
    /^packages\/gpui-theme\/(?:Cargo\.toml|README\.md|themes\/|src\/)/u,
    /^scripts\/(?:lib\/dioxus-catalog\.mjs|sync-dioxus-version\.mjs|sync-gpui-version\.mjs)$/u,
    /^(?:fonts|icons|tokens)\//u,
    /^registry\/(?:lumen\.registry|native-components|release-manifest|web-api-baseline)\.json$/u,
    /^apps\/docs\/src\/data\/(?:site-themes|docs|native-components|arkui-components\.generated)\.ts$/u,
    /^apps\/playground-harmony\/README\.md$/u,
    /^packages\/gpui\/(?:README\.md|src\/lib\.rs)$/u,
    /^llms\.txt$/u,
    /^tsconfig[^/]*\.json$/u,
    /^vitest\.config\.ts$/u,
    sharedConfiguration
  ])

  const playwright = matchesAny(paths, [
    /^scripts\/(android-capture-scope|capture-references)\.mjs$/u,
    packedConsumer,
    astroStarter,
    /^\.github\/actions\/setup-playwright\//u,
    /^apps\/(docs|dots|figma-plugin|motion|templates)\//u,
    /^packages\/(astro|core|dots|elements|icons-brand|lumen|react|react-hook-form|templates)\//u,
    /^tests\/(a11y|editorial|product-workflows|rendered-audit|figma|frameworks|motion|visual)\//u,
    /^tests\/fixtures\/(editorial|product-workflows|portable-editorial|delivery)\//u,
    /^playwright(?:\.[^/]*)?\.config\.ts$/u,
    /^scripts\/(measure-route-delivery|check-route-runtime|check-component-css-rendering)\.mjs$/u,
    /^\.github\/workflows\/ci\.yml$/u,
    sharedConfiguration
  ])

  const reactNativeCaptures = matchesAny(paths, [
    /^scripts\/(android-capture-scope|capture-references)\.mjs$/u,
    /^apps\/playground-react-native\//u,
    /^packages\/(core|react-native|tokens)\//u,
    /^tokens\//u,
    nativeCaptureInput,
    /^scripts\/generate-platform-tokens\.mjs$/u,
    /^\.github\/workflows\/ci\.yml$/u,
    sharedConfiguration
  ])

  const nativeContracts = matchesAny(paths, [
    /^apps\/playground-(android|apple|react-native)\//u,
    /^packages\/(arkui|compose|core|react-native|swift|swift-widget|tokens)\//u,
    /^tokens\//u,
    swiftApiBaseline,
    swiftApiTools,
    /^registry\/(compose-api-classification|lumen-(?:6|7)-contract|native-api-baseline|native-components|wear-api-classification)\.json$/u,
    nativeCaptureInput,
    /^scripts\/(check-compose-api-classification|check-wear-api-classification|check-native-api-baseline|generate-platform-tokens)\.mjs$/u,
    /^Package\.swift$/u,
    /^\.github\/workflows\/(ci|publish-compose)\.yml$/u,
    sharedConfiguration
  ])

  const apple = matchesAny(paths, [
    /^apps\/playground-apple\//u,
    /^packages\/(swift|swift-widget|tokens)\//u,
    /^tokens\//u,
    swiftApiBaseline,
    swiftApiTools,
    /^registry\/(lumen-(?:6|7)-contract|native-api-baseline)\.json$/u,
    nativeCaptureInput,
    /^scripts\/(check-native-api-baseline|check-playground-apple-release(?:\.test)?|generate-platform-tokens)\.mjs$/u,
    /^\.github\/scripts\/monitor-xcode-cloud(?:\.test)?\.mjs$/u,
    /^Package\.swift$/u,
    /^\.github\/workflows\/(ci|monitor-playground-(apple|macos)|release-playground-(apple|macos))\.yml$/u,
    sharedConfiguration
  ])

  const android = matchesAny(paths, [
    /^apps\/playground-android\//u,
    /^packages\/(compose|tokens)\//u,
    /^tokens\//u,
    /^registry\/(compose-api-classification|native-api-baseline|wear-api-classification)\.json$/u,
    nativeCaptureInput,
    /^scripts\/(android-capture-scope|capture-references|check-compose-api-classification|check-wear-api-classification|check-native-api-baseline|generate-platform-tokens)\.mjs$/u,
    /^\.github\/workflows\/(ci|publish-compose)\.yml$/u,
    sharedConfiguration
  ])

  const bundleSize = matchesAny(paths, [
    /^packages\/(astro|core|elements|lumen|react)\//u,
    /^scripts\/check-bundle-size(?:\.test)?\.mjs$/u,
    /^scripts\/lib\/bundle-size\.mjs$/u,
    sharedConfiguration
  ])

  const consumerPackages = matchesAny(paths, [
    /^packages\/(astro|core|dots|elements|icons-brand|lumen|react|react-hook-form)\//u,
    packedConsumer,
    sharedConfiguration
  ])

  const frameworkContracts = matchesAny(paths, [
    /^packages\/(astro|core|elements|lumen|react)\//u,
    /^scripts\/(check-framework-contracts|generate-critical-web-css)\.mjs$/u,
    sharedConfiguration
  ])

  return {
    android,
    apple,
    'bundle-size': bundleSize,
    compatibility,
    'consumer-packages': consumerPackages,
    dependencies: !releasePullRequest && matchesAny(paths, [dependencyFiles]),
    'framework-contracts': frameworkContracts,
    mcp,
    'native-contracts': nativeContracts,
    'npm-packages': JSON.stringify(classifyChangedNpmPackages(paths)),
    playwright,
    'react-native-captures': reactNativeCaptures
  }
}

/**
 * `ciPullRequest` marks a pull request that the CI workflow also validates at the same
 * revision. The `ci-*` outputs then name the canary gates CI already runs for these paths,
 * so each shared gate executes once per revision instead of once per workflow.
 *
 * @param {readonly string[]} paths
 * @param {{ manual?: boolean, ciPullRequest?: boolean, ciAccessibility?: boolean }} options
 */
export const classifyCanaryPaths = (paths, { manual = false, ciPullRequest = false, ciAccessibility = false } = {}) => {
  if (manual) {
    return {
      browser: true,
      'ci-accessibility': false,
      'ci-browser': false,
      'ci-compose': false,
      'ci-preflight': false,
      compose: true,
      'consumer-packages': true,
      native: true,
      'npm-packages': JSON.stringify([...publicPackageNames.values()].sort()),
      'react-native': true,
      swift: true,
      web: true,
      'web-contracts': true
    }
  }

  const consumerStaging = /^scripts\/stage-v7-consumers(?:\.test)?\.mjs$/u
  const web = matchesAny(paths, [
    consumerStaging,
    astroStarter,
    /^\.github\/actions\/setup-playwright\//u,
    /^packages\/(astro|core|dots|elements|icons-brand|lumen|mcp|react|react-hook-form|react-native|templates|tokens)\//u,
    /^apps\/(docs|dots|next-smoke|playground-react-native|templates)\//u,
    /^docs\/(native-compatibility|native-device-validation|playgrounds|web-consumer-validation)\.md$/u,
    swiftApiBaseline,
    /^registry\/(compose-api-classification|lumen-[67]-contract|native-api-baseline|release-manifest|wear-api-classification|web-api-baseline|web-consumer-evidence)\.json$/u,
    packedConsumer,
    /^scripts\/(check-approved-release-revision(?:\.test)?|check-coordinated-release-revision(?:\.test)?|check-release-contract(?:\.test)?|contract-approval|check-maven-(pom-metadata|release-artifacts)(?:\.test)?|maven-pom-metadata|check-npm-release-provenance(?:\.test)?|check-published-package-family(?:\.test)?|check-package-majors(?:\.test)?|check-playground-eas-version(?:\.test)?|check-react-native-peer-docs(?:\.test)?|check-release-workflows\.test|check-web-api-baseline(?:\.test)?|check-web-consumer-evidence(?:\.test)?|generate-release-manifest(?:\.test)?|smoke-react-native-native-package)\.mjs$/u,
    /^scripts\/prepare-packed-react-native-canary\.mjs$/u,
    /^\.github\/workflows\/(publish-compose|publish-dioxus|publish-gpui|publish-gpui-ce|publish-gpui-fonts|publish-gpui-theme|release|release-canary|verify-native-release)\.yml$/u,
    sharedConfiguration
  ])

  const swift = matchesAny(paths, [
    /^Package\.swift$/u,
    /^packages\/(swift|swift-widget|tokens)\//u,
    /^apps\/playground-apple\//u,
    /^apps\/docs\/src\/data\/platforms\.ts$/u,
    /^docs\/(ai-usage|native-components|playgrounds)\.md$/u,
    /^tokens\//u,
    swiftApiBaseline,
    swiftApiTools,
    /^registry\/(lumen-(?:6|7)-contract|release-manifest)\.json$/u,
    /^scripts\/(check-release-contract(?:\.test)?|contract-approval|check-playground-apple-release(?:\.test)?|check-swift-source-compatibility(?:\.test)?|generate-platform-tokens|generate-release-manifest|smoke-react-native-native-package|sync-swift-version(?:\.test)?)\.mjs$/u,
    /^\.github\/scripts\/monitor-xcode-cloud(?:\.test)?\.mjs$/u,
    /^\.github\/workflows\/(monitor-playground-(apple|macos)|release-canary|release-playground-(apple|macos)|verify-native-release)\.yml$/u,
    sharedConfiguration
  ])

  const compose = matchesAny(paths, [
    /^packages\/(compose|tokens)\//u,
    /^apps\/playground-android\//u,
    /^tokens\//u,
    /^registry\/(compose-api-classification|wear-api-classification|release-manifest)\.json$/u,
    /^scripts\/(check-approved-release-revision(?:\.test)?|check-compose-api-classification|check-coordinated-release-revision(?:\.test)?|check-maven-(pom-metadata|release-artifacts)(?:\.test)?|maven-pom-metadata|check-wear-api-classification|generate-platform-tokens|generate-release-manifest|smoke-react-native-native-package)\.mjs$/u,
    /^\.github\/workflows\/(release-canary|verify-native-release)\.yml$/u,
    sharedConfiguration
  ])

  const browser = matchesAny(paths, [
    astroStarter,
    /^scripts\/(?:canary-browser-matrix\.mjs|incremental-release-canary\.json)$/u,
    /^\.github\/workflows\/release-canary\.yml$/u,
    /^\.github\/actions\/setup-playwright\//u,
    /^apps\/(docs|dots|templates)\//u,
    /^packages\/(astro|core|dots|elements|icons-brand|lumen|react|react-hook-form|templates|tokens)\//u,
    /^tests\/(a11y|editorial|product-workflows|rendered-audit|motion|visual)\//u,
    /^tests\/fixtures\/(editorial|product-workflows|portable-editorial|delivery)\//u,
    /^playwright(?:\.[^/]*)?\.config\.ts$/u,
    /^scripts\/(measure-route-delivery|check-route-runtime|check-component-css-rendering)\.mjs$/u,
    sharedConfiguration
  ])

  const consumerPackages = matchesAny(paths, [
    /^packages\/(astro|core|dots|elements|icons-brand|lumen|react|react-hook-form)\//u,
    packedConsumer,
    sharedConfiguration
  ])

  const webContracts = matchesAny(paths, [
    consumerStaging,
    /^packages\/(astro|core|dots|elements|icons-brand|lumen|react|react-hook-form)\//u,
    /^registry\/(web-api-baseline|web-consumer-evidence)\.json$/u,
    /^scripts\/check-web-(api-baseline|consumer-evidence)(?:\.test)?\.mjs$/u,
    sharedConfiguration
  ])

  const native = matchesAny(paths, [
    /^Package\.swift$/u,
    /^apps\/playground-(android|apple|react-native)\//u,
    /^packages\/(compose|core|react-native|swift|swift-widget|tokens)\//u,
    /^tokens\//u,
    swiftApiBaseline,
    swiftApiTools,
    /^registry\/(compose-api-classification|lumen-(?:6|7)-contract|native-api-baseline|wear-api-classification)\.json$/u,
    /^scripts\/prepare-packed-react-native-canary\.mjs$/u,
    /^scripts\/stage-swift-package(?:\.test)?\.mjs$/u,
    /^\.github\/(?:scripts\/(?:stage|sync)-swift-package\.sh|workflows\/sync-swift-package\.yml)$/u,
    sharedConfiguration
  ])

  const reactNative = matchesAny(paths, [
    /^apps\/playground-react-native\//u,
    /^packages\/(core|react-native|tokens)\//u,
    /^tokens\//u,
    /^scripts\/prepare-packed-react-native-canary\.mjs$/u,
    sharedConfiguration
  ])

  const ci = classifyCiPaths(paths)

  return {
    browser,
    'ci-accessibility': ciPullRequest && ciAccessibility && ci.playwright,
    'ci-browser': ciPullRequest && ci.playwright,
    'ci-compose': ciPullRequest && ci.android,
    'ci-preflight': ciPullRequest,
    compose,
    'consumer-packages': consumerPackages,
    native,
    'npm-packages': JSON.stringify(classifyChangedNpmPackages(paths)),
    'react-native': reactNative,
    swift,
    web,
    'web-contracts': webContracts
  }
}

// Dots imports docs components, routes and assets. Docs imports the Dots Studio redirect.
// Narrow only paths owned by one site. New or shared paths require both measurements.
export function classifyPerformancePaths(paths) {
  const docsOnly = /^(?:examples\/astro-starter\/|apps\/docs\/src\/pages\/(?:docs|guides|starters)\/)/u
  // The shared redirect imports lib/studio-links. Keep helpers in both site scopes.
  const dotsOnly = /^apps\/dots\/(?:src\/(?:pages|data)\/|public\/)/u
  return {
    docs: !paths.length || !paths.every(path => dotsOnly.test(path)),
    dots: !paths.length || !paths.every(path => docsOnly.test(path))
  }
}

const parseArguments = arguments_ => {
  const [workflow, ...rest] = arguments_
  const values = new Map()

  for (let index = 0; index < rest.length; index += 2) {
    values.set(rest[index], rest[index + 1])
  }

  return { values, workflow }
}

const runCli = async () => {
  const { values, workflow } = parseArguments(process.argv.slice(2))

  assert.ok(['ci', 'canary', 'apple', 'performance'].includes(workflow), 'Unexpected workflow')

  const base = values.get('--base')
  const head = values.get('--head')
  const output = values.get('--output')

  assert.ok(output, '--output is required')

  const manual = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch'
  let paths = []

  if (!manual) {
    assert.ok(base && head, '--base and --head are required for pull requests')

    paths = changedPaths(base, head)
  }

  let classification

  if (workflow === 'apple') {
    const context = {
      draft: process.env.PULL_REQUEST_DRAFT === 'true',
      eventName: process.env.GITHUB_EVENT_NAME,
      headRef: process.env.HEAD_REF,
      headRepository: process.env.HEAD_REPOSITORY,
      repository: process.env.GITHUB_REPOSITORY
    }

    const draft = defersAppleChecks(context)
    const preview = draft && process.env.APPLE_PREVIEW === 'true'
    classification = classifyApplePaths(paths, {
      deferred: draft && !preview,
      full: requiresFullAppleChecks(context) && !preview
    })
    if (!classification.full && classification.reason === 'owned-inputs' && process.env.APPLE_FORCE !== 'true') {
      const { appleFeedback } = await import('./apple-feedback.mjs')
      Object.assign(classification, appleFeedback(paths, base, head))
    }
  } else if (workflow === 'performance') {
    classification = classifyPerformancePaths(paths)
  } else if (workflow === 'ci') {
    classification = classifyCiPaths(paths, { releasePullRequest: process.env.IS_RELEASE_PR === 'true' })
  } else {
    const context = {
      baseRef: process.env.BASE_REF,
      eventName: process.env.GITHUB_EVENT_NAME,
      headRef: process.env.HEAD_REF,
      headRepository: process.env.HEAD_REPOSITORY,
      repository: process.env.GITHUB_REPOSITORY
    }

    classification = classifyCanaryPaths(paths, {
      ciAccessibility: ciRunsAccessibility(context),
      ciPullRequest: isCiPullRequest(context),
      manual
    })
  }

  await appendFile(
    output,
    `${Object.entries(classification)
      .map(([name, value]) => `${name}=${value}`)
      .join('\n')}\n`
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli()
}
