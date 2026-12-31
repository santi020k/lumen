import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  analyzePendingChangesets,
  androidPlaygroundMemberName,
  applePlaygroundMemberName,
  checkPackageMajors,
  claudePluginMemberName,
  collectFamilyMembers,
  composeMemberName,
  dioxusMemberName,
  figmaPluginMemberName,
  findMajorMismatches,
  formatMismatch,
  gpuiCeMemberName,
  gpuiFontsMemberName,
  gpuiMemberName,
  gpuiThemeMemberName,
  isChangesetFileName,
  parseChangesetFrontmatter,
  parseMajor,
  readComposeVersion,
  readManifestVersion,
  readSwiftTag,
  swiftMemberName
} from './check-package-majors.mjs'

const npmFamily = [
  { name: '@santi020k/lumen', version: '6.2.0' },
  { name: '@santi020k/lumen-core', version: '6.2.0' },
  { name: '@santi020k/lumen-tokens', version: '6.0.3' }
]

const npmFamilyNames = npmFamily.map(({ name }) => name)

/**
 * Sources for a family aligned at major 6, with optional overrides.
 *
 * @param {Partial<Parameters<typeof checkPackageMajors>[0]>} overrides
 * @returns {Parameters<typeof checkPackageMajors>[0]}
 */
const sources = (overrides = {}) => ({
  androidPlaygroundVersion: '6.0.0',
  applePlaygroundVersion: '6.1.0',
  changesets: [],
  claudePluginVersion: '6.3.0',
  composeVersion: '6.1.0',
  dioxusVersion: '6.0.1',
  figmaPluginVersion: '6.0.0',
  gpuiCeVersion: '6.0.3',
  gpuiFontsVersion: '6.0.0',
  gpuiThemeVersion: '6.0.0',
  gpuiVersion: '6.0.2',
  packageManifests: [
    ...npmFamily,
    { name: '@santi020k/lumen-templates', private: true, version: '0.0.1' },
    { name: '@santi020k/lumen-arkui', private: true, version: '0.1.0' },
    { name: '@santi020k/lumen-root', private: true, version: '0.0.0' },
    { name: 'unrelated-package', version: '1.0.0' }
  ],
  swiftTag: 'v6.2.0',
  ...overrides
})

/**
 * @param {string} name
 * @param {string} version
 */
const withPackageVersion = (name, version) =>
  sources().packageManifests.map(manifest =>
    typeof manifest === 'object' && manifest !== null && 'name' in manifest && manifest.name === name
      ? { ...manifest, version }
      : manifest
  )

/**
 * @param {string} fileName
 * @param {Record<string, string>} releases
 */
const changeset = (fileName, releases) => ({
  fileName,
  source: `---\n${Object.entries(releases)
    .map(([name, type]) => `"${name}": ${type}`)
    .join('\n')}\n---\n\nRelease notes.\n`
})

test('accepts a family that shares the umbrella major with different minors and patches', () => {
  const result = checkPackageMajors(sources())

  assert.deepEqual(result.errors, [])

  assert.deepEqual(result.notes, [])

  assert.equal(
    result.summary,
    'All 14 Lumen release members share major 6; no pending Changeset makes a major release.'
  )
})

test('includes the ESLint plugin despite its ESLint naming convention', () => {
  const plugin = { name: '@santi020k/eslint-plugin-lumen', version: '5.0.0' }
  const result = checkPackageMajors(sources({ packageManifests: [...npmFamily, plugin] }))

  assert.ok(result.errors[0]?.includes('@santi020k/eslint-plugin-lumen 5.0.0 (expected major 6)'))
})

test('reports npm package drift from the umbrella major', () => {
  const result = checkPackageMajors(
    sources({ packageManifests: withPackageVersion('@santi020k/lumen-tokens', '5.4.0') })
  )

  assert.equal(result.errors.length, 1)

  assert.ok(result.errors[0]?.split('\n').includes('@santi020k/lumen-tokens 5.4.0 (expected major 6)'))
})

test('reports a family at a newer major than the umbrella', () => {
  const result = checkPackageMajors(sources({ packageManifests: withPackageVersion('@santi020k/lumen-core', '7.0.0') }))

  assert.ok(result.errors[0]?.split('\n').includes('@santi020k/lumen-core 7.0.0 (expected major 6)'))
})

