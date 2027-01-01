import { createRequire } from 'node:module'

import { expect, type Locator, test } from '@playwright/test'

import { lumen7 } from '../../apps/docs/src/data/release-state.js'

const chooseCountry = async (map: Locator, value: string) => {
  await map.locator('[data-ui-select-trigger]').click()
  await map.locator(`[data-ui-select-option][data-value="${value}"]`).click()
  // The closed list fades out before it leaves the layout; wait so later checks see the settled page.
  await expect(map.locator('[data-ui-select-list]')).toBeHidden()
}

test('RTL map zoom preserves viewport and pointer anchors and fits highlighted geometry', async ({ page }) => {
  await page.goto('/docs/components/world-map')
  const map = page.locator('[data-ui-world-map]').first()
  const viewport = map.locator('[data-ui-world-map-viewport]')
  await map.evaluate(element => {
    element.setAttribute('dir', 'rtl')
  })
  await map.getByRole('button', { name: 'Zoom in', exact: true }).click()
  const read = () =>
    viewport.evaluate(element => ({
      raw: element.scrollLeft,
      left: element.scrollWidth - element.clientWidth + element.scrollLeft,
      width: element.clientWidth,
      zoom: Number(getComputedStyle(element).getPropertyValue('--ui-world-map-zoom'))
    }))
  const center = await read()
  expect(center.raw).toBeLessThan(0)
  expect(Math.abs(center.left - center.width / 4)).toBeLessThan(2)
  await viewport.scrollIntoViewIfNeeded()
  const bounds = await viewport.boundingBox()
  if (!bounds) throw new Error('Missing RTL viewport')
  const x = bounds.width / 3
  await page.mouse.move(bounds.x + x, bounds.y + bounds.height / 3)
  const before = await read()
  await page.keyboard.down('Control')
  try {
    await page.mouse.wheel(0, -100)
  } finally {
    await page.keyboard.up('Control')
  }
  await expect.poll(async () => (await read()).zoom).toBeGreaterThan(before.zoom)
  const after = await read()
  expect(Math.abs(after.left - (((before.left + x) * after.zoom) / before.zoom - x))).toBeLessThan(2)
  await map.locator('.ui-world-map__country--highlighted').evaluateAll(paths => {
    for (const path of paths)
      if (path.getAttribute('data-ui-world-map-country') !== 'CO')
        path.classList.remove('ui-world-map__country--highlighted')
  })
  await map.getByRole('button', { name: 'Fit highlighted countries', exact: true }).click()
  const country = await map.locator('[data-ui-world-map-country="CO"]').boundingBox()
  const fitted = await viewport.boundingBox()
  if (!country || !fitted) throw new Error('Missing fitted geometry')
  expect(Math.abs(country.x + country.width / 2 - fitted.x - fitted.width / 2)).toBeLessThan(2)
})

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

for (const width of [360, 1440]) {
  for (const theme of ['light', 'dark']) {
    test(`world map supports country selection at ${width}px in ${theme}`, async ({ page }) => {
      const errors: string[] = []

      page.on('pageerror', error => errors.push(error.message))
      await page.setViewportSize({ width, height: 1000 })
      await page.goto('/docs/components/world-map')
      await page.evaluate(value => {
        document.documentElement.dataset.theme = value
      }, theme)
      const map = page.locator('[data-ui-world-map]').first()
      const chooser = map.getByRole('combobox', { name: 'Choose a country' })

      await expect(chooser).toBeEnabled()
      await chooseCountry(map, 'JP')
      await expect(map.locator('.ui-world-map__inspection')).toHaveText('Japan')
      await expect(map.locator('[data-ui-world-map-country="JP"]')).toHaveClass(/--selected/)
      await chooser.focus()
      await expect(chooser).toBeFocused()
      await page.keyboard.press('Escape')
      await chooseCountry(map, '')
      await expect(map.locator('.ui-world-map__inspection')).toBeHidden()
      await chooseCountry(map, 'CO')
      await expect(map.getByRole('list', { name: 'Highlighted countries' })).toContainText('Colombia')
      await expect(map.getByRole('list', { name: 'Map markers' })).toContainText('Bogotá')
      expect(await map.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
      await page.addScriptTag({ path: axePath })
      const results: unknown = await page.evaluate('axe.run("[data-ui-world-map]")')

      expect(results).toMatchObject({ violations: [] })
      expect(errors).toEqual([])
      await map.screenshot({ path: `/tmp/lumen-world-map-${width}-${theme}.png` })
    })
  }
}

test('hover labels work through country geometry and clicks emit the country event', async ({ page }) => {
  await page.goto('/docs/components/world-map')
  const map = page.locator('[data-ui-world-map]').first()

  await expect(map.getByRole('combobox')).toBeEnabled()
  await map.evaluate(element => {
    element.addEventListener('ui:world-map-select', event => {
      if (event instanceof CustomEvent) element.setAttribute('data-last-selection', JSON.stringify(event.detail))
    })
  })
  // The zoom controls carry icon SVGs too; measure the map plot itself.
  const plotSvg = map.locator('svg.ui-world-map__plot')

  await plotSvg.scrollIntoViewIfNeeded()
  const plot = await plotSvg.boundingBox()

  if (!plot) throw new Error('Expected map bounds')

  // A point within mainland Colombia, away from the Bogotá marker.
  const x = plot.x + ((-72 + 180) / 360) * plot.width
  const y = plot.y + ((84 - 4) / 144) * plot.height

  await page.mouse.move(x, y)
  await expect(map.locator('.ui-world-map__inspection')).toHaveText('Colombia')
  await page.mouse.click(x, y)
  await expect(map.getByRole('combobox')).toHaveText('Colombia')
  await expect(map).toHaveAttribute(
    'data-last-selection',
    JSON.stringify({ countryId: 'CO', highlighted: true, label: 'Colombia' })
  )
})

test('reduced motion disables country and marker animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/docs/components/world-map')
  const map = page.locator('[data-ui-world-map]').first()

  await expect(map.locator('.ui-world-map__countries')).toHaveCSS('animation-name', 'none')
  await expect(map.locator('.ui-world-map__marker').first()).toHaveCSS('animation-name', 'none')
})

