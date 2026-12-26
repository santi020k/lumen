import { createLumenDotDrawingPath as studioPath } from '@santi020k/lumen-core'
import { expect, test } from 'vitest'
import { studioCode } from './dot-studio.js'
import { decodeScenes, encodeScenes, maxStudioScenes, readScene, sceneSnapshot } from './dot-studio-scenes.js'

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

test('a sequence preserves edits and shares only the selected sources', () => {
  const field = readScene(new URLSearchParams('mode=field&pattern=orbit&speed=0.5&cells=ffff&word=hidden'))
  const text = readScene(new URLSearchParams('mode=text&word=Lu%26men&effect=wipe&duration=900'))
  const draw = readScene(new URLSearchParams(`mode=draw&cells=${'zz'.repeat(1296)}`))
  const hash = encodeScenes([field, text, draw, draw, draw, draw])

  expect(hash.startsWith('#mode=field')).toBe(true)
  expect(hash).not.toContain('hidden')
  expect(hash).not.toContain('ffff')
  expect(decodeScenes(hash)).toEqual([{ ...field, word: 'Lumen', cells: '' }, text, draw, draw, draw, draw])
  expect(sceneSnapshot(text)).toContain('Lu&amp;men')
})

test('incoming presets cap the number, timing and size of scenes', () => {
  const scenes = decodeScenes(
    `#mode=draw&duration=Infinity&cells=zz!&effect=slide${'&next=mode%3Dtext'.repeat(100000)}`
  )
  expect(scenes).toHaveLength(maxStudioScenes)
  expect(scenes[0]).toMatchObject({ cells: '', duration: 600, effect: 'fade' })
  expect(decodeScenes('#mode=text&word=hola')[0]?.word).toBe('hola')
})
