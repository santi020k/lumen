// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenSettingsRow } from './settings-row.js'

beforeAll(() => {
  defineLumenSettingsRow()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-settings-row', () => {
  it('applies the shared class and slot without changing authored associations', () => {
    document.body.innerHTML = `<lumen-settings-row>
      <div data-slot="settings-row-content">
        <label data-slot="settings-row-label" for="sync" id="sync-label">Sync over cellular</label>
        <p data-slot="settings-row-description" id="sync-description">Uses mobile data.</p>
      </div>
      <div data-slot="settings-row-control"><input aria-describedby="sync-description" id="sync" role="switch" type="checkbox"></div>
    </lumen-settings-row>`

    const row = document.querySelector('lumen-settings-row')
    const control = document.querySelector<HTMLInputElement>('#sync')

    expect(row?.className).toBe('ui-settings-row')
    expect(row?.getAttribute('data-slot')).toBe('settings-row')
    expect(control?.labels?.[0]?.textContent).toBe('Sync over cellular')
    expect(control?.getAttribute('aria-describedby')).toBe('sync-description')
    expect(document.getElementById('sync-description')?.textContent).toBe('Uses mobile data.')
  })
})
