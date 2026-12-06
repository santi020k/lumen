import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import test from 'node:test'

import {
  parseReleaseMajor,
  releaseContractPath,
  releaseContractReferences,
  validateReleaseContract,
  validateReleaseContractReferences
} from './check-release-contract.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')
const checkerPath = resolve(import.meta.dirname, 'check-release-contract.mjs')
const reviewedRevision = 'a'.repeat(40)

const readContract = async major =>
  JSON.parse(await readFile(resolve(repositoryRoot, releaseContractPath(major)), 'utf8'))

const lumen5Contract = await readContract(5)
const lumen6Contract = await readContract(6)

const createDraft = (contract = lumen6Contract) => {
  const draft = structuredClone(contract)

  draft.status = 'draft'

  delete draft.approval

  return draft
}

const createApproved = (contract = lumen6Contract) => ({
  ...createDraft(contract),
  status: 'approved',
  approval: {
    approver: 'Santiago Molina (release owner)',
    date: '2026-10-03',
    decision: 'Publish the reviewed major release contract.',
    reviewedRevision,
    evidence: [
      `https://github.com/santi020k/lumen/commit/${reviewedRevision}`,
      'https://github.com/santi020k/lumen/pull/200'
    ]
  }
})

const writeRepository = async (contract, version) => {
  const directory = await mkdtemp(resolve(tmpdir(), 'lumen-release-contract-'))
  const major = parseReleaseMajor(version)

  await mkdir(resolve(directory, 'packages/lumen'), { recursive: true })

  await mkdir(resolve(directory, 'registry'), { recursive: true })

  await writeFile(resolve(directory, releaseContractPath(major)), JSON.stringify(contract))

  for (const path of releaseContractReferences(contract)) {
    await mkdir(dirname(resolve(directory, path)), { recursive: true })

    await writeFile(resolve(directory, path), 'Reviewed release fixture evidence\n')
  }

  // Written last because the contract can cite the umbrella manifest as evidence.
  await writeFile(resolve(directory, 'packages/lumen/package.json'), JSON.stringify({ version }))

  return directory
}

const runChecker = (directory, arguments_ = []) =>
  spawnSync(process.execPath, [checkerPath, '--repository', directory, ...arguments_], { encoding: 'utf8' })

test('resolves the contract path from the umbrella major version', () => {
  assert.equal(parseReleaseMajor('6.0.0'), 6)

  assert.equal(parseReleaseMajor('6.2.1-beta.1'), 6)

  assert.equal(releaseContractPath(6), 'registry/lumen-6-contract.json')

  for (const invalid of ['6', 'v6.0.0', '06.0.0', '', undefined]) {
    assert.throws(() => parseReleaseMajor(invalid), /must be semantic/)
  }
})

test('validates the current v6 draft without inventing approval', () => {
  assert.deepEqual(validateReleaseContract(createDraft(), { major: 6 }), [])

  assert.deepEqual(validateReleaseContract(createDraft(), { major: 6, requireApproved: true }), [
    'The Lumen 6 release requires an approved contract.'
  ])
})

test('the v6 draft documents the v5 to v6 migration guide and every removal area', () => {
  // The approval commit flips the status, so accept both states of the 6.0.0 contract.
  assert.ok(['draft', 'approved'].includes(lumen6Contract.status))

  assert.ok(lumen6Contract.documentation.includes('docs/migrating-v5-to-v6.md'))

  const removals = lumen6Contract.changes.filter(change => change.area === 'removed compatibility surfaces')
  const text = removals.map(change => `${change.currentContract} ${change.migration}`).join('\n')

  for (const removed of [
    'variant="glass"',
    'countries',
    'Lucide',
    'x alias',
    'LumenNamedTheme',
    'migrate v2',
    'v4',
    'deprecated-surface-glass',
    'deprecated-datatable-event',
    'UIPrimitives',
    'lumenColors',
    'lumenDarkChart',
    'resolveLumenDateLocale',
    'exportThemeFigmaVariables',
    'removed-core-export',
    'removed-icon-name'
  ]) {
    assert.ok(text.includes(removed), `The v6 contract must describe ${removed}`)
  }
})

test('validates the published v5 contract with the generic release rules', () => {
  assert.deepEqual(validateReleaseContract(lumen5Contract, { major: 5, requireApproved: true }), [])
})

