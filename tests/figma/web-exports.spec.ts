import { expect, test } from '@playwright/test'

for (const [platform, prefix, version, port] of [
  ['astro', '', '7.2.0', 4768],
  ['react', 'workspace/', '7.2.0', 4768],
  ['elements', 'workspace/', '7.2.0', 4768],
  ['astro', '', '7.1.0', 4767],
  ['react', '', '7.1.0', 4767],
  ['elements', '', '7.1.0', 4767],
  ['astro', '', '7.0.0', 4766],
  ['react', '', '7.0.0', 4766],
  ['elements', '', '7.0.0', 4766],
  ['astro', '', '6.2.0', 4765],
  ['react', '', '6.2.0', 4765],
  ['elements', '', '6.2.0', 4765],
  ['astro', '', '6.0.0', 4764],
  ['react', '', '6.0.0', 4764],
  ['elements', '', '6.0.0', 4764],
  ['astro', '', '5.0.0', 4762],
  ['react', '', '5.0.0', 4762],
  ['elements', '', '5.0.0', 4762],
  ['react', 'workspace/', '5.0.0', 4762],
  ['elements', 'workspace/', '5.0.0', 4762]
] as const) {
  test(`static ${prefix}${platform} ${version} export renders at mobile and desktop sizes`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`http://127.0.0.1:${port}/${prefix}${platform === 'astro' ? '' : `${platform}/`}static/`)
      await expect(page.getByRole('heading', { name: 'Static card' })).toBeVisible()
      await expect(page.getByText('Static content')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      if (platform === 'astro') expect(await page.locator('script').count()).toBe(0)
      if (platform === 'elements') {
        expect(
          await page
            .locator('lumen-card, lumen-card *')
            .evaluateAll(nodes =>
              nodes
                .filter(node => node.localName.startsWith('lumen-') && !node.matches(':defined'))
                .map(node => node.localName)
            )
        ).toEqual([])
      }
    }
    expect(errors).toEqual([])
  })
}

const supportsPalettes = (version: string) => version.startsWith('7.') || version.startsWith('6.')

// The interactive consumers export santi020k for 4.4.0 and santi020k Mono for v6 and v7 Elements.
const brandFamily = (platform: 'react' | 'elements', version: string) => {
  if (version === '4.4.0') return 'santi020k'

  return supportsPalettes(version) && platform === 'elements' ? 'santi020k-mono' : null
}

// The React 7.1 and 7.2 consumers apply their generated palette over the Dots preset introduced in 7.1.
const namedPreset = (version: string) => (version === '7.1.0' || version === '7.2.0' ? 'dots' : 'paper')

