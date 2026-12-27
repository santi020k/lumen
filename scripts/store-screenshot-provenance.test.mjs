import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

import {
  imagesDigest,
  recordLegacy,
  recordReview,
  recordVerified,
  screenshotSets,
  setDigest,
  verifyManifest
} from './store-screenshot-provenance.mjs'

const script = resolve(import.meta.dirname, 'store-screenshot-provenance.mjs')
const manifestPath = 'provenance.json'
const revision = 'a'.repeat(40)
const binarySha256 = 'b'.repeat(64)
const now = Date.parse('2026-12-27T12:00:00Z')

const png = ({ colorType = 2, height, salt = '', width }) => {
  const header = Buffer.alloc(33)

  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(header)
  header.writeUInt32BE(13, 8)
  header.write('IHDR', 12, 'latin1')
  header.writeUInt32BE(width, 16)
  header.writeUInt32BE(height, 20)
  header[24] = 8
  header[25] = colorType

  return Buffer.concat([header, Buffer.from(salt)])
}

const writeShot = async (root, setId, file, options = {}) => {
  const [width, height] = screenshotSets[setId].sizes[0]

  await writeFile(join(root, screenshotSets[setId].directory, file), png({ height, salt: file, width, ...options }))
}

const createFixture = async () => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-store-provenance-test-'))

  for (const [setId, { directory, scenes }] of Object.entries(screenshotSets)) {
    await mkdir(join(root, directory), { recursive: true })

    for (const { file } of scenes) await writeShot(root, setId, file)
  }

  for (const app of ['playground-apple', 'playground-android']) {
    await writeFile(join(root, 'apps', app, 'release.json'), '{ "version": "7.2.0" }\n')
  }

  return root
}

const withFixture = callback => async () => {
  const root = await createFixture()

  try {
    await callback(root)
  } finally {
    await rm(root, { force: true, recursive: true })
  }
}

const recordAll = async (root, overrides = {}) => {
  for (const setId of Object.keys(screenshotSets)) {
    await recordVerified({
      binaryName: 'candidate.bin',
      binarySha256,
      build: '57',
      capturedAt: '2026-12-27T10:00:00Z',
      device: 'Fixture device',
      manifestPath,
      now,
      revision,
      root,
      runtime: 'Fixture runtime 1.0',
      setId,
      version: '7.2.0',
      ...overrides
    })
  }
}

const reviewAll = async (root, overrides = {}) => {
  for (const setId of Object.keys(screenshotSets)) {
    await recordReview({
      decision: 'approved',
      imagesSha256: await setDigest({ root, setId }),
      manifestPath,
      now,
      reviewedAt: '2026-12-27T11:00:00Z',
      reviewer: 'Release reviewer',
      root,
      setId,
      ...overrides
    })
  }
}

const release = (overrides = {}) => ({ binarySha256, build: '57', platform: 'ios', revision, ...overrides })

const verify = (root, options = {}) => verifyManifest({ manifestPath, now, root, ...options })

const legacyAll = async root => {
  for (const setId of Object.keys(screenshotSets)) {
    await recordLegacy({ manifestPath, note: 'Captured before provenance was recorded.', root, setId })
  }
}

test(
  'legacy files pass the inventory check but never satisfy a release',
  withFixture(async root => {
    await legacyAll(root)

    const manifest = JSON.parse(await readFile(join(root, manifestPath), 'utf8'))

    assert.equal(manifest.sets['apple-iphone'].candidate, null)
    assert.equal(manifest.sets['apple-iphone'].capture, null)
    assert.equal(manifest.sets['apple-iphone'].review, null)

    const inventory = await verify(root)

    assert.deepEqual(inventory.errors, [])
    assert.equal(inventory.notes.length, 4)

    const { errors } = await verify(root, { release: release() })

    assert.ok(errors.some(error => error.includes('legacy screenshots have no capture provenance')))
  })
)

test(
  'legacy entries cannot claim provenance and verified entries cannot be downgraded',
  withFixture(async root => {
    await legacyAll(root)

    const path = join(root, manifestPath)
    const manifest = JSON.parse(await readFile(path, 'utf8'))

    manifest.sets['apple-mac'].candidate = { revision }
    await writeFile(path, JSON.stringify(manifest))

    const { errors } = await verify(root)

    assert.ok(errors.some(error => error.includes('legacy sets must not claim')))

    await recordAll(root)

    await assert.rejects(
      recordLegacy({ manifestPath, note: 'Unknown.', root, setId: 'apple-ipad' }),
      /refusing to downgrade/u
    )
  })
)

