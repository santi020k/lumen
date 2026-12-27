import { expect, type Page, test } from '@playwright/test'

import { openPreview } from './open-preview.js'

const showPreview = async (page: Page, slug: string) => {
  await openPreview(page, slug)

  const preview = page.locator('.component-doc-preview').first()

  await preview.scrollIntoViewIfNeeded()

  return preview
}

const canvasPixels = (page: Page, selector: string) =>
  page
    .locator(`${selector} canvas`)
    .first()
    .evaluate(canvas => (canvas instanceof HTMLCanvasElement ? canvas.toDataURL() : ''))

test('home patterns change by keyboard while motion is paused', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')

  const demo = page.locator('[data-dot-demo]')
  const field = demo.locator('[data-slot="dot-field"]')
  const selector = '[data-dot-demo] [data-slot="dot-field"]'
  const remix = demo.locator('.dot-demo__link')

  await expect(field).toHaveAttribute('data-dots', 'live')
  await demo.getByRole('button', { name: 'Pause motion' }).click()
  await expect(page.locator('.docs-site-footer [data-ui-motion-toggle]')).toHaveAttribute('aria-pressed', 'true')

  const knot = await canvasPixels(page, selector)

  await demo.getByRole('radio', { name: 'Knot' }).press('ArrowRight')
  await expect(field).toHaveAttribute('data-pattern', 'orbit')
  await expect(remix).toHaveAttribute('href', /\?mode=field&pattern=orbit$/u)
  await expect.poll(() => canvasPixels(page, selector)).not.toBe(knot)

  const orbit = await canvasPixels(page, selector)

  await demo.getByRole('radio', { name: 'Orbit' }).press('ArrowRight')
  await expect(field).toHaveAttribute('data-pattern', 'wave')
  await expect(remix).toHaveAttribute('href', /\?mode=field&pattern=wave$/u)
  await expect.poll(() => canvasPixels(page, selector)).not.toBe(orbit)

  const wave = await canvasPixels(page, selector)

  await page.waitForTimeout(300)
  expect(await canvasPixels(page, selector)).toBe(wave)
})

test('the dot playground follows keyboard settings and copies the visible code', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/docs/motion-playground?pattern=orbit#dots')

  const lab = page.locator('#dots.dot-lab')
  const field = lab.locator('[data-slot="dot-field"]')

  await expect(field).toHaveAttribute('data-pattern', 'orbit')
  await expect(lab.getByRole('button', { name: 'Send a ripple' })).toHaveCount(0)
  const speed = lab.getByRole('slider', { name: 'Speed' })
  await expect(speed).toHaveAttribute('aria-valuetext', 'Normal speed')
  await lab.getByRole('radio', { name: 'Orbit' }).press('ArrowRight')
  await lab.getByRole('radio', { name: 'Brand' }).press('ArrowRight')
  await speed.press('ArrowRight')
  await expect(speed).toHaveAttribute('aria-valuetext', '1.25 times normal speed')
  await lab.getByRole('switch', { name: 'Pointer interaction' }).press('Space')
  await expect(field).toHaveAttribute('data-pattern', 'wave')
  await expect(field).toHaveAttribute('data-tone', 'accent')
  await expect(field).toHaveAttribute('data-speed', '1.25')
  await expect(field).toHaveAttribute('data-interactive', 'false')
  await expect(lab.locator('[data-dot-hint]')).toHaveText('Motion paused')
  await lab.getByRole('radio', { name: 'Astro' }).press('ArrowRight')
  await expect(lab.locator('code')).toContainText('interactive={false} speed={1.25}')
  await lab.getByRole('button', { name: 'Copy DotField' }).click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(await lab.locator('code').textContent())
  await lab.getByRole('button', { name: 'Reset' }).click()
  await expect(field).toHaveAttribute('data-pattern', 'knot')
  await expect(speed).toHaveAttribute('aria-valuetext', 'Normal speed')
  await expect(lab.getByRole('status')).toHaveText('Dot settings reset to defaults.')
})

