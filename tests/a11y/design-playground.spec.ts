import { expect, type Page, test } from '@playwright/test'

const path = '/guides/design-playground'

const openPlayground = async (page: Page, url = path) => {
  await page.goto(url)
  const editor = page.locator('#design-editor')
  await expect(editor).toHaveAttribute('data-ready', 'true')
  return editor
}

test('keyboard edits override a direction and reset restores its composition and measurements', async ({ page }) => {
  const editor = await openPlayground(page)
  const directions = editor.getByRole('group', { name: 'Art direction' })
  const layout = editor.getByRole('combobox', { name: 'Composition' })
  const radius = editor.getByRole('slider', { name: 'Corner radius' })
  const photo = editor.getByRole('article').getByRole('img').first()
  await expect(layout).toHaveText('Spread')
  await directions.getByRole('radio', { name: 'Editorial' }).press('ArrowLeft')
  const swiss = directions.getByRole('radio', { name: 'Swiss' })
  await expect(swiss).toBeFocused()
  await expect(swiss).toBeChecked()
  await expect(layout).toHaveText('Gallery')

  await layout.press('End')
  await expect(editor.getByRole('option', { name: 'Index' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(layout).toBeFocused()
  await expect(layout).toHaveText('Index')
  await radius.press('End')
  await expect(radius).toHaveAttribute('aria-valuetext', '32px')
  await expect(photo).toHaveCSS('border-radius', '32px')
  await editor.getByRole('button', { name: 'Reset this direction' }).press('Enter')
  await expect(swiss).toBeChecked()
  await expect(layout).toHaveText('Gallery')
  await expect(radius).toHaveAttribute('aria-valuetext', '0px')
  await expect(photo).toHaveCSS('border-radius', '0px')
})

test('phone preview stacks the gallery on a wide screen and preserves reading order', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  const editor = await openPlayground(page, `${path}?direction=Swiss`)
  const journal = editor.getByRole('article', { name: 'Traverse field journal' })
  const photos = journal.getByRole('img')
  const rows = () => photos.evaluateAll(items => new Set(items.map(item => item.getBoundingClientRect().top)).size)
  await expect(photos).toHaveCount(3)
  expect(await rows()).toBe(1)
  await editor.getByRole('radio', { name: 'Phone' }).check()
  expect(await rows()).toBe(3)
  await expect(journal.getByRole('link')).toHaveText(['Salt in the air', 'Over the pass', 'A mirror of peaks'])
  expect(await journal.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  await editor.getByRole('radio', { name: 'Fit' }).check()
  expect(await rows()).toBe(1)
})

test('narrow screens fit all directions and respect reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const editor = await openPlayground(page)
  const choices = editor.getByRole('group', { name: 'Art direction' }).getByRole('radio')
  await expect(choices).toHaveCount(7)
  for (const choice of await choices.all()) {
    await choice.check()
    const fits = await editor.evaluate(element => {
      const bounds = element.getBoundingClientRect()
      return bounds.left >= 0 && bounds.right <= innerWidth && element.scrollWidth <= element.clientWidth
    })
    expect(fits, await choice.inputValue()).toBe(true)
  }
  await editor.getByRole('radio', { name: 'Playful' }).check()
  const journal = editor.getByRole('article')
  await journal.getByRole('link').first().hover()
  await expect(journal.getByRole('img').first()).toHaveCSS('transform', 'none')
})

test('exports retain notes only in the brief and settings links restore custom values', async ({ page }) => {
  const editor = await openPlayground(page, `${path}?direction=Boutique&layout=Index&campaign=private#notes`)
  const task = editor.getByRole('textbox', { name: 'Audience and task' })
  const evidence = editor.getByRole('textbox', { name: 'Existing design' })
  const source = editor.locator('#design-source')
  const download = editor.getByRole('link', { name: 'Download' })
  await task.fill('Plan a private walk')
  await evidence.fill('Keep the members page')
  await editor.getByRole('slider', { name: 'Spacing' }).press('End')
  const brief = await source.inputValue()
  expect(brief).toContain('Plan a private walk')
  expect(brief).toContain('Keep the members page')

  for (const [format, filename, sample] of [
    ['CSS', 'field-journal.css', '--journal-gap: 2.5rem'],
    ['Astro', 'FieldJournal.astro', '@santi020k/lumen-astro'],
    ['JSON', 'design.json', '"gap": 40']
  ] as const) {
    await editor.getByRole('radio', { name: format, exact: true }).check()
    await expect(source).toHaveAccessibleName(filename)
    await expect(download).toHaveAttribute('download', filename)
    const text = await source.inputValue()
    expect(text).toContain(sample)
    expect(text).not.toContain('Plan a private walk')
    expect(text).not.toContain('Keep the members page')
  }

  await editor.getByRole('radio', { name: 'Brief' }).check()
  await expect(source).toHaveValue(brief)
  const copy = editor.getByRole('button', { name: 'Copy settings link' })
  const url = new URL((await copy.getAttribute('data-copy-value')) ?? '')
  expect(url.origin).toBe(new URL(page.url()).origin)
  expect(url.pathname).toBe(path)
  expect(url.hash).toBe('')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    direction: 'Boutique',
    layout: 'Index',
    density: 'Airy',
    elevation: 'Low',
    motion: 'Subtle',
    type: '90',
    width: '46',
    gap: '40',
    radius: '8'
  })
  await openPlayground(page, url.href)
  await expect(editor.getByRole('combobox', { name: 'Composition' })).toHaveText('Index')
  await expect(editor.getByRole('slider', { name: 'Spacing' })).toHaveValue('40')
  await expect(evidence).toHaveValue('')
})
