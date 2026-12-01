import { describe, expect, test } from 'vitest'

import {
  lumenTextareaDescription,
  lumenTextareaMinHeight,
  lumenTextareaSupportingText
} from '../src/main/ets/components/Textarea'

describe('lumenTextareaMinHeight', () => {
  test('computes 112 vp for the default four lines', () => {
    expect(lumenTextareaMinHeight(4)).toBe(112)
  })

  test('clamps finite integer line counts to 2..12', () => {
    const min = lumenTextareaMinHeight(2)
    const max = lumenTextareaMinHeight(12)

    expect(min).toBeLessThan(112)
    expect(max).toBeGreaterThan(112)
    expect(lumenTextareaMinHeight(0)).toBe(min)
    expect(lumenTextareaMinHeight(-5)).toBe(min)
    expect(lumenTextareaMinHeight(1)).toBe(min)
    expect(lumenTextareaMinHeight(20)).toBe(max)
    expect(lumenTextareaMinHeight(3.8)).toBe(lumenTextareaMinHeight(3))
  })

  test.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'falls back to four lines for nonfinite input %s', lines => {
      expect(lumenTextareaMinHeight(lines)).toBe(112)
    }
  )
})

describe('lumenTextareaSupportingText', () => {
  test('prefers errorMessage over description when present', () => {
    expect(lumenTextareaSupportingText('', '')).toBe('')
    expect(lumenTextareaSupportingText('Summarize the visible changes.', '')).toBe('Summarize the visible changes.')
    expect(lumenTextareaSupportingText('Summarize the visible changes.', 'Enter release notes.')).toBe(
      'Enter release notes.'
    )
    expect(lumenTextareaSupportingText('', 'Enter release notes.')).toBe('Enter release notes.')
  })
})

describe('lumenTextareaDescription', () => {
  test('joins the label with the active supporting or error message', () => {
    expect(lumenTextareaDescription('', '', '')).toBe('')
    expect(lumenTextareaDescription('Release notes', '', '')).toBe('Release notes')
    expect(lumenTextareaDescription('Release notes', 'Summarize changes', '')).toBe(
      'Release notes. Summarize changes'
    )
    expect(lumenTextareaDescription('Release notes', 'Summarize changes', 'Required')).toBe(
      'Release notes. Required'
    )
    expect(lumenTextareaDescription('', 'Summarize changes', '')).toBe('Summarize changes')
  })
})
