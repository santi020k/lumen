import { readFile } from 'node:fs/promises'

import { lumenDurations } from '@santi020k/lumen-core'
import { lumenMotionIntensityModels } from '@santi020k/lumen-core/motion-intensity'
import { describe, expect, test as it } from 'vitest'

// Formatting may reflow selector lists, so the rules are compared without whitespace.
const compact = (value: string): string => value.replaceAll(/\s/gu, '')
const stylesheet = compact(await readFile(new URL('../styles.css', import.meta.url), 'utf8'))

/** Returns the declarations of the first rule whose selector starts with the given text. */
const declarations = (selectorStart: string): Map<string, string> => {
  const start = stylesheet.indexOf(compact(selectorStart))

  if (start === -1) throw new Error(`No rule in styles.css starts with ${selectorStart}`)

  const open = stylesheet.indexOf('{', start)
  const close = stylesheet.indexOf('}', open)
  const result = new Map<string, string>()

  for (const declaration of stylesheet.slice(open + 1, close).split(';')) {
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
    ['standard', ':is([data-ui-motion="standard"], [data-lumen-preset]:not([data-ui-motion]))'],
    [
      'calm',
      ':is([data-ui-motion="calm"], [data-lumen-preset="studio"]:not([data-ui-motion]), [data-lumen-preset="mono"]:not([data-ui-motion]))'
    ],
    [
      'expressive',
      ':is([data-ui-motion="expressive"], [data-lumen-preset="aura"]:not([data-ui-motion]), [data-lumen-preset="signal"]:not([data-ui-motion]))'
    ]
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
})
