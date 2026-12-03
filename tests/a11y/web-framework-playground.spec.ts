import { expect, test as it, type Locator, test } from '@playwright/test'

interface FrameworkScenario {
  id: 'astro' | 'elements' | 'react'
  label: 'Astro' | 'Elements' | 'React'
  progressName: string
}

const frameworks: FrameworkScenario[] = [
  { id: 'astro', label: 'Astro', progressName: 'Astro web readiness' },
  { id: 'react', label: 'React', progressName: 'React web readiness' },
  { id: 'elements', label: 'Elements', progressName: 'Elements web readiness' }
]

const exerciseFramework = async (root: Locator, scenario: FrameworkScenario) => {
  const selector = root.getByRole('button', { exact: true, name: scenario.label })

  await selector.click()

  const panel = root.locator(`[data-framework-panel="${scenario.id}"]`)
  const progress = panel.getByRole('progressbar', { name: scenario.progressName })
  const initialProgress = Number(await progress.getAttribute('aria-valuenow'))
  const advance = panel.getByRole('button', { exact: true, name: 'Advance' })
  const readiness = panel.locator('.ui-alert')

  await expect(panel).toBeVisible()
  await expect(selector).toHaveAttribute('aria-pressed', 'true')
  await expect(selector).toHaveAttribute('data-variant', 'default')
  await expect(selector).toHaveClass(/ui-button--default/)
  await expect(selector).not.toHaveClass(/ui-button--ghost/)

  const unselectedSelectors = root.locator('[data-framework-select][aria-pressed="false"]')

  await expect(unselectedSelectors).toHaveCount(2)
  await expect
    .poll(async () =>
      unselectedSelectors.evaluateAll(nodes => nodes.every(node => node.getAttribute('data-variant') === 'ghost'))
    )
    .toBe(true)
  await advance.click()
  await expect.poll(async () => Number(await progress.getAttribute('aria-valuenow'))).toBeGreaterThan(initialProgress)

  for (let attempt = 0; attempt < 4; attempt += 1) {
    if ((await readiness.textContent())?.includes('Ready for review.')) break

    await advance.click()
  }

  await expect(readiness).toContainText('Ready for review.')
  await expect(readiness).toHaveClass(/ui-alert--success/)

  const behavior = panel.getByRole('tab', { name: 'Behavior' })
  const delivery = panel.getByRole('tab', { name: 'Delivery' })

  if (scenario.id === 'astro') {
    await expect(panel.locator('[data-ui-tabs]')).toHaveAttribute('data-ui-bound', 'true')
  }

  await behavior.focus()
  await behavior.press('ArrowRight')

  await expect(delivery).toBeFocused()
  await expect(delivery).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByRole('tabpanel', { name: 'Delivery' })).toBeVisible()
}

for (const width of [390, 1440]) {
  for (const scheme of ['light', 'dark'] as const) {
    test.describe(`web playground at ${width}px in ${scheme}`, () => {
      it.use({
        colorScheme: scheme,
        hasTouch: width === 390,
        isMobile: width === 390,
        reducedMotion: 'reduce',
        viewport: { height: 900, width }
      })

      it('switches and exercises each real framework adapter', async ({ page }, testInfo) => {
        const errors: string[] = []
        page.on('pageerror', error => errors.push(error.message))
        await page.addInitScript(mode => {
          localStorage.setItem('lumen-theme', `lumen-${mode}`)
        }, scheme)
        await page.goto('/docs/web/playground')

        const playground = page.locator('.web-framework-playground')

        await expect(playground).toBeVisible()
        await expect(playground).toHaveAttribute('data-ready', 'true')

        for (const framework of frameworks) {
          await exerciseFramework(playground, framework)
          const dimensions = await page.evaluate(() => ({
            viewport: innerWidth,
            content: document.documentElement.scrollWidth
          }))
          expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport)
          await playground.screenshot({ path: testInfo.outputPath(`${framework.id}-${width}-${scheme}.png`) })
        }

        expect(errors).toEqual([])
      })
    })
  }
}

