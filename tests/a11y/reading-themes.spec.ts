import { createRequire } from 'node:module'

import { expect, test } from '@playwright/test'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)
const brands = {
  paper: { light: '354 43% 34%', dark: '8 58% 74%' },
  luminous: { light: '186 94% 26%', dark: '178 76% 56%' },
  voltage: { light: '236 80% 54%', dark: '234 100% 76%' },
  studio: { light: '0 0% 9%', dark: '0 0% 95%' },
  dots: { light: '22 96% 38%', dark: '26 100% 60%' },
  aura: { light: '245 67% 55%', dark: '241 87% 77%' },
  signal: { light: '12 88% 42%', dark: '16 100% 64%' },
  classic: { light: '192 72% 24%', dark: '189 66% 30%' }
}

for (const theme of ['paper', 'luminous', 'voltage', 'studio', 'aura', 'dots', 'signal', 'classic'] as const) {
  for (const scheme of ['light', 'dark'] as const) {
    for (const width of [390, 1440]) {
      test(`${theme} article and form in ${scheme} at ${width}px`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
        await page.goto(`/internal/reading-themes/${theme}`)
        await page.evaluate(value => {
          document.documentElement.dataset.theme = `lumen-${value}`
        }, scheme)

        const root = page.locator('html')
        const heading = page.getByRole('heading', { name: 'The art of finding your way' })
        const input = page.getByLabel('List name')

        await expect(root).toHaveCSS('--brand-solid', brands[theme][scheme])
        await expect(root).toHaveCSS('color-scheme', scheme)
        await expect(heading).toHaveCSS('font-family', theme === 'paper' ? /Georgia/ : /system-ui/)
        await expect(input).toHaveCSS('font-family', /system-ui/)
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        await testInfo.attach('article-and-form', {
          body: await page.screenshot({ fullPage: true }),
          contentType: 'image/png'
        })

        await page.keyboard.press('Tab')
        const link = page.getByRole('link', { name: 'Save this article to a reading list' })
        await expect(link).toBeFocused()
        await expect(link).toHaveCSS('outline-style', 'solid')
        await page.keyboard.press('Enter')
        await expect(page).toHaveURL(/#reading-list$/)
        await page.keyboard.press('Tab')
        await expect(input).toBeFocused()
        await expect(input).toHaveCSS('outline-style', 'solid')
        await input.press('Enter')
        await expect(input).toHaveAccessibleDescription('Enter a list name.')
        await expect(input).toHaveAttribute('aria-invalid', 'true')

        await page.addScriptTag({ path: axePath })
        // Scheme changes transition colors; measure contrast after they settle.
        await page.evaluate(async () => {
          await Promise.all(document.getAnimations().map(animation => animation.finished))
        })
        const violations: unknown = await page.evaluate(
          'axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } }).then(result => result.violations)'
        )
        expect(violations).toEqual([])

        await input.fill('Trail notes')
        await input.press('Enter')
        await expect(page.getByRole('status')).toHaveText('Saved to Trail notes.')
        await expect(input).not.toHaveAttribute('aria-invalid')
      })
    }
  }
}

for (const theme of ['paper', 'luminous', 'voltage', 'studio', 'aura', 'dots', 'signal', 'classic'] as const) {
  test(`${theme} follows the nearest scheme and respects a nested default preset`, async ({ page }) => {
    await page.goto(`/internal/reading-themes/${theme}`)
    await page.evaluate(preset => {
      delete document.documentElement.dataset.lumenPreset
      document.documentElement.dataset.theme = 'lumen-dark'
      document.body.dataset.lumenScheme = 'light'
      const article = document.querySelector('article')
      if (!article) throw new Error('Missing article')
      article.dataset.lumenPreset = preset
    }, theme)
    const article = page.getByRole('article')
    await expect(article).toHaveCSS('--brand-solid', brands[theme].light)
    await article.evaluate(el => {
      el.dataset.lumenScheme = 'dark'
    })
    await expect(article).toHaveCSS('--brand-solid', brands[theme].dark)
    if (theme === 'paper') {
      await page.locator('.ui-prose').evaluate(el => {
        el.setAttribute('data-lumen-preset', 'default')
      })
      await expect(page.getByRole('heading', { level: 1 })).not.toHaveCSS('font-family', /Georgia/)
    }
  })
}

for (const theme of ['luminous', 'voltage', 'studio', 'aura', 'dots', 'signal'] as const) {
  test(`a preset nested inside ${theme} starts again from the foundation appearance`, async ({ page }) => {
    await page.goto(`/internal/reading-themes/${theme}`)
    await page.evaluate(preset => {
      document.documentElement.dataset.theme = 'lumen-light'
      document.documentElement.dataset.lumenPreset = preset
      const article = document.querySelector('article')
      if (!article) throw new Error('Missing article')
      // An id no stylesheet defines isolates the reset from another preset's own tokens.
      article.dataset.lumenPreset = 'nested-probe'
    }, theme)
    const article = page.getByRole('article')
    await expect(article).toHaveCSS('--ui-font', '"Lumen Inter", "Inter", ui-sans-serif, system-ui, sans-serif')
    await expect(article).toHaveCSS('--ui-border-width', '1px')
    await expect(article).toHaveCSS('--ui-brand-fill', '')
    const nestedShadow = await article.evaluate(element => getComputedStyle(element).getPropertyValue('--ui-shadow-sm'))
    await page.evaluate(() => {
      delete document.documentElement.dataset.lumenPreset
    })
    await expect(article).toHaveCSS('--ui-shadow-sm', nestedShadow)
    await expect(article).toHaveCSS('--ui-density-control-height', '')
  })
}

