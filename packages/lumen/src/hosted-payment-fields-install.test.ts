import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { addLumenRegistryItem } from './installer.js'

// The installer resolves its templates from a file URL, so it runs in Node rather than the jsdom
// environment the helper's own tests need, where `URL` comes from jsdom.
test.each(['astro', 'react', 'elements'] as const)('installs the payment theme helper for %s', async target => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-payment-fields-'))

  try {
    const result = await addLumenRegistryItem('hosted-payment-fields', { cwd: directory, target })

    expect(result.files).toContain('src/lumen/hosted-payment-fields.ts')

    const source = await readFile(join(directory, 'src/lumen/hosted-payment-fields.ts'), 'utf8')

    expect(source).toContain('export const toStripeAppearance')
    expect(source).not.toMatch(/from '@stripe\//u)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