test('web playground loads optional framework runtimes only when selected', async ({ page }) => {
  await page.route('**/web-framework-playground.*.js', async route => {
    await new Promise(resolve => setTimeout(resolve, 250))
    await route.continue()
  })

  await page.goto('/docs/web/playground')

  const playground = page.locator('.web-framework-playground')
  const reactPanel = playground.locator('[data-framework-panel="react"]')
  const status = playground.locator('[data-framework-status]')
  const viewport = playground.locator('.web-framework-playground__viewport')

  await expect(playground).toHaveAttribute('data-ready', 'true')
  await expect(status).toHaveText('Rendering with Astro')
  await expect(reactPanel.locator('[data-framework-runtime="react"]')).toHaveCount(0)
  await expect.poll(async () => page.evaluate(() => customElements.get('lumen-alert') !== undefined)).toBe(false)

  await playground.getByRole('button', { exact: true, name: 'React' }).click()
  await expect(status).toHaveText('Loading React preview…')
  await expect(viewport).toHaveAttribute('aria-busy', 'true')
  await expect(reactPanel.locator('[data-framework-runtime="react"]')).toBeVisible()
  await expect(status).toHaveText('Rendering with React')
  await expect(viewport).not.toHaveAttribute('aria-busy', 'true')
  await expect.poll(async () => page.evaluate(() => customElements.get('lumen-alert') !== undefined)).toBe(false)

  await playground.getByRole('button', { exact: true, name: 'Elements' }).click()
  await expect(playground.locator('[data-framework-panel="elements"]')).toBeVisible()
  await expect.poll(async () => page.evaluate(() => customElements.get('lumen-alert') !== undefined)).toBe(true)
  await expect.poll(async () => page.evaluate(() => customElements.get('lumen-dialog') !== undefined)).toBe(false)
})

test('web playground keeps the framework chooser usable on a phone viewport', async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 })
  await page.goto('/docs/web/playground')

  const chooser = page.getByRole('group', { name: 'Preview framework' })

  await expect(chooser).toBeVisible()
  await expect(chooser.getByRole('button')).toHaveCount(3)

  await chooser.getByRole('button', { exact: true, name: 'Elements' }).click()
  await expect(page.locator('[data-framework-panel="elements"]')).toBeVisible()
})

test('web playground previews each framework in a chosen Lumen 6 theme and scheme', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lumen-theme', 'lumen-light')
  })
  await page.goto('/docs/web/playground')

  const playground = page.locator('.web-framework-playground')
  const stage = playground.locator('[data-playground-stage]')
  const scheme = playground.getByRole('group', { name: 'Preview color scheme' })

  await expect(playground).toHaveAttribute('data-ready', 'true')
  await expect(stage).toHaveAttribute('data-lumen-preset', 'default')
  await expect(stage).toHaveAttribute('data-lumen-scheme', 'light')

  const defaultBrand = await stage.evaluate(node => getComputedStyle(node).getPropertyValue('--brand-solid').trim())

  await playground.locator('select[data-playground-appearance]').selectOption('paper', { force: true })
  await expect(stage).toHaveAttribute('data-lumen-preset', 'paper')
  await expect
    .poll(async () => stage.evaluate(node => getComputedStyle(node).getPropertyValue('--brand-solid').trim()))
    .not.toBe(defaultBrand)

  await scheme.getByRole('radio', { name: 'Dark' }).check()
  await expect(stage).toHaveAttribute('data-lumen-scheme', 'dark')
  await expect(stage).toHaveCSS('color-scheme', 'dark')

  // The theme belongs to the stage, so it survives a framework switch.
  await playground.getByRole('button', { exact: true, name: 'React' }).click()
  await expect(playground.locator('[data-framework-panel="react"] [data-framework-runtime="react"]')).toBeVisible()
  await expect(stage).toHaveAttribute('data-lumen-preset', 'paper')
  await expect(stage).toHaveAttribute('data-lumen-scheme', 'dark')
})
