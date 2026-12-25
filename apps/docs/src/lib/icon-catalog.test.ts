// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { createCatalogSvg, filterIconEntries, parseIconEntries } from './icon-catalog'
import { setupIconCatalogs } from './icon-catalog-client'

const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1 1h2" /></svg>'
const entries = Array.from({ length: 110 }, (_, index) => ({
  name: `icon-${index}`,
  svg,
  terms: `icon-${index} alias-${index}`
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

test('searches the full catalog by aliases, case, and whitespace', () => {
  expect(filterIconEntries(entries, ' ALIAS-109 ')).toEqual([entries[109]])
  expect(filterIconEntries(entries, 'missing')).toEqual([])
  expect(filterIconEntries(entries, '')).toHaveLength(110)
})

test('rejects malformed and duplicate entries and active SVG content', () => {
  expect(() => parseIconEntries(null)).toThrow()
  expect(() => parseIconEntries([{ name: 'icon', terms: 1, svg }])).toThrow()
  expect(() => parseIconEntries([entries[0], entries[0]])).toThrow()
  expect(() => createCatalogSvg('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>')).toThrow()
  expect(() => createCatalogSvg('<svg xmlns="http://www.w3.org/2000/svg"><script /></svg>')).toThrow()
  expect(() =>
    createCatalogSvg('<svg xmlns="http://www.w3.org/2000/svg"><path fill="url(https://example.com)" /></svg>')
  ).toThrow()
  expect(createCatalogSvg(svg).querySelector('path')).not.toBeNull()
})

const mount = () => {
  document.body.innerHTML = `<section data-icon-catalog data-icon-source="/icons.json">
    <input data-icon-search disabled><p data-icon-status>Showing 48 of 110 icons</p>
    <span data-icon-activity data-status="pending" hidden></span>
    <p data-icon-empty hidden>No matches</p><div data-icon-grid></div>
    <template data-icon-template><button><span data-icon-art></span><span data-icon-label></span></button></template>
    <button data-icon-more hidden>Show more icons</button></section>`
  const search = document.querySelector('input')
  const more = document.querySelector<HTMLButtonElement>('[data-icon-more]')

  if (!search || !more) throw new Error('Missing test controls.')

  setupIconCatalogs()
  setupIconCatalogs()

  return { more, search }
}

test('loads on demand, shares pending requests, searches beyond the first page, and resets pagination', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(entries)))

  vi.stubGlobal('fetch', fetcher)

  const { more, search } = mount()

  expect(fetcher).not.toHaveBeenCalled()
  expect(search.disabled).toBe(false)
  search.value = 'alias-109'
  search.dispatchEvent(new Event('input'))
  search.value = 'ALIAS-108'
  search.dispatchEvent(new Event('input'))
  await vi.waitFor(() => {
    expect(document.querySelector('[data-icon-name]')?.getAttribute('data-icon-name')).toBe('icon-108')
  })
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(more.hidden).toBe(true)
  search.value = ''
  search.dispatchEvent(new Event('input'))
  await vi.waitFor(() => {
    expect(document.querySelectorAll('[data-icon-name]')).toHaveLength(48)
  })
  more.click()
  await vi.waitFor(() => {
    expect(document.querySelectorAll('[data-icon-name]')).toHaveLength(96)
  })
  more.click()
  await vi.waitFor(() => {
    expect(document.querySelectorAll('[data-icon-name]')).toHaveLength(110)
  })
  expect(more.hidden).toBe(true)
  search.value = 'no-such-icon'
  search.dispatchEvent(new Event('input'))
  await vi.waitFor(() => {
    expect(document.querySelectorAll('[data-icon-name]')).toHaveLength(0)
  })
  expect(document.querySelector('[data-icon-empty]')?.hasAttribute('hidden')).toBe(false)
}, 15000)

test('shows dots only while a request or a copy has something to report', async () => {
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(new Response(JSON.stringify(entries)))

  vi.stubGlobal('fetch', fetcher)

  const { more, search } = mount()
  const activity = document.querySelector<HTMLElement>('[data-icon-activity]')
  const shown = () => (activity?.hidden ? undefined : activity?.dataset.status)

  expect(shown()).toBeUndefined()
  more.click()
  expect(shown()).toBe('pending')
  await vi.waitFor(() => {
    expect(shown()).toBe('error')
  })
  more.click()
  expect(shown()).toBe('pending')
  await vi.waitFor(() => {
    expect(shown()).toBe('success')
  })

  // The catalog is already here, so filtering it has nothing to wait for.
  search.value = 'alias-109'
  search.dispatchEvent(new Event('input'))
  expect(shown()).toBeUndefined()
  await vi.waitFor(() => {
    expect(document.querySelectorAll('[data-icon-name]')).toHaveLength(1)
  })
  expect(shown()).toBeUndefined()
})

test('recovers from network failures and reports blocked clipboard access', async () => {
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(new Response(JSON.stringify(entries)))

  vi.stubGlobal('fetch', fetcher)
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockRejectedValue(new Error('Blocked')) }
  })

  const { more } = mount()

  more.click()
  await vi.waitFor(() => {
    expect(more.textContent).toBe('Retry loading icons')
  })
  expect(more.disabled).toBe(false)
  more.click()
  await vi.waitFor(() => {
    expect(document.querySelectorAll('[data-icon-name]')).toHaveLength(48)
  })
  document.querySelector<HTMLButtonElement>('[data-icon-name]')?.click()
  await vi.waitFor(() => {
    expect(document.querySelector('[data-icon-status]')?.textContent).toContain('Could not copy. Icon name: icon-0')
  })
})

test('rendered SVGs belong to the active document and remain independent across renders', () => {
  const first = createCatalogSvg(svg)
  const second = createCatalogSvg(svg)

  expect(first.ownerDocument).toBe(document)
  expect(second.ownerDocument).toBe(document)
  expect(first).not.toBe(second)
  first.querySelector('path')?.setAttribute('fill', 'red')
  expect(second.querySelector('path')?.hasAttribute('fill')).toBe(false)
})

test('validates nested geometry before transferring the SVG into the document', () => {
  expect(
    createCatalogSvg('<svg xmlns="http://www.w3.org/2000/svg"><g><path d="M1 1h2"/></g></svg>').querySelector(
      'g > path'
    )
  ).not.toBeNull()
  expect(() =>
    createCatalogSvg('<svg xmlns="http://www.w3.org/2000/svg"><g><path onclick="alert(1)"/></g></svg>')
  ).toThrow()
  expect(() => createCatalogSvg('<svg xmlns="http://www.w3.org/2000/svg"><g><foreignObject/></g></svg>')).toThrow()
})
