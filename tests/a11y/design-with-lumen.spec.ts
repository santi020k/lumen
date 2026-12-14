import { expect, test } from '@playwright/test'

const photos = ['/demo-media/coast-morning.webp', '/demo-media/highland-path.webp', '/demo-media/lake-dusk.webp']

for (const theme of ['lumen-light', 'lumen-dark']) {
  for (const width of [390, 1440]) {
    test(`the layout guide keeps the same photos in keyboard order at ${width}px in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.addInitScript(value => {
        localStorage.setItem('lumen-theme', value)
      }, theme)
      await page.goto('/guides/design-with-lumen')
      const collection = page.getByRole('region', { name: 'From the coast to the lake' })
      const tabs = collection.getByRole('tablist', { name: 'Photo layout' })
      const first = tabs.getByRole('tab', { name: 'Story' })
      await expect(first).toHaveAttribute('aria-selected', 'true')
      await first.focus()

      for (const name of ['Story', 'Compare', 'Time log']) {
        if (name !== 'Story') await page.keyboard.press('ArrowRight')
        await expect(tabs.getByRole('tab', { name, selected: true })).toBeFocused()
        await expect(collection.getByRole('tabpanel')).toHaveCount(1)
        const panel = collection.getByRole('tabpanel', { name })
        const links = panel.getByRole('link')
        await expect(links).toHaveText(['The tide line', 'Over the pass', 'Still water'])
        expect(await links.evaluateAll(items => items.map(item => item.getAttribute('href')))).toEqual(photos)
        await expect(panel.locator('time')).toHaveText(['06:12', '12:40', '18:26'])
        const images = panel.getByRole('img')
        await expect(images).toHaveCount(3)
        const sizes = await images.evaluateAll(items => items.map(item => item.getBoundingClientRect().width))
        const smallest = Math.min(...sizes)
        const largest = Math.max(...sizes)
        expect(smallest).toBeGreaterThan(0)
        if (name === 'Story') expect(sizes[0]).toBeGreaterThan(smallest * 2)
        if (name === 'Compare') expect(largest - smallest).toBeLessThan(1)
        if (name === 'Time log') expect(largest).toBeLessThanOrEqual(128)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      }

      await page.getByText('Copy the Astro example', { exact: true }).click()
      await expect(page.getByText('PhotoLayouts.astro', { exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Copy design prompt' })).toBeVisible()
    })
  }
}

test('Hero honors its documented sizing hooks and keeps long actions inside a narrow column', async ({ page }) => {
  await page.goto('/docs/components/hero')
  const customization = page.locator('section:has(> #customize-title)')
  await expect(customization).toContainText('hero-aside')
  await expect(customization).toContainText('--ui-hero-title-measure')
  const hero = page.locator('#docs-hero-example')
  await hero.evaluate(element => {
    element.dataset.lumenPreset = 'paper'
    element.style.width = '16rem'
    element.style.setProperty('--ui-hero-title-size', '32px')
    element.style.setProperty('--ui-hero-title-measure', '180px')
    element.style.setProperty('--ui-hero-padding-block', '12px')
    element.style.setProperty('--ui-hero-gap', '16px')
  })
  const heading = hero.getByRole('heading', { name: 'Build interfaces that ship' })
  await expect(heading).toHaveCSS('font-family', /Georgia/u)
  await expect(heading).toHaveCSS('font-size', '32px')
  await expect(heading).toHaveCSS('max-width', '180px')
  await expect(hero).toHaveCSS('padding-top', '12px')
  await expect(hero).toHaveCSS('row-gap', '16px')
  const actions = hero.locator('[data-slot="hero-actions"]')
  await actions
    .getByRole('link')
    .first()
    .evaluate(link => {
      link.textContent = 'ReviewTheCompleteCollection'.repeat(4)
    })
  expect(await actions.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  // Web Components wrap the anchor in a display: contents host, which must not stop the label wrapping.
  await actions
    .getByRole('link')
    .first()
    .evaluate(link => {
      const host = document.createElement('lumen-button-link')
      link.replaceWith(host)
      host.append(link)
    })
  await expect(actions.locator('lumen-button-link > a')).toHaveCSS('white-space', 'normal')
  expect(await actions.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  await hero.evaluate(element => {
    element.dataset.lumenPreset = 'studio'
  })
  await expect(heading).toHaveCSS('font-weight', '600')
  await expect(heading).not.toHaveCSS('font-family', /Georgia/u)
})
