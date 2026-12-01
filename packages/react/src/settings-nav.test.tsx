import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { SettingsRow, SidebarItem } from './server.js'

describe('SettingsRow', () => {
  it('points the label at the control and exposes the description id', () => {
    const markup = renderToStaticMarkup(
      <SettingsRow controlId="sync" description="Uses mobile data." label="Sync over cellular">
        <input aria-describedby="sync-description" id="sync" type="checkbox" />
      </SettingsRow>
    )

    expect(markup).toContain(
      '<label class="ui-settings-row__label" data-slot="settings-row-label" id="sync-label" for="sync">Sync over cellular</label>'
    )
    expect(markup).toContain(
      '<p class="ui-settings-row__description" data-slot="settings-row-description" id="sync-description">Uses mobile data.</p>'
    )
    expect(markup).toContain(
      '<div class="ui-settings-row__control" data-slot="settings-row-control"><input aria-describedby="sync-description" id="sync"'
    )
  })

  it('wires a render-function control without a controlId', () => {
    const markup = renderToStaticMarkup(
      <SettingsRow description="Follow the system." id="appearance" label="Appearance">
        {control => <div role="radiogroup" {...control} />}
      </SettingsRow>
    )

    expect(markup).toContain(
      '<label class="ui-settings-row__label" data-slot="settings-row-label" id="appearance-label" for="appearance-control">Appearance</label>'
    )
    expect(markup).toContain(
      '<div role="radiogroup" aria-describedby="appearance-description" aria-labelledby="appearance-label" id="appearance-control"></div>'
    )
  })

  it('uses the controlId for a render-function control and omits a missing description', () => {
    const markup = renderToStaticMarkup(
      <SettingsRow controlId="theme" label="Theme">
        {control => (
          <button type="button" {...control}>
            Change
          </button>
        )}
      </SettingsRow>
    )

    expect(markup).toContain('<button type="button" aria-labelledby="theme-label" id="theme">Change</button>')
    expect(markup).not.toContain('aria-describedby')
    expect(markup).not.toContain('settings-row-description')
  })

  it('renders a plain label span when no control can be associated', () => {
    const markup = renderToStaticMarkup(<SettingsRow className="extra" id="row" label="Storage" />)

    expect(markup).toBe(
      '<div class="ui-settings-row extra" data-slot="settings-row" id="row"><div class="ui-settings-row__content" data-slot="settings-row-content"><span class="ui-settings-row__label" data-slot="settings-row-label" id="row-label">Storage</span></div></div>'
    )
  })

  it('orders leading, content, and control parts', () => {
    const markup = renderToStaticMarkup(
      <SettingsRow controlId="a" label="A" leading={<span>Icon</span>}>
        <button type="button">Go</button>
      </SettingsRow>
    )

    const order = ['settings-row-leading', 'settings-row-content', 'settings-row-control'].map(slot =>
      markup.indexOf(`data-slot="${slot}"`)
    )

    expect(order.every(index => index > 0)).toBe(true)
    expect([...order].sort((first, second) => first - second)).toEqual(order)
  })
})

describe('SidebarItem', () => {
  it('renders a link with only the label by default', () => {
    const markup = renderToStaticMarkup(<SidebarItem href="/projects" label="Projects" />)

    expect(markup).toBe(
      '<a class="ui-sidebar-item" data-slot="sidebar-item" href="/projects"><span class="ui-sidebar-item__text" data-slot="sidebar-item-text"><span class="ui-sidebar-item__label" data-slot="sidebar-item-label">Projects</span></span></a>'
    )
  })

  it('marks the current page and renders every part', () => {
    const markup = renderToStaticMarkup(
      <SidebarItem badge={12} current description="Messages and mentions" href="/inbox" icon={<svg />} label="Inbox" />
    )

    expect(markup).toContain('aria-current="page"')
    expect(markup).toContain(
      '<span aria-hidden="true" class="ui-sidebar-item__icon" data-slot="sidebar-item-icon"><svg></svg></span>'
    )
    expect(markup).toContain(
      '<span class="ui-sidebar-item__description" data-slot="sidebar-item-description">Messages and mentions</span>'
    )
    expect(markup).toContain(
      '<span class="ui-sidebar-item__badge" data-slot="sidebar-item-badge"><span class="ui-sr-only"> (</span>12<span class="ui-sr-only">)</span></span>'
    )
    expect(markup.indexOf('sidebar-item-icon')).toBeLessThan(markup.indexOf('sidebar-item-text'))
    expect(markup.indexOf('sidebar-item-text')).toBeLessThan(markup.indexOf('sidebar-item-badge'))
  })

  it('drops href and keeps link semantics when disabled', () => {
    const markup = renderToStaticMarkup(<SidebarItem disabled href="/billing" label="Billing" />)

    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain('role="link"')
    expect(markup).not.toContain('href=')
    expect(markup).not.toContain('aria-current')
  })

  it('keeps a zero badge and skips a blank one', () => {
    expect(renderToStaticMarkup(<SidebarItem badge={0} href="/a" label="A" />)).toContain('sidebar-item-badge')
    expect(renderToStaticMarkup(<SidebarItem badge="  " href="/a" label="A" />)).not.toContain('sidebar-item-badge')
  })
})
