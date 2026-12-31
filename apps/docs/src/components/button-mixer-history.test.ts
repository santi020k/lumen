import { expect, test } from 'vitest'
import { parseColor, worstContrast } from './button-mixer-contrast'
import { fixContrast } from './button-mixer-fix'
import { createHistory } from './button-mixer-history'

test('undo groups continuous edits and branches after a new change', () => {
  const value = { tokens: { radius: 4 } }
  const history = createHistory(value)
  value.tokens.radius = 10
  history.record(value, 'drag')
  value.tokens.radius = 13
  history.record(value, 'drag')
  history.endGroup()
  expect(history.move(false)?.tokens.radius).toBe(4)
  expect(history.canUndo).toBe(false)
  expect(history.move(true)?.tokens.radius).toBe(13)
  history.move(false)
  history.record({ tokens: { radius: 20 } })
  expect(history.canRedo).toBe(false)
})

test('a correction preserves passing colors and adjusts the fill only when necessary', () => {
  const good = { from: '#ffffff', to: '#ffffff', ink: '#000000', border: '#123456' }
  expect(fixContrast(good)).toEqual(good)
  for (const to of ['#ffffff', '#000000']) {
    const fixed = fixContrast({ ...good, to, ink: '#eeeeee' })
    const fromColor = parseColor(fixed.from)
    const toColor = parseColor(fixed.to)
    const text = parseColor(fixed.ink)
    if (!fromColor || !toColor || !text) throw new Error('Expected valid colors')
    expect(worstContrast(text, [fromColor, toColor], fromColor)).toBeGreaterThanOrEqual(4.5)
    expect(fixed.border).toBe(good.border)
    expect(fixed.from === good.from && fixed.to === to).toBe(to === '#ffffff')
  }
})
