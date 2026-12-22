import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const outputs = [
  'packages/lumen/styles/critical.css',
  'packages/astro/styles/critical.css',
  'packages/react/styles/critical.css',
  'packages/elements/styles/critical.css'
]

test('critical CSS outputs stay identical, focused, and materially smaller', async () => {
  const [canonical, ...copies] = await Promise.all(outputs.map(output => readFile(path.join(root, output), 'utf8')))
  const full = await readFile(path.join(root, 'packages/lumen/styles.css'), 'utf8')

  assert.ok(copies.every(copy => copy === canonical))

  assert.match(canonical, /\.ui-button/u)

  assert.match(canonical, /\.ui-data-table/u)

  assert.match(canonical, /lumen-date-picker\.ui-date-picker-field\s*\{\s*display: block;/u)

  assert.match(canonical, /\.ui-table-wrap--records/u)

  assert.match(canonical, /\.ui-table__label/u)

  // The base theme-font rule names the portrait root, but none of its component rules may load.
  assert.doesNotMatch(canonical, /\.ui-animated-portrait(?:__|\s*\{)/u)

  assert.match(canonical, /\.ui-animated-portrait,/u)

  assert.ok(Buffer.byteLength(canonical) < Buffer.byteLength(full) * 0.7)
})

test('critical Select styles retain the inherited direction definitions they consume', async () => {
  for (const output of outputs) {
    const styles = await readFile(path.join(root, output), 'utf8')

    assert.match(styles, /background-position: var\(--_ui-select-chevron,/u)

    assert.match(styles, /\[dir="rtl"\]\s*\{\s*--_ui-select-chevron:/u)

    assert.match(styles, /\[dir="ltr"\]\s*\{\s*--_ui-select-chevron:/u)
  }
})

test('critical Skeleton styles retain the keyframes used by every animation variant', async () => {
  for (const output of outputs) {
    const styles = await readFile(path.join(root, output), 'utf8')

    assert.match(styles, /animation: ui-skeleton-pulse/u)

    assert.match(styles, /@keyframes ui-skeleton-pulse\s*\{/u)

    assert.match(styles, /@keyframes ui-shimmer\s*\{/u)
  }
})

test('critical Skeleton styles stop looping under reduced motion without the full sheet override', async () => {
  for (const output of outputs) {
    const styles = await readFile(path.join(root, output), 'utf8')

    // The rule may list the loading overlay beside the skeleton itself.
    assert.match(
      styles,
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.ui-skeleton(?:,[^{]+)? \{\s*animation: none;/u
    )
  }
})
