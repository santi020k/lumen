import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { listingCopy } from './starter-listing.mjs'

test('publishing kit contains only the reviewed descriptions, preserving paragraph breaks', async () => {
  const guide = await readFile(new URL('../../../docs/marketing/ASTRO_STARTER.md', import.meta.url), 'utf8')
  const listing = listingCopy(guide)

  assert.equal(listing.title, 'Lumen Astro Starter')
  assert.match(listing.short, /13 themes/u)
  assert.match(listing.description, /\n\nChoose Try Dots/u)
  assert.doesNotMatch(listing.description, /Screenshot order|Release checklist/u)
  assert.throws(() => listingCopy(guide + guide), /Expected one/u)
  assert.throws(() => listingCopy('### Short description\n\nMissing the rest.'), /Full description/u)
})
