// cspell:words objecttype
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'

import { releaseContractReferences, validateReleaseContract } from './check-release-contract.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')

const readArgument = name => {
  const index = process.argv.indexOf(name)

  if (index === -1) return

  const value = process.argv[index + 1]

  assert.ok(value && !value.startsWith('--'), `${name} requires a value`)

  return value
}

const repository = resolve(readArgument('--repository') ?? repositoryRoot)
const versionArgument = readArgument('--version')
const requireCurrentApproval = process.argv.includes('--require-current-approval')

const version =
  versionArgument ?? JSON.parse(await readFile(resolve(repository, 'packages/lumen/package.json'), 'utf8')).version

assert.match(
  version ?? '',
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/,
  'The release version must be semantic'
)

const major = Number.parseInt(version.split('.')[0], 10)
const initialMajorVersion = `${major}.0.0`
const approvalVersion = requireCurrentApproval ? initialMajorVersion : version

if (!requireCurrentApproval && (major < 2 || version !== initialMajorVersion)) {
  process.stdout.write(`Approved release revision integrity is not required for ${version}.\n`)

  process.exit(0)
}

const publishedTag = spawnSync('git', ['rev-parse', '--verify', `v${version}^{commit}`], {
  cwd: repository,
  encoding: 'utf8'
})

if (publishedTag.status === 0 && !requireCurrentApproval) {
  process.stdout.write(`Approved release revision integrity was already enforced before v${version} was published.\n`)

  process.exit(0)
}

const contractArgument = readArgument('--contract') ?? `registry/lumen-${major}-contract.json`

const contractPath = resolve(repository, contractArgument)

const contractRelativePath = relative(repository, contractPath).split(sep).join('/')

const candidateRef = readArgument('--candidate-ref') ?? 'HEAD'
const releaseLabel = `Lumen ${major}`

assert.ok(
  contractRelativePath.length > 0 &&
    contractRelativePath !== '..' &&
    !contractRelativePath.startsWith('../') &&
    !isAbsolute(contractRelativePath),
  'The approval contract must be inside the release repository'
)

const runGit = (arguments_, label) => {
  const result = spawnSync('git', arguments_, {
    cwd: repository,
    encoding: 'utf8',
    // The v6 MCP snapshot is about 15 MB; keep generous headroom for catalog growth.
    maxBuffer: 64 * 1024 * 1024
  })

  assert.equal(result.status, 0, label)

  return result.stdout.trim()
}

const workingTreeStatus = runGit(
  ['status', '--porcelain=v1', '--untracked-files=all'],
  'Could not inspect the publication working tree'
)

assert.equal(
  workingTreeStatus,
  '',
  `Initial ${releaseLabel} publication requires a clean working tree with no tracked or untracked changes`
)

const resolveCommit = (reference, label) => {
  const result = spawnSync('git', ['rev-parse', '--verify', `${reference}^{commit}`], {
    cwd: repository,
    encoding: 'utf8'
  })

  assert.equal(result.status, 0, `Could not resolve ${label} ref ${reference}`)

  const revision = result.stdout.trim()

  assert.match(revision, /^[\da-f]{40}$/i, `${label} ref must resolve to a full Git commit`)

  return revision.toLowerCase()
}

const candidateRevision = resolveCommit(candidateRef, 'publication candidate')

const validateCandidateReferences = references => {
  if (references.length === 0) return

  const requests = references.map(path => {
    assert.ok(!path.includes('\0'), `Referenced path must not contain NUL bytes: ${path}`)

    return `${candidateRevision}:${path}\0`
  })

  // Git replies in input order. Only a single NUL-terminated blob response per path is valid.
  const objectCheck = spawnSync('git', ['cat-file', '--batch-check=%(objecttype)', '--follow-symlinks', '-Z'], {
    cwd: repository,
    encoding: 'utf8',
    input: requests.join('')
  })

  assert.equal(objectCheck.status, 0, 'Could not inspect candidate file references')

  const responses = objectCheck.stdout.split('\0')

  for (const [index, path] of references.entries()) {
    assert.equal(responses[index], 'blob', `Referenced file does not exist: ${path}.`)
  }

  assert.equal(responses.length, references.length + 1, 'Unexpected number of Git object responses')

  assert.equal(responses.at(-1), '', 'Unterminated Git object response')
}

