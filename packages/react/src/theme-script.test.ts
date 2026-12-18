import { createLumenThemeScript } from '@santi020k/lumen-core'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { ThemeScript as ClientThemeScript } from './index.js'
import { ThemeScript } from './server.js'

describe('ThemeScript', () => {
  it('renders the shared core script inline with its nonce', () => {
    const html = renderToStaticMarkup(
      createElement(ThemeScript, {
        nonce: 'abc',
        storageKey: 'site-theme',
        themeColor: { dark: '#000', light: '#fff' }
      })
    )

    expect(html).toBe(
      `<script nonce="abc">${createLumenThemeScript({ storageKey: 'site-theme', themeColor: { dark: '#000', light: '#fff' } })}</script>`
    )
  })

  it('is the same component from the client and server entries', () => {
    expect(ClientThemeScript).toBe(ThemeScript)
  })

  it('keeps hostile option values from closing the script element', () => {
    const html = renderToStaticMarkup(createElement(ThemeScript, { storageKey: '</script><script>alert(1)//' }))

    expect(html.match(/<\/script>/gu)).toHaveLength(1)
  })
})
