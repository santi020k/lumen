import { describe, expect, test as it } from 'vitest'

import { describeRetiredLumenMigration } from './retired-migrations.js'

describe('retired lumen migrate versions', () => {
  it.each(['v2', 'v3', 'v4'])('points the %s migration to the Lumen 5 CLI', version => {
    expect(describeRetiredLumenMigration(version)).toContain(`npx @santi020k/lumen@5 migrate ${version} --dry-run`)
  })

  it('points the v5 migration to the Lumen 6 CLI', () => {
    expect(describeRetiredLumenMigration('v5')).toContain('npx @santi020k/lumen@6 migrate v5 --dry-run')
  })

  it.each(['v6', 'v7', undefined, 'next'])('sends %s to lumen doctor and the v7 consumer audit', version => {
    const message = describeRetiredLumenMigration(version)

    expect(message).toContain('lumen doctor and lumen audit-consumer . --version 7.0.0')
    expect(message).toContain('docs/migrating-v6-to-v7.md')
  })
})
