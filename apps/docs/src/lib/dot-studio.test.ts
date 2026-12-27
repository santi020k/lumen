import { createLumenDotDrawingPath as studioPath } from '@santi020k/lumen-core'
import { readDotProject } from '@santi020k/lumen-core/dot-studio'
import { expect, test } from 'vitest'
import { compositionCode, studioCode } from './dot-studio.js'
import {
  decodePresetQuery,
  decodeScenes,
  encodeScenes,
  maxStudioScenes,
  presetHref,
  readScene,
  sceneSnapshot
} from './dot-studio-scenes.js'

import { motionScenes, projectFor, sceneFromArt } from './studio-presets.js'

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

test('the six-scene preset, keys, text and sampled sources survive a project round trip', () => {
  const scenes = [
    {
      ...sceneFromArt({
        pattern: 'text',
        text: 'Lumen\nStudio',
        speed: 1.15,
        keyframes: [{ at: 0.7, value: 4, property: 'size' }]
      }),
      playback: 'ping-pong' as const
    },
    sceneFromArt({ pattern: 'signature', text: 'Luz & Sol', pixels: 'aa33ffffff' }),
    sceneFromArt({ pattern: 'image', pixels: '0123fadcbb'.repeat(2304) }),
    sceneFromArt({ pattern: 'audio', levels: [0, 0.4, 0.3, 0.8, 1] }),
    sceneFromArt({ pattern: 'wave', speed: 0.55 }),
    sceneFromArt({ pattern: 'heart', duration: 1.1 })
  ]
  for (const sequence of [scenes, motionScenes()]) {
    expect(projectFor(decodeScenes(encodeScenes(sequence)))).toEqual(projectFor(sequence))
  }
})

test('curated preset links use the query string and load only on the studio route', () => {
  expect(presetHref('#mode=field&pattern=knot')).toBe('/dots?mode=field&pattern=knot')
  const sequence = encodeScenes(motionScenes())
  const href = presetHref(sequence)
  expect(href).not.toContain('#')
  const url = new URL(href, 'https://lumen.test')
  expect(decodePresetQuery(url.pathname, url.search)).toEqual(decodeScenes(sequence))
  expect(decodePresetQuery('/dots/', '?mode=text&word=hola')?.[0]?.word).toBe('hola')
  expect(decodePresetQuery('/dots', '?utm_source=docs')).toBeUndefined()
  expect(decodePresetQuery('/dots', '')).toBeUndefined()
  expect(decodePresetQuery('/playground', '?mode=text')).toBeUndefined()
  expect(decodePresetQuery('/dots/embed', '?mode=text')).toBeUndefined()
  expect(decodePresetQuery('/dots', `?mode=draw&duration=Infinity${'&next=mode%3Dtext'.repeat(100000)}`)).toHaveLength(
    maxStudioScenes
  )
})

test('untrusted designs cannot smuggle inactive media or markup into a preset', () => {
  const field = sceneFromArt({ pattern: 'wave', pixels: 'ccbb22ff11', text: 'hidden', levels: [0.128] })
  const hash = decodeURIComponent(encodeScenes([field]))
  expect(hash).not.toContain('ccbb22ff11')
  expect(hash).not.toContain('hidden')
  expect(hash).not.toContain('.128')
  expect(decodeScenes('#mode=shape&design=%7Bbad')[0]?.design).toBeUndefined()
  expect(decodeScenes(`#mode=shape&design=${'a'.repeat(650000)}`)[0]?.design).toBeUndefined()
  const code = studioCode({ ...state, mode: 'draw', config: '<script>"' })
  expect(code).toContain('data-config="&lt;script&gt;&quot;"')
})

test('copies a project object for Astro and React and escaped JSON for Elements', () => {
  const project = readDotProject({ scenes: [{ pattern: 'text', text: '</script>' }, { pattern: 'sphere' }] })
  for (const target of ['astro', 'react']) {
    const code = compositionCode(project, target, '')
    expect(code).toContain('<DotSequence config={{"scenes":')
    expect(code).not.toContain('</script>')
  }
  expect(compositionCode(project, 'elements', '')).toContain('<lumen-dot-sequence config="{&quot;scenes&quot;:')
})
