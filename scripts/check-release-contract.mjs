// Validates the major-release contract that matches the current umbrella package version.
import assert from 'node:assert/strict'
import { readFile, realpath, stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { validateContractApproval } from './contract-approval.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')
const changeKinds = new Set(['adoption', 'breaking'])
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const isNonEmptyString = value => typeof value === 'string' && value.trim().length > 0

const isRepositoryPath = value =>
  isNonEmptyString(value) &&
  !isAbsolute(value) &&
  !value.includes('\\') &&
  !value.includes(':') &&
  !value.includes('\0') &&
  value.split('/').every(segment => segment && segment !== '.' && segment !== '..')

const validateStringArray = (value, label) => {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isNonEmptyString)) {
    return [`${label} must be a non-empty string array.`]
  }

  return new Set(value).size === value.length ? [] : [`${label} must not contain duplicates.`]
}

const validatePathArray = (value, label) => {
  const failures = validateStringArray(value, label)

  if (failures.length > 0) return failures

  return value
    .filter(path => !isRepositoryPath(path))
    .map(path => `${label} must reference files inside the repository: ${path}`)
}

export const parseReleaseMajor = version => {
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/u.exec(version ?? '')

  if (!match) throw new Error(`The release version must be semantic: ${String(version)}`)

  return Number.parseInt(match[1], 10)
}

export const releaseContractPath = major => `registry/lumen-${major}-contract.json`

const validateChange = (change, index) => {
  if (!isRecord(change)) return [`changes[${index}] must be an object.`]

  const label = isNonEmptyString(change.id) ? change.id : `changes[${index}]`
  const failures = []

  if (!isNonEmptyString(change.id) || !/^[a-z][a-z0-9-]*$/u.test(change.id)) {
    failures.push(`${label}.id must be a lowercase kebab-case identifier.`)
  }

  if (!changeKinds.has(change.kind)) failures.push(`${label}.kind must be adoption or breaking.`)

  for (const field of ['currentContract', 'replacement', 'migration']) {
    if (!isNonEmptyString(change[field])) failures.push(`${label}.${field} must be a non-empty string.`)
  }

  failures.push(
    ...validateStringArray(change.packages, `${label}.packages`),
    ...validatePathArray(change.docs, `${label}.docs`),
    ...validatePathArray(change.evidence, `${label}.evidence`)
  )

  return failures
}

const validateMetadata = (contract, major, requireApproved) => {
  const failures = []
  const targetVersion = `${major}.0.0`

  if (contract.schemaVersion !== 1) failures.push('schemaVersion must be 1.')

  if (contract.targetVersion !== targetVersion) failures.push(`targetVersion must be ${targetVersion}.`)

  if (!['draft', 'approved'].includes(contract.status)) failures.push('status must be draft or approved.')

  if (requireApproved && contract.status !== 'approved') {
    failures.push(`The Lumen ${major} release requires an approved contract.`)
  }

  if (contract.publication !== 'unverified') {
    failures.push('publication must be unverified; bundled contracts cannot establish registry availability.')
  }

  if (contract.documentation !== undefined) {
    failures.push(...validatePathArray(contract.documentation, 'documentation'))
  }

  return failures
}

const validateChanges = value => {
  const changes = Array.isArray(value) ? value : []
  const failures = changes.length === 0 ? ['changes must be a non-empty array.'] : []
  const identifiers = changes.filter(isRecord).map(change => change.id)

  if (new Set(identifiers).size !== identifiers.length) failures.push('changes must not contain duplicate ids.')

  failures.push(...changes.flatMap((change, index) => validateChange(change, index)))

  return failures
}

export const validateReleaseContract = (contract, { major, requireApproved = false }) => {
  if (!isRecord(contract)) return [`The Lumen ${major} contract must be an object.`]

  return [
    ...validateMetadata(contract, major, requireApproved),
    ...validateChanges(contract.changes),
    ...validateContractApproval(contract)
  ]
}

export const releaseContractReferences = contract => {
  if (!isRecord(contract)) return []

  const changes = Array.isArray(contract.changes) ? contract.changes.filter(isRecord) : []
  const documentation = Array.isArray(contract.documentation) ? contract.documentation : []

  const references = [
    ...documentation,
    ...changes.flatMap(change =>
      ['docs', 'evidence'].flatMap(field => (Array.isArray(change[field]) ? change[field] : []))
    )
  ]

  return [...new Set(references.filter(isRepositoryPath))]
}

const validateReferencedFile = async (root, referencedPath) => {
  try {
    const path = await realpath(resolve(root, referencedPath))
    const relativePath = relative(root, path)

    if (relativePath === '..' || relativePath.startsWith(`..${sep}`) || isAbsolute(relativePath)) {
      return [`Referenced file must stay inside the repository: ${referencedPath}.`]
    }

    return (await stat(path)).isFile() ? [] : [`Referenced path must be a file: ${referencedPath}.`]
  } catch {
    return [`Referenced file does not exist: ${referencedPath}.`]
  }
}

export const validateReleaseContractReferences = async (contract, repository = repositoryRoot) => {
  const root = await realpath(repository)
  const failures = await Promise.all(
    releaseContractReferences(contract).map(path => validateReferencedFile(root, path))
  )

  return failures.flat()
}

const readArgument = name => {
  const index = process.argv.indexOf(name)

  if (index === -1) return

  const value = process.argv[index + 1]

  assert.ok(value && !value.startsWith('--'), `${name} requires a value`)

  return value
}

const run = async () => {
  const repository = resolve(readArgument('--repository') ?? repositoryRoot)

  const version =
    readArgument('--version') ??
    JSON.parse(await readFile(resolve(repository, 'packages/lumen/package.json'), 'utf8')).version

  const major = parseReleaseMajor(version)
  const contractPath = releaseContractPath(major)
  let source

  try {
    source = await readFile(resolve(repository, contractPath), 'utf8')
  } catch (error) {
    throw new Error(`Lumen ${version} requires the ${contractPath} release contract.`, { cause: error })
  }

  const contract = JSON.parse(source)

  const failures = [
    ...validateReleaseContract(contract, { major, requireApproved: process.argv.includes('--require-approved') }),
    ...(await validateReleaseContractReferences(contract, repository))
  ]

  assert.deepEqual(failures, [], `Lumen ${major} contract validation failed:\n${failures.join('\n')}`)

  process.stdout.write(`Validated the ${contract.status} Lumen ${major} contract for ${version}.\n`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run()
