import { createLumenDotDrawingPath as studioPath } from '@santi020k/lumen-core'
import { expect, test } from 'vitest'
import { studioCode } from './dot-studio.js'

const state = {
  mode: 'text',
  word: 'A" <b>&',
  target: 'elements',
  tone: 'brand',
  speed: 1,
  cells: '0azz',
  pattern: 'spectrum'
}

test('user words stay in a single attribute in HTML and JSX', () => {
  expect(studioCode(state)).toContain('text="A&quot; &lt;b&gt;&amp;"')
  expect(studioCode({ ...state, target: 'react' })).toContain(`text={${JSON.stringify(state.word)}}`)
})

test('the editor only emits paths from valid, unique coordinates', () => {
  expect(studioPath('0a0azz<><>')).toBe('M0 10h1v1h-1ZM35 35h1v1h-1Z')
  expect(studioPath(`${'!!'.repeat(50_000)}aa`)).toBe('')
  const code = studioCode({ ...state, mode: 'draw' })

  expect(code).toContain('view-box="0 0 36 36"')
  expect(code).toContain(`path="${studioPath(state.cells)}"`)
})
