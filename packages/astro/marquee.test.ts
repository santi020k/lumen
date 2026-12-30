import { readFile } from 'node:fs/promises'

import { lumenComponentBehavior } from '@santi020k/lumen-core'
import { describe, expect, test as it } from 'vitest'

import { declarationsFor } from './css-test-helpers.mjs'

const read = (): Promise<string> => readFile(new URL('./components/Marquee.astro', import.meta.url), 'utf8')

describe('Marquee', () => {
  it('needs no Astro runtime by default and keeps the items band and its defaults unchanged', async () => {
    const component = await read()

    expect(lumenComponentBehavior.Marquee.astro).toBe('none')
    expect(component).not.toContain('<script')
    expect(component).toContain('decorative: decorativeProp,')
    expect(component).toContain("direction = 'start',")
    expect(component).toContain("pauseLabel = 'Pause animation',")
    expect(component).toContain("separator = '•',")
    expect(component).toContain("speed = 'normal',")
    expect(component).toContain('<div aria-hidden="true" class="ui-marquee__track">')
    expect(component).toContain("inert={copy === 'copy'}")
    expect(component).toContain('{!decorative && !usesList && (')
  })

  it('renders authored <li> children once and again in an aria-hidden, inert clone without ids', async () => {
    const component = await read()
    const compact = component.replaceAll(/\s+/gu, ' ')

    expect(compact).toContain("const listMarkup = visibleItems.length === 0 && Astro.slots.has('default') ?")
    expect(component).toContain("const cloneMarkup = usesList ? removeLumenHtmlIds(listMarkup) : ''")
    expect(component).toContain('const decorative = decorativeProp ?? !usesList')
    expect(component).toContain('<ul class="ui-marquee__set ui-marquee__list" role="list" set:html={listMarkup} />')

    expect(compact).toContain(
      '<ul aria-hidden="true" class="ui-marquee__set ui-marquee__list" data-copy inert role="list" set:html={cloneMarkup} />'
    )
    expect(compact).toContain(
      '<div aria-hidden={decorative ? \'true\' : undefined} class="ui-marquee__track" inert={decorative} >'
    )
  })

  it('maps vertical directions, gap, fade and a clamped duration onto the root', async () => {
    const component = await read()

    expect(component).toContain('const resolvedDirection = normalizeLumenMarqueeDirection(direction)')
    expect(component).toContain("data-fade={fade ? '' : undefined}")
    expect(component).toContain('data-gap={resolvedGap}')
    expect(component).toContain('const loopDuration = resolveLumenMarqueeDuration(duration)')
    expect(component).toContain("appendLumenAstroStyle(style, { '--ui-marquee-duration': loopDuration })")
  })
})

const mediaBlocks = (css: string, query: string): string[] => {
  const blocks: string[] = []
  let start = css.indexOf(query)

  while (start !== -1) {
    let depth = 0
    let index = css.indexOf('{', start)

    for (; index < css.length; index += 1) {
      if (css[index] === '{') depth += 1

      if (css[index] === '}') depth -= 1

      if (depth === 0) break
    }

    blocks.push(css.slice(start, index + 1))

    start = css.indexOf(query, index)
  }

  return blocks
}

const reducedMotion = '@media (prefers-reduced-motion: reduce)'