// 7.2.0 builds against the workspace adapters; 7.1.0 and older pin their published adapters.
for (const platform of ['react', 'elements'] as const) {
  for (const [version, port, prefix] of [
    ['7.2.0', 4768, 'workspace/'],
    ['7.1.0', 4767, ''],
    ['7.0.0', 4766, ''],
    ['6.2.0', 4765, ''],
    ['6.0.0', 4764, ''],
    ['5.0.0', 4762, ''],
    ['4.4.0', 4763, ''],
    ['5.0.0', 4762, 'workspace/']
  ] as const) {
    test(`generated ${prefix}${platform} export works with Lumen ${version}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
      await page.goto(`http://127.0.0.1:${port}/${prefix}${platform}/`)
      const input = page.getByRole('textbox', { name: 'Workspace name' })
      await input.fill('Edited workspace')
      await expect(input).toHaveAccessibleDescription('Shown to everyone in your workspace.')
      await expect(page.getByRole('heading', { name: 'Workspace settings' })).toBeVisible()
      if (supportsPalettes(version)) {
        if (platform === 'react') await expect(page.locator('html')).toHaveAttribute('data-lumen-palette', 'field')
        await expect(page.getByRole('button', { name: 'Remove item' })).toHaveClass(/ui-button--tone-danger/u)
        await expect(page.getByRole('button', { name: 'Confirm changes' })).toHaveClass(/ui-button--tone-success/u)
      }
      await page.getByRole('tab', { name: 'Profile' }).press('ArrowRight')
      await expect(page.getByRole('tab', { name: 'Team' })).toBeFocused()
      await expect(page.getByRole('tabpanel', { name: 'Team' })).toContainText('details content')
      await expect(page.getByRole('tab', { name: 'npm', exact: true })).toHaveAttribute('aria-selected', 'true')
      await page.getByRole('tab', { name: 'yarn' }).click()
      await expect(page.getByRole('tabpanel', { name: 'yarn' })).toContainText('yarn install')
      await expect(page.getByRole('button', { name: 'Copy release sample' })).toBeVisible()
      const sample = page.locator('code').filter({ hasText: 'throw Error("injected")' })
      expect(await sample.textContent()).toBe(
        '</code><script>throw Error("injected")</script>\n{expression} & "quoted"'
      )
      await expect(page.getByRole('textbox', { name: 'Review input label' })).toHaveAttribute(
        'placeholder',
        '" autofocus onfocus="throw Error(1)'
      )
      await expect(page.getByText('Release 3', { exact: true })).toBeVisible()
      const trigger = page.getByRole('button', { name: 'Open dialog' })
      await trigger.click()
      const dialog = page.getByRole('dialog', { name: 'Archive workspace' })
      await expect(dialog).toBeVisible()
      const nativeDialog = page.locator('dialog')
      // The browser restores focus synchronously and dispatches close in a later rendering step.
      // Both adapters finish their own focus handling in that event.
      await nativeDialog.evaluate(element => {
        let closed = 0
        element.addEventListener('close', () => {
          element.setAttribute('data-test-close-count', String(++closed))
        })
      })
      const cancel = dialog.getByRole('button', { name: 'Cancel' })
      await expect(cancel).toBeFocused()
      await cancel.click()
      await expect(nativeDialog).toHaveAttribute('data-test-close-count', '1')
      await expect(dialog).not.toBeVisible()
      await expect(trigger).toBeFocused()
      await trigger.press('Enter')
      await expect(dialog).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(nativeDialog).toHaveAttribute('data-test-close-count', '2')
      await expect(dialog).not.toBeVisible()
      await expect(trigger).toBeFocused()
      const html = page.locator('html')
      const brand = brandFamily(platform, version)
      await expect(html).toHaveAttribute(
        brand ? 'data-theme' : 'data-lumen-preset',
        brand ? `${brand}-dark` : namedPreset(version)
      )
      const toggle = page.getByRole(platform === 'elements' && !brand ? 'switch' : 'button', {
        name: 'Toggle color theme'
      })
      await toggle.press('Enter')
      await expect(html).toHaveAttribute('data-theme', brand ? `${brand}-light` : 'dark')
      if (platform === 'react' && !brand) {
        for (const [initial, expected] of [
          ['lumen-dark', 'lumen-light'],
          ['santi020k-light', 'santi020k-dark']
        ] as const) {
          await html.evaluate((root, theme) => {
            root.setAttribute('data-theme', theme)
          }, initial)
          await toggle.press('Enter')
          await expect(html).toHaveAttribute('data-theme', expected)
          await toggle.press('Enter')
          await expect(html).toHaveAttribute('data-theme', initial)
        }
        await html.evaluate(root => {
          root.setAttribute('data-lumen-scheme', 'dark')
        })
        await toggle.press('Enter')
        await expect(html).toHaveAttribute('data-lumen-scheme', 'light')
        await expect(html).toHaveAttribute('data-theme', 'santi020k-light')
      }
      if (platform === 'elements') {
        expect(
          await page
            .locator('lumen-stack *')
            .evaluateAll(nodes =>
              nodes
                .filter(node => node.localName.startsWith('lumen-') && !node.matches(':defined'))
                .map(node => node.localName)
            )
        ).toEqual([])
      }
      expect(errors).toEqual([])
    })
  }
}

test('switches framework, downloads the selected starter and clears stale output', async ({ page }) => {
  await page.goto('/')
  for (const [label, extension, pkg] of [
    ['React', 'tsx', 'react'],
    ['Web Components', 'html', 'elements']
  ] as const) {
    await page.getByRole('combobox', { name: 'Export target' }).click()
    await page.getByRole('option', { name: label, exact: true }).click()
    await expect(page.getByRole('tablist', { name: 'Conversion output' })).toHaveCount(0)
    await page.getByRole('combobox', { name: 'Target version' }).click()
    await page.getByRole('option', { name: `Lumen 4.4.0 · ${label} 4.3.0` }).click()
    await page.getByRole('button', { name: 'Inspect selection' }).click()
    await page.getByRole('button', { name: 'Open handoff' }).click()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Save starter' }).click()
    expect((await download).suggestedFilename()).toBe(`LumenSelection.${extension}`)
    await page.getByRole('tab', { name: 'Install' }).click()
    await expect(page.getByRole('tabpanel')).toContainText(`@santi020k/lumen-${pkg}/styles.css`)
    const setup = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Save install file' }).click()
    expect((await setup).suggestedFilename()).toBe('lumen-setup.js')
    await page.getByRole('tab', { name: 'AI handoff' }).click()
    await expect(page.getByRole('tabpanel')).toContainText(`@santi020k/lumen-${pkg} 4.3.0`)
    await page.getByRole('button', { name: 'Back to review' }).click()
    await page.getByRole('button', { name: 'Back to setup' }).click()
  }
})
