import { expect, test } from '@playwright/test'

import { showcaseProjects } from '../../apps/docs/src/data/showcase.js'

test('the homepage features the first three live projects in Community order', async ({ page }) => {
  await page.goto('/#showcase')

  const projects = page.locator('.home-use-case')

  await expect(projects).toHaveCount(3)

  for (const [index, project] of showcaseProjects.slice(0, 3).entries()) {
    const card = projects.nth(index)

    await expect(card.getByRole('heading')).toContainText(project.name)
    const link = card.getByRole('link')

    if (project.status !== 'site') throw new Error(`Featured project ${project.name} must be a live site`)
    await expect(link).toHaveAttribute('href', project.href)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAccessibleName(`Visit site for ${project.name} (opens in a new tab)`)
    await expect(card.getByRole('img', { name: `${project.name} website on desktop` })).toBeVisible()
  }

  await expect(page.locator('#showcase').getByRole('link', { name: 'See all projects' })).toHaveAttribute(
    'href',
    '/community#showcase'
  )
})

test('keyboard users see the mobile capture when moving between featured projects', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#showcase')

  const cards = page.locator('.home-use-case')
  await cards.first().getByRole('link').focus()
  await page.keyboard.press('Tab')
  await expect(cards.nth(1).getByRole('link')).toBeFocused()
  await expect(cards.nth(1).locator('.home-project__phone')).toBeVisible()
  await expect(cards.first().locator('.home-project__phone')).toBeHidden()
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
