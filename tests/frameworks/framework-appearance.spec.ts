import { expect, test } from '@playwright/test'

const themes = [
  { name: 'paper', light: '354 43% 34%', dark: '8 58% 74%' },
  { name: 'luminous', light: '186 94% 26%', dark: '178 76% 56%' },
  { name: 'voltage', light: '236 80% 54%', dark: '234 100% 76%' },
  { name: 'studio', light: '0 0% 9%', dark: '0 0% 95%' },
  { name: 'aura', light: '245 67% 55%', dark: '241 87% 77%' },
  { name: 'signal', light: '12 88% 42%', dark: '16 100% 64%' },
  { name: 'classic', light: '192 72% 24%', dark: '189 66% 30%' },
  { name: 'dots', light: '22 96% 38%', dark: '26 100% 60%' }
] as const

for (const adapter of ['react', 'elements'] as const) {
  for (const width of [390, 1440]) {
    for (const theme of themes) {
      test(`${adapter} keeps state and keyboard actions through ${theme.name} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(`/visual/${adapter}`)

        const host = page.locator(`[data-framework="${adapter}"]`)
        const advance = host.getByRole('button', {
          name: adapter === 'react' ? 'Advance release' : 'Advance Web Component release',
          exact: true
        })
        if (adapter === 'react') {
          await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true')
        } else {
          await expect(advance).toHaveAttribute('data-ready', 'true')
        }

        await advance.click()
        const progress = host.getByRole('progressbar', {
          name: adapter === 'react' ? 'Release readiness' : 'Web Component release readiness',
          exact: true
        })
        const value = adapter === 'react' ? '76' : '79'
        await expect(progress).toHaveAttribute('aria-valuenow', value)

        // A named dark parent must not override a locally pinned reading surface.
        await page.locator('html').evaluate(element => {
          element.dataset.theme = 'santi020k-dark'
        })
        await host.evaluate((element, name) => {
          element.setAttribute('data-lumen-preset', name)
        }, theme.name)
        await expect(host).toHaveCSS('--brand-solid', theme.dark)
        // Studio's 4/6/8px radii reach both adapters through the preset on the host. Custom properties keep
        // their written text, and the production CSS minifier drops the leading zero.
        if (theme.name === 'studio') await expect(host).toHaveCSS('--ui-radius', /^0?\.375rem$/u)
        // Aura's 8/12/20px radii and its brand gradient reach both adapters the same way.
        if (theme.name === 'aura') {
          await expect(host).toHaveCSS('--ui-radius', /^0?\.75rem$/u)
          await expect(host).toHaveCSS('--ui-brand-fill', /^linear-gradient\(/u)
        }
        // Dots' 8/14/22px radii and tabular figures reach both adapters the same way.
        if (theme.name === 'dots') {
          await expect(host).toHaveCSS('--ui-radius', /^0?\.875rem$/u)
          await expect(host).toHaveCSS('font-variant-numeric', 'tabular-nums')
        }
        for (const scheme of ['light', 'dark'] as const) {
          await host.evaluate((element, mode) => {
            element.setAttribute('data-lumen-scheme', mode)
          }, scheme)
          await expect(host).toHaveCSS('--brand-solid', theme[scheme])
          await expect(host).toHaveCSS('color-scheme', scheme)
          await expect(progress).toHaveAttribute('aria-valuenow', value)

          const trigger = host.getByRole('button', { name: 'Review release details', exact: true })
          await trigger.focus()
          await trigger.press('Enter')
          const dialog = page.getByRole('dialog', { name: 'Release details', exact: true })
          await expect(dialog).toHaveAttribute('open', '')
          await expect(dialog).toBeVisible()
          await expect(dialog.getByRole('button', { name: 'Close release details', exact: true })).toBeFocused()
          await expect(dialog).toHaveCSS('--brand-solid', theme[scheme])
          // Studio keeps surfaces flat but gives overlays a ring so dialogs stand apart from the page.
          if (theme.name === 'studio') await expect(dialog).toHaveCSS('--ui-shadow-lg', /^0 0 0 1px /u)
          // Aura's glow elevation tints the dialog's hairline and bloom with the scheme's brand.
          if (theme.name === 'aura') {
            await expect(dialog).toHaveCSS('--ui-shadow-lg', new RegExp(`^0 0 0 1px hsl\\(${theme[scheme]} / `, 'u'))
          }
          await page.keyboard.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(trigger).toBeFocused()
          await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        }
        await host.evaluate(element => {
          element.removeAttribute('data-lumen-scheme')
        })
        await expect(host).toHaveCSS('--brand-solid', theme.dark)
      })
    }
  }
}