test(
  'a reviewed exact candidate passes the release gate',
  withFixture(async root => {
    await recordAll(root)
    await reviewAll(root)

    assert.deepEqual((await verify(root)).errors, [])

    for (const platform of ['ios', 'macos', 'android']) {
      assert.deepEqual((await verify(root, { release: release({ platform }) })).errors, [])
    }
  })
)

test(
  'the release gate rejects another revision, build, version, binary or missing review',
  withFixture(async root => {
    await recordAll(root)

    const unreviewed = await verify(root, { release: release() })

    assert.ok(unreviewed.errors.some(error => error.includes('approved review')))

    await reviewAll(root)

    const cases = [
      [{ revision: 'c'.repeat(40) }, 'not candidate'],
      [{ build: '58' }, 'captured build'],
      [{ version: '7.2.1' }, 'captured version'],
      [{ binarySha256: 'd'.repeat(64) }, 'binary digest'],
      [{ revision: 'abc' }, 'full 40-character']
    ]

    for (const [override, message] of cases) {
      const { errors } = await verify(root, { release: release(override) })

      assert.ok(
        errors.some(error => error.includes(message)),
        `${message}: ${errors.join('; ')}`
      )
    }
  })
)

test(
  'a rejected review does not satisfy the release gate',
  withFixture(async root => {
    await recordAll(root)
    await reviewAll(root, { decision: 'rejected' })

    const { errors } = await verify(root, { release: release() })

    assert.ok(errors.some(error => error.includes('approved review')))
  })
)

test(
  'changing an image after review invalidates the record',
  withFixture(async root => {
    await recordAll(root)
    await reviewAll(root)
    await writeShot(root, 'apple-iphone', 'iphone-03-components-light.png', { salt: 'changed' })

    const { errors } = await verify(root, { release: release() })

    assert.ok(errors.some(error => error.includes('sha256')))
    assert.ok(errors.some(error => error.includes('review covers different images')))
  })
)

test(
  'reviews must confirm the current digest and follow the capture',
  withFixture(async root => {
    await recordAll(root)

    await assert.rejects(
      recordReview({
        decision: 'approved',
        imagesSha256: 'e'.repeat(64),
        manifestPath,
        now,
        reviewedAt: '2026-12-27T11:00:00Z',
        reviewer: 'Release reviewer',
        root,
        setId: 'apple-mac'
      }),
      /does not match the current images/u
    )

    await assert.rejects(
      recordReview({
        decision: 'approved',
        imagesSha256: await setDigest({ root, setId: 'apple-mac' }),
        manifestPath,
        now,
        reviewedAt: '2026-12-27T09:00:00Z',
        reviewer: 'Release reviewer',
        root,
        setId: 'apple-mac'
      }),
      /predates the capture/u
    )
  })
)

test(
  'records reject future, malformed or incomplete provenance',
  withFixture(async root => {
    const cases = [
      [{ capturedAt: '2027-01-01T00:00:00Z' }, /in the future/u],
      [{ capturedAt: '2026-12-27 10:00' }, /ISO-8601/u],
      [{ revision: 'HEAD' }, /full 40-character/u],
      [{ build: '0' }, /positive integer/u],
      [{ device: '' }, /capture.device/u],
      [{ binaryName: undefined }, /binary.name/u]
    ]

    for (const [override, message] of cases) {
      await assert.rejects(recordAll(root, override), message)
    }
  })
)

