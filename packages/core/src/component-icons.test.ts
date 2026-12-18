import { icons } from '@lucide/icons'
import { describe, expect, test as it } from 'vitest'

import * as componentIcons from './component-icons.generated.js'

describe('component icons', () => {
  it('copies each icon Lumen components draw from Lucide unchanged', () => {
    const lucideIcons = new Map<string, unknown>(Object.entries(icons))
    const copies = Object.entries(componentIcons)

    expect(copies.length).toBeGreaterThan(0)
    expect(copies).toEqual(copies.map(([name]) => [name, lucideIcons.get(name)]))
  })
})
