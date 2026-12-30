// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { defineLumenScenes } from './scenes.js'

defineLumenScenes(['MediaTransition', 'Guidelines'])

// Lets the queued activation and attribute observers run.
const settle = () =>
  new Promise(resolve => {
    setTimeout(resolve, 0)
  })

afterEach(() => {
  document.body.replaceChildren()
  document.documentElement.removeAttribute('data-ui-motion')
})

const mountMedia = (parent: Element) => {
  const scene = document.createElement('lumen-media-transition')
  const trigger = document.createElement('button')
  const dialog = document.createElement('dialog')
  const cancel = vi.fn()
  const showModal = vi.fn()
  const animate = vi.fn(() => ({ cancel }))

  Object.assign(dialog, { animate, showModal })
  scene.append(trigger, dialog)
  parent.append(scene)

  return { animate, cancel, scene, showModal, trigger }
}

test('media transition follows a reduced ancestor and cancels a running flight', async () => {
  const wrapper = document.createElement('section')

  wrapper.setAttribute('data-ui-motion', 'reduce')
  document.body.append(wrapper)

  const { animate, cancel, showModal, trigger } = mountMedia(wrapper)

  await settle()
  trigger.click()

  expect(showModal).toHaveBeenCalledTimes(1)
  expect(animate).not.toHaveBeenCalled()

  wrapper.removeAttribute('data-ui-motion')
  await settle()
  trigger.click()

  expect(animate).toHaveBeenCalledTimes(1)

  wrapper.setAttribute('data-ui-motion', 'reduce')
  await settle()

  expect(cancel).toHaveBeenCalled()

  trigger.click()

  expect(showModal).toHaveBeenCalledTimes(3)
  expect(animate).toHaveBeenCalledTimes(1)
})

test('media transition reads the scene scope at click time', async () => {
  const { animate, scene, showModal, trigger } = mountMedia(document.body)

  await settle()
  scene.setAttribute('data-ui-motion', 'reduce')
  trigger.click()

  expect(showModal).toHaveBeenCalledTimes(1)
  expect(animate).not.toHaveBeenCalled()
})

test('moving scenes stop under reduced ancestors, shadow hosts and the page, and resume after', async () => {
  const wrapper = document.createElement('div')
  const scene = document.createElement('lumen-guidelines')

  wrapper.append(scene)
  document.body.append(wrapper)
  await settle()

  expect(scene.hasAttribute('data-moving')).toBe(true)

  wrapper.setAttribute('data-ui-motion', 'reduce')
  await settle()

  expect(scene.hasAttribute('data-moving')).toBe(false)

  wrapper.setAttribute('data-ui-motion', 'calm')
  await settle()

  expect(scene.hasAttribute('data-moving')).toBe(true)

  document.documentElement.setAttribute('data-ui-motion', 'reduce')
  await settle()

  expect(scene.hasAttribute('data-moving')).toBe(false)

  document.documentElement.removeAttribute('data-ui-motion')
  await settle()

  expect(scene.hasAttribute('data-moving')).toBe(true)

  const host = document.createElement('div')
  const shadowScene = document.createElement('lumen-guidelines')

  host.setAttribute('data-ui-motion', 'reduce')
  host.attachShadow({ mode: 'open' }).append(shadowScene)
  document.body.append(host)
  await settle()

  expect(shadowScene.hasAttribute('data-moving')).toBe(false)

  host.removeAttribute('data-ui-motion')
  await settle()

  expect(shadowScene.hasAttribute('data-moving')).toBe(true)
})