test('static maps keep country and marker descriptions without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) })
  const page = await context.newPage()

  try {
    await page.goto('/docs/components/world-map')
    const map = page.locator('[data-ui-world-map]').first()

    await expect(map.getByRole('img', { name: 'World map showing sample destinations' })).toBeVisible()
    await expect(map.getByRole('combobox')).toBeDisabled()
    await expect(map.getByRole('list', { name: 'Highlighted countries' })).toContainText('Colombia')
    await expect(map.getByRole('list', { name: 'Map markers' })).toContainText('Tokyo')
  } finally {
    await context.close()
  }
})

test('multiple map instances isolate patterns, localized labels and selections', async ({ page }) => {
  await page.goto('/docs/components/world-map')
  const maps = page.locator('[data-ui-world-map]')

  await expect(maps).toHaveCount(4)
  await expect(maps.nth(1)).toHaveAttribute('data-variant', 'solid')
  await expect(maps.nth(1).getByRole('combobox', { name: 'Explore a country' })).toBeEnabled()
  await chooseCountry(maps.nth(1), 'JP')
  await expect(maps.nth(1).locator('.ui-world-map__inspection')).toHaveText('日本')
  await expect(maps.first().locator('[data-ui-world-map-select]')).toHaveValue('')
  const ids = await page.locator('pattern').evaluateAll(patterns => patterns.map(pattern => pattern.id))

  expect(new Set(ids).size).toBe(ids.length)
  const path = maps.nth(1).locator('[data-ui-world-map-country="CO"]')

  const accent = await path.evaluate(element => {
    const probe = document.createElement('span')
    probe.style.color = 'hsl(var(--accent))'
    element.closest('figure')?.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  })

  await expect(path).toHaveCSS('fill', accent)
})

test('zoom preserves the viewport center, respects limits and resets without affecting selection', async ({ page }) => {
  await page.goto('/docs/components/world-map')
  const map = page.locator('[data-ui-world-map]').first()
  const viewport = map.locator('[data-ui-world-map-viewport]')
  const plot = map.locator('svg.ui-world-map__plot')
  const zoomIn = map.getByRole('button', { name: 'Zoom in', exact: true })
  const zoomOut = map.getByRole('button', { name: 'Zoom out', exact: true })
  const reset = map.getByRole('button', { name: 'Reset zoom', exact: true })

  await expect(zoomIn).toBeEnabled()
  await expect(zoomOut).toBeDisabled()
  const initial = await plot.boundingBox()
  if (!initial) throw new Error('Expected map bounds')
  await zoomIn.focus()
  await page.keyboard.press('Enter')
  await expect(map.locator('output')).toHaveText('150%')
  const enlarged = await plot.boundingBox()
  expect(enlarged?.width).toBeCloseTo(initial.width * 1.5, 1)
  const offset = await viewport.evaluate(element => ({ x: element.scrollLeft, width: element.clientWidth }))
  expect(Math.abs(offset.x - offset.width / 4)).toBeLessThanOrEqual(1)
  await chooseCountry(map, 'JP')
  await expect(map.locator('output')).toHaveText('150%')
  for (let index = 0; index < 13; index++) await zoomIn.click()
  await expect(zoomIn).toBeDisabled()
  await expect(map.locator('output')).toHaveText('800%')
  await viewport.focus()
  await page.keyboard.press('ArrowRight')
  await reset.click()
  await expect(map.locator('output')).toHaveText('100%')
  await expect(zoomOut).toBeDisabled()
  await expect(map.locator('[data-ui-world-map-select]')).toHaveValue('JP')
  const after = await plot.boundingBox()
  expect(after?.width).toBeCloseTo(initial.width, 1)
})

