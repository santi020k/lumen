import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { decideDelivery, parseArguments, readLiveRevision, runGuard } from './deployment-guard.mjs'

const head = 'a'.repeat(40)
const older = 'b'.repeat(40)
const newer = 'c'.repeat(40)

const workflow = name => readFile(new URL(`../workflows/${name}`, import.meta.url), 'utf8')

const respond =
  (body, status = 200) =>
  async () =>
    new Response(body, { status })

test('only the head of main may deploy, and a live match only repeats the checks', () => {
  for (const target of ['docs', 'dots', 'mcp']) {
    assert.equal(decideDelivery({ mainHead: head, revision: head, target }).action, 'deploy')

    assert.equal(decideDelivery({ live: older, mainHead: head, revision: head, target }).action, 'deploy')

    assert.equal(decideDelivery({ live: head, mainHead: head, revision: head, target }).action, 'verify')

    assert.equal(decideDelivery({ force: true, live: head, mainHead: head, revision: head, target }).action, 'deploy')

    // A retry of an older run must never replace a newer deployment, even with force.
    for (const live of [undefined, older, newer, head])
      assert.equal(decideDelivery({ force: true, live, mainHead: newer, revision: head, target }).action, 'stale')
  }
})

test('missing or malformed live evidence never skips a deployment', () => {
  for (const live of [undefined, '', 'main', head.toUpperCase(), `${head}0`, 42, null])
    assert.equal(decideDelivery({ live, mainHead: head, revision: head, target: 'dots' }).action, 'deploy')
})

test('the guard rejects unknown targets and partial revisions', () => {
  assert.throws(() => decideDelivery({ mainHead: head, revision: head, target: 'site' }), /Unknown deployment/u)

  assert.throws(() => decideDelivery({ mainHead: head, revision: head.slice(0, 12), target: 'mcp' }), /full/u)

  assert.throws(() => decideDelivery({ mainHead: 'main', revision: head, target: 'mcp' }), /main head/u)
})

test('live release records count only when they answer with a full revision', async () => {
  const url = 'https://example.test/release.json'

  assert.equal(await readLiveRevision(url, respond(JSON.stringify({ revision: head }))), head)

  assert.equal(await readLiveRevision(url, respond(JSON.stringify({ revision: head }), 404)), undefined)

  assert.equal(await readLiveRevision(url, respond('<html>')), undefined)

  assert.equal(await readLiveRevision(url, respond('null')), undefined)

  assert.equal(await readLiveRevision(url, respond(JSON.stringify({ revision: 'deadbeef' }))), undefined)

  assert.equal(
    await readLiveRevision(url, async () => {
      throw new Error('offline')
    }),
    undefined
  )

  // Adversarial length: a huge non-JSON body is rejected without a backtracking parser.
  assert.equal(await readLiveRevision(url, respond(`{"revision":"${'a'.repeat(200_000)}"}`)), undefined)
})

test('the command line accepts only known options and HTTPS evidence', () => {
  assert.deepEqual(parseArguments(['--target', 'dots', '--live-url', 'https://dots.example/release.json']), {
    force: false,
    liveUrl: 'https://dots.example/release.json',
    onStale: 'fail',
    target: 'dots'
  })

  assert.equal(parseArguments(['--target', 'docs', '--on-stale', 'skip', '--force']).force, true)

  for (const argv of [
    [],
    ['--target', 'site'],
    ['--target'],
    ['--target', 'mcp', '--on-stale', 'ignore'],
    ['--target', 'mcp', '--live-url', 'http://mcp.example/release.json'],
    ['--target', 'mcp', '--live-url', 'https://user:secret@mcp.example/'],
    ['--target', 'mcp', '--bypass'],
    ['--target', 'mcp', 'extra'],
    ['--target', 'mcp', '--force', 'yes']
  ])
    assert.throws(() => parseArguments(argv), undefined, argv.join(' '))
})

