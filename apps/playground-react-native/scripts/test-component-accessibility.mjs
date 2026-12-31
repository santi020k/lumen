import assert from 'node:assert/strict'
import { mkdir, realpath } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium, expect } from '@playwright/test'

import appConfig from '../app.json' with { type: 'json' }

const baseURL = process.env.LUMEN_REACT_NATIVE_URL ?? 'http://127.0.0.1:8081/'

if (process.env.LUMEN_REQUIRE_PACKED === '1') {
  const resolvedAdapter = await realpath(fileURLToPath(import.meta.resolve('@santi020k/lumen-react-native')))

  assert.doesNotMatch(
    resolvedAdapter,
    /\/packages\/react-native\//,
    'Accessibility canary must resolve the packed React Native adapter'
  )
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { height: 844, width: 390 } })

try {
  const url = new URL(baseURL)
  const generation = `Lumen ${appConfig.expo.version.split('.')[0]}`

  await page.goto(url.href, { waitUntil: 'load' })

  await expect(page.getByTestId('home-screen').getByText(/^7\.2$/u)).toBeVisible()

  await page.getByRole('textbox', { name: 'Project name' }).fill('A focused preview')

  const review = page.getByRole('checkbox', { name: 'Review the details' })

  await review.focus()

  await page.keyboard.press('Space')

  await expect(review).toHaveAttribute('aria-checked', 'true')

  await expect(page.getByRole('progressbar', { name: 'Project readiness' })).toHaveAttribute('aria-valuenow', '2')

  await page.getByRole('textbox', { name: 'Project name' }).fill('')

  await expect(page.getByText('Give your project a name.', { exact: true })).toBeVisible()

  await expect(page.getByRole('progressbar', { name: 'Project readiness' })).toHaveAttribute('aria-valuenow', '1')

  await page.getByRole('textbox', { name: 'Project name' }).fill('A draft across layouts')

  const playgroundNavigation = page.getByRole('tablist', { name: 'Playground navigation' })

  await expect(playgroundNavigation).toHaveAttribute('aria-orientation', 'horizontal')

  for (const width of [768, 1024, 1440]) {
    await page.setViewportSize({ height: 900, width })

    await expect(playgroundNavigation).toHaveAttribute('aria-orientation', 'vertical')

    await expect(page.getByTestId('home-introduction')).toHaveCSS('flex-direction', width === 1440 ? 'row' : 'column')

    await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('A draft across layouts')

    await expect(review).toHaveAttribute('aria-checked', 'true')

    const navigationBounds = await playgroundNavigation.boundingBox()
    const previewBounds = await page.getByRole('textbox', { name: 'Project name' }).boundingBox()

    assert(navigationBounds && previewBounds)
    assert(navigationBounds.x + navigationBounds.width <= previewBounds.x, 'Rail must leave room for the preview')
  }

  await page.setViewportSize({ height: 844, width: 390 })

  await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('A draft across layouts')

  await expect(playgroundNavigation).toHaveAttribute('aria-orientation', 'horizontal')

  await page.getByRole('button', { name: 'Browse components', exact: true }).click()

  const catalogSearch = page.getByRole('textbox', { name: 'Search components' })
  const themeRow = page.getByRole('button', { name: 'Theme', exact: true })
  const textRow = page.getByRole('button', { name: 'Text', exact: true })

  for (const width of [768, 1024, 1440]) {
    await page.setViewportSize({ height: 900, width })

    await expect
      .poll(async () => {
        const first = await themeRow.boundingBox()
        const second = await textRow.boundingBox()

        assert(first && second)

        return Math.abs(first.y - second.y) < 1 && second.x >= first.x + first.width - 1
      })
      .toBe(width === 1440)
  }

  await themeRow.focus()

  await page.keyboard.press('Tab')

  await expect(textRow).toBeFocused()

  for (const width of [1024, 768, 390]) {
    await page.setViewportSize({ height: 844, width })

    await expect(textRow).toBeFocused()
  }

  await catalogSearch.fill('button')

  await expect(page.getByRole('button', { name: 'Primary', exact: true })).toHaveCount(0)

  const buttonRow = page.getByRole('button', { name: 'Button', exact: true })

  await buttonRow.focus()

  await page.keyboard.press('Enter')

  await expect(page.getByRole('button', { name: 'Primary', exact: true })).toBeVisible()

  await expect(page.getByRole('button', { name: 'Back to catalog', exact: true })).toBeFocused()

  for (const width of [768, 1024, 1440, 390]) {
    await page.setViewportSize({ height: 844, width })

    await expect(page.getByRole('button', { name: 'Primary', exact: true })).toBeVisible()

    await expect(page.getByRole('button', { name: 'Back to catalog', exact: true })).toBeFocused()
  }

  await page.getByRole('button', { name: 'Back to catalog', exact: true }).click()

  await expect(catalogSearch).toHaveValue('button')

  await expect(buttonRow).toBeVisible()

  await expect(buttonRow).toBeFocused()

  await catalogSearch.fill('no-such-component')

  await expect(page.getByText('No matching component', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Reset search', exact: true }).click()

  await expect(catalogSearch).toHaveValue('')

  await expect(page.getByRole('button', { name: 'Theme', exact: true })).toBeVisible()

  await page.setViewportSize({ height: 320, width: 1024 })

  await playgroundNavigation.getByRole('tab', { name: 'Components', exact: true }).focus()

  await page.keyboard.press('End')

  await expect(playgroundNavigation.getByRole('tab', { name: 'Settings', exact: true })).toBeFocused()

  await expect(playgroundNavigation.getByRole('tab', { name: 'Settings', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  )

  await page.keyboard.press('Home')

  await expect(playgroundNavigation.getByRole('tab', { name: 'Home', exact: true })).toBeFocused()

  await page.keyboard.press('ArrowDown')

  await expect(playgroundNavigation.getByRole('tab', { name: 'Examples', exact: true })).toBeFocused()

  await expect(playgroundNavigation.getByRole('tab', { name: 'Examples', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  )

  await page.setViewportSize({ height: 844, width: 390 })

  const gallery = new URL(baseURL)
  gallery.searchParams.set('destination', 'components')
  gallery.searchParams.set('mode', 'gallery')
  gallery.searchParams.set('category', 'forms')
  await page.goto(gallery.href, { waitUntil: 'load' })
  const toggleCard = page.getByTestId('gallery-card-toggle')
  const sampleToggle = toggleCard.getByRole('switch', { name: 'Notifications', exact: true })
  await expect(sampleToggle).toHaveAttribute('aria-checked', 'true')
  await toggleCard.getByRole('button', { name: 'Toggle style: Standard, 1 of 3' }).click()
  await toggleCard.getByRole('radio', { name: 'Compact' }).click()
  await expect(toggleCard.getByRole('button', { name: 'Toggle style: Compact, 2 of 3' })).toBeVisible()
  await sampleToggle.click()
  await expect(sampleToggle).toHaveAttribute('aria-checked', 'false')
  await toggleCard.getByRole('button', { name: 'Open Toggle details' }).click()
  await page.getByText('Back to catalog', { exact: true }).click()
  await expect(toggleCard.getByRole('button', { name: 'Toggle style: Compact, 2 of 3' })).toBeVisible()
  await expect(sampleToggle).toHaveAttribute('aria-checked', 'false')
  await toggleCard.getByRole('button', { name: 'Expand and compare' }).click()
  await expect(sampleToggle).toHaveCount(2)
  await toggleCard.getByRole('button', { name: 'Reset Toggle' }).click()
  await expect(sampleToggle.and(page.locator('[aria-checked="true"]'))).toHaveCount(2)
  await toggleCard.getByRole('button', { name: 'Collapse' }).click()
  await expect(sampleToggle).toHaveAttribute('aria-checked', 'true')
  await expect(toggleCard.getByRole('button', { name: 'Toggle style: Standard, 1 of 3' })).toBeVisible()
  await expect(toggleCard).toBeVisible()

  const showcase = new URL(baseURL)

  showcase.searchParams.set('embed', 'true')

  await page.goto(showcase.href, { waitUntil: 'load' })

  await expect(page.getByTestId('component-showcase').getByText(`${generation} in React Native`)).toBeVisible()

  url.searchParams.set('component', 'Image')

  await page.goto(url.href, { waitUntil: 'load' })

  // Once the photo loads, react-native-web adds an inner <img> with the same alt. Its role="img" wrapper makes
  // that child presentational, so assistive technology meets one image, but getByRole would match both.
  const landscape = page.getByLabel('Violet hills under a soft sun', { exact: true })

  await expect(landscape).toBeVisible()

  await expect(landscape).toHaveRole('img')

  await expect(page.getByText('Graphic', { exact: true })).toHaveCount(0)

  await expect(page.getByRole('img', { name: 'Empty inbox' })).toHaveCount(0)

  url.searchParams.set('component', 'Tabs')

  await page.goto(url.href, { waitUntil: 'load' })

  await page.getByText('Lumen Playground', { exact: true }).waitFor()

  const tabList = page.getByRole('tablist', { name: 'Workspace views' })
  const overview = page.getByRole('tab', { name: 'Overview' })
  const activity = page.getByRole('tab', { name: 'Activity' })
  const billing = page.getByRole('tab', { name: 'Billing' })
  const panel = page.getByRole('tabpanel')

  await tabList.waitFor()

  await expect(page.getByRole('textbox', { name: 'Email address', exact: true })).toHaveCount(0)

  await expect(page.getByRole('radiogroup', { name: 'Language / Idioma', exact: true })).toHaveCount(0)

  await overview.focus()

  await page.keyboard.press('ArrowRight')

  await expect(activity).toBeFocused()

  await expect(activity).toHaveAttribute('aria-selected', 'true')

  await page.getByText('Three components updated today.', { exact: true }).waitFor()

  await page.keyboard.press('ArrowRight')

  await expect(overview).toBeFocused()

  await page.keyboard.press('ArrowLeft')

  await expect(activity).toBeFocused()

  await expect(billing).toHaveAttribute('aria-disabled', 'true')

  await expect(panel).toHaveAttribute('aria-labelledby', /.+/)

  url.searchParams.set('embed', 'true')

  await page.goto(url.href, { waitUntil: 'load' })

  await expect(page.getByRole('tablist', { name: 'Playground navigation' })).toHaveCount(0)

  // Embedded component previews isolate the requested control, like in-app details.
  await expect(page.getByRole('tablist', { name: 'Workspace views' })).toHaveCount(1)

  await expect(page.getByRole('textbox', { name: 'Email address', exact: true })).toHaveCount(0)

  url.searchParams.delete('embed')

  url.searchParams.set('component', 'Segmented control')

  await page.goto(url.href, { waitUntil: 'load' })

  const comfortable = page.getByRole('radio', { name: 'Comfortable' })
  const compact = page.getByRole('radio', { name: 'Compact' })
  const spacious = page.getByRole('radio', { name: 'Spacious' })

  await compact.click()

  await expect(compact).toHaveAttribute('aria-checked', 'true')

  await expect(spacious).toHaveAttribute('aria-disabled', 'true')

  await spacious.click({ force: true })

  await expect(compact).toHaveAttribute('aria-checked', 'true')

  await expect(comfortable).toHaveAttribute('aria-checked', 'false')

  url.searchParams.set('component', 'Radio group')

  await page.goto(url.href, { waitUntil: 'load' })

  const quiet = page.getByRole('radio', { name: 'Quiet' })

  await quiet.click()

  await expect(quiet).toHaveAttribute('aria-checked', 'true')

  url.searchParams.set('component', 'Navigation bar')

  await page.goto(url.href, { waitUntil: 'load' })

  const navigation = page.getByRole('tablist', { name: 'Primary navigation' }).last()
  const updates = navigation.getByRole('tab', { name: 'Updates' })
  const settings = navigation.getByRole('tab', { name: 'Settings' })

  await updates.click()

  await expect(updates).toHaveAttribute('aria-selected', 'true')

  await expect(settings).toHaveAttribute('aria-disabled', 'true')

  url.searchParams.set('component', 'Heatmap')

  const captureDirectory = resolve(import.meta.dirname, '../../../test-results/react-native-components')

  await mkdir(captureDirectory, { recursive: true })

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })

    await page.goto(url.href, { waitUntil: 'load' })

    const disclosure = page.getByTestId('component-heatmap').getByRole('button', { name: /View chart data/ })

    await expect(page.getByText('Weekly activity', { exact: true })).toBeVisible()

    await expect(page.getByLabel('Chart legend: -20, 0, 20', { exact: true })).toBeVisible()

    for (const theme of ['light', 'dark']) {
      const toggle = page.getByRole('button', { name: `Use ${theme} theme` })

      if (await toggle.count()) await toggle.click()

      await disclosure.scrollIntoViewIfNeeded()

      await page.screenshot({ path: resolve(captureDirectory, `heatmap-${width}-${theme}.png`) })

      if (width === 1280 && theme === 'light') {
        await page.screenshot({ path: resolve(captureDirectory, 'heatmap.png') })
      }

      const bounds = await disclosure.boundingBox()

      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width, 'Disclosure fits the viewport')

      await disclosure.focus()

      await page.keyboard.press('Enter')

      await expect(disclosure).toHaveAttribute('aria-expanded', 'true')

      await expect(page.getByText('8:00, Mon: 0', { exact: true })).toBeVisible()

      await page.getByText('14:00, Fri: Not available', { exact: true }).scrollIntoViewIfNeeded()

      await expect(page.getByText('14:00, Fri: Not available', { exact: true })).toBeVisible()

      await page.getByText('19:00, Sun: -5', { exact: true }).scrollIntoViewIfNeeded()

      await expect(page.getByText('19:00, Sun: -5', { exact: true })).toBeVisible()

      await disclosure.click()

      await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
    }
  }

  url.searchParams.set('component', 'Bullet chart')

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })

    await page.goto(url.href, { waitUntil: 'load' })

    const chart = page.getByTestId('component-bullet-chart')
    const disclosure = chart.getByRole('button', { name: /View chart data/ })

    for (const theme of ['light', 'dark']) {
      const toggle = page.getByRole('button', { name: `Use ${theme} theme` })

      if (await toggle.count()) await toggle.click()

      await chart.scrollIntoViewIfNeeded()

      await expect(chart.getByText('86%', { exact: true })).toBeVisible()

      await expect(chart.getByText('Target: 95%', { exact: true })).toBeVisible()

      const bounds = await chart.boundingBox()

      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width, 'Target chart fits the viewport')

      await page.screenshot({ path: resolve(captureDirectory, `bullet-chart-${width}-${theme}.png`) })

      if (width === 1280 && theme === 'light') {
        await page.screenshot({ path: resolve(captureDirectory, 'bullet-chart.png') })
      }

      await disclosure.focus()

      await page.keyboard.press('Enter')

      await expect(disclosure).toHaveAttribute('aria-expanded', 'true')

      await expect(chart.getByText('Value: 86%', { exact: true })).toBeVisible()

      await expect(chart.getByText('Excellent: 90%–100%', { exact: true })).toBeVisible()

      await disclosure.click()

      await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
    }
  }

  const longNote = 'A long keyboard-edited note. '.repeat(40)

  for (const viewport of [
    { height: 844, width: 390 },
    { height: 900, width: 1280 }
  ]) {
    await page.setViewportSize(viewport)

    for (const labels of [
      {
        language: 'English',
        search: 'Search records',
        edit: 'Edit record',
        note: 'Notes',
        save: 'Save',
        saved: 'Changes saved locally',
        cancel: 'Cancel'
      },
      {
        language: 'Español',
        search: 'Buscar registros',
        edit: 'Editar registro',
        note: 'Notas',
        save: 'Guardar',
        saved: 'Cambios guardados localmente',
        cancel: 'Cancelar'
      }
    ]) {
      const workspaceURL = new URL(baseURL)

      workspaceURL.searchParams.set('destination', 'examples')

      workspaceURL.searchParams.set('pattern', 'workspace')

      await page.goto(workspaceURL.href, { waitUntil: 'load' })

      await page.getByTestId('workspace-settings').click()
      await page.getByRole('radio', { name: labels.language, exact: true }).click()
      await page.keyboard.press('Escape')
      await expect(page.getByTestId('workspace-settings')).toBeFocused()

      await page.getByRole('textbox', { name: labels.search, exact: true }).fill('Lumen 200')

      await page.getByRole('button', { name: 'Lumen 200', exact: true }).click()

      const edit = page.getByRole('button', { name: labels.edit, exact: true })
      const dialog = page.getByRole('dialog', { name: labels.edit, exact: true })

      await edit.click()

      await dialog.getByRole('textbox', { name: labels.note, exact: true }).fill(longNote)

      await dialog.getByRole('button', { name: labels.save, exact: true }).click()

      await expect(dialog).toBeHidden()

      await expect(edit).toBeFocused()

      await expect(page.getByText('Lumen 200', { exact: true }).last()).toBeInViewport({ ratio: 1 })

      await expect(page.getByText(labels.saved, { exact: true })).toBeInViewport({ ratio: 1 })

      await edit.click()

      await expect(dialog.getByRole('textbox', { name: labels.note, exact: true })).toHaveValue(longNote)

      await dialog.getByRole('button', { name: labels.cancel, exact: true }).click()

      await expect(dialog).toBeHidden()
    }
  }

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })

    for (const name of ['Lollipop chart', 'Dumbbell chart']) {
      url.searchParams.set('component', name)

      await page.goto(url.href, { waitUntil: 'load' })

      const comparison = page.getByTestId(`component-${name.toLowerCase().replace(' ', '-')}`)

      await expect(comparison).toBeVisible()

      await expect(comparison.getByText('Support', { exact: true })).toBeVisible()

      const disclosure = comparison.getByRole('button', { name: 'View chart data' })

      await disclosure.focus()

      await page.keyboard.press('Enter')

      await expect(
        comparison.getByText(
          name === 'Dumbbell chart' ? 'Support. Previous: 81. Current: 74.' : 'Support. Current: 74.',
          { exact: true }
        )
      ).toBeVisible()

      const bounds = await comparison.boundingBox()

      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width)
    }
  }

  for (const [name, slug] of [
    ['Number field', 'number-field'],
    ['Time field', 'time-field'],
    ['Autocomplete', 'autocomplete'],
    ['Password field', 'password-field'],
    ['Input OTP', 'input-otp'],
    ['Image comparison', 'image-comparison']
  ]) {
    url.searchParams.set('component', name)

    url.searchParams.set('embed', 'true')

    await page.goto(url.href, { waitUntil: 'load' })

    await expect(page.getByTestId(`component-${slug}`)).toBeVisible()

    await expect(page.getByLabel('Email address', { exact: true })).toHaveCount(0)

    await expect(page.getByLabel('Invalid project slug', { exact: true })).toHaveCount(0)
  }
} finally {
  await browser.close()
}

process.stdout.write(
  'React Native web accessibility canary passed, including charts in both themes and English/Spanish long-note editing at phone and desktop sizes.\n'
)
