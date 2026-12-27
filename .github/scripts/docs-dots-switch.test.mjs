import assert from 'node:assert/strict'
import test from 'node:test'

import { liveMatches, parseDotsOrigin, verifyDestination } from './docs-dots-switch.mjs'

const fakeFetch = pages => async url => {
  const page = pages[url]
  if (!page) return new Response('missing', { status: 404 })
  if (page instanceof Error) throw page
  return Object.defineProperty(new Response(page.body ?? '', { status: page.status ?? 200 }), 'url', {
    value: page.url ?? url
  })
}

const origin = 'https://dots.example'
const revision = 'a'.repeat(40)

test('the Dots origin must be a bare HTTP(S) origin', () => {
  assert.equal(parseDotsOrigin(''), undefined)
  assert.equal(parseDotsOrigin(' https://dots.example/ '), origin)
  for (const bad of ['dots.example', 'ftp://dots.example', 'https://a:b@dots.example', 'https://dots.example/x'])
    assert.throws(() => parseDotsOrigin(bad), /PUBLIC_DOTS_URL/u)
})

test('the switch waits until the Dots site is deployed', async () => {
  const live = {
    [`${origin}/release.json`]: { body: JSON.stringify({ revision }) },
    [`${origin}/studio`]: { body: '<html>' },
    [`${origin}/explore`]: { body: '<html>' }
  }
  assert.equal(await verifyDestination(origin, fakeFetch(live)), revision)

  await assert.rejects(verifyDestination(origin, fakeFetch({})), /release\.json answered 404/u)
  await assert.rejects(
    verifyDestination(origin, fakeFetch({ ...live, [`${origin}/release.json`]: { body: '{}' } })),
    /no deployed revision/u
  )
  await assert.rejects(
    verifyDestination(origin, fakeFetch({ ...live, [`${origin}/explore`]: { status: 503 } })),
    /explore answered 503/u
  )
  await assert.rejects(
    verifyDestination(origin, fakeFetch({ ...live, [`${origin}/studio`]: { url: 'https://parked.example/' } })),
    /redirected/u
  )
})

test('a changed variable redeploys until the live /dots page matches it', async () => {
  const site = 'https://lumen.example/'
  const studio = { body: '<main><h1>Dot Studio</h1></main>' }
  const forwarder = { body: `<a href="${origin}/studio" data-studio-destination>Open Dot Studio</a>` }

  assert.equal(await liveMatches(site, undefined, fakeFetch({ 'https://lumen.example/dots': studio })), true)
  assert.equal(await liveMatches(site, origin, fakeFetch({ 'https://lumen.example/dots': studio })), false)
  assert.equal(await liveMatches(site, origin, fakeFetch({ 'https://lumen.example/dots': forwarder })), true)
  assert.equal(await liveMatches(site, undefined, fakeFetch({ 'https://lumen.example/dots': forwarder })), false)
  assert.equal(
    await liveMatches(site, 'https://other.example', fakeFetch({ 'https://lumen.example/dots': forwarder })),
    false
  )
  assert.equal(
    await liveMatches(site, origin, fakeFetch({ 'https://lumen.example/dots': new Error('offline') })),
    false
  )
  assert.equal(await liveMatches(site, undefined, fakeFetch({})), false)
})