test('the guard reports its action and fails stale runs only when asked to', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-deployment-guard-'))

  try {
    const scenarios = [
      { argv: ['--target', 'dots'], exitCode: 0, action: 'deploy', main: head },
      { argv: ['--target', 'docs', '--on-stale', 'skip'], exitCode: 0, action: 'stale', main: newer },
      { argv: ['--target', 'mcp'], exitCode: 1, action: 'stale', main: newer },
      {
        argv: ['--target', 'dots', '--live-url', 'https://dots.example/release.json'],
        exitCode: 0,
        action: 'verify',
        main: head
      }
    ]

    for (const [index, { action, argv, exitCode, main }] of scenarios.entries()) {
      const output = join(directory, `output-${index}`)
      const lines = []
      const result = await runGuard({
        argv,
        fetcher: respond(JSON.stringify({ revision: head })),
        output,
        readGit: args => (args.at(-1) === 'HEAD' ? head : main),
        write: text => lines.push(text)
      })

      assert.equal(result.action, action)

      assert.equal(result.exitCode, exitCode)

      assert.equal(await readFile(output, 'utf8'), `action=${action}\nrevision=${head}\n`)

      const success = action === 'stale' ? /^::warning::/u : /^::notice::/u
      assert.match(lines.join(''), exitCode ? /^::error::/u : success)
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('docs plan and delivery both stop stale revisions before secrets', async () => {
  const docs = await workflow('deploy-docs.yml')
  const plan = docs.split('  plan:\n')[1].split('  build:\n')[0]
  const deploy = docs.split('\n  deploy:\n')[1]

  assert.ok(plan.includes('            /.github/scripts/deployment-guard.mjs\n'))

  assert.match(plan, /deployment-guard\.mjs --target docs --on-stale skip/u)

  assert.match(plan, /steps\.guard\.outputs\.action == 'deploy' &&/u)

  // Re-running the failed delivery job skips the plan, so the delivery job repeats the guard.
  const guard = deploy.indexOf('deployment-guard.mjs --target docs\n')

  assert.ok(guard >= 0)

  assert.ok(guard < deploy.indexOf('tar -xzf'))

  // The default stale policy exits nonzero, stopping all later steps.
  const refresh = deploy.indexOf('gh api "repos/$GITHUB_REPOSITORY/commits/main"')
  assert.ok(refresh > guard && refresh < deploy.indexOf('quality deploy run'))
  const verify = deploy.split('\n  verify:\n')[1]
  assert.match(verify, /needs: deploy/u)
  assert.match(verify, /inspect-metadata/u)
  assert.match(verify, /docs-dots-switch.mjs check/u)
  assert.doesNotMatch(verify, /secrets\.|quality deploy run|deployments: write/u)

  // Both live checks retry at most three times and never sleep after the last attempt.
  const revision = verify.split('- name: Confirm the public revision before inspecting it\n')[1].split('\n\n')[0]
  const navigation = verify.split('- name: Confirm the live /dots page follows PUBLIC_DOTS_URL\n')[1].split('\n\n')[0]
  assert.match(revision, /for attempt in 1 2 3; do/u)
  assert.match(
    revision,
    /curl --fail --silent --show-error --max-time 30 https:\/\/lumen\.santi020k\.com\/release\.json/u
  )
  assert.match(revision, /test "\$\(jq -r \.revision <<< "\$live"\)" = "\$GITHUB_SHA"; then\n\s+exit 0/u)
  assert.match(revision, /done\n.*\n\s+exit 1$/u)
  for (const step of [revision, navigation]) {
    assert.match(step, /if \[ "\$attempt" -lt 3 \]; then sleep 10; fi/u)
    assert.doesNotMatch(step, /^\s+sleep /mu)
  }
  // The exact revision must match before the navigation check runs.
  assert.ok(verify.indexOf('release.json') < verify.indexOf('docs-dots-switch.mjs check'))
})

test('Dots builds once, delivers the verified archive and retries without rebuilding', async () => {
  const dots = await workflow('deploy-dots.yml')
  const plan = dots.split('  plan:\n')[1].split('  build:\n')[0]
  const build = dots.split('  build:\n')[1].split('\n  deploy:\n')[0]
  const deploy = dots.split('\n  deploy:\n')[1]

  assert.match(dots, /workflow_dispatch:/u)

  assert.doesNotMatch(dots, /\n {2}push:|workflow_run:|schedule:/u, 'Dots stays manual')

  assert.match(dots, /force:\n\s+description: [^\n]+\n\s+type: boolean\n\s+default: false/u)

  assert.match(plan, /\[\[ "\$REVISION" =~ \^\[0-9a-f\]\{40\}\$ \]\]/u)

  assert.match(plan, /deployment-guard\.mjs --target dots --on-stale fail/u)

  assert.match(plan, /--live-url "\$PUBLIC_DOTS_URL\/release\.json"/u)

  assert.doesNotMatch(plan, /environment:|secrets\.|setup-pnpm/u, 'the plan runs before approval and installs')

  assert.match(build, /needs: plan\n/u)

  assert.match(build, /if: needs\.plan\.outputs\.action == 'deploy'/u)

  assert.match(build, /environment: production/u)

  assert.doesNotMatch(build, /secrets\./u)

  assert.match(build, /check-approved-release-revision\.mjs/u)

  assert.ok(build.indexOf('lumen-dots-site build') < build.indexOf('docs-deployment-artifact.mjs record'))

  assert.match(build, /name: dots-deployment-\$\{\{ github\.run_attempt \}\}/u)

  assert.match(build, /retention-days: 7/u)

  assert.match(deploy, /needs: \[plan, build\]/u)

  assert.match(deploy, /environment:\n\s+name: production/u)

  assert.ok(deploy.includes('install: "false"'))
  assert.ok(deploy.includes('pnpm install --frozen-lockfile --ignore-scripts --fail-if-no-match'))
  assert.ok(deploy.includes("--filter='@santi020k/lumen-root>wrangler' --filter='@santi020k/lumen-dots-site>jsdom'"))

  assert.match(deploy, /artifact-ids: \$\{\{ needs\.build\.outputs\.artifact-id \}\}/u)

  assert.match(deploy, /EXPECTED_ARCHIVE_SHA256: \$\{\{ needs\.build\.outputs\.archive-sha256 \}\}/u)

  assert.doesNotMatch(deploy, /turbo run build|lumen-dots-site build|run-id:|github-token:/u)

  const order = [
    'check-approved-release-revision.mjs',
    'deployment-guard.mjs --target dots',
    'docs-deployment-artifact.mjs verify',
    'tar -xzf',
    'guard-live.mjs lumen/apps/dots:deploy',
    'wrangler pages deploy',
    'verify-deploy.mjs'
  ]
  let previous = -1

  for (const step of order) {
    const position = deploy.indexOf(step)

    assert.ok(position > previous, `Expected ${step} in the Dots delivery order`)

    previous = position
  }

  // A retry whose upload already reached production repeats only the live checks.
  const upload = deploy.split('- name: Deploy to Cloudflare Pages\n')[1].split('- name:')[0]

  assert.match(upload, /if: steps\.guard\.outputs\.action == 'deploy'/u)

  const verification = deploy.split('- name: Verify the public site serves this build\n')[1]

  assert.doesNotMatch(verification, /if:/u, 'the live checks run on every delivery attempt')

  assert.match(deploy, /--commit-hash="\$REVISION"/u)
})

test('MCP checks staleness and live evidence before approval and keeps its release order', async () => {
  const mcp = await workflow('deploy-mcp.yml')
  const [jobs, deployment] = mcp.split('  deploy:\n')
  const [publication, verification] = jobs.split('  verify:\n')

  assert.ok(publication && verification && deployment)

  assert.match(mcp, /workflow_run:\n\s+workflows: \[Release\]\n\s+branches: \[main\]/u)

  assert.match(mcp, /force:\n\s+description: [^\n]+\n\s+type: boolean\n\s+default: false/u)

  assert.match(publication, /deployment-guard\.mjs --target mcp --on-stale fail/u)

  assert.match(publication, /node scripts\/check-hosted-mcp\.mjs/u)

  assert.doesNotMatch(publication, /environment:|secrets\.|setup-pnpm/u)

  assert.ok(
    publication.indexOf('id: publication') < publication.indexOf('deployment-guard.mjs'),
    'unpublished revisions skip before the stale guard'
  )

  const skipped =
    /if: needs\.publication\.outputs\.published == 'true' && needs\.publication\.outputs\.current != 'true'/u

  // Validation and the workspace build run unprivileged before approval, only for revisions that deploy.
  assert.match(verification, /needs: publication\n/u)

  assert.match(verification, skipped)

  assert.doesNotMatch(verification, /environment:|secrets\.|wrangler|id-token|permissions:/u)

  assert.match(verification, /test "\$\(git rev-parse HEAD\)" = "\$REVISION"/u)

  const checks = verification.slice(verification.indexOf('pnpm run check:mcp-snapshot'))

  assert.ok(checks.includes("pnpm exec turbo run build --filter='./packages/*'"))
  for (const command of ['run typecheck', 'pawl check packages/mcp', 'lumen-mcp test', 'scripts/evaluate.mjs']) {
    assert.ok(checks.includes(`${command} &`))
  }
  assert.ok(checks.includes('for pid in "$types" "$lint" "$tests" "$evaluation"'))
  assert.ok(checks.includes('wait "$pid" || failed=1'))
  assert.ok(checks.includes('exit "$failed"'))

  // Production waits for verification, and a failed-upload retry reuses it instead of repeating it.
  assert.match(deployment, /needs: \[publication, verify\]\n/u)

  assert.match(deployment, skipped)

  assert.match(deployment, /environment: production/u)

  for (const repeated of ['check:mcp-snapshot', 'turbo run build', 'pawl check', 'run typecheck', 'evaluate.mjs']) {
    assert.ok(!deployment.includes(repeated), `production must not repeat ${repeated}`)
  }

  // A delivery-job retry rechecks the hosted catalog first and skips the upload when it is current.
  const hosted = deployment.indexOf('id: hosted')

  assert.ok(hosted >= 0 && hosted < deployment.indexOf('setup-pnpm'))

  assert.ok(deployment.includes('install: "false"'))
  assert.ok(deployment.includes("--filter='@santi020k/lumen-root>wrangler' --filter='@santi020k/lumen-mcp'"))
  assert.ok(deployment.indexOf('--published-only') < deployment.indexOf('setup-pnpm'))

  for (const step of [
    '--published-only',
    'setup-pnpm',
    'pnpm install --frozen-lockfile --ignore-scripts',
    'wrangler deploy'
  ]) {
    const position = deployment.indexOf(step)
    const condition = deployment.lastIndexOf("if: steps.hosted.outputs.current != 'true'", position)

    assert.ok(condition > hosted && condition < position, `${step} must skip when the catalog is already live`)
  }

  for (const gate of [
    'check-release-contract.mjs --require-approved',
    'check-approved-release-revision.mjs',
    'refs/tags/@santi020k/lumen-mcp@',
    'deployment-guard.mjs --target mcp --on-stale fail',
    'inputs.force == true && github.run_attempt',
    'test -n "$CLOUDFLARE_API_TOKEN"',
    'test -n "$CLOUDFLARE_ACCOUNT_ID"',
    'repos/$GITHUB_REPOSITORY/commits/main'
  ]) {
    assert.ok(deployment.includes(gate), `production keeps ${gate}`)

    assert.ok(deployment.indexOf(gate) < deployment.indexOf('wrangler deploy'), `${gate} runs before the upload`)
  }

  assert.match(deployment, /wrangler deploy --config wrangler\.mcp\.jsonc/u)

  assert.ok(deployment.lastIndexOf('node scripts/check-hosted-mcp.mjs') > deployment.indexOf('wrangler deploy'))

  // Only the check after the upload waits out edge propagation; pre-approval checks stay single-shot.
  assert.ok(deployment.lastIndexOf('node scripts/check-hosted-mcp.mjs --retry') > deployment.indexOf('wrangler deploy'))

  assert.ok(!publication.includes('--retry'))
  assert.ok(deployment.indexOf('--retry') > deployment.indexOf('wrangler deploy'))
})
