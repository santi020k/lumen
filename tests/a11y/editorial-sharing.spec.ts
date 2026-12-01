import { createRequire } from 'node:module'

import { expect, test } from '@playwright/test'

import { openPreview } from './open-preview.js'

const axePath = createRequire(new URL('../../packages/elements/package.json', import.meta.url)).resolve(
  'axe-core/axe.min.js'
)

const previews = [
  { root: '.ui-marquee', slug: 'marquee' },
  { root: '.ui-share-links', slug: 'share-links' },
  { root: '.ui-testimonial', slug: 'testimonial' },
  { root: '.ui-testimonial-group', slug: 'testimonial-group' },
  { root: '.ui-text-roll', slug: 'text-roll' },
  { root: '.ui-pagination', slug: 'pagination' }
] as const

const readViolations = async (evaluate: () => Promise<unknown>): Promise<string[]> => {
  const results = await evaluate()

  if (
    typeof results !== 'object' ||
    results === null ||
    !('violations' in results) ||
    !Array.isArray(results.violations)
  ) {
    throw new Error('axe returned an unexpected result')
  }

  // Report each rule with the offending selectors so a failure names the element to fix.
  return results.violations.map((violation: unknown) =>
    JSON.stringify(violation, ['id', 'nodes', 'target', 'failureSummary'])
  )
}

for (const theme of ['light', 'dark'] as const) {
  for (const { root, slug } of previews) {
    test(`${slug} preview has no axe violations in ${theme}`, async ({ page }) => {
      await openPreview(page, slug)
      await page.evaluate(value => {
        document.documentElement.dataset.theme = value
      }, theme)
      await expect(page.locator(`.component-doc-preview ${root}`).first()).toBeVisible()
      // Theme colors transition; sample contrast only after finite transitions settle.
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter(animation => animation instanceof CSSTransition)
            .map(animation => animation.finished)
        )
      )
      await page.addScriptTag({ path: axePath })

      const violations = await readViolations(() => page.evaluate('axe.run(".component-doc-preview")'))

      expect(violations).toEqual([])
    })
  }
}

test('Marquee pause control stops the animation without JavaScript state', async ({ page }) => {
  await openPreview(page, 'marquee')

  const marquee = page.locator('.component-doc-preview .ui-marquee').first()
  const track = marquee.locator('.ui-marquee__track')
  const pause = marquee.getByRole('checkbox', { name: 'Pause animation' })

  await expect(track).toHaveCSS('animation-play-state', 'running')
  await pause.check()
  await expect(track).toHaveCSS('animation-play-state', 'paused')
})

test('Marquee rests as a static line under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPreview(page, 'marquee')

  const marquee = page.locator('.component-doc-preview .ui-marquee').first()

  await expect(marquee.locator('.ui-marquee__track')).toHaveCSS('animation-name', 'none')
  await expect(marquee.locator('.ui-marquee__control')).toBeHidden()
  await expect(marquee.locator('.ui-marquee__set[data-copy]')).toBeHidden()
})

test('Pagination data mode exposes the current page and disabled ends', async ({ page }) => {
  await openPreview(page, 'pagination')

  const generated = page.getByRole('navigation', { name: 'Generated archive pages' })

  await expect(generated.locator('[aria-current="page"]')).toHaveText('6')
  await expect(generated.getByRole('link', { exact: true, name: 'Page 1' })).toBeVisible()
  await expect(generated.getByRole('link', { exact: true, name: 'Page 12' })).toBeVisible()
  await expect(generated.locator('a[rel="prev"]')).toHaveAttribute('href', '?page=5')
  await expect(generated.locator('a[rel="next"]')).toHaveAttribute('href', '?page=7')
})