describe('Marquee styles', () => {
  it('reduced motion stops every loop, hides the clone and lets authored lists wrap', async () => {
    const css = await readFile(new URL('../core/styles/parts/marquee.css', import.meta.url), 'utf8')
    const reduced = mediaBlocks(css, '@media (prefers-reduced-motion: reduce)').join('\n')

    expect(declarationsFor(css, '.ui-marquee__track', reducedMotion)).toContain('animation: none;')
    expect(declarationsFor(css, '.ui-marquee__set[data-copy]', reducedMotion)).toContain('display: none;')
    expect(declarationsFor(css, '.ui-marquee__list', reducedMotion)).toContain('flex-wrap: wrap;')
    expect(
      declarationsFor(css, '.ui-marquee:is([data-direction="up"], [data-direction="down"])', reducedMotion)
    ).toContain('block-size: auto;')
    expect(reduced).not.toContain('mask-image')
  })

  it('pauses while focus is inside the loop and fades edges only while motion is allowed', async () => {
    const css = await readFile(new URL('../core/styles/parts/marquee.css', import.meta.url), 'utf8')
    const motionBlocks = mediaBlocks(css, '@media (prefers-reduced-motion: no-preference)')
    const motion = motionBlocks.join('\n')
    const staticRules = motionBlocks.reduce((rest, block) => rest.split(block).join(''), css)

    for (const focus of [
      '.ui-marquee .ui-marquee__track:focus-within',
      '.ui-marquee .ui-marquee__track:focus-within > .ui-marquee__set'
    ]) {
      expect(declarationsFor(css, focus)).toContain('animation-play-state: paused;')
    }
    expect(motion).toContain('.ui-marquee[data-fade]:not([data-direction="up"], [data-direction="down"]) {')
    expect(staticRules).not.toContain('mask-image')
  })

  it('vertical loops use individual animation properties so every pause rule wins', async () => {
    const css = await readFile(new URL('../core/styles/parts/marquee.css', import.meta.url), 'utf8')
    const vertical = '.ui-marquee:is([data-direction="up"], [data-direction="down"])'
    const verticalSet = `${vertical} .ui-marquee__set {`
    const ruleStart = css.indexOf(verticalSet)
    const rule = css.slice(ruleStart, css.indexOf('}', ruleStart))

    expect(ruleStart).toBeGreaterThan(-1)
    expect(rule).toContain('animation-name: ui-marquee-scroll-y;')
    expect(rule).not.toMatch(/\banimation:/u)
    expect(rule).not.toContain('animation-play-state')

    for (const pause of [
      '.ui-marquee[data-pause-on-hover]:is(:hover, :focus-within) .ui-marquee__set {',
      '.ui-marquee:has(.ui-marquee__toggle:checked) .ui-marquee__set {',
      '.ui-marquee .ui-marquee__track:focus-within > .ui-marquee__set {'
    ]) {
      expect(css.indexOf(pause)).toBeGreaterThan(ruleStart)
    }
  })

  it('reduced motion stops vertical sets with the same selector that animates them', async () => {
    const css = await readFile(new URL('../core/styles/parts/marquee.css', import.meta.url), 'utf8')
    const reduced = mediaBlocks(css, '@media (prefers-reduced-motion: reduce)').join('\n')

    const vertical = '.ui-marquee:is([data-direction="up"], [data-direction="down"]) .ui-marquee__set {'
    const start = reduced.indexOf(vertical)

    expect(start).toBeGreaterThan(-1)
    expect(reduced.slice(start, reduced.indexOf('}', start))).toContain('animation: none;')
  })

  it('marks velocity bands for the lazily loaded runtime controller', async () => {
    const component = await read()
    const features = await readFile(new URL('./runtime/features.ts', import.meta.url), 'utf8')
    const controller = await readFile(new URL('./runtime/controllers/marquee.ts', import.meta.url), 'utf8')

    expect(component).toContain('const resolvedVelocity = normalizeLumenMarqueeVelocity(velocity)')
    expect(component).toContain("data-velocity={resolvedVelocity === 'none' ? undefined : resolvedVelocity}")
    expect(component).toContain("data-ui-marquee-velocity={resolvedVelocity === 'none' ? undefined : ''}")
    expect(features).toContain("selector: '[data-ui-marquee-velocity]'")
    expect(features).toContain("import('./controllers/marquee.js')")
    expect(controller).toContain('bindLumenMarqueeVelocity(root, normalizeLumenMarqueeVelocity(root.dataset.velocity))')
  })
})
