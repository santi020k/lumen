import { readFile } from 'node:fs/promises'

import { expect, test } from '@playwright/test'

import { challengePrompt, challenges, challengeUrl, getChallenge } from '../../apps/docs/src/data/design-challenges.js'

const path = '/guides/design-challenges'

test('the gallery links all eight sites with their original files, briefs and assets', async ({ page }) => {
  await page.goto(path)
  const links = page.getByRole('navigation', { name: 'Example sites' }).getByRole('link')
  await expect(links).toHaveCount(8)
  for (const [i, site] of challenges.entries()) {
    await expect(links.nth(i)).toHaveAttribute('href', challengeUrl(site.slug))
    await expect(links.nth(i)).toContainText(site.name)
  }
  await links.first().click()
  for (const site of challenges) {
    await expect(page).toHaveURL(challengeUrl(site.slug))
    await expect(page.getByRole('main')).toHaveAttribute('data-challenge', site.slug)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { name: `Design brief · ${site.name}` })).toBeVisible()
    const file =
      site.slug === 'festival'
        ? 'FestivalSchedule'
        : `challenges/${site.slug.charAt(0).toUpperCase()}${site.slug.slice(1)}`
    const source = await readFile(new URL(`../../apps/docs/src/components/${file}.astro`, import.meta.url), 'utf8')
    // The source stays in escaped text content, so its example markup never reaches an attribute.
    const sourceField = `#challenge-source-${site.slug}`
    await expect(page.getByRole('button', { name: 'Copy Astro source' })).toHaveAttribute(
      'data-copy-target',
      sourceField
    )
    await expect(page.locator(sourceField)).toHaveValue(source.trim())
    await expect(page.getByRole('button', { name: 'Copy design brief' })).toHaveAttribute(
      'data-copy-value',
      challengePrompt(site)
    )
    const assets = getChallenge(site.slug).assets ?? []
    const files = page.locator('#project-files a[download]')
    await expect(files).toHaveCount(assets.length)
    for (const [i, asset] of assets.entries()) {
      await expect(files.nth(i)).toHaveAttribute('href', asset)
      const response = await page.request.get(asset)
      await expect(response).toBeOK()
      expect(response.headers()['content-type']).toContain('image/webp')
    }
    await page.getByRole('link', { name: /^Next site/u }).click()
  }
  await expect(page).toHaveURL(challengeUrl('festival'))
  await page.getByRole('link', { name: 'All sites' }).click()
  await expect(links).toHaveCount(8)
})

for (const [width, theme] of [
  [320, 'lumen-dark'],
  [1440, 'lumen-light']
] as const) {
  test(`festival filters preserve focus and include sets starting at arrival at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.addInitScript(value => {
      localStorage.setItem('lumen-theme', value)
    }, theme)
    await page.goto(path)
    const program = page.getByRole('region', { name: 'Set times' })
    const rows = program.getByRole('listitem')
    const stage = program.getByRole('group', { name: 'Stage' })
    const arrival = program.getByRole('group', { name: 'Arrival time' })
    const status = program.getByRole('status')

    await expect(rows).toHaveCount(6)
    await arrival.getByRole('radio', { name: '16:00' }).press('ArrowRight')
    await expect(arrival.getByRole('radio', { name: '18:30' })).toBeFocused()
    await expect(rows).toHaveCount(4)
    await expect(rows.first()).toContainText('Coast to Coast Sound System')
    await stage.getByRole('radio', { name: 'All' }).press('ArrowRight')
    await stage.getByRole('radio', { name: 'Pier' }).press('ArrowRight')
    await expect(stage.getByRole('radio', { name: 'Yard' })).toBeFocused()
    await expect(rows).toHaveCount(2)
    await expect(status).toHaveText('2 sets · Next at 19:15 on Yard')
    await expect(rows.first()).toContainText('Luna & the Low Tide')

    if (width === 1440) {
      const stageColumn = rows.first().locator('.stage')
      await expect(stageColumn).toHaveCSS('grid-column-start', '3')
      await page.getByRole('radio', { name: 'Phone' }).check()
      await expect(stageColumn).toHaveCSS('grid-column-start', '2')
      await expect(stage.getByRole('radio', { name: 'Yard' })).toBeChecked()
    }

    await arrival.getByRole('radio', { name: '21:00' }).check()
    await expect(status).toHaveText('1 set · Next at 21:00 on Yard')
    await stage.getByRole('radio', { name: 'Pier' }).check()
    await expect(status).toContainText('Try all stages or an earlier arrival')
    await expect(rows).toHaveCount(0)
    await stage.getByRole('radio', { name: 'All' }).check()
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText('Signal Bloom')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('all eight briefs copy their task and review criteria and link to a playground direction', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (text: string) => {
          document.documentElement.dataset.copied = text
          return Promise.resolve()
        }
      }
    })
  })
  await page.goto(path)
  const briefs = page.getByRole('region', { name: 'Choose a design challenge' }).locator('details')
  await expect(briefs).toHaveCount(8)
  for (const brief of await briefs.all()) {
    if (!(await brief.evaluate(item => item.hasAttribute('open')))) await brief.locator('summary').press('Enter')
    const copy = brief.locator('button[data-ui-copy-button]')
    await expect(copy).toHaveAccessibleName(/^Copy prompt for /u)
    await copy.press('Enter')
    await expect(copy).toHaveAccessibleName('Prompt copied')
    const prompt = await page.locator('html').getAttribute('data-copied')
    expect(prompt).toContain('$lumen-ui')
    expect(prompt).toContain(await brief.locator('.task').innerText())
    const checks = await brief.locator('dd').allInnerTexts()
    expect(checks).toHaveLength(2)
    for (const check of checks) expect(prompt).toContain(check)
    await expect(brief.getByRole('link', { name: /^Try /u })).toHaveAttribute(
      'href',
      /^\/guides\/design-playground\?direction=(Swiss|Editorial|Cinematic|Industrial|Boutique|Playful|Utility)$/u
    )
  }

  await page.getByText('Copy the festival schedule', { exact: true }).click()
  await page.getByRole('button', { name: 'Copy festival source' }).click()
  const source = await readFile(
    new URL('../../apps/docs/src/components/FestivalSchedule.astro', import.meta.url),
    'utf8'
  )
  await expect(page.locator('html')).toHaveAttribute('data-copied', source.trim())
})

test.describe('festival schedule without scripts', () => {
  test.use({ javaScriptEnabled: false })

  test('publishes every set in start order', async ({ page }) => {
    await page.goto(path)
    const program = page.getByRole('region', { name: 'Set times' })
    await expect(program.getByRole('radio')).toHaveCount(0)
    await expect(program.locator('time')).toHaveText(['16:00', '16:45', '18:30', '19:15', '20:00', '21:00'])
  })
})