test('reports Compose and Wear drift', () => {
  const result = checkPackageMajors(sources({ composeVersion: '5.3.0' }))

  assert.ok(result.errors[0]?.split('\n').includes(`${composeMemberName} 5.3.0 (expected major 6)`))
})

test('reports Dioxus crate drift', () => {
  const result = checkPackageMajors(sources({ dioxusVersion: '1.0.0' }))

  assert.ok(result.errors[0]?.split('\n').includes(`${dioxusMemberName} 1.0.0 (expected major 6)`))
})

test('reports GPUI font crate drift', () => {
  const result = checkPackageMajors(sources({ gpuiFontsVersion: '0.1.0' }))

  assert.ok(result.errors[0]?.split('\n').includes(`${gpuiFontsMemberName} 0.1.0 (expected major 6)`))
})

test('reports GPUI theme crate drift', () => {
  const result = checkPackageMajors(sources({ gpuiThemeVersion: '0.1.0' }))

  assert.ok(result.errors[0]?.split('\n').includes(`${gpuiThemeMemberName} 0.1.0 (expected major 6)`))
})

test('reports GPUI crate drift', () => {
  const result = checkPackageMajors(sources({ gpuiVersion: '0.1.0' }))

  assert.deepEqual(result.errors[0]?.split('\n').slice(1, -1), [`${gpuiMemberName} 0.1.0 (expected major 6)`])
})

test('reports lumen-gpui-ce crate drift', () => {
  const result = checkPackageMajors(sources({ gpuiCeVersion: '0.3.0' }))

  assert.deepEqual(result.errors[0]?.split('\n').slice(1, -1), [`${gpuiCeMemberName} 0.3.0 (expected major 6)`])
})

test('reports Swift tag drift and tags without the v prefix', () => {
  for (const swiftTag of ['v5.0.0', '6.2.0', 'version-6']) {
    const result = checkPackageMajors(sources({ swiftTag }))

    assert.ok(
      result.errors[0]?.split('\n').includes(`${swiftMemberName} ${swiftTag} (expected major 6)`),
      `${swiftTag} must be reported`
    )
  }
})

test('lists every mismatch in one report', () => {
  const result = checkPackageMajors(
    sources({
      composeVersion: '5.0.0',
      dioxusVersion: '1.0.0',
      gpuiCeVersion: '0.3.0',
      gpuiThemeVersion: '5.1.0',
      gpuiVersion: '7.0.0',
      packageManifests: withPackageVersion('@santi020k/lumen-core', '5.9.9')
    })
  )

  assert.deepEqual(result.errors[0]?.split('\n').slice(1, 7), [
    '@santi020k/lumen-core 5.9.9 (expected major 6)',
    `${composeMemberName} 5.0.0 (expected major 6)`,
    `${dioxusMemberName} 1.0.0 (expected major 6)`,
    `${gpuiMemberName} 7.0.0 (expected major 6)`,
    `${gpuiCeMemberName} 0.3.0 (expected major 6)`,
    `${gpuiThemeMemberName} 5.1.0 (expected major 6)`
  ])
})

test('rejects distributed apps that do not share the umbrella major', () => {
  const result = checkPackageMajors(
    sources({
      androidPlaygroundVersion: '5.0.0',
      applePlaygroundVersion: '1.0.4',
      claudePluginVersion: '1.1.6',
      figmaPluginVersion: '1.2.0'
    })
  )

  assert.equal(result.errors.length, 1)

  for (const line of [
    `${androidPlaygroundMemberName} 5.0.0 (expected major 6)`,
    `${figmaPluginMemberName} 1.2.0 (expected major 6)`,
    `${claudePluginMemberName} 1.1.6 (expected major 6)`,
    `${applePlaygroundMemberName} 1.0.4 (expected major 6)`
  ]) {
    assert.ok(result.errors[0]?.includes(line), line)
  }
})

test('reads app manifest versions and rejects manifests without one', () => {
  assert.equal(readManifestVersion({ name: 'lumen-ui', version: '6.0.0' }, 'plugins/lumen-ui/plugin.json'), '6.0.0')

  for (const manifest of [{}, { version: '' }, { version: 6 }, null, []]) {
    assert.throws(() => readManifestVersion(manifest, 'apps/playground-apple/release.json'), {
      message: 'apps/playground-apple/release.json must define a version.'
    })
  }
})

