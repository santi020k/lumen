import { expect, test } from '@playwright/test'

for (const preset of ['default', 'glass']) {
  for (const scheme of ['light', 'dark']) {
    test(`small card descriptions keep readable contrast in ${preset} ${scheme}`, async ({ page }) => {
      await page.goto('/internal/content-flow')
      await expect(page.locator('#elements-card')).toHaveClass(/ui-card/u)
      const preview = page.locator('#adapter-cards')

      await preview.evaluate(
        (element, appearance) => {
          element.setAttribute('data-lumen-preset', appearance.preset)
          element.setAttribute('data-lumen-scheme', appearance.scheme)
        },
        { preset, scheme }
      )

      const descriptions = preview.locator('.ui-card:not(.ui-card--glass) .ui-card__description')

      expect(await descriptions.count()).toBeGreaterThan(0)

      const ratios = await descriptions.evaluateAll(elements => {
        const luminance = (color: string): number => {
          const channels = color
            .match(/[\d.]+/gu)
            ?.slice(0, 3)
            .map(value => {
              const channel = Number(value) / 255

              return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
            })

          if (channels?.length !== 3) throw new Error(`Unexpected computed color: ${color}`)

          const [red = 0, green = 0, blue = 0] = channels

          return 0.2126 * red + 0.7152 * green + 0.0722 * blue
        }

        return elements.map(element => {
          const card = element.closest('.ui-card')

          if (!card) throw new Error('Description is missing its Card owner.')

          const foreground = luminance(getComputedStyle(element).color)
          const background = luminance(getComputedStyle(card).backgroundColor)

          return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
        })
      })

      for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5)
    })
  }
}

test('appearance presets keep preview, dimensions and exports in sync', async ({ page }) => {
  await page.goto('/docs/theme-playground')
  const builder = page.locator('[data-theme-playground]')
  const preview = page.locator('#theme-playground-preview')
  const output = builder.locator('[data-ui-theme-output]')
  await expect(builder).toHaveAttribute('data-ui-theme-builder-bound', 'true')
  const originalPageBrand = await page
    .locator('html')
    .evaluate(element => getComputedStyle(element).getPropertyValue('--brand'))
  const glass = builder.locator('[data-ui-theme-preset="glass"]')
  await glass.focus()
  await page.keyboard.press('Enter')
  await expect(glass).toHaveAttribute('aria-pressed', 'true')
  await expect(output).toHaveValue(/--brand: 250 72% 52%;/)
  await expect(output).toHaveValue(/--glass-blur: 22px;/)
  await builder.locator('[data-ui-theme-radius-scale]').fill('2')
  await builder.locator('[data-ui-theme-spacing-scale]').fill('1.5')
  await builder.locator('[data-ui-theme-border-width]').fill('0')
  // Glass scales the 10px (0.625rem) v6 default radius by 1.4; doubling it exports 1.75rem.
  await expect(output).toHaveValue(/--ui-space-lg: 1.5rem;/)
  await expect(output).toHaveValue(/--ui-border-width: 0px;/)
  const exportedRadius = Number(/--ui-radius: ([\d.]+)rem;/u.exec(await output.inputValue())?.[1])
  expect(exportedRadius).toBeCloseTo(1.75, 4)
  const previewRadius = await preview.evaluate(element =>
    Number.parseFloat(getComputedStyle(element).getPropertyValue('--ui-radius'))
  )
  expect(previewRadius).toBeCloseTo(1.75, 4)
  await builder.locator('[data-ui-theme-scheme="dark"]').click()
  await expect(output).toHaveValue(/--canvas: 240 12% 7%;/)
  // Toggles in the preview follow its dark tokens, not the light page around it.
  const darkInk = await preview.evaluate(element => {
    const probe = document.createElement('span')
    element.append(probe)
    const read = (token: string) => {
      probe.style.color = `hsl(var(--${token}))`

      return getComputedStyle(probe).color
    }
    const colors = { soft: read('ink-soft'), strong: read('ink') }
    probe.remove()

    return colors
  })
  await expect(preview.locator('.ui-toggle[aria-pressed="false"]').first()).toHaveCSS('color', darkInk.soft)
  await expect(preview.locator('.ui-toggle[aria-pressed="true"]').first()).toHaveCSS('color', darkInk.strong)
  await builder.locator('[data-ui-theme-preset="custom"]').click()
  await expect(output).toHaveValue(/--brand: 264 /)
  expect(await page.locator('html').evaluate(element => getComputedStyle(element).getPropertyValue('--brand'))).toBe(
    originalPageBrand
  )
})

