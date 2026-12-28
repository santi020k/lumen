import { expect, test } from '@playwright/test'

import { showcaseProjects } from '../../apps/docs/src/data/showcase.js'

const featured = showcaseProjects.slice(0, 4)

test('the homepage features PostLens, Between Contractions, RoadScore and Santiago Molina', async ({ page }) => {
  await page.goto('/#showcase')

  expect(featured.map(project => project.name)).toEqual([
    'PostLens',
    'Between Contractions',
    'RoadScore',
    'Santiago Molina'
  ])

  const projects = page.locator('#showcase .home-use-case')

  await expect(projects).toHaveCount(featured.length)
  await expect(projects.first()).toHaveClass(/home-use-case--lead/)

  for (const [index, project] of featured.entries()) {
    const item = projects.nth(index)
    const subject = project.status === 'redesign' ? `${project.name} redesign preview` : `${project.name} website`

    await expect(item.getByRole('heading', { level: 3 })).toHaveText(project.name)
    await expect(item.getByRole('img', { name: `${subject} on desktop` })).toBeVisible()
    await expect(item.getByRole('img', { name: `${subject} on a phone` })).toBeVisible()

    const link = item.getByRole('link')

    await expect(link).toHaveCount(1)
    await expect(link).toHaveAccessibleName(`See ${project.name} in the showcase`)
    await expect(link).toHaveAttribute('href', `/community#${project.id}`)
    await expect(link).not.toHaveAttribute('target', '_blank')

    if (!project.href) throw new Error(`Featured project ${project.name} needs a site URL`)
    const host = new URL(project.href).host

    if (project.status === 'site') {
      await expect(item.getByText('Live site')).toBeVisible()
      await expect(item.getByText(host, { exact: true })).toBeVisible()
    } else {
      await expect(item.getByText('Redesign preview')).toBeVisible()
      await expect(item.getByText(`Current site · ${host}`)).toBeVisible()
    }
  }

  await expect(page.locator('#showcase').getByRole('link', { name: 'See all projects' })).toHaveAttribute(
    'href',
    '/community#showcase'
  )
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

test('reduced motion holds the showcase still and keeps every project reachable by keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#showcase')

  const moving = page.locator('#showcase .ui-parallax > *')

  await expect(moving).not.toHaveCount(0)

  for (const element of await moving.all()) {
    await expect(element).toHaveCSS('animation-name', 'none')
    await expect(element).toHaveCSS('scale', 'none')
  }

  const projects = page.locator('#showcase .home-use-case')

  await projects.first().getByRole('link').focus()

  for (let index = 1; index < featured.length; index += 1) {
    await page.keyboard.press('Tab')
    await expect(projects.nth(index).getByRole('link')).toBeFocused()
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