test('ignores private packages and packages outside the Lumen family', () => {
  const members = collectFamilyMembers(sources())

  assert.deepEqual(
    members.filter(member => member.kind === 'npm').map(member => member.name),
    npmFamilyNames
  )

  assert.deepEqual(
    members.filter(member => member.kind !== 'npm').map(member => member.kind),
    [
      'compose',
      'dioxus',
      'gpui',
      'gpui-ce',
      'gpui-fonts',
      'gpui-theme',
      'swift',
      'figma-plugin',
      'claude-plugin',
      'playground-apple',
      'playground-android'
    ]
  )
})

test('requires a published umbrella package with a valid version', () => {
  assert.throws(
    () => findMajorMismatches(collectFamilyMembers(sources({ packageManifests: npmFamily.slice(1) }))),
    /@santi020k\/lumen \(packages\/lumen\) sets the shared major/u
  )

  assert.throws(
    () =>
      findMajorMismatches(
        collectFamilyMembers(sources({ packageManifests: withPackageVersion('@santi020k/lumen', 'next') }))
      ),
    /@santi020k\/lumen has an invalid version: next/u
  )

  assert.throws(
    () => collectFamilyMembers(sources({ packageManifests: [...npmFamily, { name: '@santi020k/lumen-react' }] })),
    /@santi020k\/lumen-react must define a version/u
  )
})

test('formats a mismatch as name, current version and expected major', () => {
  assert.equal(
    formatMismatch({ kind: 'npm', name: '@santi020k/lumen-react', version: '5.1.0' }, 6),
    '@santi020k/lumen-react 5.1.0 (expected major 6)'
  )
})

test('parses semantic version majors', () => {
  assert.equal(parseMajor('6.0.0'), 6)

  assert.equal(parseMajor('12.3.4'), 12)

  assert.equal(parseMajor('7.0.0-beta.1'), 7)

  for (const invalid of ['v6.0.0', '6.0', '06.0.0', '', 'six']) assert.equal(parseMajor(invalid), undefined, invalid)
})

test('rejects a partial major release in pending Changesets', () => {
  const result = checkPackageMajors(
    sources({
      changesets: [
        changeset('tokens.md', { '@santi020k/lumen-tokens': 'major' }),
        changeset('lumen.md', { '@santi020k/lumen': 'minor' })
      ]
    })
  )

  assert.equal(result.errors.length, 1)

  const lines = result.errors[0]?.split('\n') ?? []

  assert.match(lines[0] ?? '', /give @santi020k\/lumen-tokens a major bump/u)

  assert.deepEqual(lines.slice(1, 3), ['@santi020k/lumen', '@santi020k/lumen-core'])

  assert.ok(!lines.includes('@santi020k/lumen-tokens'))

  assert.match(
    lines.at(-1) ?? '',
    /lumenComposeVersion.*packages\/dioxus\/Cargo\.toml, packages\/gpui-theme\/Cargo\.toml, /u
  )

  assert.match(
    lines.at(-1) ?? '',
    /packages\/gpui\/Cargo\.toml, and packages\/gpui-ce\/Cargo\.toml to 7\.0\.0 by hand.*sync-gpui-version\.mjs/u
  )
})

