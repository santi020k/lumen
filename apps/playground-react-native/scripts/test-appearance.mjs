import assert from 'node:assert/strict'

import { chromium, expect } from '@playwright/test'
import { auraTheme } from '@santi020k/lumen-react-native/themes/aura'
import { monoTheme } from '@santi020k/lumen-react-native/themes/mono'
import { santi020kTheme } from '@santi020k/lumen-react-native/themes/santi020k'
import { studioTheme } from '@santi020k/lumen-react-native/themes/studio'

const rgb = value => {
  const channels = [1, 3, 5].map(index => Number.parseInt(value.slice(index, index + 2), 16))

  return `rgb(${channels.join(', ')})`
}

const baseURL = process.env.LUMEN_REACT_NATIVE_URL ?? 'http://127.0.0.1:8081/'
const evidenceDirectory = process.env.LUMEN_APPEARANCE_EVIDENCE
const browser = await chromium.launch()

try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { height: 900, width } })
    const url = new URL(baseURL)

    url.searchParams.set('destination', 'settings')

    url.searchParams.set('scheme', 'light')

    await page.goto(url.href)

    const note = page.getByRole('textbox', { name: 'Release note' })

    await note.fill('Keep my appearance review draft')

    const scenarios = ['Light', 'Dark'].flatMap(scheme =>
      [
        'Lumen',
        'Classic',
        'Glass',
        'Paper',
        'Luminous',
        'Voltage',
        'Signal',
        'Studio',
        'Mono',
        'Aura',
        'Dots',
        'santi020k'
      ].map(preset => ({
        preset,
        scheme
      }))
    )

    for (const { preset, scheme } of scenarios) {
      await page.getByRole('radio', { name: scheme, exact: true }).click()

      const option = page.getByRole('radio', { name: preset, exact: true })

      await option.focus()

      await page.keyboard.press('Enter')

      await expect(option).toHaveAttribute('aria-checked', 'true')

      await expect(
        page.getByRole('radiogroup', { name: 'Playground theme' }).getByRole('radio', { checked: true })
      ).toHaveCount(1)

      await expect(note).toHaveValue('Keep my appearance review draft')

      if (preset === 'santi020k') {
        const mode = scheme === 'Dark' ? 'dark' : 'light'
        const colors = santi020kTheme[mode]
        const action = page.getByRole('button', { name: 'Validate note' })

        await expect(action).toHaveCSS('background-color', rgb(colors.ink))

        await expect(action.getByText('Validate note')).toHaveCSS('color', rgb(colors.surface))

        await note.fill('')

        await action.click()

        const errorColor = mode === 'light' ? colors.ink : colors.danger

        await expect(page.getByText('A release note is required.')).toHaveCSS('color', rgb(errorColor))

        await note.fill('Keep my appearance review draft')
      }

      if (preset === 'Studio' || preset === 'Mono') {
        // Both themes fill primary actions with ink and keep the on-brand label.
        const theme = preset === 'Studio' ? studioTheme : monoTheme
        const colors = theme[scheme === 'Dark' ? 'dark' : 'light']
        const action = page.getByRole('button', { name: 'Validate note' })

        await expect(action).toHaveCSS('background-color', rgb(colors.ink))

        await expect(action.getByText('Validate note')).toHaveCSS('color', rgb(colors.onBrand))
      }

      if (preset === 'Aura') {
        // Aura draws its three-stop gradient over a brand-solid fallback and keeps the on-brand label.
        const mode = scheme === 'Dark' ? 'dark' : 'light'
        const colors = auraTheme[mode]
        const action = page.getByRole('button', { name: 'Validate note' })
        const gradient = `linear-gradient(135deg, ${auraTheme.brandGradient[mode].map(rgb).join(', ')})`

        await expect(action).toHaveCSS('background-color', rgb(colors.brandSolid))

        // One decorative layer inside the action draws the CSS gradient over the solid fill.
        const images = await action.evaluate(element =>
          [...element.querySelectorAll('div')]
            .map(child => getComputedStyle(child).backgroundImage)
            .filter(image => image !== 'none')
        )

        assert.deepEqual(images, [gradient])

        await expect(action.getByText('Validate note')).toHaveCSS('color', rgb(colors.onBrand))
      }

      const canvas = await page.locator('body').evaluate(element => element.scrollWidth)

      assert.ok(canvas <= width, `Settings overflow at ${width}px with ${preset}`)

      if (evidenceDirectory) {
        await page.screenshot({
          fullPage: true,
          path: `${evidenceDirectory}/after-${width}-${scheme.toLowerCase()}-${preset}.png`
        })
      }
    }

    for (const preset of [
      'lumen',
      'classic',
      'glass',
      'paper',
      'luminous',
      'voltage',
      'signal',
      'studio',
      'mono',
      'aura',
      'dots',
      'santi020k'
    ]) {
      url.searchParams.set('theme', preset)

      await page.goto(url.href)

      await expect(page.getByTestId(`theme-swatch-${preset}`)).toHaveAttribute('aria-checked', 'true')
    }

    await page.getByRole('radio', { name: 'Dark', exact: true }).click()

    await expect(page.getByText('Harbor is using dark mode.')).toBeVisible()

    await page.getByRole('radio', { name: 'Always light' }).click()

    await expect(page.getByText('Harbor is using light mode.')).toBeVisible()

    const trigger = page.getByRole('button', { name: 'Edit preview note' })

    await trigger.click()

    const sheetNote = page.getByRole('textbox', { name: 'Harbor note' })

    await sheetNote.fill('A local draft')

    await page.getByRole('button', { name: 'Done', exact: true }).click()

    await trigger.click()

    await expect(sheetNote).toHaveValue('A local draft')

    await page.getByRole('button', { name: 'Done', exact: true }).click()

    await page.close()
  }
} finally {
  await browser.close()
}
