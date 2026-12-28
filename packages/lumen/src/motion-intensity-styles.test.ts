import { readFile } from 'node:fs/promises'

import { lumenDurations } from '@santi020k/lumen-core'
import { lumenMotionIntensityModels } from '@santi020k/lumen-core/motion-intensity'
import { describe, expect, test as it } from 'vitest'

// Formatting may reflow selector lists, so the rules are compared without whitespace.
const compact = (value: string): string => value.replaceAll(/\s/gu, '')
const stylesheet = compact(await readFile(new URL('../styles.css', import.meta.url), 'utf8'))

/** Returns the declarations of the first rule whose selector starts with the given text. */
const declarations = (selectorStart: string, source = stylesheet): Map<string, string> => {
  const start = source.indexOf(compact(selectorStart))

  if (start === -1) throw new Error(`No rule starts with ${selectorStart}`)

  const open = source.indexOf('{', start)
  const close = source.indexOf('}', open)
  const result = new Map<string, string>()

  for (const declaration of source.slice(open + 1, close).split(';')) {
    const colon = declaration.indexOf(':')

    if (colon > -1) result.set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim())
  }

  return result
}

describe('motion intensity stylesheet', () => {
  it('scales base durations that match the motion tokens', () => {
    const scaled = declarations(':is([data-ui-motion="standard"], [data-ui-motion="calm"],')
    const tokens: Record<string, keyof typeof lumenDurations> = {
      '--ui-duration': 'standard',
      '--ui-duration-entrance': 'entrance',
      '--ui-duration-fast': 'fast',
      '--ui-duration-scene': 'scene',
      '--ui-duration-slow': 'slow'
    }

    for (const [property, token] of Object.entries(tokens))
      expect(scaled.get(property)).toBe(compact(`calc(${lumenDurations[token]}ms * var(--_ui-motion-scale, 1))`))
  })

  it.each([
    ['standard', ':where([data-ui-motion="standard"], [data-lumen-preset]:not([data-ui-motion]))'],
    ['calm', '[data-ui-motion="calm"] {'],
    ['expressive', '[data-ui-motion="expressive"] {']
  ] as const)('matches the %s model', (intensity, selector) => {
    const model = lumenMotionIntensityModels[intensity]
    const rule = declarations(selector)

    expect(rule.get('--_ui-motion-scale')).toBe(String(model.durationScale))
    expect(rule.get('--ui-press-scale')).toBe(String(model.pressScale))
    expect(rule.get('--ui-hover-lift')).toBe(model.hoverLift === 0 ? '0px' : `-${model.hoverLift}px`)
    expect(rule.get('--ui-spring-move')).toBe(`var(--ui-spring-${model.moveSpring})`)
    expect(rule.get('--ui-spring-move-duration')).toBe(`var(--ui-spring-${model.moveSpring}-duration)`)
    expect(rule.get('--ui-spring-press')).toBe(`var(--ui-spring-${model.pressSpring})`)
    expect(rule.get('--ui-spring-press-duration')).toBe(`var(--ui-spring-${model.pressSpring}-duration)`)
  })

  it.each([
    ['studio', 'calm'],
    ['mono', 'calm'],
    ['aura', 'expressive'],
    ['signal', 'expressive']
  ])('ships the %s motion defaults with its theme', async (preset, intensity) => {
    const css = compact(await readFile(new URL(`../styles/themes/${preset}.css`, import.meta.url), 'utf8'))
    const defaults = declarations(`:where([data-lumen-preset="${preset}"]):not([data-ui-motion])`, css)

    expect(defaults).toEqual(declarations(`[data-ui-motion="${intensity}"] {`))
  })
})