test('accepts a major release for every npm package across several changesets', () => {
  const result = checkPackageMajors(
    sources({
      changesets: [
        changeset('lumen.md', { '@santi020k/lumen': 'major', '@santi020k/lumen-core': 'major' }),
        changeset('tokens.md', { '@santi020k/lumen-tokens': 'major' }),
        changeset('core-fix.md', { '@santi020k/lumen-core': 'patch' })
      ]
    })
  )

  assert.deepEqual(result.errors, [])

  assert.match(result.summary, /pending Changesets move all 3 npm packages to 7\.0\.0/u)

  assert.match(result.notes[0] ?? '', /Changesets don't version the native artifacts/u)
})

test('accepts pending Changesets without a major and an empty changeset directory', () => {
  assert.deepEqual(analyzePendingChangesets({ changesets: [], npmFamilyNames }), {
    majorFamilyPackages: [],
    missingMajorPackages: []
  })

  assert.deepEqual(
    analyzePendingChangesets({
      changesets: [
        changeset('fix.md', { '@santi020k/lumen-core': 'patch', '@santi020k/lumen': 'minor' }),
        changeset('templates.md', { '@santi020k/lumen-templates': 'major' }),
        { fileName: 'empty.md', source: '---\n---\n' }
      ],
      npmFamilyNames
    }),
    { majorFamilyPackages: [], missingMajorPackages: [] }
  )
})

test('reads quoted and unquoted package keys', () => {
  const source = [
    '',
    '---',
    '"@santi020k/lumen": major',
    "'@santi020k/lumen-core': 'minor'",
    '@santi020k/lumen-tokens: patch',
    '"@santi020k/lumen-react" : "none"',
    '# A YAML comment',
    '@santi020k/lumen-elements: major # aligned with the umbrella',
    '---',
    '',
    '"@santi020k/not-frontmatter": major'
  ].join('\r\n')

  assert.deepEqual(parseChangesetFrontmatter(source, 'keys.md'), [
    { name: '@santi020k/lumen', type: 'major' },
    { name: '@santi020k/lumen-core', type: 'minor' },
    { name: '@santi020k/lumen-tokens', type: 'patch' },
    { name: '@santi020k/lumen-react', type: 'none' },
    { name: '@santi020k/lumen-elements', type: 'major' }
  ])
})

test('names the file and problem for malformed frontmatter', () => {
  for (const [source, message] of [
    ['Release notes without frontmatter.\n', /broken\.md: a changeset must start with a --- frontmatter block/u],
    ['', /broken\.md: a changeset must start with a --- frontmatter block/u],
    ['---\n"@santi020k/lumen": major\n', /broken\.md: the changeset frontmatter is not closed with ---/u],
    ['---\n"@santi020k/lumen": huge\n---\n', /broken\.md: expected "package-name": major.*huge/u],
    ['---\n"@santi020k/lumen" major\n---\n', /broken\.md: expected "package-name"/u],
    ['---\n"@santi020k/lumen: major\n---\n', /broken\.md: expected "package-name"/u],
    ['---\n: major\n---\n', /broken\.md: expected "package-name"/u]
  ]) {
    assert.throws(() => parseChangesetFrontmatter(source, 'broken.md'), message)
  }

  assert.throws(
    () => checkPackageMajors(sources({ changesets: [{ fileName: 'broken.md', source: 'No frontmatter' }] })),
    /broken\.md: a changeset must start/u
  )
})

test('recognizes changeset files', () => {
  assert.equal(isChangesetFileName('dioxus-stable-crate.md'), true)

  assert.equal(isChangesetFileName('README.md'), false)

  assert.equal(isChangesetFileName('config.json'), false)
})

test('reads lumenComposeVersion and the Swift tag', () => {
  assert.equal(
    readComposeVersion('android.useAndroidX=true\nlumenComposeVersionSuffix=x\nlumenComposeVersion = 6.1.0\r\n'),
    '6.1.0'
  )

  assert.throws(() => readComposeVersion('android.useAndroidX=true\n'), /must define lumenComposeVersion/u)

  assert.equal(readSwiftTag({ release: { swift: { tag: 'v6.0.0' } } }), 'v6.0.0')

  for (const manifest of [undefined, [], { release: {} }, { release: { swift: { tag: 6 } } }]) {
    assert.throws(() => readSwiftTag(manifest), /must define release\.swift\.tag/u)
  }
})

test('handles adversarially long input in linear time', () => {
  const size = 200_000
  const started = performance.now()

  for (const source of [
    `---\n${':'.repeat(size)}\n---\n`,
    `---\n${'"'.repeat(size)}\n---\n`,
    `---\n"${'a'.repeat(size)}\n---\n`,
    `---\n${'a'.repeat(size)}: ${'b'.repeat(size)}\n---\n`,
    `---\n${'"@santi020k/lumen": patch\n'.repeat(size / 10)}`,
    `${'\n'.repeat(size)}x`
  ]) {
    assert.throws(() => parseChangesetFrontmatter(source, 'long.md'), /long\.md: /u)
  }

  assert.equal(parseMajor('1'.repeat(size)), undefined)

  assert.equal(parseMajor(`1.${'0'.repeat(size)}.0`), undefined)

  assert.throws(() => readComposeVersion('lumenComposeVersion'.repeat(size / 10)), /must define/u)

  // Error messages preview a long line instead of repeating it.
  assert.throws(
    () => parseChangesetFrontmatter(`---\n${'a'.repeat(size)}\n---\n`, 'long.md'),
    error => error instanceof Error && error.message.length < 300
  )

  assert.ok(performance.now() - started < 1000)
})
