import { describe, expect, test as it } from 'vitest'

import {
  createLumenDotStatusModel,
  type LumenDotStatusModel,
  lumenDotStatusPatterns,
  lumenDotStatusSizes,
  normalizeLumenDotStatus,
  normalizeLumenDotStatusTone
} from './dot-status.js'

const dotsOf = (
  model: LumenDotStatusModel,
  pick: (group: LumenDotStatusModel['groups'][number]) => boolean
): string[] => model.groups.filter(pick).flatMap(group => group.d.split('M').slice(1))

const models = lumenDotStatusPatterns.flatMap(pattern =>
  lumenDotStatusSizes.map(size => ({ model: createLumenDotStatusModel({ pattern, size }), pattern, size }))
)

describe('dot status model', () => {
  it.each(models)('draws every dot of the $size $pattern lattice once', ({ model }) => {
    const dots = dotsOf(model, () => true)

    expect(dots).toHaveLength(model.grid ** 2)
    expect(new Set(dots).size).toBe(dots.length)
  })

  it.each(models)('keeps the steps of the $size $pattern loop inside one turn', ({ model }) => {
    for (const { step } of model.groups) {
      expect(step).toBeGreaterThanOrEqual(-1)
      expect(step).toBeLessThan(model.steps)
    }
  })

  it('draws the same check and cross whatever the pattern', () => {
    for (const size of lumenDotStatusSizes) {
      const [first, ...others] = lumenDotStatusPatterns.map(pattern => {
        const model = createLumenDotStatusModel({ pattern, size })

        return {
          error: dotsOf(model, group => group.error).sort(),
          success: dotsOf(model, group => group.success).sort()
        }
      })

      expect(first?.error.length).toBeGreaterThan(4)
      expect(first?.success.length).toBeGreaterThan(4)

      for (const other of others) expect(other).toEqual(first)
    }
  })

  it('orbits a ring and rests its center', () => {
    const { groups } = createLumenDotStatusModel({ pattern: 'orbit' })

    expect(groups.some(group => group.step === -1 && group.d.includes('M4.5 4.5'))).toBe(true)
  })

  it('falls back for unknown options', () => {
    expect(createLumenDotStatusModel({ pattern: 'constructor', size: 'huge' })).toEqual(createLumenDotStatusModel())
    expect(normalizeLumenDotStatus('done')).toBe('pending')
    expect(normalizeLumenDotStatusTone('danger')).toBe('semantic')
  })
})