test('scoped CSS presets reset palettes and remain opaque without explicit glass', async ({ page }) => {
  await page.goto('/docs/theme-playground')
  await page.evaluate(() => {
    const parent = document.createElement('section')
    parent.id = 'scoped-preset-test'
    parent.dataset.lumenPreset = 'paper'
    parent.dataset.lumenScheme = 'dark'
    const child = document.createElement('section')
    child.dataset.lumenPreset = 'default'
    child.dataset.lumenScheme = 'light'
    parent.append(child)
    document.body.append(parent)
  })
  const parent = page.locator('#scoped-preset-test')
  await expect(parent).toHaveCSS('--brand', '8 58% 74%')
  const child = parent.locator('[data-lumen-preset="default"]')
  await expect(child).toHaveCSS('--brand', '250 72% 52%')
  expect(await child.evaluate(element => getComputedStyle(element).getPropertyValue('--ui-shadow-md'))).not.toBe('none')
})

test('Glass preview stays within a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/docs/theme-playground')
  await page.locator('[data-ui-theme-preset="glass"]').click()
  const dimensions = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth }))
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.width + 1)
  await expect(page.locator('#studio-reference-title')).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) {
  test(`website theme keeps editorial actions readable at a narrow width in ${scheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ contrast: 'no-preference', reducedMotion: 'reduce' })
    await page.addInitScript(mode => {
      localStorage.setItem('lumen-theme', `santi020k-${mode}`)
    }, scheme)
    await page.goto('/docs/web#website-theme-title')

    const card = page.getByRole('article', { name: 'One component library, three web frameworks.' })
    const primary = card.getByRole('link', { name: 'Read the case study' })
    const secondary = card.getByRole('link', { name: 'Explore components' })

    await expect(card).toHaveCSS('border-bottom-right-radius', '8px')
    const standardLine = await card.evaluate(element => getComputedStyle(element).getPropertyValue('--line').trim())
    await page.emulateMedia({ contrast: 'more' })
    await expect(card).not.toHaveCSS('--line', standardLine)
    const highContrastLine = await card.evaluate(element =>
      getComputedStyle(element).getPropertyValue('--ink-soft').trim()
    )
    await expect(card).toHaveCSS('--line', highContrastLine)
    await expect(primary).toHaveCSS('border-radius', '12px')
    await expect(primary).toHaveCSS('min-height', '44px')
    await primary.focus()
    await page.keyboard.press('Tab')
    await expect(secondary).toBeFocused()
    await expect(secondary).toHaveCSS('outline-style', 'solid')
    expect(await card.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  })
}

test('the default Badge label stays readable when the brand fill changes theme', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/docs/components/badge')
  const badge = page
    .locator('.ui-badge--default')
    .filter({ hasText: /^Pro plan$/u })
    .first()
  await expect(badge).toBeVisible()
  await badge.scrollIntoViewIfNeeded()
  await page.addScriptTag({ path: 'packages/elements/node_modules/axe-core/axe.min.js' })

  for (const preset of ['glass', 'paper', 'luminous', 'voltage', 'studio', 'aura', 'dots', 'signal', 'classic']) {
    for (const scheme of ['light', 'dark']) {
      await badge.evaluate(
        (element, appearance) => {
          element.id = 'badge-contrast-probe'
          element.setAttribute('data-lumen-preset', appearance.preset)
          element.setAttribute('data-lumen-scheme', appearance.scheme)
        },
        { preset, scheme }
      )
      await expect(badge).toHaveCSS('color-scheme', scheme)
      await badge.evaluate(async element => {
        await Promise.all(element.getAnimations().map(animation => animation.finished))
      })
      const violations: unknown = await page.evaluate(
        'axe.run("#badge-contrast-probe", { runOnly: ["color-contrast"] }).then(result => result.violations)'
      )
      expect(violations, `${preset} ${scheme}`).toEqual([])
    }
  }
})
