import { lumenButtonPresets } from '@santi020k/lumen-core'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { Button } from './editorial-controls.js'
import { TextRoll } from './text-roll.js'

const effects = ['orbit', 'shine', 'launch'] as const

describe('Button effects', () => {
  it.each(Object.entries(lumenButtonPresets))(
    'keeps %s composable with tone, effects and form behavior',
    (_, preset) => {
      const html = renderToStaticMarkup(
        <Button {...preset} aria-label="Clear selection" shine tone="danger" type="reset" />
      )

      expect(html).toContain(`ui-button--${preset.size}`)
      expect(html).toContain(`ui-button--${preset.variant}`)
      expect(html).toContain('ui-button--tone-danger')
      expect(html).toContain('ui-button--effect-shine')
      expect(html).toContain('type="reset"')
      expect(html).toContain('aria-label="Clear selection"')
    }
  )

  it('adds no effect class or attribute by default', () => {
    const html = renderToStaticMarkup(<Button>Save</Button>)

    expect(html).toContain('class="ui-button ui-button--default ui-button--default-size"')
    expect(html).not.toContain('ui-button--effect-')

    for (const effect of effects) expect(html).not.toContain(` ${effect}=`)
  })

  it('adds no effect class when every flag is false', () => {
    const html = renderToStaticMarkup(
      <Button launch={false} orbit={false} shine={false}>
        Save
      </Button>
    )

    expect(html).not.toContain('ui-button--effect-')
  })

  it.each(effects)('maps %s to its effect class without leaking the prop', effect => {
    const html = renderToStaticMarkup(<Button {...{ [effect]: true }}>Save</Button>)

    expect(html).toContain(`ui-button--effect-${effect}`)
    expect(html).toContain('ui-button--default')

    for (const other of effects.filter(name => name !== effect)) {
      expect(html).not.toContain(`ui-button--effect-${other}`)
    }

    expect(html).not.toContain(` ${effect}=`)
  })

  it('combines every effect with a variant, size, shape and tone', () => {
    const html = renderToStaticMarkup(
      <Button launch orbit shape="pill" shine size="sm" tone="success" variant="outline">
        Ship it
      </Button>
    )

    expect(html).toContain(
      'class="ui-button ui-button--tone-success ui-button--outline ui-button--sm ui-button--pill ui-button--effect-orbit ui-button--effect-shine ui-button--effect-launch"'
    )
  })

  it('keeps the existing variant classes alongside the matching effect', () => {
    const html = renderToStaticMarkup(
      <Button orbit variant="orbit">
        Orbit
      </Button>
    )

    expect(html).toContain('ui-button--orbit')
    expect(html).toContain('ui-button--effect-orbit')
  })

  it('rolls its label through a TextRoll child alongside the effects', () => {
    const html = renderToStaticMarkup(
      <Button launch orbit shine>
        <TextRoll text="Get started" />
      </Button>
    )

    expect(html).toContain('ui-button--effect-orbit ui-button--effect-shine ui-button--effect-launch')
    expect(html).toMatch(/<span class="ui-button__content"><span class="ui-text-roll" data-mode="line"/u)
    expect(html).toContain('Get started')
  })

  it('applies effects to a slotted child together with liquid', () => {
    const html = renderToStaticMarkup(
      <Button asChild liquid shine>
        <a href="/start">Start</a>
      </Button>
    )

    expect(html).toContain('href="/start"')
    expect(html).toContain('ui-button--effect-shine')
    expect(html).toContain('data-ui-liquid="true"')
    expect(html).not.toContain(' shine=')
  })
})
