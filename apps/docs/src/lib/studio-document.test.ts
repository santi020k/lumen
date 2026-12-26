import { expect, test } from 'vitest'
import { decodeScenes, encodeScenes } from './dot-studio-scenes.js'
import {
  decodeStudioProject,
  encodeStudioProject,
  initialProject,
  maxProjectBytes,
  openStudioProject,
  readStudioFile,
  saveStudioFile,
  studioLinks
} from './studio-document.js'
import { layerFromArt, motionScenes, presetProject, presets, projectFor } from './studio-presets.js'

const origin = 'https://docs.example'
const host = { studioUrl: '/studio/', embedUrl: 'https://dots.example/embed' }
const legacy = '#mode=text&word=Luz&next=mode%3Dfield%26pattern%3Dknot'

test('unlayered files and fragments keep the original Studio format', () => {
  const scenes = decodeScenes(legacy)
  const project = { scenes, layers: [], selected: 1, activeLayer: -1 }
  expect(encodeStudioProject(project)).toBe(encodeScenes(scenes))
  const file = JSON.stringify({ version: 1, scenes: encodeScenes(scenes), selected: 1 })
  expect(saveStudioFile(project)).toBe(file)
  expect(readStudioFile(file)).toEqual(project)
  const links = studioLinks({}, origin, project)
  expect(links.studio).toBe(`${origin}/dots${encodeScenes(scenes)}`)
  expect(links.embed).toBe(`${origin}/dots/embed${encodeScenes(scenes)}`)
})

test('private fragments win over playground defaults and public starter queries', () => {
  const url = new URL('/studio?mode=text&word=Public#mode=text&word=Private', origin)
  const embedded = { ...host, initialScenes: legacy }
  expect(openStudioProject(embedded, url).scenes[0]?.word).toBe('Private')
  expect(initialProject(embedded, url).scenes).toEqual(decodeScenes(legacy))
  expect(initialProject(host, url).scenes[0]?.word).toBe('Public')
  expect(initialProject({}, url).scenes[0]?.mode).toBe('field')
  expect(initialProject({ studioUrl: 'https://other.example/studio' }, url).scenes[0]?.mode).toBe('field')
  expect(initialProject({}, new URL('/dots/?mode=text&word=Hola', origin)).scenes[0]?.word).toBe('Hola')
  expect(initialProject(host, new URL('/studio?preset=lumen-in-motion', origin)).scenes).toEqual(motionScenes())
})

test('configured routes strip queries and only send artwork in fragments', () => {
  const project = decodeStudioProject(legacy)
  const links = studioLinks({ ...host, studioUrl: '/studio/?preset=public#old' }, origin, project)
  expect(links.studio).toBe(`${origin}/studio/${encodeStudioProject(project)}`)
  expect(links.embed).toBe(`https://dots.example/embed${encodeStudioProject(project)}`)
  expect(
    studioLinks({ studioUrl: 'javascript:alert(1)', embedUrl: 'https://name@other.example' }, origin, project)
  ).toEqual(studioLinks({}, origin, project))
})

test('each layered preset remixes independently and paints backgrounds from back to front', () => {
  const layered = presets.filter(item => item.layers)
  expect(layered).toHaveLength(7)
  for (const item of layered) {
    if (!item.id) throw new Error('A layered preset needs a public ID.')
    const project = initialProject(host, new URL(`/studio?preset=${item.id}`, origin))
    expect(project).toEqual(presetProject(item))
    const { scenes, layers } = decodeStudioProject(encodeStudioProject(project))
    expect(projectFor(scenes, layers)).toEqual(projectFor(project.scenes, project.layers))
    expect(projectFor(scenes, layers).layers.map(layer => layer.pattern)).toEqual(
      item.layers?.map(layer => layer.art.pattern).reverse()
    )
    expect(layers.map(layer => layer.name)).toEqual(item.layers?.map(layer => layer.name))
    project.layers.pop()
    expect(presetProject(item).layers).toHaveLength(2)
  }
})

test('local files remember hidden layers and the editable selection while sharing omits private sources', () => {
  const hidden = { ...layerFromArt('layer-0', 'Draft', { pattern: 'text', text: 'Sensitive' }), hidden: true }
  const visible = layerFromArt('layer-1', 'Stars & sky', {
    pattern: 'starfield',
    keyframes: [{ property: 'opacity', at: 1, value: 0.3 }]
  })
  const locked = { ...layerFromArt('layer-2', 'Field', { pattern: 'wave' }), locked: true }
  const project = { scenes: motionScenes(), layers: [hidden, visible, locked], activeLayer: 1, selected: 4 }
  const file = readStudioFile(saveStudioFile(project))
  expect(file?.layers).toEqual(project.layers)
  expect(file).toMatchObject({ selected: 4, activeLayer: 1 })
  for (const activeLayer of [0, 2, 99])
    expect(readStudioFile(saveStudioFile({ ...project, activeLayer }))?.activeLayer).toBe(-1)
  const hash = encodeStudioProject(project)
  expect(hash).not.toContain('Sensitive')
  expect(hash).not.toContain('Draft')
  expect(decodeScenes(hash)).toEqual(project.scenes)
  const shared = decodeStudioProject(hash)
  expect(shared.layers.map(layer => layer.name)).toEqual(['Stars & sky', 'Field'])
  expect(shared.layers[1]?.locked).toBe(true)
  expect(projectFor(shared.scenes, shared.layers)).toEqual(projectFor(project.scenes, project.layers))
})

test('invalid and excessive layer data cannot create an unbounded project', () => {
  const value = { version: 2, scenes: legacy }
  for (const layers of [
    null,
    [false],
    ['bad'],
    ['mode=text'.padEnd(86000, 'a')],
    Array.from({ length: 4 }, () => 'mode=field')
  ])
    expect(readStudioFile(JSON.stringify({ ...value, layers }))).toBeUndefined()
  expect(readStudioFile(' '.repeat(maxProjectBytes + 1))).toBeUndefined()
  expect(readStudioFile('{')).toBeUndefined()
  expect(decodeStudioProject(legacy + '&layer=mode%3Dtext'.repeat(8000)).layers).toHaveLength(3)
})
