import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  componentDeprecations,
  deprecatedExportNames,
  deprecatedStylesheets,
  directAstroModules,
  namedExportModules
} from '../packages/eslint-plugin-lumen/src/deprecations.js'
import {
  hasInternalSegment,
  isExportedSubpath,
  parseLumenSpecifier
} from '../packages/eslint-plugin-lumen/src/package-exports.js'
import {
  colorProperties,
  primitives,
  radiusTokens,
  spaceTokens
} from '../packages/eslint-plugin-lumen/src/preferences.js'
import { biomePluginPath, renderBiomePlugin } from './generate-lumen-linters.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))

/** Every Lumen npm package in the workspace, by name. */
const manifests = new Map(
  readdirSync(join(root, 'packages'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(join(root, 'packages', entry.name, 'package.json')))
    .map(entry => {
      const directory = join(root, 'packages', entry.name)

      return [JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8')), directory]
    })
    .filter(([manifest]) => parseLumenSpecifier(manifest.name) !== undefined)
    .map(([manifest, directory]) => [manifest.name, { directory, manifest }])
)

/** @param {string} specifier */
const isExported = specifier => {
  const parsed = parseLumenSpecifier(specifier)
  const entry = parsed && manifests.get(parsed.name)

  assert.ok(entry, `${specifier} names a Lumen package in this workspace`)

  return isExportedSubpath(entry.manifest.exports, parsed.subpath)
}

const grit = readFileSync(biomePluginPath, 'utf8')

/** The regex of the plugin's first branch, as a JavaScript RegExp anchored like Grit anchors it. */
const internalPattern = () => {
  const match = /\$source <: r"([^"]+)"/u.exec(grit)

  assert.ok(match?.[1])

  return new RegExp(`^${match[1]}$`, 'u')
}

test('the Biome CSS preferences carry only the CSS token data', async () => {
  const css = await import('../packages/lumen-biome/css/preferences.js')

  assert.deepEqual(Object.keys(css).sort(), [
    'colorFunctions',
    'colorProperties',
    'neutralLengths',
    'radiusProperties',
    'radiusTokens',
    'spaceProperties',
    'spaceTokens'
  ])
  assert.deepEqual(css.spaceTokens, spaceTokens)
})

test('recommended.grit matches the deprecation list', () => {
  assert.equal(grit, renderBiomePlugin(), 'Run node scripts/generate-lumen-linters.mjs')
})

test('no Lumen export passes through a folder that the linters treat as private', () => {
  assert.ok(manifests.has('@santi020k/lumen-react'))

  for (const [name, { manifest }] of manifests) {
    for (const key of Object.keys(manifest.exports ?? {})) {
      assert.equal(hasInternalSegment(key.replaceAll('*', 'x')), false, `${name} exports ${key}`)
    }
  }
})

test('the Biome and ESLint private-path checks agree', () => {
  const pattern = internalPattern()
  const specifiers = [
    '@santi020k/lumen-react/dist/index.js',
    '@santi020k/lumen-core/src/tokens.ts',
    '@santi020k/lumen-astro/internal/runtime.js',
    '@santi020k/lumen-astro/components/../internal/a.js',
    '@santi020k/lumen/node_modules/x/index.js',
    '@santi020k/lumen-react',
    '@santi020k/lumen-react/icons',
    '@santi020k/lumen-react/styles/components/build.css',
    '@santi020k/lumen-astro/components/Distance',
    '@santi020k/lumens/dist/index.js'
  ]

  for (const specifier of specifiers) {
    const parsed = parseLumenSpecifier(specifier)
    const expected = parsed !== undefined && hasInternalSegment(parsed.subpath)

    for (const quote of ["'", '"']) {
      assert.equal(pattern.test(`${quote}${specifier}${quote}`), expected, specifier)
    }
  }
})

test('every module and stylesheet in the deprecation list is a real Lumen export', () => {
  for (const deprecation of componentDeprecations) {
    for (const module of namedExportModules(deprecation)) {
      assert.ok(isExported(module), `${module} is exported`)
      assert.ok(deprecatedExportNames(deprecation, module).length > 0, `${module} exports ${deprecation.name}`)
    }

    for (const module of directAstroModules(deprecation)) assert.ok(isExported(module), `${module} is exported`)

    for (const stylesheet of deprecatedStylesheets(deprecation)) {
      const { name, subpath } = parseLumenSpecifier(stylesheet) ?? {}
      const { directory } = manifests.get(name ?? '') ?? {}

      assert.ok(isExported(stylesheet), `${stylesheet} is exported`)
      assert.ok(directory && existsSync(join(directory, subpath ?? '')), `${stylesheet} exists`)

      if (deprecation.stylesheetReplacement) {
        const replacement = join(directory, 'styles', 'components', deprecation.stylesheetReplacement)

        assert.ok(existsSync(replacement), `${replacement} exists`)
      }
    }
  }
})

test('the deprecation list agrees with lumen doctor', () => {
  const doctor = ['component-deprecations.ts', 'particles-deprecation.ts', 'integration-diagnostics.ts']
    .map(file => readFileSync(join(root, 'packages', 'lumen', 'src', file), 'utf8'))
    .join('\n')

  for (const { name, replacement } of componentDeprecations) {
    assert.ok(doctor.includes(`'${name}'`) || doctor.includes(`['${name}']`), `doctor knows ${name}`)
    assert.ok(doctor.includes(replacement), `doctor gives the same replacement for ${name}`)
  }
})

test('the suggested components and token values still ship with Lumen', () => {
  const foundation = readFileSync(join(root, 'packages/core/styles/foundation.css'), 'utf8')

  for (const component of Object.values(primitives)) {
    assert.ok(existsSync(join(root, 'packages/astro/components', `${component}.astro`)), component)
  }

  for (const name of Object.keys(colorProperties)) assert.ok(foundation.includes(`${name}:`), name)

  for (const [token, [rem, px]] of Object.entries({ ...spaceTokens, ...radiusTokens })) {
    assert.ok(foundation.includes(`${token}: ${rem};`), token)
    assert.equal(Number.parseFloat(rem) * 16, Number.parseFloat(px), token)
  }
})
