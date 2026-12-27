import { expect, test } from '@playwright/test'

const route = '/docs/motion-playground#motion-scenes'

test('keyboard previews and the media dialog remain usable with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(route)
  const scenes = page.locator('#motion-scenes')
  const preview = scenes.locator('lumen-hover-preview').first()
  await expect(preview).toHaveJSProperty('isConnected', true)
  await page.evaluate(() => customElements.whenDefined('lumen-hover-preview').then(() => true))
  const link = preview.locator('a,button').first()
  await link.focus()
  await expect(preview).toHaveAttribute('data-previewing', '')
  await page.keyboard.press('Escape')
  await expect(preview).not.toHaveAttribute('data-previewing', '')
  await expect(link).toBeFocused()

  const media = scenes.locator('lumen-media-transition').first()
  const trigger = media.locator(':scope > button, :scope > a').first()
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(media.locator('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(media.locator('dialog')).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(scenes.locator('[data-moving], [data-pinned]')).toHaveCount(0)
})

test('changing the motion preference releases the rail and stops the mosaic', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(route)
  const scenes = page.locator('#motion-scenes')
  const rail = scenes.locator('lumen-horizontal-scroll').first()
  const mosaic = scenes.locator('lumen-image-mosaic').first()
  await expect(mosaic).toHaveAttribute('data-moving', '')
  await expect(rail).toHaveAttribute('data-moving', '')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(scenes.locator('[data-moving], [data-pinned]')).toHaveCount(0)
  await expect(rail.locator(':scope > div')).toHaveCSS('overflow-x', 'auto')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(mosaic).toHaveAttribute('data-moving', '')
})
