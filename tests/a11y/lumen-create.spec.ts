import { expect, test } from '@playwright/test'

test('a restored appearance workbench keeps its controls and hands supported colors to Create', async ({ page }) => {
  const appearance = new URLSearchParams({
    'data-ui-theme-preset': 'custom',
    'data-ui-theme-mode': 'generated',
    'data-ui-theme-scheme': 'dark',
    'theme-brand-hue': '190',
    'theme-accent-hue': '40',
    'theme-font-family': 'serif',
    'theme-elevation': 'flat',
    'theme-density': 'compact'
  })

  await page.goto(`/docs/theme-playground#${appearance}`)

  await expect(page.locator('[data-theme-playground]')).toHaveAttribute('data-ui-theme-builder-bound', 'true')

  await expect(page.locator('#theme-font-family')).toHaveValue('serif')

  await expect(page.locator('#theme-elevation')).toHaveValue('flat')

  await expect(page.locator('#theme-density')).toHaveValue('compact')

  const preview = page.locator('#theme-playground-preview')

  await expect(preview).toHaveCSS('--ui-font', 'ui-serif, Georgia, serif')

  await expect(preview).toHaveCSS('--ui-shadow-md', 'none')

  await expect(preview).toHaveAttribute('data-ui-density', 'compact')

  await expect(preview).toHaveCSS('color-scheme', 'dark')

  await expect(preview).toHaveCSS('--brand', /^190 /u)

  const handoff = page.getByRole('link', { name: 'Start with these base colors' })

  await expect(handoff).toHaveAttribute(
    'href',
    '/create?framework=astro&theme=custom&template=blank&scheme=dark&hue=190&accentHue=40'
  )

  await expect(page.getByText('Transfer the preset or generated hues to a starter.', { exact: false })).toContainText(
    'Density applies only to this preview.'
  )

  await handoff.click()

  await expect(page.getByRole('textbox', { name: 'Preview command' })).toHaveValue(
    /--framework astro --theme custom --template blank --scheme dark --hue 190 --accent-hue 40/
  )

  await expect(page.locator('[data-create-preview]')).toHaveAttribute('data-lumen-scheme', 'dark')
})

test('Create restores a shared configuration and generates its exact command', async ({ page }) => {
  await page.goto('/create?framework=react&theme=custom&template=analytics-dashboard&scheme=dark&hue=190&accentHue=40')
  const command = page.getByRole('textbox', { name: 'Preview command' })

  await expect(command).toHaveValue(
    /--framework react --theme custom --template analytics-dashboard --scheme dark --hue 190 --accent-hue 40/
  )

  await expect(page.locator('[data-create-preview]')).toHaveAttribute('data-lumen-scheme', 'dark')

  await page.getByLabel('Brand hue', { exact: true }).fill('210')

  await expect(command).toHaveValue(/--hue 210/)

  await expect(page).toHaveURL(/hue=210/)

  await page.getByRole('button', { name: 'Continue', exact: true }).click()

  await expect(page.locator('[data-create-preview-status]')).toContainText('Your preview is ready')
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`Create copy actions show specific feedback with ${reducedMotion} motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (value: string) => {
            document.documentElement.dataset.copiedValue = value

            return Promise.resolve()
          }
        }
      })
    })

    await page.goto('/create?theme=custom&hue=190')
    await page.getByLabel('Brand hue', { exact: true }).fill('210')

    const share = page.locator('[data-create-share]')
    const command = page.locator('[data-create-copy]')

    for (const button of [share, command]) {
      await expect(button).toHaveAttribute('data-ui-copy-button-bound', 'true')
    }

    await share.focus()
    await page.keyboard.press('Enter')
    await expect(share).toHaveAttribute('data-state', 'copied')
    await expect(share).toHaveAccessibleName('Configuration link copied')
    await expect(share).toContainText('Configuration link copied')
    await expect(share).toBeFocused()
    await expect(command).toHaveAttribute('data-state', 'idle')
    await expect(page.locator('html')).toHaveAttribute('data-copied-value', page.url())

    await command.focus()
    await page.keyboard.press('Enter')
    await expect(command).toHaveAttribute('data-state', 'copied')
    await expect(command).toHaveAccessibleName('Preview command copied')
    await expect(command.locator('[data-slot="copy-copied"]')).toBeVisible()
    await expect(command).toBeFocused()
    await expect(page.locator('html')).toHaveAttribute(
      'data-copied-value',
      await page.getByRole('textbox', { name: 'Preview command', exact: true }).inputValue()
    )
    await expect(command.locator('[data-slot="copy-copied"]')).toHaveCSS(
      'animation-name',
      reducedMotion === 'reduce' ? 'none' : 'ui-copy-button-feedback'
    )

    await expect(command).toHaveAttribute('data-state', 'idle')
    await expect(command).toHaveAccessibleName('Copy preview command')
  })
}

test('clipboard denial exposes local recovery without moving focus or changing the setup command', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new Error('Clipboard unavailable'))
      }
    })
  })

  await page.goto('/create?framework=swiftui&theme=paper&scheme=dark')
  const command = page.getByRole('textbox', { name: 'Preview command' })
  const original = await command.inputValue()

  const share = page.locator('[data-create-share]')

  await expect(share).toHaveAttribute('data-ui-copy-button-bound', 'true')

  await share.focus()

  await page.keyboard.press('Enter')
  const recovery = page.getByRole('textbox', { name: 'Copy configuration link manually' })

  await expect(share).toHaveAttribute('data-state', 'error')

  await expect(share).toHaveAccessibleName('Could not copy configuration link')

  await expect(recovery).toHaveValue(/\/create\?framework=swiftui&theme=paper&template=blank&scheme=dark/)

  await expect(share).toBeFocused()

  await expect(command).toHaveValue(original)

  await recovery.focus()

  expect(
    await recovery.evaluate(element =>
      element instanceof HTMLTextAreaElement ? element.selectionEnd - element.selectionStart : 0
    )
  ).toBe((await recovery.inputValue()).length)

  await page.getByRole('button', { name: 'Copy preview command' }).click()

  await expect(page.locator('[data-create-copy]')).toHaveAttribute('data-state', 'error')

  await expect(page.getByRole('textbox', { name: 'Copy preview command manually' })).toHaveValue(original)

  await expect(recovery).toHaveValue(/\/create\?framework=swiftui/)
})

test('native templates expose their actual output and reject unsupported combinations', async ({ page }) => {
  await page.goto('/create?framework=compose&theme=paper')

  await expect(page.locator('[data-create-output-note]')).toContainText('Compose screen and dependency snippet')

  await expect(page.locator('[data-create-platform-note]')).toContainText('web preview')

  await page.goto('/create?framework=compose&theme=custom&hue=190')

  await expect(page.locator('[data-create-status]')).toContainText('Custom hue export currently targets web')

  await expect(page.getByRole('textbox', { name: 'Preview command' })).toHaveValue('')

  await expect(page.getByRole('button', { name: 'Copy configuration link' })).toBeDisabled()

  await expect(page.getByRole('button', { name: 'Copy preview command' })).toBeDisabled()
})

for (const width of [390, 1440]) {
  test(`Create remains usable without overflow at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 })

    await page.goto('/create?framework=react-native&theme=glass&scheme=dark')

    await expect(page.getByRole('textbox', { name: 'Preview command' })).toHaveValue(/--framework react-native/)

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    await page.screenshot({ path: testInfo.outputPath(`create-${width}.png`), fullPage: true })
  })
}
