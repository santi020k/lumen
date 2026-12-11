import assert from 'node:assert/strict'
import test from 'node:test'

import { nextBuildNumber } from './apple-store-build-number.mjs'

const page = (numbers, next = null) => ({
  data: numbers.map(version => ({ attributes: { version } })),
  links: { next }
})

test('build lookup requests only the selected platform and follows every page', async () => {
  for (const [platform, filter] of [
    ['iOS', 'IOS'],
    ['macOS', 'MAC_OS']
  ]) {
    const urls = []
    const next = '/v1/builds?cursor=2'
    const number = await nextBuildNumber(platform, async url => {
      urls.push(url)
      return urls.length === 1 ? page(['31'], next) : page(['54', '53'])
    })
    assert.equal(number, 55)
    assert.equal(urls[0].searchParams.get('filter[app]'), '6805250815')
    assert.equal(urls[0].searchParams.get('filter[preReleaseVersion.platform]'), filter)
    assert.equal(urls[0].searchParams.get('fields[builds]'), 'version')
    assert.equal(urls[1].href, new URL(next, urls[0]).href)
  }
})

test('build allocation fails closed without numeric live records', async () => {
  for (const response of [page([]), page(['1.2']), page(['9007199254740991']), { data: [] }])
    await assert.rejects(nextBuildNumber('iOS', async () => response))
})

test('pagination cannot transmit the API token to another host or loop', async () => {
  await assert.rejects(
    nextBuildNumber('macOS', async () => page(['25'], 'https://example.com')),
    /pagination/u
  )

  await assert.rejects(
    nextBuildNumber('macOS', async url => page(['25'], url.href)),
    /pagination/u
  )
})