test('each usage has an independent code panel and Lumen token styling', async ({ page }) => {
  await page.goto('/docs/components/world-map')
  const dotted = page.locator('[data-framework-example="code-world-map"]')
  const solid = page.locator('[data-framework-example="code-world-map-solid"]')
  await expect(dotted.locator('[data-ui-world-map]')).toHaveCount(1)
  await expect(solid.locator('[data-ui-world-map]')).toHaveCount(1)
  await expect(solid).toContainText('hsl(var(--accent))')
  await expect(solid).toContainText('variant="solid"')
})

for (const index of [0, 1]) {
  test(`map style ${index} pans by dragging and keeps a clean foreground selection`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/docs/components/world-map')
    const map = page.locator('[data-ui-world-map]').nth(index)
    const viewport = map.locator('[data-ui-world-map-viewport]')
    await chooseCountry(map, 'IR')
    for (let step = 0; step < 6; step++) await map.getByRole('button', { name: 'Zoom in', exact: true }).click()
    // Leave room to drag in both directions whatever width the docs layout gives the map.
    await viewport.evaluate(element => {
      element.scrollLeft = Math.min(2150, element.scrollWidth - element.clientWidth - 200)
      element.scrollTop = 300
    })
    await map.screenshot({ path: `/tmp/lumen-map-pan-after-${index}.png` })
    const outline = map.locator('.ui-world-map__selection')
    const country = map.locator('.ui-world-map__country--selected')
    await expect(outline).toHaveAttribute('d', (await country.getAttribute('d')) ?? '')
    const styles = await outline.evaluate(element => {
      const style = getComputedStyle(element)
      return {
        join: style.strokeLinejoin,
        fill: style.fill,
        effect: style.vectorEffect,
        last: element === element.parentElement?.lastElementChild
      }
    })
    expect(styles).toEqual({ join: 'round', fill: 'none', effect: 'non-scaling-stroke', last: true })
    const bounds = await viewport.boundingBox()
    if (!bounds) throw new Error('Expected viewport bounds')
    const before = await viewport.evaluate(element => ({ x: element.scrollLeft, y: element.scrollTop }))
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await page.mouse.down()
    await page.mouse.move(bounds.x + bounds.width / 2 - 100, bounds.y + bounds.height / 2 - 50, { steps: 8 })
    await page.mouse.up()
    const after = await viewport.evaluate(element => ({ x: element.scrollLeft, y: element.scrollTop }))
    expect(after.x).toBeCloseTo(before.x + 100, 0)
    expect(after.y).toBeCloseTo(before.y + 50, 0)
    await expect(map.locator('[data-ui-world-map-select]')).toHaveValue('IR')
    await expect(viewport).not.toHaveAttribute('data-panning')
  })
}

test('modified wheel keeps the cursor anchor while ordinary scrolling remains native', async ({ page }) => {
  await page.goto('/docs/components/world-map')
  const map = page.locator('[data-ui-world-map]').first()
  for (let i = 0; i < 2; i++) await map.getByRole('button', { name: 'Zoom in', exact: true }).click()
  const viewport = map.locator('[data-ui-world-map-viewport]')
  await viewport.scrollIntoViewIfNeeded()
  const bounds = await viewport.boundingBox()
  if (!bounds) throw new Error('Expected viewport')
  const x = bounds.width / 3
  const y = bounds.height / 3
  await page.mouse.move(bounds.x + x, bounds.y + y)
  const initialTop = await viewport.evaluate(element => element.scrollTop)
  await page.mouse.wheel(0, 40)
  await expect.poll(() => viewport.evaluate(element => element.scrollTop)).toBeGreaterThan(initialTop)
  await expect(map.locator('output')).toHaveText('200%')
  const before = await viewport.evaluate(element => ({ left: element.scrollLeft, top: element.scrollTop }))
  await page.keyboard.down('Control')
  await page.mouse.wheel(0, -100)
  await page.keyboard.up('Control')
  await expect(map.locator('output')).not.toHaveText('200%')
  const after = await viewport.evaluate(element => ({
    left: element.scrollLeft,
    top: element.scrollTop,
    zoom: Number(element.style.getPropertyValue('--ui-world-map-zoom'))
  }))
  expect((after.left + x) / after.zoom).toBeCloseTo((before.left + x) / 2, 0)
  expect((after.top + y) / after.zoom).toBeCloseTo((before.top + y) / 2, 0)
})

