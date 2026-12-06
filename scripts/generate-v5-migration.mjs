import assert from 'node:assert/strict'
import { readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { validateContractApproval } from './contract-approval.mjs'

const isRepositoryReferencePath = path =>
  !path.startsWith('/') && !path.includes('..') && !path.includes('\\') && !path.includes('\0') && !isAbsolute(path)

const validateChange = async (change, validateReference) => {
  assert.ok(['adoption', 'breaking'].includes(change.kind))

  for (const field of ['id', 'currentContract', 'replacement', 'migration']) {
    assert.ok(typeof change[field] === 'string' && change[field].trim())
  }

  for (const field of ['docs', 'evidence', 'packages', 'tests']) {
    assert.ok(
      Array.isArray(change[field]) &&
        change[field].length > 0 &&
        change[field].every(item => typeof item === 'string' && item.trim()),
      `Contract change ${change.id} requires a non-empty ${field} array`
    )
  }

  for (const field of ['signals', 'extensions']) {
    assert.ok(Array.isArray(change[field]) && change[field].every(item => typeof item === 'string' && item.trim()))
  }

  for (const path of [...change.docs, ...change.evidence]) {
    assert.ok(isRepositoryReferencePath(path))

    await validateReference(path)
  }
}

const createFilesystemReferenceValidator = async root => {
  const canonicalRoot = await realpath(root)

  return async path => {
    const resolvedReference = await realpath(resolve(canonicalRoot, path))
    const relativeReference = relative(canonicalRoot, resolvedReference)

    assert.ok(
      relativeReference &&
        relativeReference !== '..' &&
        !relativeReference.startsWith(`..${sep}`) &&
        !isAbsolute(relativeReference),
      `Contract reference escapes repository: ${path}`
    )

    assert.ok((await stat(resolvedReference)).isFile(), `Missing contract reference: ${path}`)
  }
}

export const validateLumen5Contract = async (contract, root, { validateReference } = {}) => {
  assert.equal(contract.schemaVersion, 1)

  assert.equal(contract.targetVersion, '5.0.0')

  assert.equal(contract.publication, 'unverified', 'Bundled contracts cannot establish registry availability')

  assert.ok(['draft', 'approved'].includes(contract.status), 'status must be draft or approved')

  assert.equal(contract.swiftApiBaseline, 'v4.4.0', 'The v5 Swift baseline must be v4.4.0')

  assert.deepEqual(validateContractApproval(contract), [], 'Lumen 5 approval validation failed')

  assert.ok(
    contract.npmPublicationVersions &&
      typeof contract.npmPublicationVersions === 'object' &&
      !Array.isArray(contract.npmPublicationVersions),
    'The v5 publication set is required'
  )

  assert.equal(contract.npmPublicationVersions['@santi020k/lumen'], '5.0.0')

  for (const [name, version] of Object.entries(contract.npmPublicationVersions)) {
    assert.match(name, /^@santi020k\/lumen(?:-[a-z-]+)?$/u)

    assert.match(version, /^\d+\.\d+\.\d+$/u)
  }

  assert.ok(Array.isArray(contract.changes) && contract.changes.length > 0)

  assert.equal(new Set(contract.changes.map(change => change.id)).size, contract.changes.length)

  const checkReference = validateReference ?? (await createFilesystemReferenceValidator(root))

  for (const change of contract.changes) await validateChange(change, checkReference)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(import.meta.dirname, '..')
  const source = await readFile(resolve(root, 'registry/lumen-5-contract.json'), 'utf8')

  await validateLumen5Contract(JSON.parse(source), root)

  const target = resolve(root, 'packages/lumen/v5-migration.json')

  if (process.argv.includes('--check')) {
    assert.equal(await readFile(target, 'utf8'), source, 'Stale v5 contract. Run pnpm run generate:v5-migration.')
  } else await writeFile(target, source)

  process.stdout.write('lumen: v5 contract and references are current\n')
}
