import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { createLumenStaticSearchProvider } from './static-search.js'

const base = 'https://example.org/docs/'
const signal = new AbortController().signal
const provider = (limit = 8) => createLumenStaticSearchProvider('search.json', { base, limit })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('static SearchDialog provider', () => {
  it('fetches on demand and ranks all terms across titles, descriptions, text and keywords', async () => {
    const fetchIndex = vi.fn().mockResolvedValue(
      Response.json([
        { href: 'mixed', title: 'Cafe', description: 'Tools' },
        { href: '/keywords', title: 'Tags', keywords: ['café', 'tools'] },
        { href: '/text', title: 'Article', text: 'Tools for the cafe' },
        { href: '/prefix', title: 'Cafe tools and supplies' },
        { href: '/exact', title: ' Café Tools ' },
        { href: '/partial', title: 'Cafe equipment' },
        { href: '/words', title: 'Tools at the cafe' },
        { href: '/phrase', title: 'The cafe tools' }
      ])
    )
    vi.stubGlobal('fetch', fetchIndex)

    const search = provider()
    expect(await search('  ', signal)).toEqual([])
    expect(fetchIndex).not.toHaveBeenCalled()

    const results = await search(' CAfÉ   tools ', signal)
    expect(results.map(result => result.title)).toEqual([
      'Café Tools',
      'Cafe tools and supplies',
      'The cafe tools',
      'Tools at the cafe',
      'Cafe',
      'Tags',
      'Article'
    ])
    expect(results[4]).toEqual({ description: 'Tools', href: `${base}mixed`, title: 'Cafe' })
    expect(results[5]).toEqual({ href: 'https://example.org/keywords', title: 'Tags' })
    expect(await search('unknown', signal)).toEqual([])
    expect(fetchIndex).toHaveBeenCalledExactlyOnceWith(`${base}search.json`)
  })

  it('drops unsafe or malformed records and keeps the best match per resolved link before limiting', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json([
            null,
            {},
            { title: 'One', href: 'javascript:alert(1)' },
            { title: 'One', href: 'https://a:b@example.org/' },
            { title: 'Third', href: '/three', keywords: 'one' },
            { title: 'About one', href: './one' },
            { title: 'One', href: '/docs/one' },
            { title: 'Another one', href: '/two' }
          ])
        )
    )

    expect(await provider(2)('one', signal)).toEqual([
      { title: 'One', href: `${base}one` },
      { title: 'Another one', href: 'https://example.org/two' }
    ])
  })

  it('retries failed, invalid and unusable indexes and caches a valid empty list', async () => {
    const fetchIndex = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({}))
      .mockResolvedValueOnce(Response.json([null]))
      .mockResolvedValueOnce(Response.json([]))
    vi.stubGlobal('fetch', fetchIndex)
    const search = provider()

    await expect(search('one', signal)).rejects.toThrow('503')
    await expect(search('one', signal)).rejects.toThrow('array')
    await expect(search('one', signal)).rejects.toThrow('valid results')
    expect(await search('one', signal)).toEqual([])
    expect(await search('two', signal)).toEqual([])
    expect(fetchIndex).toHaveBeenCalledTimes(4)
  })

  it('cancels only the aborted query and shares the in-flight download with the next query', async () => {
    let respond: (response: Response) => void = () => undefined
    const fetchIndex = vi.fn(
      () =>
        new Promise<Response>(resolve => {
          respond = resolve
        })
    )
    vi.stubGlobal('fetch', fetchIndex)
    const search = provider()
    const pending = new AbortController()
    const first = search('old', pending.signal)

    pending.abort()

    await expect(first).rejects.toThrow()

    const second = search('new', signal)

    respond(
      Response.json([
        { href: 'old', title: 'Old' },
        { href: 'new', title: 'New' }
      ])
    )

    expect(await second).toEqual([{ href: `${base}new`, title: 'New' }])
    expect(await search('old', signal)).toEqual([{ href: `${base}old`, title: 'Old' }])
    await expect(search('new', pending.signal)).rejects.toThrow()
    expect(fetchIndex).toHaveBeenCalledOnce()
  })

  it('rejects every waiter on a failed shared download and retries with the next query', async () => {
    let fail: (error: Error) => void = () => undefined
    const fetchIndex = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<Response>((_resolve, reject) => {
            fail = reject
          })
      )
      .mockResolvedValueOnce(Response.json([{ href: 'one', title: 'One' }]))
    vi.stubGlobal('fetch', fetchIndex)
    const search = provider()
    const aborted = new AbortController()
    const first = search('one', aborted.signal)
    const second = search('one', signal)

    aborted.abort()
    await expect(first).rejects.toThrow()
    fail(new Error('offline'))
    await expect(second).rejects.toThrow('offline')
    expect(await search('one', signal)).toEqual([{ href: `${base}one`, title: 'One' }])
    expect(fetchIndex).toHaveBeenCalledTimes(2)
  })

  it('validates limit and source before fetching', async () => {
    const fetchIndex = vi.fn()
    vi.stubGlobal('fetch', fetchIndex)
    expect(() => provider(0)).toThrow(RangeError)
    const search = createLumenStaticSearchProvider('javascript:alert(1)', { base })

    await expect(search('term', signal)).rejects.toThrow('HTTP')
    expect(fetchIndex).not.toHaveBeenCalled()
  })
})
