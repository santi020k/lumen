/**
 * Axe-core smoke tests over representative Lumen element markup.
 * Runs in jsdom; color-contrast is excluded because it requires a real
 * rendering engine (covered by the Playwright visual suite instead).
 */
import axe from 'axe-core'
import { beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenElements } from './define.js'

const runAxe = async (html: string) => {
  document.body.innerHTML = html

  const results = await axe.run(document.body, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false }
    }
  })

  return results.violations
}

beforeAll(async () => {
  defineLumenElements()

  await customElements.whenDefined('lumen-line-chart')
})

describe('lumen elements accessibility', () => {
  it('chart legends, inspection panels, and source tables have no axe violations', async () => {
    const violations = await runAxe(`
      <lumen-line-chart aria-label="Activity" interactive
        series='[{"id":"a","label":"Activity","data":[{"x":0,"y":2},{"x":1,"y":null}]}]'></lumen-line-chart>
      <lumen-histogram aria-label="Distribution" bins='[{"start":0,"end":10,"count":2}]'></lumen-histogram>
      <lumen-waterfall-chart aria-label="Balance" data='[{"id":"a","label":"Change","value":-2}]'></lumen-waterfall-chart>
      <lumen-heatmap aria-label="Measurements" data='[{"x":"A","y":"Day","value":null}]'></lumen-heatmap>
    `)

    expect(violations).toEqual([])
  }, 15_000)

  it('button markup has no axe violations', async () => {
    const violations = await runAxe(`
      <lumen-button role="button" tabindex="0">Save changes</lumen-button>
      <lumen-button role="button" tabindex="0" loading="true" aria-busy="true">Saving</lumen-button>
    `)

    expect(violations).toEqual([])
  })

  it('form field markup has no axe violations', async () => {
    const violations = await runAxe(`
      <lumen-field>
        <label class="ui-label" for="a11y-email">Email</label>
        <input class="ui-input" id="a11y-email" type="email" aria-invalid="true" aria-describedby="a11y-email-error" />
        <p class="ui-field__error" data-ui-field-error id="a11y-email-error">Enter a valid email address.</p>
      </lumen-field>
    `)

    expect(violations).toEqual([])
  })

  it('tabs markup has no axe violations', async () => {
    const violations = await runAxe(`
      <lumen-tabs data-ui-tabs>
        <div role="tablist" aria-label="Sections">
          <button role="tab" id="a11y-tab-1" aria-selected="true" aria-controls="a11y-panel-1">Preview</button>
          <button role="tab" id="a11y-tab-2" aria-selected="false"
            aria-controls="a11y-panel-2" tabindex="-1">Code</button>
        </div>
        <section role="tabpanel" id="a11y-panel-1" aria-labelledby="a11y-tab-1">Panel</section>
        <section role="tabpanel" id="a11y-panel-2" aria-labelledby="a11y-tab-2" hidden>Panel</section>
      </lumen-tabs>
    `)

    expect(violations).toEqual([])
  })

  it('menu markup has no axe violations', async () => {
    const violations = await runAxe(`
      <lumen-dropdown-menu>
        <button aria-haspopup="menu" aria-expanded="false" data-ui-trigger>Actions</button>
        <div role="menu" hidden>
          <button role="menuitem">Rename</button>
          <button role="menuitem">Duplicate</button>
        </div>
      </lumen-dropdown-menu>
    `)

    expect(violations).toEqual([])
  })

  it('glass toast markup keeps status semantics', async () => {
    const violations = await runAxe(`
      <lumen-toast role="status" glass="strong">
        <strong>Build complete</strong>
        <p>Deployed in 42s.</p>
      </lumen-toast>
    `)

    expect(violations).toEqual([])
  })

  it('alert markup keeps live-region semantics', async () => {
    const violations = await runAxe(`
      <lumen-alert role="status" variant="success">
        <strong>Saved</strong>
        <p>Your changes were saved.</p>
      </lumen-alert>
    `)

    expect(violations).toEqual([])
  })

  it('breadcrumb markup uses an accessible navigation list', async () => {
    const violations = await runAxe(`
      <lumen-breadcrumb role="navigation" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          <li><a href="/docs">Docs</a></li>
          <li aria-current="page">Button</li>
        </ol>
      </lumen-breadcrumb>
    `)

    expect(violations).toEqual([])
  })

  it('progress markup exposes valuenow bounds', async () => {
    const violations = await runAxe(`
      <lumen-progress role="progressbar" aria-label="Upload" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40">
        <span class="ui-progress__bar" style="width: 40%"></span>
      </lumen-progress>
    `)

    expect(violations).toEqual([])
  })

  it('switch markup pairs the control with a label', async () => {
    const violations = await runAxe(`
      <lumen-field>
        <label class="ui-label" for="a11y-switch">Notifications</label>
        <input class="ui-switch" id="a11y-switch" role="switch" type="checkbox" />
      </lumen-field>
    `)

    expect(violations).toEqual([])
  })

  it('dialog markup exposes an accessible name', async () => {
    const violations = await runAxe(`
      <lumen-dialog role="dialog" aria-modal="true" aria-labelledby="a11y-dialog-title">
        <h2 id="a11y-dialog-title">Delete project</h2>
        <p>This action cannot be undone.</p>
        <lumen-button role="button" tabindex="0">Cancel</lumen-button>
      </lumen-dialog>
    `)

    expect(violations).toEqual([])
  })

  it('collapsible markup uses native disclosure semantics', async () => {
    const violations = await runAxe(`
      <lumen-collapsible>
        <details>
          <summary>Advanced options</summary>
          <p>Configure caching and retries.</p>
        </details>
      </lumen-collapsible>
    `)

    expect(violations).toEqual([])
  })

  it('data table markup keeps caption and header associations', async () => {
    const violations = await runAxe(`
      <lumen-table>
        <table>
          <caption>Recent invoices</caption>
          <thead>
            <tr><th scope="col">Invoice</th><th scope="col">Total</th></tr>
          </thead>
          <tbody>
            <tr><td>A-100</td><td>$42.00</td></tr>
          </tbody>
        </table>
      </lumen-table>
    `)

    expect(violations).toEqual([])
  })

  it('scroll-cue tables expose one named, focusable scroll region', async () => {
    const violations = await runAxe(`
      <lumen-table scroll-cue aria-label="Plans" layout="condensed" sticky-header>
        <table>
          <thead><tr><th scope="col">Plan</th><th scope="col" data-numeric="true">Price</th></tr></thead>
          <tbody><tr><td class="ui-table__cell--title">Starter</td><td data-numeric="true">$0</td></tr></tbody>
        </table>
      </lumen-table>
    `)

    expect(violations).toEqual([])
  })

  it('data-driven empty and loading tables keep their table semantics', async () => {
    const violations = await runAxe(`
      <lumen-data-table selectable empty-label="No teammates yet"
        columns='[{"key":"name","header":"Name"},{"key":"team","header":"Team","secondary":true}]'
        rows='[]'></lumen-data-table>
      <lumen-data-table loading layout="records"
        columns='[{"key":"name","header":"Name"},{"key":"email","header":"Email","secondary":true}]'
        rows='[{"id":"a","name":"Ada","email":"ada@example.com"}]'></lumen-data-table>
    `)

    expect(violations).toEqual([])
  })

  it('progress values and badge dots stay decorative', async () => {
    const violations = await runAxe(`
      <lumen-progress aria-label="Files uploaded" value="3" max="5" show-value value-label="3 of 5"></lumen-progress>
      <lumen-badge variant="info" dot>Invited</lumen-badge>
      <lumen-avatar size="sm" role="img" aria-label="Ada Lovelace"><span aria-hidden="true">AL</span></lumen-avatar>
    `)

    expect(violations).toEqual([])
  })

  it('avatar image markup carries alternative text', async () => {
    const violations = await runAxe(`
      <lumen-avatar>
        <img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="Ada Lovelace" />
      </lumen-avatar>
    `)

    expect(violations).toEqual([])
  })
})