const contract = JSON.parse(
  runGit(
    ['show', `${candidateRevision}:${contractRelativePath}`],
    `Could not read the candidate ${releaseLabel} contract`
  )
)

assert.equal(contract.targetVersion, approvalVersion, `${releaseLabel} contract must target ${approvalVersion}`)

assert.equal(contract.status, 'approved', `Initial ${releaseLabel} publication requires an approved contract`)

if (major >= 6) {
  const failures = validateReleaseContract(contract, { major, requireApproved: true })

  assert.deepEqual(failures, [], `${releaseLabel} contract validation failed:\n${failures.join('\n')}`)

  validateCandidateReferences(releaseContractReferences(contract))
}

assert.match(
  contract.approval?.reviewedRevision ?? '',
  /^[\da-f]{40}$/i,
  'The approved contract requires a full reviewed candidate revision'
)

const reviewedReference = contract.approval.reviewedRevision

const localReviewedRevision = spawnSync('git', ['rev-parse', '--verify', `${reviewedReference}^{commit}`], {
  cwd: repository,
  encoding: 'utf8'
})

if (localReviewedRevision.status !== 0) {
  const fetch = spawnSync('git', ['fetch', '--no-tags', '--depth=1', 'origin', reviewedReference], {
    cwd: repository,
    encoding: 'utf8'
  })

  assert.equal(fetch.status, 0, `Could not fetch approved candidate ref ${reviewedReference}`)
}

const reviewedRevision = resolveCommit(reviewedReference, 'approved candidate')

const changedFiles = runGit(
  ['diff', '--name-only', reviewedRevision, candidateRevision, '--'],
  'Could not inspect changes after the approved candidate revision'
)
  .split('\n')
  .filter(Boolean)
  .sort()

const migrationField = `migrationV${major}`

// Generated snapshots that bundle each major contract under migrationV<major> and must change only by
// the approval record.
const migrationMirrorsByMajor = {
  6: ['packages/mcp/data/lumen-data.json'],
  7: ['packages/mcp/data/lumen-data.json']
}

const migrationMirrors = migrationMirrorsByMajor[major] ?? []
const allowedFiles = new Set([contractRelativePath, ...migrationMirrors])

assert.ok(
  changedFiles.includes(contractRelativePath) && changedFiles.every(path => allowedFiles.has(path)),
  `Only the contract approval record may change after the reviewed ${releaseLabel} candidate revision`
)

const reviewedContract = JSON.parse(
  runGit(
    ['show', `${reviewedRevision}:${contractRelativePath}`],
    `Could not read the reviewed ${releaseLabel} contract`
  )
)

assert.equal(reviewedContract.status, 'draft', `The reviewed ${releaseLabel} candidate contract must be draft`)

assert.equal(
  reviewedContract.approval,
  undefined,
  `The reviewed ${releaseLabel} candidate contract must not contain approval metadata`
)

const approvalNeutralContract = structuredClone(contract)

approvalNeutralContract.status = 'draft'

delete approvalNeutralContract.approval

assert.deepEqual(
  approvalNeutralContract,
  reviewedContract,
  `Only status and approval metadata may change inside the ${releaseLabel} contract after review`
)

for (const mirrorPath of migrationMirrors) {
  const exists = spawnSync('git', ['cat-file', '-e', `${reviewedRevision}:${mirrorPath}`], { cwd: repository })

  assert.equal(exists.status, 0, `Required migration mirror is missing from the reviewed revision: ${mirrorPath}`)

  const reviewed = JSON.parse(
    runGit(['show', `${reviewedRevision}:${mirrorPath}`], 'Could not read reviewed migration mirror')
  )
  const candidate = JSON.parse(
    runGit(['show', `${candidateRevision}:${mirrorPath}`], 'Could not read candidate migration mirror')
  )

  assert.deepEqual(
    reviewed[migrationField],
    reviewedContract,
    'Reviewed migration mirrors must match the reviewed contract'
  )

  assert.deepEqual(candidate[migrationField], contract, 'Candidate migration mirrors must match the approved contract')

  const neutral = structuredClone(candidate)

  neutral[migrationField] = approvalNeutralContract

  assert.deepEqual(neutral, reviewed, 'Only approval metadata may change in generated migration mirrors')
}

process.stdout.write(
  `Approved ${releaseLabel} candidate ${reviewedRevision} has only the ${contractRelativePath} approval delta and verified generated mirrors.\n`
)
