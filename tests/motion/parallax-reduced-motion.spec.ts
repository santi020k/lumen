import { expect, test } from '@playwright/test'

for (const framework of ['astro', 'react', 'elements']) {
  test(`${framework} Parallax drops its zoom and drift under reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(`/internal/reveal-regressions/${framework}`)
    const child = page.locator('[data-parallax-case] > .parallax-frame')

    await expect(child).toHaveCSS('scale', '1.2')
    // The zoom only covers the drift; at rest it would crop the media for no motion.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(child).toHaveCSS('scale', 'none')
    await expect(child).toHaveCSS('translate', 'none')
    await expect(child).toHaveCSS('animation-name', 'none')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(child).toHaveCSS('scale', '1.2')
    // The local preference holds Parallax still and whole without the system setting.
    await page.locator('html').evaluate(element => {
      element.setAttribute('data-ui-motion', 'reduce')
    })
    await expect(child).toHaveCSS('scale', 'none')
    await expect(child).toHaveCSS('translate', 'none')
    await expect(child).toHaveCSS('animation-name', 'none')
  })
}
