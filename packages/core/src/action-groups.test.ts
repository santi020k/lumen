import { expect, it as test } from 'vitest'

import { lumenActionGroups as groups } from './action-groups.js'
import { lumenButtonLinkPresets as links } from './button-link.js'
import { lumenButtonPresets as buttons } from './button-presets.js'

test('shares navigation styles without choosing a destination or accessible name', () => {
  expect(groups.hero.primary).toBe(links.forward)
  expect(groups.resources.source).toBe(links.source)
  expect(groups.resources.download).toMatchObject({ download: true })
  for (const preset of Object.values(links)) {
    expect(preset).not.toHaveProperty('href')
    expect(preset).not.toHaveProperty('aria-label')
  }
})

test('only submits on the forward and save actions', () => {
  expect(groups.steps.next.type).toBe('submit')
  expect(groups.edit.save.type).toBe('submit')
  expect(groups.edit.discard.type).toBe('reset')
  expect(groups.steps.back.type).toBe('button')
  expect(groups.confirm.cancel.type).toBe('button')
  expect(groups.confirm.remove).toEqual({ type: 'button', variant: 'destructive' })
})

test('supports wrapping rows and reuses the existing compact button props', () => {
  for (const group of Object.values(groups)) {
    expect(group.layout).toMatchObject({ direction: 'horizontal', wrap: true })
  }
  expect(groups.toolbar.icon).toBe(buttons.icon)
  expect(groups.toolbar.action).toBe(buttons.compact)
})
