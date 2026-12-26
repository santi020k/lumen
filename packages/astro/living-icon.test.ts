import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  lumenLivingIconDefinitions,
  lumenLivingIconMaxLayers,
  lumenLivingIconStates,
  lumenLivingIconTransitions
} from '@santi020k/lumen-core'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, beforeAll, describe, expect, test as it } from 'vitest'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))

let directory: string
let Icon: AstroComponent
let container: AstroContainer

const render = (props: Record<string, unknown>, slot?: string) =>
  container.renderToString(Icon, { props, ...(slot ? { slots: { default: slot } } : {}) })

/** The opening tag of the icon root. */
const rootTag = (html: string) => html.slice(0, html.indexOf('>') + 1)

/** Each layer's `data-ui-living-name`, in order. */
const layerNames = (html: string) =>
  [...html.matchAll(/class="ui-icon__layer"[^>]*data-ui-living-name="([^"]+)"/gu)].map(match => match[1])

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  const filename = new URL('./components/Icon.astro', import.meta.url).pathname
  const { code } = compiler.transform(await readFile(filename, 'utf8'), {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })

  directory = await mkdtemp(join(fileURLToPath(new URL('.', import.meta.url)), '.tmp-living-icon-'))

  const output = join(directory, 'icon.ts')

  // Stylesheets don't affect markup and their relative paths don't resolve from the temporary file.
  await writeFile(output, code.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))

  const compiled: unknown = await import(pathToFileURL(output).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error('Expected Icon to compile to an Astro component.')

  Icon = component
  container = await AstroContainer.create()
}, 60_000)

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

describe('Astro Living Icons', () => {
  it('leaves an Icon without living as before', async () => {
    const html = await render({ name: 'search' })

    expect(html).not.toContain('living')
    expect(html).toContain('class="ui-icon__svg lucide-search"')
    expect(await render({}, '<svg class="custom"></svg>')).toContain('<svg class="custom"></svg>')
  })

  it('renders every preset layer on the server and marks the state on the root', async () => {
    const html = await render({ living: 'copy', state: 'copied' })
    const root = rootTag(html)

    expect(root).toContain('class="ui-icon ui-icon--living"')
    expect(root).toContain('aria-hidden="true"')
    expect(root).toContain('data-ui-living="copy"')
    expect(root).toContain('data-ui-living-state="copied"')
    expect(layerNames(html)).toEqual(['copy', 'check'])
    expect(html).toContain('class="ui-icon__svg lucide-check"')
    expect(html).toContain('data-ui-living-enter="draw"')
  })

  it('writes progress beside a consumer style', async () => {
    const html = await render({ living: 'download', progress: 64, state: 'progress', style: 'color: red' })
    const root = rootTag(html)

    expect(root).toContain('style="--ui-living-progress: 64; color: red"')
    expect(root).toContain('data-ui-living-progress="determinate"')
    expect(layerNames(html)).toEqual(['download', 'arrow-down', 'circle', 'circle', 'circle-check'])
  })

  it('names a labelled icon, marks pause and keeps layers decorative', async () => {
    const html = await render({ label: 'Listening', living: 'microphone', paused: true, state: 'listening' })
    const root = rootTag(html)

    expect(root).toContain('role="img"')
    expect(root).toContain('aria-label="Listening"')
    expect(root).not.toContain('aria-hidden')
    expect(root).toContain('data-ui-living-paused')
    expect(html).toContain('data-ui-living-loop="pulse"')
  })

  it('swaps a list of existing icons', async () => {
    const html = await render({ living: ['sun', 'moon'], state: 'moon', transition: 'rotate' })

    expect(rootTag(html)).toContain('data-ui-living="custom"')
    expect(rootTag(html)).toContain('data-ui-living-state="1"')
    expect(layerNames(html)).toEqual(['sun', 'moon'])
    expect(html.match(/data-ui-living-enter="rotate"/gu)).toHaveLength(2)
  })
})

const canonicalCss = (await readFile(new URL('../lumen/styles.css', import.meta.url), 'utf8')).replaceAll(/\s+/gu, ' ')

describe('Living Icon CSS contract', () => {
  const allStates = [
    ...new Set([
      ...Object.values(lumenLivingIconStates).flat(),
      ...Array.from({ length: lumenLivingIconMaxLayers }, (_, index) => String(index))
    ])
  ]

  it.each(allStates)('shows the layers of the %s state', state => {
    expect(canonicalCss).toContain(
      `.ui-icon--living:where([data-ui-living-state="${state}"]) > .ui-icon__layer:where([data-ui-living-layer~="${state}"])`
    )
  })

  it('styles every transition, variant and loop the resolver writes', () => {
    const variants = new Set<string>()
    const loops = new Set<string>()

    for (const definition of Object.values(lumenLivingIconDefinitions)) {
      for (const layer of definition.layers) {
        if (layer.variant) variants.add(layer.variant)

        if (layer.loop) loops.add(layer.loop)
      }
    }

    // A fading layer needs no rule of its own: every hidden layer is transparent.
    for (const enter of lumenLivingIconTransitions.filter(transition => transition !== 'fade'))
      expect(canonicalCss).toContain(`[data-ui-living-enter="${enter}"]`)

    for (const variant of variants) expect(canonicalCss).toContain(`[data-ui-living-variant="${variant}"]`)

    for (const loop of loops) expect(canonicalCss).toContain(`[data-ui-living-loop="${loop}"]`)
  })

  it('stops loops and travel for paused and reduced motion without timers', () => {
    expect(canonicalCss).toContain('.ui-icon--living:where([data-ui-living-paused]) > .ui-icon__layer > .ui-icon__svg')
    expect(canonicalCss).toContain(':where([data-ui-motion="reduce"]) .ui-icon--living > .ui-icon__layer')
    const media = canonicalCss.split('@media (prefers-reduced-motion: reduce)').slice(1)
    expect(media.some(block => /\.ui-icon__layer \{\s*scale: 1;\s*rotate: 0deg;\s*translate: 0 0;/u.test(block))).toBe(
      true
    )
    expect(canonicalCss).toContain(
      '.ui-icon--living:where([data-ui-motion="reduce"]) > .ui-icon__layer > .ui-icon__svg'
    )
  })
})

describe('Living Icon module', () => {
  it('imports no icon artwork, so it stays out of the catalog chunks', async () => {
    const source = await readFile(new URL('../core/src/living-icon.ts', import.meta.url), 'utf8')
    const imports = source.split('\n').filter(line => line.startsWith('import '))

    expect(imports).toEqual(["import type { LumenIconName } from './icon-packs.js'"])
  })
})