test('Dot Studio restores a keyboard sketch from a bounded preset with motion reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/dots')
  const studio = page.locator('[data-dot-studio]')
  const pad = studio.locator('[data-slot="dot-drawing"]')

  await expect(pad.locator('canvas')).toBeAttached()
  await studio.getByRole('radio', { name: 'Draw' }).press('Space')
  await pad.press('Space')
  await pad.press('Shift+ArrowRight')
  const cells = [17, 17, 18, 17].map(coordinate => coordinate.toString(36)).join('')

  await expect(pad).toHaveAttribute('data-value', cells)
  await expect(studio.locator('#studio-speed')).toBeHidden()
  await studio.getByRole('button', { name: 'Animate drawing' }).click()
  const mark = studio.locator('[data-slot="dot-morph"] path')
  const path = 'M17 17h1v1h-1ZM18 17h1v1h-1Z'

  await expect(mark).toHaveAttribute('d', path)
  await expect(studio.locator('#studio-code code')).toContainText(path)
  const link = await studio.locator('#studio-link').innerText()

  await page.goto(link)
  await page.reload()
  await expect(mark).toHaveAttribute('d', path)
  await expect(studio.locator('[data-art="mark"]')).toBeVisible()
  await studio.getByRole('button', { name: 'Keep drawing' }).click()
  await expect(pad.locator('canvas')).toBeAttached()
  await expect(pad).toHaveAttribute('data-value', cells)
  await pad.press('Delete')
  await expect(pad).toHaveAttribute('data-value', '')
  await expect(studio.getByRole('button', { name: 'Animate drawing' })).toBeDisabled()
})

test('component universe filters the grouped controls and restores keyboard navigation', async ({ page }) => {
  await page.goto('/dots#universe')
  const search = page.getByLabel('Find a component')
  const stars = page.locator('.universe-stars button:visible')

  await expect(page.locator('.universe-stars')).toHaveAttribute('data-constellation', '')
  await search.fill('DotMorph')
  await expect(stars).toHaveCount(1)
  await stars.first().press('Enter')
  await expect(page.locator('#catalog-preview')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(stars.first()).toBeFocused()
  await search.fill('no such component')
  await expect(page.locator('[data-no-star]')).toBeVisible()
  await page.locator('[data-reset-stars]').click()
  await expect(search).toBeFocused()
  await stars.first().press('ArrowRight')
  await expect(stars.nth(1)).toBeFocused()
})

test('one live catalog preview can change shape, close and return to the filtered list', async ({ page }) => {
  await page.goto('/docs/components')

  const input = page.locator('[data-component-filter]')
  const trigger = page.getByRole('button', { name: 'Preview DotMorph', exact: true })
  const dialog = page.locator('#catalog-preview')
  const preview = dialog.frameLocator('iframe').locator('.component-doc-preview').first()

  await input.fill('DotMorph')
  await expect(dialog.locator('iframe')).toHaveCount(0)
  await trigger.press('Enter')
  await preview.getByRole('button', { name: 'Change shape' }).click()
  await expect(preview.getByRole('img', { name: 'Star' })).toHaveAttribute('data-dots', 'live')
  await expect(preview.getByRole('status')).toHaveText('New shape, Star')
  await page.keyboard.press('Escape')
  await expect(dialog.locator('iframe')).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(input).toHaveValue('DotMorph')
  await input.fill('no matches here')
  await page.locator('[data-clear-filter]').click()
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
})

test('a dot surface hides pending content, announces the change and shows the finished content', async ({ page }) => {
  const preview = await showPreview(page, 'dot-surface')
  const surface = preview.locator('.ui-dot-surface')
  const content = surface.locator('[data-slot="dot-surface-content"]')

  await expect(surface).toHaveAttribute('data-dots', 'live')
  await expect(surface.getByRole('status')).toHaveText('Adding your card')
  await expect(content).toBeHidden()

  await preview.getByRole('button', { name: 'Finish' }).click()

  await expect(surface.getByRole('status')).toHaveText('Card added')
  await expect(surface).toHaveAttribute('data-dots', 'settled')
  await expect(content).toBeVisible()

  await preview.getByRole('button', { name: 'Start again' }).click()
  await expect(content).toBeHidden()

  await preview.getByRole('button', { name: 'Fail' }).click()
  await expect(preview.getByRole('status')).toHaveText('The card could not be added')
  await expect(preview.locator('#demo-dot-surface-caption')).toHaveText('The card could not be added')
  await expect(preview.locator('#demo-dot-surface-caption')).toBeVisible()
})

test('a dot surface settles at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })

  const preview = await showPreview(page, 'dot-surface')
  const surface = preview.locator('.ui-dot-surface')

  await expect(surface).toHaveAttribute('data-dots', 'live')

  const before = await canvasPixels(page, '.component-doc-preview .ui-dot-surface')

  await page.waitForTimeout(300)
  expect(await canvasPixels(page, '.component-doc-preview .ui-dot-surface')).toBe(before)

  await preview.getByRole('button', { name: 'Finish' }).click()
  await expect(surface).toHaveAttribute('data-dots', 'settled')
})

