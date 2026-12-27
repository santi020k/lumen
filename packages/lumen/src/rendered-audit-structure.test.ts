import { describe, expect, test as it } from 'vitest'

import {
  createStructureKit,
  formatStructure,
  normalizeStructureMeasurement,
  type StructureMeasurement,
  structureChecksFor,
  structureHasFindings,
  structureLimits,
  structureScript
} from './rendered-audit-structure.js'

const kit = createStructureKit()

describe('uneven gap detection', () => {
  it('reports gaps that break a clear majority', () => {
    expect(kit.unevenGaps([16, 16, 4])).toEqual({ expected: 16, outliers: [4], uneven: 1 })

    expect(kit.unevenGaps([16, 17, 16, 10])).toEqual({ expected: 16, outliers: [10], uneven: 1 })

    expect(kit.unevenGaps([24, 0, 24, 24])).toEqual({ expected: 24, outliers: [0], uneven: 1 })
  })

  it('leaves consistent, alternating, split and flush rhythms alone', () => {
    expect(kit.unevenGaps([16, 16, 16])).toBeNull()

    expect(kit.unevenGaps([16.4, 15.6, 16.2])).toBeNull()

    expect(kit.unevenGaps([8, 16, 8, 16])).toBeNull()

    expect(kit.unevenGaps([8, 8, 464])).toBeNull()

    expect(kit.unevenGaps([0, 0, 8])).toBeNull()

    expect(kit.unevenGaps([16, 13, 16])).toBeNull()
  })

  it('needs at least three gaps', () => {
    expect(kit.unevenGaps([16, 4])).toBeNull()

    expect(kit.unevenGaps([])).toBeNull()
  })
})

describe('tabindex parsing', () => {
  it('follows the HTML integer rules', () => {
    expect(kit.parseTabIndex('3')).toBe(3)

    expect(kit.parseTabIndex(' -1 ')).toBe(-1)

    expect(kit.parseTabIndex('+2')).toBe(2)

    expect(kit.parseTabIndex('2px')).toBe(2)

    expect(kit.parseTabIndex('abc')).toBeNull()

    expect(kit.parseTabIndex('')).toBeNull()

    expect(kit.parseTabIndex(null)).toBeNull()
  })

  it('rejects adversarial lengths without scanning them', () => {
    expect(kit.parseTabIndex('9'.repeat(200_000))).toBeNull()

    expect(kit.parseTabIndex(`${' '.repeat(100_000)}1`)).toBe(1)
  })
})

describe('structure checks', () => {
  it('always checks controls and ties spacing to the consistency check', () => {
    expect(structureChecksFor([])).toEqual({ controls: true, spacing: true })

    expect(structureChecksFor(['consistency'])).toEqual({ controls: true, spacing: false })

    expect(structureChecksFor(['words', 'contrast'])).toEqual({ controls: true, spacing: true })
  })

  it('serializes both kits and the input into one page expression', () => {
    const script = structureScript({ checks: { controls: true, spacing: false }, limits: structureLimits })

    expect(script.startsWith('(')).toBe(true)

    expect(script).toContain('"spacing":false')

    expect(script).toContain('unevenGaps')
  })
})

const measurement: StructureMeasurement = {
  controls: {
    examined: 12,
    total: 2,
    findings: [
      { kind: 'unnamed', path: 'main > button.icon', control: 'button', count: 2 },
      { kind: 'not-focusable', path: 'main > div.card', control: 'div role=button', count: 1 }
    ],
    scanLimitReached: false
  },
  spacing: {
    containers: 3,
    total: 1,
    findings: [{ path: 'ul.stack', axis: 'column', expected: '16px', outliers: ['4px'], gaps: 3, uneven: 1, count: 1 }],
    gaps: {
      distinct: 2,
      values: [
        { value: '4px', count: 1 },
        { value: '16px', count: 2 }
      ]
    },
    scanLimitReached: false
  }
}

describe('structure measurement normalization', () => {
  it('keeps a well-formed measurement unchanged', () => {
    expect(normalizeStructureMeasurement(measurement)).toEqual(measurement)
  })

  it('returns null checks for missing or malformed input', () => {
    expect(normalizeStructureMeasurement(undefined)).toEqual({ controls: null, spacing: null })

    expect(normalizeStructureMeasurement({ controls: [], spacing: 'x' })).toEqual({ controls: null, spacing: null })
  })

  it('drops unknown finding kinds and bounds untrusted lists and text', () => {
    const findings = Array.from({ length: 500 }, () => ({
      kind: 'unnamed',
      path: 'p'.repeat(10_000),
      control: 'c'.repeat(1000),
      count: 1
    }))

    const normalized = normalizeStructureMeasurement({
      controls: {
        examined: Number.NaN,
        total: 501,
        findings: [{ kind: 'shell', path: 'x', control: 'y', count: 1 }, ...findings],
        scanLimitReached: 'yes'
      },
      spacing: {
        findings: [{ path: 'ul', axis: 'diagonal', outliers: ['1px', 2, '3px', '4px', '5px', '6px'] }]
      }
    })

    expect(normalized.controls?.examined).toBe(0)

    expect(normalized.controls?.scanLimitReached).toBe(false)

    expect(normalized.controls?.findings).toHaveLength(structureLimits.findings - 1)

    expect(normalized.controls?.findings[0]?.path).toHaveLength(300)

    expect(normalized.controls?.findings[0]?.control).toHaveLength(80)

    expect(normalized.spacing?.findings[0]).toMatchObject({ axis: 'row', outliers: ['1px', '3px', '4px'] })

    expect(normalized.spacing?.gaps).toEqual({ distinct: 0, values: [] })
  })
})

describe('structure findings and text output', () => {
  it('counts inaccessible controls as findings and spacing as information', () => {
    expect(structureHasFindings(measurement)).toBe(true)

    expect(
      structureHasFindings({
        controls: { examined: 4, total: 0, findings: [], scanLimitReached: false },
        spacing: measurement.spacing
      })
    ).toBe(false)

    expect(structureHasFindings({ controls: null, spacing: null })).toBe(false)
  })

  it('prints controls, then spacing with its gap summary', () => {
    expect(formatStructure(measurement)).toEqual([
      'Controls: 2 inaccessible controls (12 examined)',
      '  Unnamed control: main > button.icon (button) x2',
      '  Not keyboard focusable: main > div.card (div role=button)',
      'Spacing: 1 uneven gap (3 flex/grid containers measured)',
      '  Uneven gap: ul.stack (column): 16px expected, 4px in 1 of 3 gaps',
      '  Sibling gaps: 2 distinct: 4px, 16px x2'
    ])
  })

  it('limits printed findings and notes the scan limit', () => {
    const lines = formatStructure(
      {
        controls: measurement.controls ? { ...measurement.controls, scanLimitReached: true } : null,
        spacing: null
      },
      1
    )

    expect(lines).toEqual([
      'Controls: 2 inaccessible controls (12 examined, scan limit reached)',
      '  Unnamed control: main > button.icon (button) x2',
      '  +1 more inaccessible controls'
    ])
  })

  it('prints nothing for skipped checks', () => {
    expect(formatStructure({ controls: null, spacing: null })).toEqual([])
  })
})