test('regional guide fits its highlights on load, can reset and fit again', async ({ page }) => {
  await page.goto('/docs/web/world-map/destinations')
  const map = page.locator('[data-ui-world-map]')
  await expect(map.locator('output')).not.toHaveText('100%')
  await map.getByRole('button', { name: 'Reset zoom', exact: true }).click()
  await expect(map.locator('output')).toHaveText('100%')
  await map.getByRole('button', { name: 'Fit highlighted countries', exact: true }).click()
  await expect(map.locator('output')).not.toHaveText('100%')
  await expect(map.locator('.ui-world-map__country--highlighted')).toHaveCount(5)
  await expect(page.getByRole('tab', { name: 'React', exact: true }).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fit a regional view.', exact: true })).toBeVisible()
  await expect(page.locator('body')).toHaveJSProperty(
    'scrollWidth',
    await page.locator('body').evaluate(element => element.clientWidth)
  )
  await page.addScriptTag({ path: axePath })
  const results: unknown = await page.evaluate('axe.run("main")')
  expect(results).toMatchObject({ violations: [] })
  await map.screenshot({ path: '/tmp/lumen-world-map-regional.png' })
})

test('package directory links every platform to its registry and setup guide', async ({ page }) => {
  await page.goto('/docs/packages')
  for (const name of ['Framework adapters', 'Shared foundations', 'Optional integrations'])
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: / on npm \(opens in a new tab\)$/u })).toHaveCount(13)
  for (const slug of ['eslint-plugin-lumen', 'lumen-biome']) {
    const plugin = page.locator(`#${slug}`)
    await expect(plugin.getByRole('link', { name: / on npm /u })).toHaveAttribute(
      'href',
      `https://www.npmjs.com/package/@santi020k/${slug}`
    )
    await expect(plugin.getByRole('link', { name: /^Setup guide for /u })).toHaveAttribute(
      'href',
      '/docs/packages#lint-setup'
    )
  }
  await expect(page.getByRole('heading', { name: 'Set up linting' })).toBeVisible()
  const crates = ['lumen-dioxus', 'lumen-gpui', 'lumen-gpui-ce', 'lumen-gpui-theme']
  if (lumen7.published) crates.push('lumen-gpui-fonts')
  const crateLink = { name: / on crates\.io \(opens in a new tab\)$/u }
  await expect(page.getByRole('link', crateLink)).toHaveCount(crates.length)
  for (const crate of crates) {
    await expect(page.locator(`#${crate}`).getByRole('link', crateLink)).toHaveAttribute(
      'href',
      `https://crates.io/crates/${crate}`
    )
  }
  const fonts = page.locator('#lumen-gpui-fonts')
  await expect(fonts.getByRole('link', { name: 'Setup guide for Lumen GPUI Fonts', exact: true })).toHaveAttribute(
    'href',
    '/docs/frameworks/gpui#install-title'
  )
  await expect(fonts.locator('[data-ui-copy-button]')).toHaveAttribute('data-copy-value', 'cargo add lumen-gpui-fonts')
  if (!lumen7.published) {
    await expect(
      fonts.getByRole('link', { name: 'Lumen GPUI Fonts on GitHub (opens in a new tab)', exact: true })
    ).toHaveAttribute('href', 'https://github.com/santi020k/lumen/tree/release/v7.0.0/packages/gpui-fonts')
    await expect(fonts).toContainText('Use after publication')
    await expect(fonts).not.toContainText('Installs the latest release')
  }
  await expect(page.getByRole('link', { name: / on Maven Central \(opens in a new tab\)$/u })).toHaveCount(6)
  await expect(page.getByRole('link', { name: / on Swift Package Manager /u })).toHaveCount(1)
  await expect(page.getByRole('link', { name: / on OHPM /u })).toHaveCount(1)
  await expect(page.getByRole('link', { name: /^Setup guide for /u })).toHaveCount(26)
  await page.getByRole('link', { name: 'Setup guide for Lumen Astro', exact: true }).click()
  await expect(page).toHaveURL(/\/docs\/frameworks\/astro$/u)
})

