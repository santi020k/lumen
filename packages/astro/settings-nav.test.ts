import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

import { declarationsFor } from './css-test-helpers.mjs'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

const components = [
  ['SettingsRow', 'settings-row'],
  ['SidebarItem', 'sidebar-item']
] as const

describe('SettingsRow and SidebarItem', () => {
  it.each(components)('%s is exported and imports only its own stylesheet', async (name, slug) => {
    const [index, source] = await Promise.all([read('./index.ts'), read(`./components/${name}.astro`)])

    expect(index).toContain(`export { default as ${name} } from './components/${name}.astro'`)
    expect(source).toContain(`import '../styles/components/${slug}.css'`)
    expect(source).toContain(`'ui-${slug}'`)
    expect(source).toContain(`data-slot="${slug}"`)
  })

  it('SettingsRow associates the label and description with the control', async () => {
    const source = await read('./components/SettingsRow.astro')

    expect(source).toContain('resolveLumenSettingsRowIds(controlId')
    expect(source).toContain("const LabelTag = ids.controlId ? 'label' : 'span'")
    expect(source).toContain('for={ids.controlId} id={ids.labelId}')
    expect(source).toContain('data-slot="settings-row-description" id={ids.descriptionId}')
    expect(source).toContain('{hasDescription && (')
    expect(source).toContain("{Astro.slots.has('default') && (")
  })

  it('SettingsRow shares part classes and slots with React', async () => {
    const [source, react] = await Promise.all([
      read('./components/SettingsRow.astro'),
      read('../react/src/server-components.tsx')
    ])

    for (const part of ['leading', 'content', 'description', 'control']) {
      expect(source).toContain(`class="ui-settings-row__${part}" data-slot="settings-row-${part}"`)
      expect(react).toContain(`className="ui-settings-row__${part}" data-slot="settings-row-${part}"`)
    }
  })

  it('SidebarItem resolves current and disabled link semantics', async () => {
    const source = await read('./components/SidebarItem.astro')

    expect(source).toContain('resolveLumenSidebarItemLink({')
    expect(source).toContain("aria-current={link['aria-current']}")
    expect(source).toContain("aria-disabled={link['aria-disabled']}")
    expect(source).toContain('href={link.href}')
    expect(source).toContain('role={link.role}')
    expect(source).toContain('<span aria-hidden="true" class="ui-sidebar-item__icon" data-slot="sidebar-item-icon">')
    const badge = source.slice(source.indexOf('data-slot="sidebar-item-badge"'), source.indexOf('</a>'))

    expect(badge).toContain('<span class="ui-sr-only"> (</span>')
    expect(badge).toContain('<slot name="badge">{badgeText}</slot>')
    expect(badge).toContain('<span class="ui-sr-only">)</span>')
  })

  it('SidebarItem shares part classes and slots with React', async () => {
    const [source, react] = await Promise.all([
      read('./components/SidebarItem.astro'),
      read('../react/src/server-components.tsx')
    ])

    for (const part of ['text', 'label', 'description', 'badge']) {
      expect(source).toContain(`class="ui-sidebar-item__${part}" data-slot="sidebar-item-${part}"`)
      expect(react).toContain(`className="ui-sidebar-item__${part}" data-slot="sidebar-item-${part}"`)
    }
  })
})

describe('responsive and state CSS contract', () => {
  it('SettingsRow stacks the control until its container is wide enough', async () => {
    const css = await read('../core/styles/parts/settings-row.css')

    expect(css).toContain('container: ui-settings-row / inline-size;')
    for (const control of ['.ui-settings-row__control', '.ui-settings-row > [data-slot="settings-row-control"]']) {
      expect(declarationsFor(css, control)).toContain('flex: 1 0 100%;')

      const wide = declarationsFor(css, control, '@container ui-settings-row (min-width: 28rem)')

      expect(wide).toContain('flex: 0 1 auto;')
      expect(wide).toContain('margin-inline-start: auto;')
    }

    expect(css).toMatch(/\.ui-settings-row \+ \.ui-settings-row \{[^}]*border-block-start:/)
  })

  it('SidebarItem keeps a 44px target and styles current, disabled, and forced colors', async () => {
    const css = await read('../core/styles/parts/sidebar-item.css')

    for (const link of ['.ui-sidebar-item:where(a)', '.ui-sidebar-item > [data-slot="sidebar-item-link"]']) {
      expect(declarationsFor(css, link)).toContain('min-height: 2.75rem;')
      expect(declarationsFor(css, `${link}[aria-current="page"]`)).toContain('background: hsl(var(--brand-soft));')
      expect(declarationsFor(css, `${link}[aria-disabled="true"]`)).toContain('cursor: not-allowed;')
      expect(declarationsFor(css, `${link}[aria-current="page"]`, '@media (forced-colors: active)')).toContain(
        'outline: 2px solid CanvasText;'
      )
      expect(declarationsFor(css, `${link}[aria-disabled="true"]`, '@media (forced-colors: active)')).toContain(
        'color: GrayText;'
      )
    }

    expect(css).toMatch(/\.ui-sidebar-item:where\(:not\(a\)\) \{\s*display: contents;/)
  })

  it('Sidebar link defaults do not override SidebarItem', async () => {
    const css = await read('../core/styles/parts/sidebar.css')

    expect(css).not.toMatch(/\.ui-sidebar a \{/)
    expect(css).toContain('.ui-sidebar a:where(:not(.ui-sidebar-item, .ui-sidebar-item > *)) {')
  })

  it('SidebarItem shows a visible focus ring', async () => {
    // Biome wraps long selector lists and pads their parentheses, so compare whitespace-collapsed text.
    const css = (await read('../core/styles/foundation.css'))
      .replaceAll(/\s+/gu, ' ')
      .replaceAll(/\( | \)/gu, match => match.trim())

    expect(css).toContain(
      '.ui-sidebar-item:where(a), .ui-sidebar-item > [data-slot="sidebar-item-link"]):focus-visible'
    )
  })
})
