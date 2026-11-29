import { readFile } from 'node:fs/promises'

import { lumenComponentBehavior } from '@santi020k/lumen-core'
import { describe, expect, test } from 'vitest'

const packageRoot = new URL('.', import.meta.url)
const read = (path: string): Promise<string> => readFile(new URL(path, packageRoot), 'utf8')

const block = (source: string, header: string): string => {
  const start = source.indexOf(header)

  expect(start, `Missing ${header}`).toBeGreaterThanOrEqual(0)

  let depth = 0

  for (let index = source.indexOf('{', start); index < source.length; index += 1) {
    if (source[index] === '{') depth += 1

    if (source[index] === '}') depth -= 1

    if (depth === 0) return source.slice(start, index + 1)
  }

  throw new Error(`Unclosed ${header}`)
}

describe('Marquee', () => {
  test('ships without the Astro runtime and renders one labelled list plus a hidden, inert clone', async () => {
    const component = await read('./components/Marquee.astro')

    expect(lumenComponentBehavior.Marquee.astro).toBe('none')
    expect(component).not.toContain('<script')
    expect(component).toContain('import \'../styles/components/marquee.css\'')
    expect(component).toContain('<ul aria-label={decorative ? undefined : label} class="ui-marquee__track" data-slot="marquee-track" role="list" set:html={items} />')
    expect(component).toContain('<ul aria-hidden="true" class="ui-marquee__track" data-marquee-clone data-slot="marquee-track" inert role="list" set:html={cloneItems} />')
    expect(component).toContain('const cloneItems = removeLumenHtmlIds(items)')
    expect(component).toContain('aria-hidden={decorative ? \'true\' : undefined}')
    expect(component).toContain('inert={decorative}')
    expect(component).toContain('appendLumenAstroStyle(style, { \'--ui-marquee-duration\': formatLumenMarqueeDuration(speed, duration) })')
    expect(component).toContain('lumenMarqueeClassNames({ direction, fade, gap, pauseOnHover })')
  })

  test('requires a label unless the marquee is decorative and defaults to a native pause toggle', async () => {
    const component = await read('./components/Marquee.astro')

    expect(component).toContain('{ decorative: true } |\n  { decorative?: false, label: string }')
    expect(component).toContain('type Props = Omit<HTMLAttributes<\'div\'>, \'children\'> & MarqueeLabelRequirement & {')
    expect(component).toContain('controls = true')
    expect(component).toContain('const showControls = controls && !decorative')
    expect(component).toContain('<input checked={paused} class="ui-marquee__toggle" data-slot="marquee-toggle" type="checkbox" />')
    expect(component).toContain('pauseLabel = \'Pause motion\'')
  })

  test('animates only when motion is allowed and pauses for the toggle, focus, and hover', async () => {
    const styles = await read('../lumen/styles.css')
    const motion = block(styles, '@media (prefers-reduced-motion: no-preference) {\n  .ui-marquee')
    const hover = block(styles, '@media (prefers-reduced-motion: no-preference) and (hover: hover) {\n  .ui-marquee')

    expect(styles).toContain('.ui-marquee__track[data-marquee-clone],\n.ui-marquee__control {\n  display: none;\n}')
    expect(styles).toContain('flex-wrap: wrap;')
    expect(motion).toContain('animation: ui-marquee-scroll-x var(--ui-marquee-duration) linear infinite;')
    expect(motion).toContain(':not([data-ui-motion="reduce"], [data-ui-motion="reduce"] *)')
    expect(motion).toContain('.ui-marquee:has(.ui-marquee__toggle:checked) .ui-marquee__track')
    expect(motion).toContain('.ui-marquee__viewport:focus-within .ui-marquee__track')
    expect(motion).toContain('animation-play-state: paused;')
    expect(motion).toContain('animation-direction: reverse;')
    expect(hover).toContain('.ui-marquee--pause-on-hover:hover .ui-marquee__track')
    expect(styles).toContain('@keyframes ui-marquee-scroll-y')
  })

  test('delivers the generated marquee part with its keyframes', async () => {
    const [entry, part] = await Promise.all([
      read('./styles/components/marquee.css'),
      read('../core/styles/parts/marquee.css')
    ])

    expect(entry).toContain('@santi020k/lumen-core/styles/components/marquee.css')
    expect(part).toContain('@keyframes ui-marquee-scroll-x')
    expect(part).toContain('@keyframes ui-marquee-scroll-y')
  })
})
