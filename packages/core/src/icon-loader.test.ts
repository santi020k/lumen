import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { LinkBroken, LinkHorizontal, Search, Unlink } from './icon-data.generated.js'
import { lumenIconModuleAliases, lumenRetiredIconModuleNames } from './icon-modules.generated.js'
import { findLumenIconModule } from './icon-modules.js'
import { getLumenIcon, lumenIconNames, renderLumenIconSvg, resolveLumenIconName } from './icons.js'

afterEach(() => {
  vi.doUnmock('./icon-loaders.generated.js')
  vi.resetModules()
})

describe('icon modules', () => {
  it('find exactly the names the catalog accepts', () => {
    expect(lumenIconNames.filter(name => !findLumenIconModule(name))).toEqual([])
    expect(lumenRetiredIconModuleNames.length).toBeGreaterThan(200)

    for (const name of lumenRetiredIconModuleNames) {
      expect(getLumenIcon(name)).toBeUndefined()
      expect(findLumenIconModule(name)).toBeUndefined()
    }

    for (const name of ['not-an-icon', 'constructor', '__proto__', 'hasOwnProperty', '']) {
      expect(findLumenIconModule(name)).toBeUndefined()
    }
  })

  it('keep names Lucide renamed, drawing the icon under its new name', async () => {
    expect(Unlink).toBe(LinkBroken)

    for (const [name, lucideName] of [
      ['unlink', 'link-broken'],
      ['Unlink', 'link-broken'],
      ['link-2', 'link-horizontal'],
      ['Link2', 'link-horizontal'],
      ['square-split-horizontal', 'square-axis-vertical']
    ] as const) {
      expect(lumenIconNames).toContain(name.toLowerCase())
      expect(getLumenIcon(name)?.name).toBe(lucideName)
      expect(findLumenIconModule(resolveLumenIconName(name) ?? '')?.name).toBe(lucideName)
    }

    expect((await findLumenIconModule('link-2')?.load())?.default).toEqual(LinkHorizontal)
  })

  it('load the same artwork as the catalog for every alternate spelling', async () => {
    const aliases = Object.keys(lumenIconModuleAliases)

    expect(aliases).toContain('grid2x2')

    const nodes = await Promise.all(
      aliases.map(async name => {
        const iconModule = findLumenIconModule(name)

        return iconModule ? (await iconModule.load()).default.node : undefined
      })
    )

    expect(nodes).toEqual(aliases.map(name => getLumenIcon(name)?.node))
  })
})

describe('icon loader', () => {
  it('loads one catalog icon and then reads it synchronously', async () => {
    const { getLoadedLumenIcon, loadLumenIcon } = await import('./icon-loader.js')

    expect(getLoadedLumenIcon('search')).toBeNull()

    const icon = await loadLumenIcon('search')

    expect(icon?.node).toEqual(Search.node)
    expect(getLoadedLumenIcon('search')).toBe(icon)
    expect(getLoadedLumenIcon('Search')).toBe(icon)
  })

  it('renders a loaded icon exactly as the catalog renders it', async () => {
    const { loadLumenIcon, renderLoadedLumenIconSvg } = await import('./icon-loader.js')

    expect(renderLoadedLumenIconSvg('copy', { className: 'ui-test__icon' })).toBeNull()

    await loadLumenIcon('copy')

    expect(renderLoadedLumenIconSvg('copy', { className: 'ui-test__icon' })).toBe(
      renderLumenIconSvg('copy', { className: 'ui-test__icon' })
    )
  })

  it.each([
    ['PascalCase export names', 'AArrowDown', 'a-arrow-down'],
    ['digits after letters', 'Grid2x2Check', 'grid-2x2-check'],
    ['surrounding spaces', ' arrow-right ', 'arrow-right']
  ])('resolves %s to the Lucide icon', async (_case, name, lucideName) => {
    const { getLoadedLumenIcon, loadLumenIcon } = await import('./icon-loader.js')

    expect((await loadLumenIcon(name))?.name).toBe(lucideName)
    expect(getLoadedLumenIcon(lucideName)?.name).toBe(lucideName)
  })

  it('resolves null for unknown and retired names', async () => {
    const { getLoadedLumenIcon, loadLumenIcon } = await import('./icon-loader.js')

    for (const name of ['not-an-icon', 'trash-2', 'constructor', '__proto__', 'unregistered:icon', '']) {
      await expect(loadLumenIcon(name)).resolves.toBeNull()
      expect(getLoadedLumenIcon(name)).toBeNull()
    }
  })

  it('shares a pending lookup without keeping arbitrary unknown names after it settles', async () => {
    const { loadLumenIcon } = await import('./icon-loader.js')
    const first = loadLumenIcon('missing-icon')

    expect(loadLumenIcon('MissingIcon')).toBe(first)
    await expect(first).resolves.toBeNull()

    const next = loadLumenIcon('missing-icon')

    expect(next).not.toBe(first)
    await expect(next).resolves.toBeNull()
  })

  it('serves registered pack icons at once', async () => {
    const { registerLumenIconPack } = await import('./icon-packs.js')
    const { getLoadedLumenIcon, loadLumenIcon } = await import('./icon-loader.js')
    const dot = { name: 'dot', node: [['circle', { cx: 12, cy: 12, r: 4 }]] as const, size: 24 }

    registerLumenIconPack('loader-test', { dot })

    expect(getLoadedLumenIcon('loader-test:dot')).toBe(dot)
    await expect(loadLumenIcon('loader-test:dot')).resolves.toBe(dot)
  })

  it('shares one request per icon and retries after a failed chunk', async () => {
    const search = { default: Search }
    const loadSearch = vi
      .fn<() => Promise<typeof search>>()
      .mockRejectedValueOnce(new Error('chunk failed'))
      .mockResolvedValue(search)

    vi.doMock('./icon-loaders.generated.js', () => ({ lumenIconLoaders: { search: loadSearch } }))

    const { getLoadedLumenIcon, loadLumenIcon } = await import('./icon-loader.js')

    const [first, second] = await Promise.all([loadLumenIcon('search'), loadLumenIcon('search')])

    expect(first).toBeNull()
    expect(second).toBeNull()
    expect(loadSearch).toHaveBeenCalledOnce()
    expect(getLoadedLumenIcon('search')).toBeNull()

    await expect(loadLumenIcon('search')).resolves.toBe(Search)
    expect(loadSearch).toHaveBeenCalledTimes(2)
    expect(getLoadedLumenIcon('search')).toBe(Search)
  })

  it('handles adversarial-length names in linear time', async () => {
    const { getLoadedLumenIcon, loadLumenIcon } = await import('./icon-loader.js')
    const name = `${'Aa1 _'.repeat(20_000)}:${'Bb2'.repeat(20_000)}`

    const started = performance.now()

    expect(getLoadedLumenIcon(name)).toBeNull()
    await expect(loadLumenIcon(name)).resolves.toBeNull()
    await expect(loadLumenIcon(name.replaceAll(':', ''))).resolves.toBeNull()
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('core root entry', () => {
  it('keeps the icon catalog out of the root entry', async () => {
    const root: Record<string, unknown> = await import('./index.js')

    for (const name of ['getLumenIcon', 'lumenIconNames', 'lumenIcons', 'renderLumenIconSvg', 'resolveLumenIconName']) {
      expect(root).not.toHaveProperty(name)
    }

    expect(root).toHaveProperty('registerLumenIconPack')
    expect(root).toHaveProperty('renderLumenIconDataSvg')
  })
})
