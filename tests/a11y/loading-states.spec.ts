import { expect, test } from '@playwright/test'

for (const viewport of [
  { width: 1280, height: 900 },
  { width: 390, height: 844 }
]) {
  test(`Astro loading examples preserve size, semantics, and motion at ${viewport.width}px`, async ({
    page
  }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.goto('/docs/components/skeleton')
    const preview = page.locator('.component-doc-preview')
    const pulse = preview.locator('.ui-skeleton--pulse')

    await expect(preview).toBeVisible()
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate((element, value) => {
        element.setAttribute('data-theme', value)
      }, theme)
      await expect(preview.locator('.ui-skeleton--circle')).toHaveCSS('width', '40px')
      await expect(preview.locator('.ui-skeleton--circle')).toHaveCSS('height', '40px')
      await expect(pulse).toHaveCSS('height', '8px')
      await expect(pulse).toHaveAttribute('aria-hidden', 'true')
      await expect(preview.getByRole('status', { name: 'Loading article', exact: true })).toHaveCSS('height', '96px')
      await preview.screenshot({ path: testInfo.outputPath(`astro-skeleton-${theme}.png`) })
    }
    expect(
      await pulse.evaluate(element =>
        element
          .getAnimations()
          .some(animation => animation instanceof CSSAnimation && animation.animationName === 'ui-skeleton-pulse')
      )
    ).toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect
      .poll(async () =>
        pulse.evaluate(element => element.getAnimations().filter(animation => animation.playState === 'running').length)
      )
      .toBe(0)
  })
}

test('dotted Skeletons keep their grid separate from motion and revealed content', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/docs/components/skeleton')
  const preview = page.locator('.component-doc-variant-preview')
  const dots = preview.locator('.ui-skeleton--dots')
  const block = dots.first()

  await expect(dots).toHaveCount(4)
  await expect(preview.getByRole('status')).toHaveCount(1)
  await expect(preview.locator('.ui-skeleton--dots[aria-hidden="true"]')).toHaveCount(4)
  await expect(block).toHaveCSS('animation-name', 'ui-shimmer')
  await expect(preview.locator('.ui-skeleton--circle')).toHaveCSS('animation-name', 'ui-skeleton-pulse')
  await expect(preview.locator('.ui-skeleton--static')).toHaveCSS('animation-name', 'none')

  for (const dot of await dots.all()) {
    await expect(dot).toHaveCSS('mask-image', /radial-gradient/u)
    await expect(dot).not.toHaveAttribute('pattern', /./u)
  }

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(block).toHaveCSS('animation-name', 'none')
  await expect(block).toHaveCSS('mask-image', /radial-gradient/u)

  // Simulate the same wrapper changing from loading to loaded without remounting.
  await block.evaluate(element => {
    element.dataset.state = 'loading'
    element.textContent = 'Article'
  })
  await expect(block).toHaveCSS('mask-image', 'none')
  expect(await block.evaluate(element => getComputedStyle(element, '::before').maskImage)).toContain('radial-gradient')

  await block.evaluate(element => {
    element.dataset.state = 'loaded'
  })
  await expect(block).toHaveCSS('mask-image', 'none')
  await expect.poll(() => block.evaluate(element => getComputedStyle(element, '::before').visibility)).toBe('hidden')
})

test('Dots uses the existing grid by default and respects a solid fill and nested themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/docs/components/skeleton')
  const preview = page.locator('.component-doc-preview')
  await preview.evaluate(el => {
    el.setAttribute('data-lumen-preset', 'dots')
  })
  const circle = preview.locator('.ui-skeleton--circle')
  await expect(circle).toHaveCSS('mask-image', /radial-gradient/u)
  await expect(circle).toHaveCSS('animation-name', 'ui-shimmer')
  await expect(preview.locator('.ui-skeleton--pulse')).toHaveCSS('animation-name', 'ui-skeleton-pulse')
  await preview.evaluate(el => {
    el.setAttribute('data-ui-motion', 'reduce')
  })
  await expect(circle).toHaveCSS('animation-name', 'none')
  await expect(preview.locator('.ui-skeleton--pulse')).toHaveCSS('animation-name', 'none')
  await preview.evaluate(el => {
    el.removeAttribute('data-ui-motion')
  })
  await circle.evaluate(el => {
    el.classList.add('ui-skeleton--solid')
  })
  await expect(circle).toHaveCSS('mask-image', 'none')
  await circle.evaluate(el => {
    el.classList.remove('ui-skeleton--solid')
    el.parentElement?.setAttribute('data-lumen-preset', 'default')
  })
  await expect(circle).toHaveCSS('mask-image', 'none')
})