test('a dot veil opens from a press on its dots', async ({ page }) => {
  const preview = await showPreview(page, 'dot-veil')
  const veil = preview.locator('.ui-dot-veil')
  const content = veil.locator('[data-slot="dot-veil-content"]')

  await expect(veil).toHaveAttribute('data-dots', 'live')
  await expect(content).toHaveAttribute('inert', '')
  await expect(content).toBeHidden()

  await veil.locator('[data-slot="dot-veil-frame"]').click()
  await expect(content).toBeVisible()
  await expect(content).not.toHaveAttribute('inert', '')
  await expect(veil.getByRole('button', { name: 'Hide the ending' })).toHaveAttribute('aria-expanded', 'true')
  await expect(veil).toHaveAttribute('data-dots', 'settled')
})

test('a dot veil keeps its dots still and clears them at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })

  const preview = await showPreview(page, 'dot-veil')
  const veil = preview.locator('.ui-dot-veil')

  await expect(veil).toHaveAttribute('data-dots', 'live')

  // The controller marks the canvas live before the first frame has painted.
  await expect
    .poll(() =>
      veil
        .locator('canvas')
        .first()
        .evaluate(canvas => {
          if (!(canvas instanceof HTMLCanvasElement)) return false
          const context = canvas.getContext('2d')

          return context?.getImageData(0, 0, canvas.width, canvas.height).data.some(channel => channel !== 0)
        })
    )
    .toBe(true)

  const before = await canvasPixels(page, '.component-doc-preview .ui-dot-veil')

  await page.waitForTimeout(300)
  expect(await canvasPixels(page, '.component-doc-preview .ui-dot-veil')).toBe(before)

  await veil.getByRole('button', { name: 'Show the ending' }).click()
  await expect(veil).toHaveAttribute('data-dots', 'settled')
})

test('a dotted secret value draws its mask and shows the value it requests', async ({ page }) => {
  await openPreview(page, 'secret-value')

  const root = page.locator('.component-doc-variant-preview .ui-secret-value[data-mask="dots"]')

  await root.scrollIntoViewIfNeeded()
  await expect(root).toHaveAttribute('data-dots', 'live')
  await expect(root).not.toContainText('demo-0000-0000')

  await root.getByRole('button', { name: 'Show Recovery code' }).click()
  await expect(root.locator('[data-slot="secret-value-text"]')).toHaveText('demo-0000-0000')
  await expect(root).toHaveAttribute('data-dots', 'settled')
})

test('the motion toggle pauses the page, survives a reload and resumes', async ({ page }) => {
  const preview = await showPreview(page, 'motion-toggle')
  const toggle = preview.getByRole('button', { name: 'Pause motion' })
  const field = '.component-doc-preview .ui-dot-field'

  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(preview.locator('.ui-dot-field')).toHaveAttribute('data-dots', 'live')

  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-ui-motion', 'reduce')

  const paused = await canvasPixels(page, field)

  await page.waitForTimeout(300)
  expect(await canvasPixels(page, field)).toBe(paused)

  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('html')).not.toHaveAttribute('data-ui-motion', 'reduce')
  await preview.scrollIntoViewIfNeeded()

  const resumed = await canvasPixels(page, field)

  await expect.poll(() => canvasPixels(page, field)).not.toBe(resumed)
})

test('an assembling map settles into the real map', async ({ page }) => {
  await page.goto('/docs/components/world-map')

  const map = page.locator('.ui-world-map[data-animated="assemble"]').first()

  await map.scrollIntoViewIfNeeded()
  await expect(map).toHaveAttribute('data-dots', 'settled')
  await expect(map.locator('.ui-world-map__countries').first()).toHaveCSS('opacity', '1')
})

test('a dot image settles into the photo and keeps its alternative text', async ({ page }) => {
  const preview = await showPreview(page, 'dot-image')
  const image = preview.getByRole('img', { name: 'A mountain lake at dusk' })

  await expect(image).toBeVisible()
  await expect(preview.locator('.ui-dot-image')).toHaveAttribute('data-dots', 'settled')
})

test('a dot goal reports its amounts and moves with the page', async ({ page }) => {
  const preview = await showPreview(page, 'dot-progress')
  const progress = preview.getByRole('progressbar', { name: 'Trip savings' })

  await expect(progress).toHaveAttribute('aria-valuetext', '€620 of €1,000, €80 on the way')
  await expect(preview.getByText('€620 of €1,000', { exact: true })).toBeVisible()
  await expect(preview.getByText('€80 on the way', { exact: true })).toBeVisible()

  const confirmAmount = preview.getByRole('button', { name: 'Confirm €80' })

  await confirmAmount.click()
  await expect(confirmAmount).toBeDisabled()
  await expect(preview.getByText('€700 of €1,000', { exact: true })).toBeVisible()
  await expect(progress).toHaveAttribute('aria-valuetext', '€700 of €1,000')
  await expect(preview.getByRole('status')).toHaveText('Trip savings, €700 of €1,000, €300 to go')

  await preview.getByRole('button', { name: 'Reach the goal' }).click()
  await expect(progress).toHaveAttribute('aria-valuenow', '1000')
  await expect(progress).toHaveAttribute('aria-valuetext', '€1,000 of €1,000')
  await expect(preview.getByText('Goal reached', { exact: true })).toBeVisible()
  await expect(preview.getByRole('status')).toHaveText('Trip savings, €1,000 of €1,000, Goal reached')

  await preview.getByRole('button', { name: 'Start again' }).click()
  await expect(confirmAmount).toBeEnabled()
  await expect(preview.getByText('€80 on the way', { exact: true })).toBeVisible()
})