for (const theme of ['luminous', 'voltage', 'studio', 'aura', 'dots', 'signal'] as const) {
  test(`${theme} gives phones readable fields, 44px targets and wider card content`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/internal/reading-themes/${theme}`)
    // 16px field text prevents iOS Safari from zooming the page when a field gains focus.
    await expect(page.getByRole('textbox')).toHaveCSS('font-size', '16px')
    const button = await page.getByRole('button', { name: 'Save article' }).boundingBox()
    expect(button?.height).toBeGreaterThanOrEqual(44)
    // Studio cards keep their 12px compact padding at every width.
    await expect(page.getByRole('article')).toHaveCSS('padding-left', theme === 'studio' ? '12px' : '16px')

    await page.setViewportSize({ width: 1280, height: 900 })
    // Voltage is compact on fine pointers, so its desktop cards already use the phone inset.
    const desktopPadding = {
      luminous: '24px',
      voltage: '16px',
      studio: '12px',
      aura: '24px',
      dots: '24px',
      signal: '24px'
    }[theme]
    await expect(page.getByRole('article')).toHaveCSS('padding-left', desktopPadding)
  })
}

test('studio uses 32px controls, 13px control text and flat cards on fine pointers', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/internal/reading-themes/studio')
  const button = page.getByRole('button', { name: 'Save article' })
  const input = page.getByRole('textbox', { name: 'List name' })

  await expect(button).toHaveCSS('min-height', '32px')
  await expect(button).toHaveCSS('font-size', '13px')
  await expect(input).toHaveCSS('min-height', '32px')
  await expect(input).toHaveCSS('font-size', '13px')
  await expect(input).toHaveCSS('border-top-left-radius', '4px')
  // Full-strength hairlines define the card edge instead of a shadow.
  await expect(page.getByRole('article')).toHaveCSS('box-shadow', 'none')
  await expect(page.locator('html')).toHaveCSS('--ui-shadow-lg', /^0 0 0 1px /u)

  // An explicit density on the same element still wins over the theme's compact default.
  await page.evaluate(() => {
    document.documentElement.dataset.uiDensity = 'comfortable'
  })
  await expect(page.locator('html')).toHaveCSS('--ui-density-control-height', '2.75rem')
  await expect(button).toHaveCSS('min-height', '44px')
})

test('aura layers its gradient over the solid brand and falls back to solid for more contrast', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/internal/reading-themes/aura')
  const button = page.getByRole('button', { name: 'Save article' })
  const article = page.getByRole('article')
  const heading = page.getByRole('heading', { name: 'The art of finding your way' })

  // The solid brand stays underneath the gradient, so every fallback keeps the brand color.
  await expect(button).toHaveCSS('background-color', 'rgb(76, 63, 217)')
  await expect(button).toHaveCSS('background-image', /^linear-gradient\(/u)
  await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(button).toHaveCSS('border-top-left-radius', '8px')
  await expect(heading).toHaveCSS('font-family', /^"Lumen Geist"/u)
  await expect(heading).toHaveCSS('font-weight', '600')
  // Glow elevation: raised cards get a brand-tinted hairline instead of a neutral contact shadow.
  await expect(article).toHaveCSS('border-top-left-radius', '20px')
  await expect(article).toHaveCSS('box-shadow', /^rgba\(76, 63, 217, 0\.1\) 0px 0px 0px 1px, /u)
  // The large glow keeps the brand hairline first and the ambient brand glow last. Built CSS drops leading zeros.
  await expect(page.locator('html')).toHaveCSS(
    '--ui-shadow-lg',
    /^0 0 0 1px hsl\(245 67% 55% \/ 0?\.1\), .*, 0 24px 56px -16px hsl\(245 67% 55% \/ 0?\.28\)$/u
  )

  // Dark mode uses light stops with a dark label.
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'lumen-dark'
  })
  await expect(button).toHaveCSS('background-color', 'rgb(147, 145, 247)')
  await expect(button).toHaveCSS('color', 'rgb(19, 15, 46)')
  await expect(button).toHaveCSS('background-image', /^linear-gradient\(/u)

  // A preset nested inside Aura draws its own solid fill.
  const form = page.locator('#reading-list')
  await form.evaluate(element => {
    element.setAttribute('data-lumen-preset', 'default')
  })
  await expect(button).toHaveCSS('background-image', 'none')
  await form.evaluate(element => {
    element.removeAttribute('data-lumen-preset')
  })
  await expect(button).toHaveCSS('background-image', /^linear-gradient\(/u)

  // A nested color scope that isn't a preset brings its own label color, so it drops the gradient.
  await form.evaluate(element => {
    element.setAttribute('data-theme', 'lumen-light')
  })
  await expect(button).toHaveCSS('background-image', 'none')
  await form.evaluate(element => {
    element.removeAttribute('data-theme')
  })
  await expect(button).toHaveCSS('background-image', /^linear-gradient\(/u)

  // High contrast and forced colors replace every gradient with the solid fill.
  await page.emulateMedia({ contrast: 'more' })
  await expect(button).toHaveCSS('background-image', 'none')
  await expect(button).toHaveCSS('background-color', 'rgb(147, 145, 247)')
  await page.emulateMedia({ contrast: null, forcedColors: 'active' })
  await expect(button).toHaveCSS('background-image', 'none')
})

test('voltage keeps an explicit density on the same element and shields reduced motion in signal', async ({ page }) => {
  await page.goto('/internal/reading-themes/voltage')
  await page.evaluate(() => {
    document.documentElement.dataset.lumenPreset = 'voltage'
    document.documentElement.dataset.uiDensity = 'comfortable'
  })
  await expect(page.locator('html')).toHaveCSS('--ui-density-control-height', '2.75rem')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/internal/reading-themes/signal')
  const button = page.getByRole('button', { name: 'Save article' })
  await button.hover()
  await page.mouse.down()
  await expect(button).toHaveCSS('translate', 'none')
  await page.mouse.up()
})

test('Dots pairs independent progress and status changes with each local scheme', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/docs/web#dots-theme')
  const previews = page.locator('[data-dots-preview]')

  for (const scheme of ['light', 'dark'] as const) {
    const preview = page.locator(`[data-dots-preview][data-lumen-scheme="${scheme}"]`)
    const button = preview.getByRole('button', { name: 'Finish backup' })
    const progress = preview.getByRole('progressbar', { name: 'Photos backed up' })

    await expect(preview).toHaveCSS('--brand-solid', brands.dots[scheme])
    await expect(progress).toHaveAttribute('aria-valuenow', '72')
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(progress).toHaveAttribute('aria-valuenow', '100')
    await expect(preview.getByRole('status')).toHaveText('All 100 photos backed up')
    await expect(preview.locator('[data-slot="dot-status"]')).toHaveAttribute('data-status', 'success')
    await expect(previews.getByRole('button', { name: 'Finish backup' })).toHaveCount(1)
    await page.keyboard.press('Space')
    await expect(progress).toHaveAttribute('aria-valuenow', '72')
  }

  await page.emulateMedia({ forcedColors: 'active' })
  await expect(previews.first().locator('[data-slot="card"]')).toHaveCSS('background-image', 'none')
})

for (const width of [320, 1366]) {
  test(`Dots showcase keeps preview controls local and loading masks off album text at ${width}px`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
    await page.goto('/docs/dots')
    const preview = page.locator('[data-dots-showcase]')
    const placeholder = preview.locator('[data-albums] [data-state]').first()
    const overlay = (property: string) =>
      placeholder.evaluate((el, key) => getComputedStyle(el, '::before').getPropertyValue(key), property)

    await expect(preview).toHaveCSS('--brand-solid', brands.dots.light)
    await expect.poll(() => overlay('mask-image')).toContain('radial-gradient')
    await expect.poll(() => overlay('animation-name')).toBe('none')
    await expect(placeholder).toHaveCSS('mask-image', 'none')
    await preview.getByRole('radio', { name: 'Light' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(preview).toHaveCSS('--brand-solid', brands.dots.dark)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'lumen-light')
    const slider = preview.getByRole('slider')
    await slider.press('End')
    await expect(preview.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    await expect(preview.locator('[data-slot="dot-status"]')).toHaveAttribute('data-status', 'success')
    await slider.press('Home')
    await expect(preview.locator('[data-slot="dot-status"]')).toHaveAttribute('data-status', 'pending')

    const button = preview.locator('[data-load-albums]')
    await button.press('Enter')
    await expect(preview.getByText('Andes')).toBeVisible()
    await expect(placeholder).not.toHaveAttribute('aria-hidden')
    await expect(placeholder).toHaveCSS('mask-image', 'none')
    await expect.poll(() => overlay('visibility')).toBe('hidden')
    await button.press('Space')
    await expect(placeholder).toHaveAttribute('aria-hidden', 'true')
    await page.emulateMedia({ forcedColors: 'active' })
    await expect.poll(() => overlay('mask-image')).toBe('none')
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('pausing the Dots preview stops the loading shimmer without removing the dots', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/docs/dots')
  const preview = page.locator('[data-dots-showcase]')
  const placeholder = preview.locator('[data-albums] [data-state]').first()
  const motion = () => placeholder.evaluate(element => getComputedStyle(element, '::before').animationName)
  const pause = preview.getByRole('button', { name: 'Pause motion' })
  await expect.poll(motion).toBe('ui-shimmer')
  await pause.press('Space')
  await expect.poll(motion).toBe('none')
  expect(await placeholder.evaluate(element => getComputedStyle(element, '::before').maskImage)).toContain(
    'radial-gradient'
  )
  await pause.press('Space')
  await expect.poll(motion).toBe('ui-shimmer')
})