describe('component open and close motion', () => {
  const panel = '.ui-accordion details::details-content, details.ui-collapsible::details-content'
  const openPanel = '.ui-accordion details[open]::details-content, details.ui-collapsible[open]::details-content'

  it('fades disclosure panels only where ::details-content and discrete transitions exist', () => {
    const supports = stylesheet.indexOf(
      compact(
        '@media (prefers-reduced-motion: no-preference) { @supports selector(details::details-content) and (transition-behavior: allow-discrete) {'
      )
    )

    expect(supports).toBeGreaterThan(-1)

    const scoped = stylesheet.slice(supports)
    const fade = declarations(panel, scoped)

    expect(stylesheet.indexOf(compact(panel))).toBe(supports + scoped.indexOf(compact(panel)))
    expect(scoped).toContain(compact('.ui-collapsible:not(details) > details::details-content'))
    expect(fade.get('opacity')).toBe('0')
    expect(fade.get('transition')).toContain(
      compact('content-visibility var(--ui-duration) var(--ui-ease) allow-discrete')
    )
    expect(declarations(openPanel, scoped).get('opacity')).toBe('1')
  })

  it('grows disclosure panels and their spacing only without reduced motion', () => {
    const start = stylesheet.indexOf(compact('@supports (interpolate-size: allow-keywords) {'))

    expect(start).toBeGreaterThan(-1)

    const scoped = stylesheet.slice(start)
    const container = declarations('.ui-accordion details, .ui-collapsible {', scoped)
    const summary = declarations('.ui-accordion summary, .ui-collapsible summary {', scoped)
    const grow = declarations(panel, scoped)

    expect(grow.get('interpolate-size')).toBe('allow-keywords')
    expect(container.get('transition')).toContain(compact('padding-block-end var(--ui-duration) var(--ui-ease)'))
    expect(summary.get('transition')).toContain(compact('margin-block-end var(--ui-duration) var(--ui-ease)'))
    expect(summary.get('transition')).toContain(compact('padding-block-end var(--ui-duration) var(--ui-ease)'))
    expect(grow.get('block-size')).toBe('0')
    expect(grow.get('overflow')).toBe('clip')
    expect(grow.get('transition')).toContain(compact('block-size var(--ui-duration) var(--ui-ease)'))
    expect(declarations(openPanel, scoped).get('block-size')).toBe('auto')
  })

  it('fades Cascader, TreeSelect and Mentions panels in and out of hidden', () => {
    const panels = '.ui-cascader__panel, .ui-tree-select__panel, .ui-mentions__list {'
    const transition = declarations(panels).get('transition') ?? ''

    expect(transition).toContain(compact('opacity var(--ui-duration-fast) var(--ui-ease)'))
    expect(transition).toContain(compact('display var(--ui-spring-fast-duration) var(--ui-ease) allow-discrete'))
    expect(
      declarations('.ui-cascader__panel[hidden], .ui-tree-select__panel[hidden], .ui-mentions__list[hidden] {').get(
        'opacity'
      )
    ).toBe('0')
    expect(transition).toContain(compact('overlay var(--ui-spring-fast-duration) var(--ui-ease) allow-discrete'))
    expect(stylesheet).toContain(
      compact(
        '.ui-cascader__panel:not([hidden]), .ui-tree-select__panel:not([hidden]), .ui-mentions__list:not([hidden]) { opacity: 0;'
      )
    )
  })

  it('skips body, summary and overlay motion inside a local reduction scope without the optional import', () => {
    const reduced = ':is([data-ui-motion="reduce"], [data-ui-motion="reduce"] *)'

    for (const selector of [
      `.ui-accordion details${reduced}::details-content`,
      `:is(.ui-accordion, .ui-collapsible) summary${reduced}`,
      '.ui-mentions__list:is([data-ui-motion="reduce"], [data-ui-motion="reduce"] *)'
    ])
      expect(declarations(selector).get('transition')).toBe('none')
  })

  it('finishes toast exits within the adapter removal window', () => {
    const toast = declarations('.ui-tvp .ui-toast[data-state="closed"] {')

    expect(toast.get('transition-duration')).toBe('min(var(--ui-duration),240ms)')
    expect(toast.get('pointer-events')).toBe('none')
  })
})