test('accepts named human approval bound to the exact reviewed revision and decision record', () => {
  assert.deepEqual(validateReleaseContract(createApproved(), { major: 6, requireApproved: true }), [])
})

test('rejects approval records without attributable evidence', () => {
  const approved = createApproved()

  approved.approval = { reviewedRevision }

  const failures = validateReleaseContract(approved, { major: 6, requireApproved: true })

  assert.ok(failures.includes('approval.approver must be a non-empty string.'))

  assert.ok(failures.includes('approval.evidence must be a non-empty string array.'))

  const draftWithApproval = { ...createApproved(), status: 'draft' }

  assert.deepEqual(validateReleaseContract(draftWithApproval, { major: 6 }), [
    'Draft contract must not contain an approval record.'
  ])
})

test('rejects a contract that targets a different major', () => {
  assert.ok(validateReleaseContract(createDraft(), { major: 7 }).includes('targetVersion must be 7.0.0.'))
})

test('rejects malformed JSON shapes without throwing', () => {
  for (const invalid of [null, [], true, 'contract', {}, { changes: [null, 1, []] }]) {
    assert.ok(validateReleaseContract(invalid, { major: 6 }).length > 0)
  }

  const invalid = createDraft()

  invalid.publication = 'published'

  invalid.changes[0].kind = 'removal'

  invalid.changes[0].packages = []

  invalid.changes[1].id = invalid.changes[0].id

  invalid.changes[2].docs = ['../outside.md']

  invalid.changes[3].evidence = ['/etc/passwd']

  invalid.documentation = ['docs/a.md', 'docs/a.md']

  const failures = validateReleaseContract(invalid, { major: 6 })

  for (const expected of [
    /publication must be unverified/,
    /\.kind must be adoption or breaking/,
    /\.packages must be a non-empty string array/,
    /changes must not contain duplicate ids/,
    /\.docs must reference files inside the repository: \.\.\/outside\.md/,
    /\.evidence must reference files inside the repository: \/etc\/passwd/,
    /documentation must not contain duplicates/
  ]) {
    assert.ok(
      failures.some(failure => expected.test(failure)),
      `Expected ${expected} in:\n${failures.join('\n')}`
    )
  }
})

test('checks referenced files inside the repository and rejects escaping symlinks', async () => {
  const directory = await writeRepository(createDraft(), '6.0.0')
  const outside = await mkdtemp(resolve(tmpdir(), 'lumen-release-contract-outside-'))

  try {
    assert.deepEqual(await validateReleaseContractReferences(createDraft(), directory), [])

    const [first] = releaseContractReferences(createDraft())

    await rm(resolve(directory, first))

    assert.deepEqual(await validateReleaseContractReferences(createDraft(), directory), [
      `Referenced file does not exist: ${first}.`
    ])

    await writeFile(resolve(outside, 'secret.md'), 'Outside secret\n')

    await symlink(resolve(outside, 'secret.md'), resolve(directory, first))

    assert.deepEqual(await validateReleaseContractReferences(createDraft(), directory), [
      `Referenced file must stay inside the repository: ${first}.`
    ])
  } finally {
    await rm(directory, { force: true, recursive: true })

    await rm(outside, { force: true, recursive: true })
  }
})

test('the CLI validates the contract matching the umbrella major and enforces approval on demand', async () => {
  const draftDirectory = await writeRepository(createDraft(), '6.1.2')
  const approvedDirectory = await writeRepository(createApproved(), '6.1.2')

  try {
    const draft = runChecker(draftDirectory)

    assert.equal(draft.status, 0, draft.stderr)

    assert.match(draft.stdout, /Validated the draft Lumen 6 contract for 6\.1\.2/)

    const required = runChecker(draftDirectory, ['--require-approved'])

    assert.notEqual(required.status, 0)

    assert.match(required.stderr, /The Lumen 6 release requires an approved contract/)

    const approved = runChecker(approvedDirectory, ['--require-approved'])

    assert.equal(approved.status, 0, approved.stderr)

    const missing = runChecker(approvedDirectory, ['--version', '7.0.0', '--require-approved'])

    assert.notEqual(missing.status, 0)

    assert.match(missing.stderr, /requires the registry\/lumen-7-contract\.json release contract/)
  } finally {
    await rm(draftDirectory, { force: true, recursive: true })

    await rm(approvedDirectory, { force: true, recursive: true })
  }
})
