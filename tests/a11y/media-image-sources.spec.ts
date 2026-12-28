import { expect, test } from '@playwright/test'

const isLoadedImage = (element: Element): boolean =>
  element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0

test('AnimatedPortrait serves a public portrait unchanged', async ({ page }) => {
  await page.goto('/docs/components/animated-portrait')
  const portrait = page.locator('.framework-example__preview').first().locator('.ui-animated-portrait')
  const image = portrait.locator('img.ui-animated-portrait__image')

  await expect(image).toHaveAttribute('src', '/demo-media/portrait-beard.webp')
  await expect(image).not.toHaveAttribute('srcset')
  await expect(portrait.locator('picture source')).toHaveCount(0)
  await expect.poll(() => image.evaluate(isLoadedImage)).toBe(true)
})

test('CoverImage serves a string image unchanged in its landscape frame', async ({ page }) => {
  await page.goto('/docs/components/cover-image')
  const covers = page.locator('.framework-example__preview').first().locator('.ui-cover-image')

  await expect(covers).toHaveCount(3)
  await expect(covers.locator('picture source')).toHaveCount(0)

  for (const cover of await covers.all()) {
    const image = cover.locator('img')

    await expect(image).toHaveAttribute('src', '/demo-media/workspace-desk.webp')
    await expect(image).toHaveAttribute('width', '1440')
    await expect(image).toHaveAttribute('height', '960')
    await expect.poll(() => image.evaluate(isLoadedImage)).toBe(true)

    const frame = await cover.boundingBox()

    expect(frame).not.toBeNull()
    // Landscape covers use the 16:10 card frame.
    expect((frame?.width ?? 0) / (frame?.height ?? 1)).toBeCloseTo(1.6, 1)
  }
})

test('MediaThumbnail width follows its size variable instead of the image', async ({ page }) => {
  await page.goto('/docs/components/media-thumbnail')
  const thumbnails = page.locator('.framework-example__preview').first().locator('.ui-media-thumbnail')

  await expect(thumbnails).toHaveCount(3)

  const { rem, widths } = await thumbnails.evaluateAll(elements => ({
    rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    widths: elements.map(element => element.getBoundingClientRect().width)
  }))

  // The demo sets --ui-media-thumbnail-size: 8rem; each image is 1440 px wide.
  for (const width of widths) expect(width).toBeCloseTo(8 * rem, 0)
})

test('MediaFilmstrip items default to the thumbnail size', async ({ page }) => {
  await page.goto('/docs/components/media-filmstrip')
  const items = page.locator('.framework-example__preview').first().locator('.ui-media-filmstrip__items > li')

  await expect(items).toHaveCount(3)

  const { rem, widths } = await items.evaluateAll(elements => ({
    rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    widths: elements.map(element => element.getBoundingClientRect().width)
  }))

  for (const width of widths) expect(width).toBeCloseTo(9 * rem, 0)
})

test('the local motion preference stops portrait loops and cover travel', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/docs/components/animated-portrait')
  const preview = page.locator('.framework-example__preview').first()
  await preview.evaluate(element => {
    element.setAttribute('data-ui-motion', 'reduce')
  })
  const portrait = preview.locator('.ui-animated-portrait')
  await expect(portrait).toHaveCSS('animation-name', 'none')
  await expect(portrait.locator('.ui-animated-portrait__orbit').first()).toHaveCSS('animation-name', 'none')

  await page.goto('/docs/components/cover-image')
  const cover = preview.locator('.ui-cover-image').first()
  await preview.evaluate(element => {
    element.setAttribute('data-ui-motion', 'reduce')
  })
  await cover.evaluate(element => {
    element.classList.add('ui-cover-image--hover')
  })
  await cover.hover()
  await expect(cover).toHaveCSS('translate', 'none')
  await expect(cover).toHaveCSS('transform', 'none')
})