test(
  'file checks cover dimensions, alpha, missing, extra and reordered screenshots',
  withFixture(async root => {
    await recordAll(root)

    await writeShot(root, 'apple-ipad', 'ipad-02-examples-light.png', { height: 2000 })
    await writeShot(root, 'apple-mac', 'mac-home-light.png', { colorType: 6 })
    await rm(join(root, screenshotSets['android-phone'].directory, 'phone-06-examples-dark.png'))
    await writeShot(root, 'apple-iphone', 'iphone-07-extra-light.png')

    const path = join(root, manifestPath)
    const manifest = JSON.parse(await readFile(path, 'utf8'))
    const shots = manifest.sets['apple-iphone'].screenshots

    ;[shots[0], shots[1]] = [shots[1], shots[0]]
    manifest.sets['apple-iphone'].screenshots = shots
    await writeFile(path, JSON.stringify(manifest))

    const { errors } = await verify(root)

    for (const message of [
      '2064x2000',
      'without alpha',
      'phone-06-examples-dark.png is missing',
      'unexpected screenshot',
      'order is 2'
    ]) {
      assert.ok(
        errors.some(error => error.includes(message)),
        `${message}: ${errors.join('; ')}`
      )
    }

    await assert.rejects(recordAll(root), /without alpha|missing|unexpected/u)
  })
)

test(
  'recorded appearance must match the canonical scene',
  withFixture(async root => {
    await recordAll(root)

    const path = join(root, manifestPath)
    const manifest = JSON.parse(await readFile(path, 'utf8'))

    manifest.sets['apple-mac'].screenshots[3].appearance = 'light'
    await writeFile(path, JSON.stringify(manifest))

    const { errors } = await verify(root)

    assert.ok(errors.some(error => error.includes('appearance is "light"')))
  })
)

test(
  'a missing manifest or set fails verification',
  withFixture(async root => {
    assert.match((await verify(root)).errors[0], /is missing/u)

    await recordLegacy({ manifestPath, note: 'Unknown origin.', root, setId: 'apple-mac' })

    const { errors } = await verify(root)

    assert.ok(errors.includes('apple-iphone: no provenance recorded'))
  })
)

test('the images digest is order-sensitive', () => {
  const first = { file: 'a.png', order: 1, sha256: 'a'.repeat(64) }
  const second = { file: 'b.png', order: 2, sha256: 'b'.repeat(64) }

  assert.notEqual(
    imagesDigest([first, second]),
    imagesDigest([
      { ...second, order: 1 },
      { ...first, order: 2 }
    ])
  )
})

test(
  'the CLI records, reviews and gates a release with exit codes',
  withFixture(async root => {
    const binary = join(root, 'candidate.ipa')

    await writeFile(binary, 'candidate binary')

    const run = args =>
      spawnSync(process.execPath, [script, ...args, '--root', root, '--manifest', manifestPath], { encoding: 'utf8' })
    const binaryDigest = createHash('sha256').update('candidate binary').digest('hex')

    for (const set of ['apple-iphone', 'apple-ipad']) {
      const recorded = run([
        'record',
        '--set',
        set,
        '--revision',
        revision,
        '--version',
        '7.2.0',
        '--build',
        '57',
        '--binary',
        binary,
        '--device',
        'Fixture device',
        '--runtime',
        'Fixture runtime',
        '--captured-at',
        '2026-12-01T10:00:00Z'
      ])

      assert.equal(recorded.status, 0, recorded.stderr)

      const digest = run(['digest', '--set', set]).stdout.trim()
      const reviewed = run([
        'review',
        '--set',
        set,
        '--reviewer',
        'Release reviewer',
        '--reviewed-at',
        '2026-12-01T11:00:00Z',
        '--decision',
        'approved',
        '--images-sha256',
        digest
      ])

      assert.equal(reviewed.status, 0, reviewed.stderr)
    }

    const gate = [
      'verify',
      '--release',
      '--platform',
      'ios',
      '--revision',
      revision,
      '--build',
      '57',
      '--binary-sha256'
    ]
    const passed = run([...gate, binaryDigest])

    assert.equal(passed.status, 0, passed.stderr)

    const listing = [
      'export',
      '--platform',
      'ios',
      '--binary',
      binary,
      '--build',
      '57',
      '--revision',
      revision,
      '--output',
      'listing'
    ]
    const exported = run(listing)
    assert.equal(exported.status, 0, exported.stderr)
    assert.equal(run(listing).status, 1)
    await writeFile(binary, 'another build')
    assert.equal(run([...listing.slice(0, -1), 'changed']).status, 1)

    const failed = run([...gate, binarySha256])

    assert.equal(failed.status, 1)
    assert.match(failed.stderr, /binary digest/u)

    const inventory = run(['verify'])

    assert.equal(inventory.status, 1)
    assert.match(inventory.stderr, /apple-mac: no provenance recorded/u)
  })
)
