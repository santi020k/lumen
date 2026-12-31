import { availableParallelism, totalmem } from 'node:os'

// Members come from quality.yml as fixed script paths and modes, so a plain join is the
// command to rerun.
export const memberCommand = member => ['bash', ...member].join(' ')

const web = mode => ['scripts/pre-push-web.sh', mode]
const apple = mode => ['scripts/pre-push-apple.sh', mode]
const android = mode => ['scripts/pre-push-android.sh', mode]
const compatibility = web('compatibility')

// Exclusive resources. A check never overlaps another check that holds one of its resources.
// - workspace: package builds and their readers. Compatibility, coverage, the web suites and both
//   React Native package checks rebuild packages, and the others pack or serve those outputs.
// - gradle: the Compose and Android playground builds, outputs and Gradle daemons.
// - simulator: the iPhone, iPad and Watch UI tests stay one at a time, as before.
// - figma: the Figma plugin's generated, packaged and native verification outputs.
// Playwright clears test-results/ when it starts, so scheduled members keep their native capture
// roots in .cache/native-captures/ instead (see scheduleEnvironment) and browser suites may overlap
// them. Each capture root is a fresh mktemp directory, so the captures never share one.
export const scheduleEnvironment = { LUMEN_SCHEDULED_CAPTURES: '1' }
// Compatibility rebuilds every package. After a failed rebuild its outputs are suspect, so the
// checks that read them are skipped, as the old step order did, and run on the retry.
const built = [compatibility]

// Approximate minutes from local pushes only order work. Both device checks start first.
// A warm Rust run can finish in about a minute after Clippy. That lets longer workspace
// checks start earlier while Rust can fill the next free slot on either device's completion.
export const platformChecks = [
  { member: apple('captures'), minutes: 31, resources: ['simulator'] },
  { member: android('device'), minutes: 25, resources: ['gradle'] },
  { member: compatibility, minutes: 5, resources: ['workspace'] },
  { member: ['scripts/pre-push-rust.sh', 'tests'], minutes: 1 },
  { member: web('mcp'), minutes: 1, resources: ['workspace'], needs: built },
  { member: web('coverage'), minutes: 2, resources: ['workspace'], needs: built },
  { member: web('interactions'), minutes: 0.5, resources: ['workspace'], needs: built },
  { member: web('frameworks'), minutes: 3.4, resources: ['workspace', 'figma'], needs: built },
  // The old combined run took 11.3 minutes. Budget it across five independently retryable
  // suites. All keep the workspace lock because Playwright clears the results directory.
  { member: web('a11y'), minutes: 6, resources: ['workspace'], needs: built },
  { member: web('editorial'), minutes: 1, resources: ['workspace'], needs: built },
  { member: web('product-workflows'), minutes: 2, resources: ['workspace'], needs: built },
  { member: web('portable-editorial'), minutes: 1, resources: ['workspace'], needs: built },
  { member: web('rendered-audit'), minutes: 1.3, resources: ['workspace'], needs: built },
  { member: apple('consumers'), minutes: 3.1, resources: ['workspace', 'figma'], needs: built },
  { member: android('packages'), minutes: 8, resources: ['gradle', 'workspace', 'figma'], needs: built },
  { member: apple('watch'), minutes: 6, resources: ['simulator'] },
  // The React Native accessibility check also writes test-results/react-native-components, but
  // it holds the workspace, so no browser suite runs beside it.
  { member: ['scripts/pre-push-react-native.sh'], minutes: 3.2, resources: ['workspace'], needs: built }
]

const GiB = 1024 ** 3

// Three checks at once fit 12 or more cores with 22 GiB or more. Smaller machines keep the
// two-at-a-time limit of the earlier pairs.
export const platformJobs = (cores = availableParallelism(), memory = totalmem()) =>
  cores >= 12 && memory >= 22 * GiB ? 3 : Math.max(1, Math.min(2, cores))

// The members listed in quality.yml must be exactly the scheduled checks, so a check can never be
// dropped from the hook or run without its resources and prerequisites.
export function platformPlan(members) {
  const policy = new Map(platformChecks.map(check => [memberCommand(check.member), check]))
  const listed = members.map(memberCommand)
  const unknown = listed.filter(name => !policy.has(name))
  const missing = [...policy.keys()].filter(name => !listed.includes(name))
  const repeated = listed.filter((name, index) => listed.indexOf(name) !== index)
  if (unknown.length || missing.length || repeated.length) {
    const problems = [
      ['unknown', unknown],
      ['missing', missing],
      ['repeated', repeated]
    ].flatMap(([kind, names]) => (names.length ? [`${kind}: ${names.join(', ')}`] : []))
    throw new Error(`quality.yml and scripts/lib/push-schedule.mjs list different checks (${problems.join('; ')})`)
  }
  const of = member => policy.get(memberCommand(member))
  return {
    name: memberCommand,
    estimate: member => of(member).minutes,
    resources: member => of(member).resources,
    needs: member => of(member).needs?.map(memberCommand)
  }
}
