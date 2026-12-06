import { beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenCard, lumenCardElementConfig } from './card.js'

describe('lumen-card glass contract', () => {
  beforeAll(() => {
    defineLumenCard()
  })

  it('maps the glass attribute to the glass surface classes', () => {
    const card = document.createElement('lumen-card')

    document.body.append(card)
    card.setAttribute('glass', '')
    expect(card.className).toContain('ui-card--glass')

    card.setAttribute('glass', 'subtle')
    expect(card.className).toContain('ui-card--glass ui-glass-subtle')
    card.remove()
  })

  it('no longer treats variant="glass" as a glass surface', () => {
    const card = document.createElement('lumen-card')

    document.body.append(card)
    card.setAttribute('variant', 'glass')

    expect(Object.keys(lumenCardElementConfig.attributeClasses.variant)).not.toContain('glass')
    expect(card.className).not.toContain('ui-card--glass')
    card.remove()
  })
})