test('a dot goal keeps its level visible in forced colors and in print', async ({ page }) => {
  const preview = await showPreview(page, 'dot-progress')
  const progress = preview.getByRole('progressbar', { name: 'Trip savings' })
  const shape = progress.locator(':scope > svg')

  await expect(progress).toHaveAttribute('data-dots', /./)
  await expect(shape).toHaveCSS('opacity', '0')

  await page.emulateMedia({ forcedColors: 'active' })
  await expect(shape).toHaveCSS('opacity', '1')
  await preview.getByRole('button', { name: 'Reach the goal' }).click()
  await expect(progress).toHaveCSS('--ui-dot-progress-value', '100%')
  await expect(progress).toHaveCSS('--ui-dot-progress-waiting', '100%')

  await page.emulateMedia({ forcedColors: 'none', media: 'print' })
  await expect(shape).toHaveCSS('opacity', '1')
})

test('a dot globe lists its routes, turns with the arrow keys and names the chosen place', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })

  const preview = await showPreview(page, 'dot-globe')
  const globe = preview.getByRole('group', { name: 'Trips so far and next' })
  const pixels = () => canvasPixels(page, '.component-doc-preview .ui-dot-globe')

  await expect(globe).toHaveAttribute('data-dots', 'live')
  await expect(globe.getByRole('listitem')).toHaveCount(5)
  await expect(globe.getByRole('listitem').first()).toHaveText('Colombia to Spain, done')

  const before = await pixels()

  await globe.focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(pixels).not.toBe(before)

  const japan = preview.getByRole('button', { name: 'Japan' })

  await japan.click()
  await expect(japan).toHaveAttribute('aria-pressed', 'true')
  await expect(preview.getByRole('status')).toHaveText('Colombia to Japan, planned')
  await expect(globe.locator('[aria-current="true"]')).toHaveText('Colombia to Japan, planned')
  await expect(globe.locator('.ui-dot-globe__tag')).toHaveText('Japan, planned')

  await japan.press('Enter')
  await expect(japan).toHaveAttribute('aria-pressed', 'false')
  await expect(globe.locator('[aria-current="true"]')).toHaveCount(0)
  await expect(preview.getByRole('status')).toHaveText('Choose a trip to see its route')
  await expect(globe.locator('.ui-dot-globe__tag')).toBeHidden()
})

test('a dot example still responds after following a docs link and going back', async ({ page }) => {
  const preview = await showPreview(page, 'dot-globe')
  await page.locator('main a[href="/docs"]:visible').first().click()
  await expect(page).toHaveURL('/docs')
  await page.goBack()
  await expect(preview.getByRole('button', { name: 'Japan' })).toBeVisible()
  await preview.getByRole('button', { name: 'Japan' }).click()
  await expect(preview.getByRole('status')).toHaveText('Colombia to Japan, planned')
})

