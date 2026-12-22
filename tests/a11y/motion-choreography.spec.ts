import { readFile } from 'node:fs/promises'

import { expect, type Page, test } from '@playwright/test'

import { chooseMotionOption } from '../motion/playground-controls.js'

const openPicker = async (page: Page) => {
  await page.goto('/docs/motion-playground#motion-choreography')
  await expect(page.locator('[data-motion-playground]')).toHaveAttribute('data-ui-motion', /^(system|reduce)$/u)
  const picker = page.getByRole('region', { name: 'Motion choreography' })
  await expect(picker.getByRole('button', { name: 'Replay sequence' })).toBeEnabled()
  return picker
}

test('replay staggers the choices before the cover uses the selected preset, duration and intensity', async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const picker = await openPicker(page)
  await chooseMotionOption(page, 'Presence preset', 'Scale')
  await chooseMotionOption(page, 'Duration', 'Scene · 1000 ms')
  await chooseMotionOption(page, 'Motion preference', 'Expressive')

  const stages = await picker.evaluate(async root => {
    const replay = root.querySelector<HTMLButtonElement>('[data-replay]')
    const preview = root.querySelector('[data-proof]')
    if (!replay || !preview) throw new Error('Missing replay or cover preview')

    replay.click()
    const rows = [...root.querySelectorAll('[data-choice]')].flatMap(row => row.getAnimations())
    const delays = rows.map(animation => animation.effect?.getTiming().delay)
    const waiting = getComputedStyle(preview).opacity

    // Finish the three entrances without waiting for a wall-clock delay.
    for (const animation of rows) animation.finish()
    await Promise.all(rows.map(animation => animation.finished))
    const effect = preview.getAnimations()[0]?.effect
    return {
      delays,
      waiting,
      duration: effect?.getTiming().duration,
      start: effect instanceof KeyframeEffect ? effect.getKeyframes()[0]?.transform : undefined
    }
  })
  expect(stages).toEqual({ delays: [0, 60, 120], waiting: '0', duration: 1200, start: 'scale(0.96)' })

  await picker.getByRole('button', { name: 'Replay sequence' }).press('Enter')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(picker.locator('[data-proof]')).toHaveCSS('opacity', '1')
  await expect(picker.locator('[data-ui-motion-key]')).toHaveCount(0)
})

test('keyboard selection cancels replay without replacing the draft or moving focus', async ({ page }) => {
  const picker = await openPicker(page)
  const replay = picker.getByRole('button', { name: 'Replay sequence' })
  const status = picker.getByRole('status')
  await chooseMotionOption(page, 'Duration', 'Scene · 1000 ms')
  await replay.press('Enter')
  await replay.press('Enter')
  await picker.getByRole('radio', { name: 'The tide line' }).press('ArrowDown')
  const pass = picker.getByRole('radio', { name: 'Over the pass' })
  await expect(pass).toBeChecked()
  await expect(pass).toBeFocused()
  await expect(picker.getByRole('img')).toHaveAccessibleName(/stone path/u)
  await expect(status).toHaveText('No cover set.')

  await picker.getByRole('button', { name: 'Set cover' }).press('Enter')
  await expect(picker.getByRole('button', { name: 'Remove cover' })).toBeFocused()
  await expect(status).toContainText('Over the pass')
  await replay.press('Enter')
  await pass.press('ArrowDown')
  await expect(picker.getByRole('img')).toHaveAccessibleName(/purple lake/u)
  await expect(status).toContainText('Over the pass')
  await chooseMotionOption(page, 'Motion preference', 'Reduce motion')
  await expect(picker.locator('[data-proof]')).toHaveCSS('opacity', '1')
  await picker.getByRole('button', { name: 'Set cover' }).click()
  await expect(status).toContainText('Still water')
  await picker.getByRole('button', { name: 'Remove cover' }).click()
  await expect(status).toHaveText('No cover set.')
})

test('both reduced motion settings skip the sequence and leave the source available on phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const picker = await openPicker(page)
  const replay = picker.getByRole('button', { name: 'Replay sequence' })
  const animations = () => picker.evaluate(root => root.getAnimations({ subtree: true }).length)
  await replay.click()
  expect(await animations()).toBe(0)
  await chooseMotionOption(page, 'Motion preference', 'Reduce motion')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await replay.click()
  await picker.getByRole('radio', { name: 'Still water' }).check()
  await picker.getByRole('button', { name: 'Set cover' }).click()
  await expect(picker.getByRole('status')).toContainText('Still water')
  expect(await animations()).toBe(0)
  expect(await picker.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)

  const file = new URL('../../apps/docs/src/components/MotionCoverPicker.astro', import.meta.url)
  const source = await readFile(file, 'utf8')
  const copy = picker.getByRole('button', { name: 'Copy Astro source' })
  await expect(copy).toHaveAttribute('data-copy-value', source.trim())
})
