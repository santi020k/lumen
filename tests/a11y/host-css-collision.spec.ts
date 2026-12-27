import { readFile } from 'node:fs/promises'

import { expect, test as it, test } from '@playwright/test'

test.describe('fixed accessibility primitives under host CSS', () => {
  for (const width of [390, 1280]) {
    it(`SkipLink preserves computed positioning at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ height: 800, width })
      await page.goto('/docs/components/skip-link')

      const preview = page.locator('.component-doc-preview')
      const skipLink = preview.locator('[data-slot="skip-link"]')

      await preview.evaluate(element => {
        element.insertAdjacentHTML(
          'beforeend',
          [
            '<div class="ui-tvp" data-ui-toast-viewport data-placement="bottom-right">',
            '<div class="ui-toast">Saved</div></div>',
            '<dialog class="ui-dialog" open><p>Dialog content</p></dialog>'
          ].join('')
        )
      })

      // The page loads only SkipLink's styles, so add the generated styles of the injected primitives.
      for (const part of ['tvp', 'toast', 'dialog']) {
        await page.addStyleTag({
          content: await readFile(new URL(`../../packages/core/styles/parts/${part}.css`, import.meta.url), 'utf8')
        })
      }

      await page.addStyleTag({
        content: `
        .component-doc-preview > :not([data-slot="skip-link"]):not([data-ui-toast-viewport]):not(dialog) {
          position: relative;
        }
      `
      })

      await expect(skipLink).toHaveCSS('position', 'fixed')
      await expect(skipLink).toHaveCSS('transform', /matrix\(1, 0, 0, 1, 0, -/u)
      await expect(preview.locator('[data-ui-toast-viewport]')).toHaveCSS('position', 'fixed')
      await expect(preview.locator('dialog')).toHaveCSS('position', 'fixed')
      await expect(preview.locator('dialog')).toHaveCSS('transform', /matrix\(1, 0, 0, 1, -/u)

      await skipLink.focus()

      await expect(skipLink).toBeFocused()
      await expect(skipLink).toHaveCSS('transform', /^(?:none|matrix\(1, 0, 0, 1, 0, 0\))$/u)
      await skipLink.press('Enter')
      await expect(page.locator('#skip-link-demo-target')).toBeFocused()
    })
  }
})

test.describe('SkipLink colors under global link rules', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    it(`keeps its text readable in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.goto('/internal/skip-link')
      await expect(page.locator('lumen-skip-link')).toHaveClass('ui-skip-link')

      const links = page.locator('#astro-shortcut, #react-shortcut, #elements-shortcut a')
      const readColors = () => links.evaluateAll(elements => elements.map(element => getComputedStyle(element).color))
      const original = await readColors()

      expect(original).toHaveLength(3)

      for (const rule of ['a { color: inherit }', 'a, a:focus { color: rgb(1, 2, 3) }']) {
        await page.addStyleTag({ content: rule })

        expect(await readColors()).toEqual(original)
      }
    })
  }

  it('lets a site choose the text color', async ({ page }) => {
    await page.goto('/internal/skip-link')
    await expect(page.locator('lumen-skip-link')).toHaveClass('ui-skip-link')
    await page.addStyleTag({
      content: `
        a { color: inherit }
        :root { --ui-skip-link-color: rgb(1, 2, 3) }
        .site-shortcut { color: rgb(4, 5, 6) }
      `
    })

    for (const selector of ['#astro-shortcut', '#react-shortcut', '#elements-shortcut a']) {
      await expect(page.locator(selector)).toHaveCSS('color', 'rgb(1, 2, 3)')
    }

    await page.locator('#astro-shortcut').evaluate(element => {
      element.classList.add('site-shortcut')
    })
    await expect(page.locator('#astro-shortcut')).toHaveCSS('color', 'rgb(4, 5, 6)')
  })
})

test.describe('compound components after late primitive CSS', () => {
  for (const width of [390, 1280]) {
    it(`ThemeBuilder keeps readable code output at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ height: 800, width })
      await page.goto('/docs/components/theme-builder')
      await page.addStyleTag({
        content: await readFile(new URL('../../packages/core/styles/parts/textarea.css', import.meta.url), 'utf8')
      })

      const output = page.locator('[data-ui-theme-output]').first()

      await expect(output).toHaveCSS('font-family', /monospace/u)
      await expect(output).toHaveCSS('font-size', '13px')
      await expect(output).toHaveCSS('min-height', '128px')
    })

    it(`PromptComposer keeps related-control spacing at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ height: 800, width })
      await page.goto('/docs/components/prompt-composer')
      await page.addStyleTag({
        content: await readFile(new URL('../../packages/core/styles/parts/form.css', import.meta.url), 'utf8')
      })

      await expect(page.locator('[data-ui-prompt-composer]').first()).toHaveCSS('gap', '12px')
    })
  }
})