test('a dot flow has room for its streams in a centered grid on a phone', async ({ page }) => {
  await page.setViewportSize({ height: 760, width: 375 })

  const preview = await showPreview(page, 'dot-flow')
  const flow = preview.getByRole('group', { name: 'Budget for July' })

  await flow.evaluate(element => {
    const grid = document.createElement('div')

    grid.style.cssText = 'display: grid; justify-items: center; width: 18rem; max-width: 100%;'
    element.before(grid)
    grid.append(element)
  })
  await flow.getByText('Freelance').evaluate(label => {
    label.textContent = 'Reimbursements'
  })
  await flow.getByText('Rent', { exact: true }).evaluate(label => {
    label.textContent = 'Transportation'
  })
  await expect(flow).toHaveAttribute('data-dots', 'live')
  await expect.poll(() => flow.locator('.ui-dot-flow__plot').evaluate(plot => plot.clientWidth)).toBeGreaterThan(40)
  await expect.poll(() => flow.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
})

test('a dot flow follows one amount from the keyboard', async ({ page }) => {
  const preview = await showPreview(page, 'dot-flow')
  const savings = preview.getByRole('list', { name: 'Money out' }).getByRole('button', { name: /Savings/ })

  await savings.focus()
  await page.keyboard.press('Enter')
  await expect(savings).toHaveAttribute('aria-pressed', 'true')

  await page.keyboard.press('Space')
  await expect(savings).toHaveAttribute('aria-pressed', 'false')
})

test('a dot chart answers another question with the same dots', async ({ page }) => {
  const preview = await showPreview(page, 'dot-chart')
  const chart = preview.getByRole('figure', { name: 'Replies to the invitation' })
  const groups = chart.locator('.ui-dot-chart__groups > li')

  await expect(groups).toHaveCount(4)
  await expect(groups.first().locator('.ui-sr-only')).toHaveText('41 Bogotá')
  await expect(groups.first().locator('[aria-hidden="true"]')).toHaveText(['41', 'Bogotá'])
  await expect(chart).toHaveAttribute('data-dots', 'live')

  const inspect = chart.getByRole('slider', { name: 'Replies to the invitation' })
  const tag = chart.locator('.ui-dot-chart__tag')

  await inspect.focus()
  await expect(tag).toHaveText('Guest 1, Bogotá, Yes')
  await inspect.press('ArrowRight')
  await expect(inspect).toHaveAttribute('aria-valuetext', 'Guest 2, Medellín, Yes')
  await expect(tag).toBeVisible()
  await inspect.press('Escape')
  await expect(tag).toBeHidden()

  await preview.getByRole('radio', { name: 'By reply' }).check()
  await expect(groups).toHaveCount(3)
  await expect(groups.first().locator('.ui-sr-only')).toHaveText('58 Yes')
  await expect(preview.getByRole('status')).toHaveText('58 Yes, 19 Maybe, 19 No')
})

test.describe('touch inspection', () => {
  test.use({ hasTouch: true, viewport: { height: 780, width: 320 } })

  test('tapping an icon leaves its preview visible briefly after release', async ({ page }) => {
    await page.goto('/docs/icons')
    const icon = page.locator('[data-icon-name="activity"]').first()
    await icon.evaluate(element => {
      element.scrollIntoView({ block: 'center', behavior: 'instant' })
    })
    await icon.tap()
    const lens = page.locator('[data-icon-lens]').first()
    await expect(lens).toBeVisible()
    await expect(lens).toBeHidden({ timeout: 5000 })
  })

  test('Studio layers work by touch without dragging or sharing hidden artwork', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/dots?preset=cosmic-lumen')
    const studio = page.locator('[data-dot-studio]')
    const dialog = studio.locator('#studio-layers')
    await studio.locator('[data-layers]').tap()
    await dialog.getByRole('button', { name: 'Move Spiral galaxy down' }).tap()
    const names = dialog.locator('[data-layer-select] strong')
    await expect(names).toHaveText(['Distant stars', 'Spiral galaxy'])
    await dialog.locator('[data-layer-select]').last().tap()
    await dialog.getByRole('button', { name: 'Hide', exact: true }).tap()
    await dialog.getByRole('button', { name: 'Duplicate' }).tap()
    await expect(dialog.locator('[data-layer-add]')).toBeDisabled()
    await expect(dialog.locator('[data-layer-apply]')).toBeDisabled()
    await expect(studio.locator('#studio-link')).not.toContainText('Spiral')
    await expect(studio.locator('#studio-code code')).not.toContainText('galaxy')
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    expect(
      await dialog
        .locator('button:visible, input:visible')
        .evaluateAll(items =>
          items.every(el => el.getBoundingClientRect().width >= 44 && el.getBoundingClientRect().height >= 44)
        )
    ).toBe(true)
    await dialog.locator('[data-layer-toggle]').tap()
    await dialog.locator('[data-layer-apply]').tap()
    await expect(studio.locator('[data-layer-name]')).toHaveText('Spiral galaxy copy')
    await expect(studio.locator('#studio-code code')).toContainText('galaxy')
  })

  test('studio touch targets fit a small screen and paused lettering stays still on tap', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/dots')
    const studio = page.locator('[data-dot-studio]')
    await studio.getByRole('button', { name: 'Add scene' }).tap()
    await expect(studio.getByRole('radio', { name: 'Zoom' })).toBeVisible()
    const controls = studio.locator('.studio-panel :is(button,input):visible, .studio-code :is(button,input):visible')
    expect(
      await controls.evaluateAll(items =>
        items
          .filter(item => {
            const { width, height } = item.getBoundingClientRect()
            return width < 44 || height < 44
          })
          .map(item => item.outerHTML)
      )
    ).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await studio.getByRole('radio', { name: 'Text', exact: true }).tap()
    const word = '[data-art="text"] [data-slot="dot-text"]'
    await expect(studio.locator(word)).toHaveAttribute('data-dots', 'live')
    const before = await canvasPixels(page, word)
    await studio.locator(word).tap()
    await page.evaluate(
      () =>
        new Promise<void>(resolve =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              resolve()
            })
          )
        )
    )
    expect(await canvasPixels(page, word)).toBe(before)
  })

  test('the playground fits a phone and gives every setting a full tap target', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/docs/motion-playground#dots')

    const lab = page.locator('#dots.dot-lab')
    const ripple = lab.getByRole('button', { name: 'Send a ripple' })
    const controls = lab.locator('input[type="radio"], #dot-speed, label.dot-lab__row, button:visible')
    await expect(ripple).toBeVisible()
    expect(await lab.evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(320)
    for (const control of await controls.all()) {
      const bounds = await control.boundingBox()
      expect(bounds?.width).toBeGreaterThanOrEqual(44)
      expect(bounds?.height).toBeGreaterThanOrEqual(44)
    }

    await ripple.press('Space')
    await expect(ripple).toBeFocused()
    await lab.locator('label.dot-lab__row').tap({ position: { x: 20, y: 6 } })
    await expect(lab.getByRole('switch')).not.toBeChecked()
    await expect(ripple).toBeHidden()
    await lab.getByRole('radio', { name: 'Elements' }).tap()
    await expect(lab.locator('code')).toContainText('interactive="false"')
  })

  test('a tap pins the nearest guest and a second tap dismisses it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })

    const preview = await showPreview(page, 'dot-chart')
    await expect(preview.getByRole('figure')).toHaveAttribute('data-dots', 'live')
    const plot = preview.locator('.ui-dot-chart__plot')
    const tag = plot.locator('.ui-dot-chart__tag')
    const position = await plot.evaluate(element => {
      const group = element.querySelector('[data-group]')?.getBoundingClientRect()
      const bounds = element.getBoundingClientRect()

      if (!group) throw new Error('Expected a group label below the dots.')

      return { x: group.left + group.width / 2 - bounds.left, y: group.top - bounds.top - 60 }
    })

    await plot.tap({ position })
    await expect(tag).toBeVisible()
    await expect(tag).toContainText('Bogotá')
    await plot.tap({ position })
    await expect(tag).toBeHidden()
  })
})

