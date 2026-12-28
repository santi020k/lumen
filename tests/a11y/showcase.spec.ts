import { expect, test } from '@playwright/test'

import { showcaseProjects } from '../../apps/docs/src/data/showcase.js'

const featured = showcaseProjects.slice(0, 4)

const subjectOf = (project: (typeof featured)[number]) =>
  project.status === 'redesign' ? `${project.name} redesign preview` : `${project.name} website`

test('the homepage gallery features PostLens, Between Contractions, RoadScore and Santiago Molina', async ({
  page
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#showcase')

  expect(featured.map(project => project.name)).toEqual([
    'PostLens',
    'Between Contractions',
    'RoadScore',
    'Santiago Molina'
  ])

  const showcase = page.locator('#showcase')

  await expect(showcase.locator('.home-chapter')).toHaveText(/01\s+Showcase/)
  await expect(showcase.getByRole('heading', { level: 2 })).toHaveText('Built with Lumen.')
  await expect(showcase.getByRole('heading', { level: 3 })).toHaveCount(0)
  await expect(showcase.getByRole('link', { name: 'See all projects' })).toHaveAttribute('href', '/community#showcase')

  const projects = showcase.locator('.home-shot')

  await expect(projects).toHaveCount(featured.length)

  for (const [index, project] of featured.entries()) {
    const item = projects.nth(index)
    const link = item.getByRole('link')

    await expect(item).toHaveAttribute('data-project', project.id)
    await expect(link).toHaveCount(1)
    await expect(link).toHaveAccessibleName(project.name)
    await expect(link).toHaveAttribute('href', `/community#${project.id}`)
    await expect(link).not.toHaveAttribute('target', '_blank')
    await expect(item.locator('.home-shot__meta')).toHaveText(
      project.status === 'redesign' ? `${project.component} · Redesign preview` : project.component
    )
  }
})

test('desktop screens show four equal, aligned, uncropped desktop captures in two columns', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#showcase')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  const boxes: { height: number; width: number; x: number; y: number }[] = []

  for (const project of featured) {
    const item = page.locator(`#showcase .home-shot[data-project="${project.id}"]`)
    const desktop = item.getByRole('img', { name: subjectOf(project) })

    await expect(desktop).toBeVisible()
    await expect(item.getByRole('img')).toHaveCount(1)

    const box = await desktop.boundingBox()
    if (!box) throw new Error(`No box for ${project.name}`)

    // The tile keeps the capture's 1440 × 1000 ratio, so nothing is cropped.
    expect(box.width / box.height).toBeCloseTo(project.desktop.width / project.desktop.height, 1)
    boxes.push(box)
  }

  const [first, second, third, fourth] = boxes
  if (!first || !second || !third || !fourth) throw new Error('Expected four gallery tiles')

  for (const box of boxes) {
    expect(Math.abs(box.width - first.width)).toBeLessThan(1.5)
    expect(Math.abs(box.height - first.height)).toBeLessThan(1.5)
  }

  expect(Math.abs(first.y - second.y)).toBeLessThan(1.5)
  expect(Math.abs(third.y - fourth.y)).toBeLessThan(1.5)
  expect(Math.abs(first.x - third.x)).toBeLessThan(1.5)
  expect(Math.abs(second.x - fourth.x)).toBeLessThan(1.5)
  expect(second.x).toBeGreaterThan(first.x + first.width)
  expect(third.y).toBeGreaterThan(first.y + first.height)

  await expect(page.locator('#showcase .ui-parallax, #showcase .ui-device-frame')).toHaveCount(0)
})

test('phones show the phone captures instead of the desktop ones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#showcase')

  for (const project of featured) {
    const item = page.locator(`#showcase .home-shot[data-project="${project.id}"]`)
    const phone = item.getByRole('img', { name: subjectOf(project) })

    await phone.scrollIntoViewIfNeeded()
    await expect(phone).toBeVisible()
    await expect(item.getByRole('img')).toHaveCount(1)

    await expect
      .poll(() =>
        phone.evaluate(
          image => image instanceof HTMLImageElement && new URL(image.currentSrc, document.baseURI).pathname
        )
      )
      .toBe(project.mobile.src)
    const box = await phone.boundingBox()
    if (!box) throw new Error(`No box for ${project.name}`)

    expect(box.width / box.height).toBeCloseTo(project.mobile.width / project.mobile.height, 1)
    await expect(item.getByRole('link', { name: project.name })).toBeVisible()
  }

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

  expect(overflow).toBeLessThanOrEqual(0)
})

test('the homepage chapters count the showcase, dots, foundations and agents', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('.home-legend')).toContainText('01 / 04')
  await expect(page.locator('#showcase .home-chapter__index')).toHaveText('01')
  await expect(page.locator('#dots .home-chapter__index')).toHaveText('02')
  await expect(page.locator('#dots').getByRole('link', { name: 'Explore Lumen Dots' })).toBeVisible()
  await expect(page.locator('#foundations .home-chapter__index')).toHaveText('03')
  await expect(page.locator('#ai-native .home-chapter__index')).toHaveText('04')
})

test('reduced motion keeps every gallery project reachable by keyboard in order', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#showcase')

  const projects = page.locator('#showcase .home-shot')

  await projects.first().getByRole('link').focus()

  for (let index = 1; index < featured.length; index += 1) {
    await page.keyboard.press('Tab')
    await expect(projects.nth(index).getByRole('link')).toBeFocused()
    await expect(projects.nth(index).locator('.ui-icon')).toHaveCSS('translate', 'none')
  }
})

test('Community provides both screenshots and distinguishes previews from live sites', async ({ page }) => {
  await page.goto('/community#showcase')

  for (const project of showcaseProjects) {
    const card = page.locator(`#showcase #${project.id}`)
    const site = card.locator('a[href^="https://"]')
    const desktop = card.getByRole('link', { name: `Desktop screenshot of ${project.name}` })
    const mobile = card.getByRole('link', { name: `Mobile screenshot of ${project.name}` })

    await expect(desktop).toHaveAttribute('href', project.desktop.src)
    await expect(mobile).toHaveAttribute('href', project.mobile.src)

    if (project.href) await expect(site).toHaveAttribute('href', project.href)
    else await expect(site).toHaveCount(0)

    if (project.status !== 'site') await expect(card.getByRole('heading')).toContainText(/preview/i)
  }
})
