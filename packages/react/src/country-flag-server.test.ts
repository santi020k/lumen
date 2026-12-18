// @vitest-environment node

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'

import { CountryFlag } from './components.js'

const flags = vi.hoisted(() => ({ loaded: new Map<string, string>() }))

vi.mock('@santi020k/lumen-core/phone-flags', () => ({
  getLoadedLumenPhoneFlagSource: (region: string) => flags.loaded.get(region.toUpperCase()) ?? null,
  hasLumenPhoneFlag: () => true,
  loadLumenPhoneFlagSource: () => Promise.resolve(null)
}))

test('server-renders only the flags loaded before rendering', () => {
  const markup = () => renderToStaticMarkup(createElement(CountryFlag, { decorative: true, regionCode: 'us' }))

  expect(markup()).toBe(
    '<span aria-hidden="true" class="ui-country-flag" data-slot="country-flag"><img alt="" height="18" width="24"/></span>'
  )

  flags.loaded.set('US', 'data:image/png;base64,us')

  expect(markup()).toContain('<img alt="" height="18" src="data:image/png;base64,us" width="24"/>')
})