test('a dot wave plays, pauses and moves from the keyboard', async ({ page }) => {
  const preview = await showPreview(page, 'dot-wave')
  const player = preview.getByRole('group', { name: 'Arrival chime' })
  const position = player.getByRole('slider', { name: 'Position' })

  await expect(player).toHaveAttribute('data-dots', 'live')
  await player.locator('audio').evaluate(audio => {
    if (audio instanceof HTMLAudioElement) audio.muted = true
  })

  await player.getByRole('button', { name: 'Play' }).click()
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()
  await player.getByRole('button', { name: 'Pause' }).click()
  await expect(player.getByRole('button', { name: 'Play' })).toBeVisible()

  await position.focus()
  await page.keyboard.press('Home')
  await expect(position).toHaveAttribute('aria-valuetext', '0:00 of 0:09')
  await page.keyboard.press('ArrowRight')
  await expect(position).toHaveAttribute('aria-valuetext', '0:01 of 0:09')
  await expect(player.locator('.ui-dot-wave__time')).toHaveText('0:01 of 0:09')
})

test('planned routes move on an assembled map and finished routes rest', async ({ page }) => {
  await page.goto('/docs/components/world-map')

  const map = page.locator('.component-doc-variant-preview .ui-world-map').filter({
    has: page.locator('.ui-world-map__route')
  })
  const planned = map.locator('.ui-world-map__route[data-status="planned"]')
  const done = map.locator('.ui-world-map__route[data-status="done"]').first()

  await map.scrollIntoViewIfNeeded()
  await expect(map).toHaveAttribute('data-dots', 'settled')
  await expect(done).not.toHaveAttribute('data-dots', '')
  await expect(planned).toHaveAttribute('data-dots', '')

  // The canvas draws the moving dots only while motion is allowed.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(planned).not.toHaveAttribute('data-dots', '')
  await expect(planned).toHaveCSS('opacity', '1')
})

