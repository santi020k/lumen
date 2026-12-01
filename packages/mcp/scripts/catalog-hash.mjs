import { createHash } from 'node:crypto'

// Approving a bundled major contract must not change the catalog hash of the reviewed snapshot.
const contractFields = ['migrationV5', 'migrationV6']

const withoutApproval = contract => {
  const migration = structuredClone(contract)

  migration.status = 'draft'

  delete migration.approval

  return migration
}

export const createCatalogHash = payload => {
  const normalized = { ...payload }

  for (const field of contractFields) {
    if (normalized[field] !== undefined) normalized[field] = withoutApproval(normalized[field])
  }

  return createHash('sha256').update(JSON.stringify(normalized)).digest('hex')
}
