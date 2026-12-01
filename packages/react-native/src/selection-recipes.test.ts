import { describe, expect, test as it } from 'vitest'

import { resolveLumenSelectionState } from './selection-recipes.js'

describe('resolveLumenSelectionState', () => {
  it('preserves selection and enabled state', () => {
    expect(resolveLumenSelectionState(true, false)).toEqual({
      disabled: false,
      opacity: 1,
      selected: true
    })
  })

  it('dims disabled choices without changing selection', () => {
    expect(resolveLumenSelectionState(false, true)).toEqual({
      disabled: true,
      opacity: 0.52,
      selected: false
    })
  })
})