test('dots give way to text and content in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })

  const shapes = await showPreview(page, 'dot-shape')

  await expect(shapes.locator('.ui-dot-shape canvas').first()).toBeHidden()
  await expect(shapes.getByText('100', { exact: true }).first()).toBeVisible()

  const field = await showPreview(page, 'dot-field')

  await expect(field.locator('.ui-dot-field canvas')).toBeHidden()
  await expect(field.getByRole('button', { name: 'Start a trip' })).toBeVisible()

  const covered = await showPreview(page, 'dot-veil')

  await expect(covered.locator('.ui-dot-veil canvas')).toBeHidden()
  await expect(covered.locator('[data-slot="dot-veil-frame"]')).toHaveCSS('outline-style', 'dashed')
  await covered.getByRole('button', { name: 'Show the ending' }).click()
  await expect(covered.locator('[data-slot="dot-veil-content"]')).toBeVisible()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('dot shapes keep their text and dot fields keep their content', async ({ page }) => {
    await page.goto('/docs/components/dot-shape')
    await expect(page.locator('.component-doc-preview .ui-dot-shape').first()).toContainText('100')

    await page.goto('/docs/components/dot-field')
    await expect(page.locator('.component-doc-preview').getByRole('heading').first()).toBeVisible()
  })

  test('dot drawings keep their picture, amounts, counts and player', async ({ page }) => {
    const preview = page.locator('.component-doc-preview').first()

    await page.goto('/docs/components/dot-image')
    await expect(preview.getByRole('img', { name: 'A mountain lake at dusk' })).toBeVisible()

    await page.goto('/docs/components/dot-globe')
    await expect(preview.getByText('Colombia to Spain, done')).toBeVisible()

    await page.goto('/docs/components/dot-flow')
    await expect(preview.getByText('€1,400')).toBeVisible()

    await page.goto('/docs/components/dot-chart')
    await expect(preview.locator('.ui-dot-chart__groups')).toContainText('Bogotá')

    await page.goto('/docs/components/dot-wave')
    await expect(preview.locator('audio')).toBeVisible()
    await expect(preview.locator('.ui-dot-wave__play')).toBeHidden()
  })

  test('a dot veil shows its content and no button', async ({ page }) => {
    await page.goto('/docs/components/dot-veil')

    const veil = page.locator('.component-doc-preview .ui-dot-veil')

    await expect(veil.locator('[data-slot="dot-veil-content"]')).toBeVisible()
    await expect(veil.getByRole('button')).toHaveCount(0)
  })
})

test('Dot Studio keeps the selected scene printable and steps manually when motion is paused', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/dots')
  const studio = page.locator('[data-dot-studio]')
  await studio.getByRole('button', { name: 'Add scene' }).click()
  await studio.getByRole('radio', { name: 'Text', exact: true }).press('Space')
  await studio.getByLabel('Short text').fill('Luz & Sol')
  await studio.getByRole('radio', { name: 'Zoom' }).press('Space')
  const share = await studio.locator('#studio-link').innerText()
  await page.goto(share)
  await page.reload()
  await studio.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(studio.getByLabel('Short text')).toHaveValue('Luz & Sol')
  await expect(studio.getByRole('radio', { name: 'Zoom' })).toBeChecked()
  await expect(studio.locator('[data-stop-preview]')).toBeHidden()
  await page.emulateMedia({ media: 'print' })
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  const picture = studio.locator('[data-print-scene] svg')
  await expect(picture).toBeVisible()
  await expect(picture.locator('text')).toHaveText('Luz & Sol')
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await expect(picture).toHaveCount(0)
})

test('the temporary drawing opens from the logo, clears and returns focus', async ({ page }) => {
  await page.goto('/')
  const logo = page.locator('.docs-header-brand')
  await logo.press('Space')
  const sketch = page.getByRole('dialog', { name: 'Draw with dots' })
  const drawing = sketch.getByRole('application')
  await expect(drawing).toBeFocused()
  await expect(drawing.locator('canvas')).toBeAttached()
  await drawing.press('Shift+ArrowRight')
  await expect(drawing).toHaveAttribute('data-value', /.+/)
  await sketch.getByRole('button', { name: 'Clear' }).click()
  await expect(drawing).toHaveAttribute('data-value', '')
  await drawing.press('Space')
  await drawing.press('Escape')
  await expect(logo).toBeFocused()
  await logo.press('Space')
  await expect(drawing).toHaveAttribute('data-value', '')
  await sketch.getByRole('button', { name: 'Done' }).click()
  await expect(sketch).toBeHidden()
})

test('the font sampler follows typed text and keyboard selection with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/docs/fonts')
  const sample = page.locator('[data-font-word]')
  await page.locator('#font-sample-word').fill('Sample')
  await expect(sample).toHaveText('Sample')
  await page.locator('#font-sample-family-trigger').click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(sample).toHaveCSS('font-family', /JetBrains Mono/)
  await expect(sample).toHaveAttribute('data-dots', 'live')
})

