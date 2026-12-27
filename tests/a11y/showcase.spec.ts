import { expect, test } from '@playwright/test'

import { showcaseProjects } from '../../apps/docs/src/data/showcase.js'

test('the homepage routes unpublished designs to their Community previews', async ({ page }) => {
  await page.goto('/#showcase')

  const projects = page.locator('.home-use-case')

  await expect(projects).toHaveCount(3)

  for (const [index, project] of showcaseProjects.slice(0, 3).entries()) {
    const card = projects.nth(index)

    await expect(card.getByRole('heading')).toContainText(project.name)
    const link = card.getByRole('link')

    await expect(link).toHaveAttribute('href', project.href ?? `/community#${project.id}`)

    if (project.href) {
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAccessibleName(`Visit site for ${project.name} (opens in a new tab)`)
    } else {
      await expect(link).not.toHaveAttribute('target', '_blank')
      await expect(link).toHaveAccessibleName(`View preview of ${project.name}`)
    }

    await expect(card.getByRole('img', { name: `${project.name} website on desktop` })).toBeVisible()
  }

  await expect(page.locator('#showcase').getByRole('link', { name: 'See all projects' })).toHaveAttribute(
    'href',
    '/community#showcase'
  )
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