test('package manager changes keep the displayed command and copy payload in sync', async ({ page }) => {
  await page.goto('/docs/packages')
  const rn = page.locator('#lumen-react-native')
  const swift = page.locator('#lumen-swift')
  const cargo = page.locator('#lumen-gpui-ce')
  const command = 'npm install @santi020k/lumen-react-native react-native-svg'

  await rn.getByRole('button', { name: 'npm', exact: true }).click()
  await expect(rn.locator('code')).toHaveText(command)
  await expect(rn.getByRole('button', { name: /Copy Lumen React Native/u })).toHaveAttribute('data-copy-value', command)
  await expect(page.locator('#lumen-astro code')).toHaveText('npm install @santi020k/lumen-astro')
  await expect(cargo.locator('[data-ui-copy-button]')).toHaveAttribute('data-copy-value', 'cargo add lumen-gpui-ce')
  await expect(swift.locator('[data-ui-copy-button]').last()).toHaveAttribute(
    'data-copy-value',
    'https://github.com/santi020k/lumen-swift'
  )
  await page.setViewportSize({ width: 375, height: 800 })
  await expect(page.locator('body')).toHaveJSProperty(
    'scrollWidth',
    await page.locator('body').evaluate(element => element.clientWidth)
  )
})

// The package directory dropped its WorldMap usage cards in Lumen 6; the WorldMap guide now lists them.
test('the WorldMap guide links to its destination examples', async ({ page }) => {
  await page.goto('/docs/web/world-map')
  await page
    .getByRole('region', { name: 'Choose a usage.', exact: true })
    .getByRole('link', { name: 'Destination examples', exact: true })
    .click()
  await expect(page).toHaveURL(/\/docs\/web\/world-map\/destinations$/u)
})

test('adopted maps keep zoom and use current-realm selection through interaction mode changes', async ({ page }) => {
  await page.goto('/docs/components/world-map')
  const map = page.locator('[data-ui-world-map]').first()
  await map.getByRole('button', { name: 'Zoom in', exact: true }).click()
  const result = await map.evaluate(async element => {
    const init = (window as Window & { LumenInitUiPrimitives?: (scope?: ParentNode) => Promise<void> })
      .LumenInitUiPrimitives
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const destination = frame.contentDocument
    const view = destination?.defaultView
    const select = element.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')
    const path = element.querySelector<SVGPathElement>('[data-ui-world-map-country="CO"]')
    const viewport = element.querySelector<HTMLElement>('[data-ui-world-map-viewport]')
    if (!init || !destination || !view || !select || !path || !viewport) throw new Error('Missing map adoption fixture')
    destination.body.append(destination.adoptNode(element))
    const waitForDisabled = async (disabled: boolean): Promise<void> => {
      for (let attempt = 0; attempt < 100; attempt += 1) {
        if (select.disabled === disabled) return
        await new Promise<void>(resolve => {
          setTimeout(resolve, 20)
        })
      }
      throw new Error('Map controller did not apply the current interaction mode')
    }
    const ownedEvents: boolean[] = []
    element.addEventListener('ui:world-map-select', event => {
      ownedEvents.push(event instanceof view.CustomEvent)
    })
    await init(destination)
    await init(destination)
    await new Promise<void>(resolve => {
      setTimeout(resolve, 0)
    })
    select.value = 'JP'
    select.dispatchEvent(new view.Event('change', { bubbles: true }))
    path.dispatchEvent(new view.MouseEvent('click', { bubbles: true }))
    const clicked = select.value === 'CO'
    element.setAttribute('data-interactive', 'false')
    await init(destination)
    await waitForDisabled(true)
    const disabled = select.disabled
    select.value = 'JP'
    select.dispatchEvent(new view.Event('change', { bubbles: true }))
    const heldEvents = ownedEvents.length
    element.setAttribute('data-interactive', 'true')
    await init(destination)
    await waitForDisabled(false)
    select.dispatchEvent(new view.Event('change', { bubbles: true }))
    return {
      clicked,
      disabled,
      heldEvents,
      enabled: !select.disabled,
      selected: select.value,
      ownedEvents,
      zoom: viewport.style.getPropertyValue('--ui-world-map-zoom')
    }
  })
  expect(result).toEqual({
    clicked: true,
    disabled: true,
    heldEvents: 2,
    enabled: true,
    selected: 'JP',
    ownedEvents: [true, true, true],
    zoom: '1.5'
  })
})