test('icon previews use the focused icon and can be dismissed', async ({ page }) => {
  await page.goto('/docs/icons')
  const icon = page.locator('[data-icon-name]').first()
  await expect(page.locator('[data-icon-catalog]').first()).toHaveAttribute('data-icon-catalog-ready', 'true')
  await icon.scrollIntoViewIfNeeded()
  // Scrolling dismisses previews. Let the scroll event finish before starting keyboard navigation.
  await page.evaluate(
    () =>
      new Promise<number>(resolve => {
        requestAnimationFrame(resolve)
      })
  )
  await icon.focus()
  const lens = page.locator('[data-icon-lens]').first()
  await expect(lens).toBeVisible()
  await expect(lens.locator('svg')).toHaveAttribute(
    'viewBox',
    (await icon.locator('svg').getAttribute('viewBox')) ?? ''
  )
  await icon.press('Escape')
  await expect(lens).toBeHidden()
})

test('Studio lets keyboard users remix a preset, reorder scenes and undo a keyframe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/dots')
  const studio = page.locator('[data-dot-studio]')
  await studio.getByRole('button', { name: 'Presets', exact: true }).press('Enter')
  await studio.getByRole('button', { name: 'Lumen in motion' }).press('Enter')
  const scenes = studio.locator('[data-scene]:visible')
  await expect(scenes).toHaveCount(6)
  await scenes.first().press('Alt+ArrowRight')
  await expect(scenes.nth(1)).toBeFocused()
  await expect(scenes.first()).toContainText(/heart/iu)
  await studio.locator('[data-toggle-keys]').press('Enter')
  await studio.locator('[data-key-add]').press('Enter')
  const keys = studio.locator('[data-keys] button')
  await expect(keys).toHaveCount(1)
  await studio.getByRole('button', { name: 'Undo', exact: true }).press('Enter')
  await expect(keys).toHaveCount(0)
  await studio.getByRole('button', { name: 'Redo', exact: true }).press('Enter')
  await expect(keys).toHaveCount(1)
  await expect(studio.locator('#studio-code code')).toContainText('DotSequence')
})

test('Studio edits a background by keyboard without changing the foreground', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/dots')
  const studio = page.locator('[data-dot-studio]')
  const dialog = studio.locator('#studio-layers')
  await studio.locator('[data-gallery]').press('Enter')
  await studio.getByRole('button', { name: 'Cosmic Lumen' }).press('Enter')
  await studio.locator('[data-layers]').press('Enter')
  await expect(dialog.locator('[data-layer-foreground]')).toBeFocused()
  await dialog.locator('[data-layer-select]').first().press('Enter')
  const name = dialog.getByLabel('Layer name')
  await name.fill('Nebula')
  await name.press('Enter')
  const handle = dialog.getByRole('button', { name: 'Reorder Nebula' })
  await handle.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  await expect(handle).toBeFocused()
  const rows = dialog.locator('[data-layer-select]')
  const names = rows.locator('strong')
  await expect(names).toHaveText(['Distant stars', 'Nebula'])
  await page.keyboard.press('Control+z')
  await expect(names).toHaveText(['Nebula', 'Distant stars'])
  await expect(rows.first()).toHaveAttribute('aria-pressed', 'true')
  await expect(rows.first()).toBeFocused()
  await page.keyboard.press('Control+Shift+z')
  await expect(names).toHaveText(['Distant stars', 'Nebula'])
  await expect(rows.last()).toHaveAttribute('aria-pressed', 'true')
  await expect(rows.last()).toBeFocused()
  await expect(name).toHaveValue('Nebula')
  await dialog.locator('[data-layer-lock]').press('Enter')
  await expect(name).toBeDisabled()
  await expect(dialog.locator('[data-layer-remove]')).toBeDisabled()
  await expect(dialog.locator('[data-layer-apply]')).toBeDisabled()
  await dialog.locator('[data-layer-lock]').press('Enter')
  await dialog.locator('[data-layer-apply]').press('Enter')
  await expect(studio.locator('[data-layers]')).toBeFocused()
  await expect(studio.locator('[data-layer-name]')).toHaveText('Nebula')
  await studio.getByRole('radio', { name: 'Text', exact: true }).press('Space')
  await studio.getByLabel('Short text').fill('Cloud')
  await studio.locator('[data-return-foreground]').press('Enter')
  await expect(studio.getByLabel('Short text')).toHaveValue('Lumen')
  const link = new URL(await studio.locator('#studio-link').innerText())
  expect(link.search).toBe('')
  await page.goto(link.href)
  await studio.locator('[data-layers]').press('Enter')
  await expect(dialog.locator('[data-layer-select]').last()).toContainText('Cloud')
  await dialog.locator('[data-layer-select]').last().press('Enter')
  await dialog.locator('[data-layer-remove]').press('Enter')
  await page.keyboard.press('Escape')
  await studio.locator('[data-undo]').press('Enter')
  await expect(studio.locator('[data-layer-count]')).toHaveText('3')
  await studio.locator('[data-redo]').press('Enter')
  await expect(studio.locator('[data-layer-count]')).toHaveText('2')
})
