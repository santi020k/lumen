import { expect, test } from '@playwright/test'

import { chooseMotionOption } from './playground-controls.js'

const studio = '/docs/motion-playground#motion-studio'

test('the curved section follows scrolling in both directions and holds a static curve when paused', async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(studio)
  const preview = page.getByRole('region', { name: 'Scrollable motion preview' })
  const section = preview.locator('[data-curve]')
  const position = async (distance: number) =>
    preview.evaluate((root, offset) => {
      const edge = root.querySelector('[data-curve]')
      if (!edge) throw new Error('Missing section')
      root.scrollTop +=
        edge.getBoundingClientRect().top - root.getBoundingClientRect().top - root.clientHeight * (1 - offset)
    }, distance)
  const radius = () => section.evaluate(node => getComputedStyle(node, '::before').borderTopLeftRadius)
  await expect(page.locator('#motion-studio')).toHaveAttribute('data-ready', 'true')
  await position(-0.1)
  const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'))
  if (supported) {
    // On short previews the 3rem overlap already puts the curve inside its animation range.
    await expect.poll(radius).toMatch(/^50% [\d.]+px$/u)
    const initial = await radius()
    const depth = (value: string) => Number.parseFloat(value.slice(4))
    expect(depth(initial)).toBeGreaterThan(0)
    expect(depth(initial)).toBeLessThanOrEqual(96)
    await position(0.9)
    await expect.poll(async () => depth(await radius())).toBeLessThan(depth(initial))
    await position(-0.1)
    await expect.poll(radius).toBe(initial)
  }
  await position(0.6)
  const offset = () =>
    section.evaluate(node => {
      const parent = node.parentElement
      if (!parent) throw new Error('Missing preview')
      return Math.round(node.getBoundingClientRect().top - parent.getBoundingClientRect().top)
    })
  const before = await offset()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(async () => Math.abs((await offset()) - before)).toBeLessThanOrEqual(1)
  await expect.poll(() => section.evaluate(node => getComputedStyle(node, '::before').animationName)).toBe('none')
  const still = await radius()
  await position(0.8)
  await expect.poll(radius).toEqual(still)
})

test('Motion Studio keeps custom text literal and renders an accessible paused heading', async ({ page }) => {
  await page.goto(studio)
  const title = 'Café! <img src=x> 👩🏽‍💻'
  await page.getByLabel('Heading', { exact: true }).fill(title)
  await chooseMotionOption(page, 'Effect', 'Ripple')
  await chooseMotionOption(page, 'Trigger', 'Scroll')
  await chooseMotionOption(page, 'Intensity', 'Reduce')
  const heading = page.locator('#studio-heading')
  await expect(heading).toHaveAccessibleName(title)
  await expect(heading.locator('img')).toHaveCount(0)
  await expect(heading.locator('.ui-split-text__item').first()).toHaveCSS('animation-name', 'none')
  await expect(heading.locator('.ui-split-text__item').first()).toHaveCSS('opacity', '1')
  await expect(page.locator('#studio-code')).toContainText('data-effect="ripple"')
  await expect(page.locator('#studio-code')).toContainText('data-scrub="true"')
})

test('Motion Studio copies the selected hero independently of the preview width', async ({ page }) => {
  await page.goto(studio)
  const code = page.locator('#studio-code code')
  const preview = page.getByRole('region', { name: 'Scrollable motion preview' })
  await expect(code).toContainText('<MotionHero images={["/demo-media/coast-morning.webp"')
  await chooseMotionOption(page, 'Hero', 'Still')
  await expect(preview).toHaveAttribute('data-hero', 'still')
  await expect(code).toContainText('data-hero="still"')
  await expect(code).toContainText('<MotionHero />')
  await expect(code).toContainText('--ui-curve-overlap: 3rem')
  await chooseMotionOption(page, 'Curved edge', 'Bottom')
  await expect(code).toContainText('--ui-curve-overlap: 0px')
  await chooseMotionOption(page, 'Preview width', 'Phone')
  await chooseMotionOption(page, 'Hero', 'Mosaic')
  await expect(preview).toHaveAttribute('data-hero', 'still')
  await expect(code).not.toContainText('data-hero="still"')
  await expect(code).toContainText('<MotionHero images=')
})
