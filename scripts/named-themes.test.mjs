import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { readFontCatalog, resolveNamedThemes } from './lib/named-themes.mjs'
import { mapSanti020kSiteColors, readSanti020kSiteColors } from './lib/santi020k-site-colors.mjs'

const source = JSON.parse(await readFile(new URL('../tokens/lumen.tokens.json', import.meta.url), 'utf8'))
const site = await readSanti020kSiteColors()
const fonts = await readFontCatalog(new URL('..', import.meta.url).pathname.replace(/\/$/u, ''))
const themes = resolveNamedThemes(source, site, fonts)

const luminance = hex => {
  const channels = [1, 3, 5].map(start => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255

    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })

  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
}

for (const [name, theme] of Object.entries(themes)) {
  for (const scheme of ['light', 'dark']) {
    test(`${name} ${scheme} has legible text and filled actions after native color quantization`, () => {
      const palette = { ...theme[scheme], onSuccess: theme.onSuccess?.[scheme] ?? theme[scheme].onBrand }

      const pairs = [
        ['ink', 'canvas'],
        ['ink', 'surface'],
        ['ink', 'surfaceMuted'],
        ['inkSoft', 'surface'],
        ['inkMuted', 'surface'],
        ['onBrand', 'brandSolid'],
        ['onDanger', 'danger'],
        ['onSuccess', 'success'],
        theme.inkActions ? ['surface', 'ink'] : ['onBrand', 'brandSolid']
      ]

      for (const tone of ['success', 'warning', 'danger']) {
        const foreground = theme.statusText?.[scheme] ?? palette[tone]
        const status = luminance(foreground)
        const background = luminance(palette.surface)

        assert.ok(
          (Math.max(status, background) + 0.05) / (Math.min(status, background) + 0.05) >= 4.5,
          `${name}.${scheme} ${tone} text on surface`
        )
      }

      assert.equal(Object.keys(theme[scheme]).length, 17)

      for (const [foreground, background] of pairs) {
        const values = [luminance(palette[foreground]), luminance(palette[background])]
        const ratio = (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)

        assert.ok(ratio >= 4.5, `${name}.${scheme} ${foreground}/${background} has ${ratio}:1 contrast`)
      }
    })
  }
}

test('requires complete, resolved colors and finite radii in a shared reading theme', () => {
  for (const invalid of [undefined, ['0 0% 100%'], 'var(--ink)', '361 80% 50%', '40 500% 50%', '0 0% 200%']) {
    const changed = structuredClone(source)

    changed.$extensions['com.santi020k.lumen'].readingThemes.paper.light.ink = invalid

    assert.throws(() => resolveNamedThemes(changed, site, fonts), /paper.light.ink/u)
  }

  const changed = structuredClone(source)
  const readings = changed.$extensions['com.santi020k.lumen'].readingThemes

  readings.paper.radii.md = -1

  assert.throws(() => resolveNamedThemes(changed, site, fonts), /Invalid paper appearance/u)

  readings.unregistered = readings.paper

  assert.throws(() => resolveNamedThemes(changed, site, fonts), /Unknown reading theme/u)
})

test('resolves product-theme typography, shape, elevation, border and density from the font catalog', () => {
  assert.deepEqual(themes.luminous.typography, {
    font: 'manrope',
    family: 'Manrope',
    file: 'Manrope.ttf',
    headingWeight: 700,
    headingTracking: -0.03
  })

  assert.equal(themes.luminous.controlShape, 'pill')

  assert.equal(themes.luminous.elevation, 'soft')

  assert.equal(themes.voltage.density, 'compact')

  assert.equal(themes.voltage.elevation, 'ring')

  assert.equal(themes.signal.elevation, 'offset')
  assert.equal(themes.signal.motionIntensity, 'expressive')
  assert.equal(themes.studio.motionIntensity, 'calm')
  assert.deepEqual(themes.mono.radii, { sm: 0, md: 0, lg: 0 })
  assert.equal(themes.mono.flatCards, true)
  assert.equal(themes.mono.typography.family, 'JetBrains Mono')
  assert.equal(themes.mono.motionIntensity, 'calm')
  assert.equal(themes.mono.density, 'compact')
  assert.equal(themes.aura.motionIntensity, 'expressive')
  assert.equal(themes.luminous.motionIntensity, undefined)

  assert.equal(themes.signal.borderWidth, 1.5)

  // Studio is the dense pro-tool style: Inter, small radii, flat cards, compact density and a ring for overlays.
  assert.deepEqual(themes.studio.radii, { sm: 4, md: 6, lg: 8 })

  assert.equal(themes.studio.typography.font, 'inter')

  assert.equal(themes.studio.density, 'compact')

  assert.equal(themes.studio.elevation, 'ring')

  assert.equal(themes.studio.flatCards, true)

  // Ink actions on pure greys, with blue reserved for selection and the first chart series.
  assert.equal(themes.studio.light.brandSolid, themes.studio.light.ink)

  assert.notEqual(themes.studio.light.brand, themes.studio.light.brandSolid)

  assert.equal(themes.studio.chartBrand.light, themes.studio.light.brand)

  for (const name of ['paper', 'santi020k']) {
    for (const key of ['controlShape', 'elevation', 'borderWidth', 'density'])
      assert.equal(Object.hasOwn(themes[name], key), false, `${name}.${key}`)
  }

  // Paper keeps the system body font. santi020k names Inter, like the site, and keeps the foundation
  // heading style, so it carries no heading weight or tracking of its own.
  assert.equal(Object.hasOwn(themes.paper, 'typography'), false)

  assert.deepEqual(themes.santi020k.typography, { font: 'inter', family: 'Inter', file: 'Inter.ttf' })
})

test('rejects unknown fonts and out-of-range product-theme treatments', () => {
  const cases = [
    [
      recipe => {
        recipe.typography.font = 'missing'
      },
      /Unknown luminous font/u
    ],
    [
      recipe => {
        recipe.typography.headingWeight = 950
      },
      /Invalid luminous heading weight/u
    ],
    [
      recipe => {
        recipe.typography.headingTracking = 1
      },
      /Invalid luminous heading tracking/u
    ],
    [
      recipe => {
        recipe.controlShape = 'square'
      },
      /Invalid luminous control shape/u
    ],
    [
      recipe => {
        recipe.elevation = 'neon'
      },
      /Invalid luminous elevation/u
    ],
    [
      recipe => {
        recipe.borderWidth = 0
      },
      /Invalid luminous border width/u
    ],
    [
      recipe => {
        recipe.density = 'spacious'
      },
      /Invalid luminous density/u
    ],
    [
      recipe => {
        recipe.motionIntensity = 'reduce'
      },
      /Invalid luminous motion intensity/u
    ]
  ]

  for (const [mutate, message] of cases) {
    const changed = structuredClone(source)

    mutate(changed.$extensions['com.santi020k.lumen'].readingThemes.luminous)

    assert.throws(() => resolveNamedThemes(changed, site, fonts), message)
  }

  assert.throws(() => resolveNamedThemes(source, site), /Unknown luminous font/u)
})

test('Aura pairs Geist, glow elevation and a three-stop violet-to-blue brand gradient', () => {
  assert.deepEqual(themes.aura.radii, { sm: 8, md: 12, lg: 20 })

  assert.equal(themes.aura.typography.family, 'Geist')

  assert.equal(themes.aura.elevation, 'glow')

  assert.equal(themes.aura.controlShape, 'rounded')

  assert.equal(themes.aura.density, 'comfortable')

  assert.equal(themes.aura.brandGradient.angle, 135)

  for (const scheme of ['light', 'dark']) {
    assert.equal(themes.aura.brandGradient[scheme].length, 3)

    // The solid fallback is the middle stop, so non-gradient surfaces look like the gradient average.
    assert.equal(themes.aura.brandGradient[scheme][1], themes.aura[scheme].brandSolid)
  }

  for (const [name, theme] of Object.entries(themes)) {
    if (name !== 'aura') assert.equal(Object.hasOwn(theme, 'brandGradient'), false, name)
  }
})

test('Aura drops its gradient in nested color scopes that bring their own brand colors', async () => {
  const css = await readFile(new URL('../packages/lumen/styles/themes/aura.css', import.meta.url), 'utf8')

  // A nested data-theme or theme preview redefines --on-brand, so the inherited gradient would
  // sit under the wrong label color.
  assert.match(
    css,
    /:where\(\[data-lumen-preset="aura"\] :is\(\[data-theme\], \[data-ui-theme-preview\]\):not\(\[data-lumen-preset\]\)\) \{\n\s+--ui-brand-fill: initial;\n\s+\}/u
  )
})

test('Dots pairs Geist, pill controls and ring elevation with a solid orange brand', () => {
  assert.deepEqual(themes.dots.radii, { sm: 8, md: 14, lg: 22 })
  assert.equal(themes.dots.typography.family, 'Geist')
  assert.equal(themes.dots.controlShape, 'pill')
  assert.equal(themes.dots.elevation, 'ring')
  assert.equal(themes.dots.borderWidth, 1)
  assert.equal(themes.dots.density, 'comfortable')
  assert.equal(themes.dots.motionIntensity, undefined)
  assert.equal(themes.dots.serifHeadings, false)
  assert.equal(themes.dots.inkActions, false)

  // Quiet neutrals: porcelain and near-black carry almost no chroma, so only the orange reads as color.
  for (const scheme of ['light', 'dark']) {
    const [red, green, blue] = [1, 3, 5].map(start =>
      Number.parseInt(themes.dots[scheme].canvas.slice(start, start + 2), 16)
    )

    assert.ok(Math.max(red, green, blue) - Math.min(red, green, blue) <= 8, `${scheme} canvas stays neutral`)

    const brand = [1, 3, 5].map(start => Number.parseInt(themes.dots[scheme].brandSolid.slice(start, start + 2), 16))

    assert.ok(brand[0] > brand[1] && brand[1] > brand[2], `${scheme} brand is orange`)
  }

  // The deep light orange carries a white label; the luminous dark orange carries a near-black one.
  assert.equal(themes.dots.light.onBrand, '#FFFFFF')
  assert.ok(luminance(themes.dots.dark.brandSolid) > luminance(themes.dots.light.brandSolid))
})

test('Dots keeps its dot treatments in its own stylesheet with solid focus and forced-color fallbacks', async () => {
  // Documentation comments may name properties such as outline, so assertions read only active CSS.
  const css = (await readFile(new URL('../packages/lumen/styles/themes/dots.css', import.meta.url), 'utf8')).replaceAll(
    /\/\*[\s\S]*?\*\//gu,
    ''
  )

  assert.match(css, /@scope \(\[data-lumen-preset="dots"\]\) to \(\[data-lumen-preset\]\)/u)
  assert.match(css, /font-variant-numeric: tabular-nums;/u)
  assert.match(css, /--ui-button-radius: 999px;/u)
  // Halftone edge and indicators use brand, and the texture uses ink, so custom palettes recolor them.
  assert.match(css, /--_dots-halftone: hsl\(var\(--brand-solid\)/u)
  assert.match(css, /--_dots-texture: hsl\(var\(--ink\)/u)
  assert.match(css, /\.ui-separator--horizontal \{[^}]*radial-gradient/u)
  assert.match(css, /@media \(forced-colors: active\)/u)
  // The theme keeps the original focus styles and delegates motion to Skeleton.
  assert.match(css, /animation: var\(--_ui-skeleton-dot-motion\)/u)
  assert.doesNotMatch(css, /:focus|outline|@keyframes|animation:(?! var\(--_ui-skeleton-dot-motion\))/u)
})

test('brand gradients gain an Oklab midpoint and keep the on-brand label legible at every sample', () => {
  const resolveAura = mutate => {
    const changed = structuredClone(source)

    mutate(changed.$extensions['com.santi020k.lumen'].readingThemes.aura.brandGradient)

    return resolveNamedThemes(changed, site, fonts).aura
  }

  const twoStops = resolveAura(gradient => {
    gradient.light = [gradient.light[0], gradient.light[2]]
  })

  assert.equal(twoStops.brandGradient.light.length, 3)

  // The inserted midpoint mixes the quantized end stops, so it lands within rounding of the authored one.
  const channels = hex => [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16))
  const authored = channels(themes.aura.brandGradient.light[1])

  for (const [index, channel] of channels(twoStops.brandGradient.light[1]).entries())
    assert.ok(Math.abs(channel - authored[index]) <= 3, twoStops.brandGradient.light[1])

  const cases = [
    [gradient => (gradient.angle = 400), /Invalid aura brand gradient/u],
    [gradient => (gradient.angle = undefined), /Invalid aura brand gradient/u],
    [gradient => (gradient.light = [gradient.light[0]]), /two or three aura brand gradient stops for light/u],
    [gradient => gradient.dark.push(gradient.dark[0], gradient.dark[1]), /two or three aura brand gradient stops/u],
    [gradient => (gradient.light[2] = 'var(--brand)'), /aura.brandGradient.light.2/u],
    // A pale end stop drops below 4.5:1 against the white label.
    [gradient => (gradient.light[2] = '222 82% 70%'), /aura light on-brand fails contrast/u]
  ]

  for (const [mutate, message] of cases) assert.throws(() => resolveAura(mutate), message)
})

test('Santi solid foreground is independent of the default foundation', () => {
  const changed = structuredClone(source)

  changed.color.dark['on-brand'].$extensions['com.santi020k.lumen'].cssValue = '240 16% 12%'

  assert.equal(resolveNamedThemes(changed, site, fonts).santi020k.dark.onBrand, '#FFFFFF')
})

test('Classic preserves historical foundations independently of the new default', () => {
  assert.equal(themes.classic.light.brand, '#0E6077')

  assert.equal(themes.classic.light.brandSolid, '#115869')

  assert.equal(themes.classic.dark.canvas, '#121617')

  assert.deepEqual(themes.classic.radii, { sm: 6, md: 10, lg: 12 })

  assert.equal(themes.classic.typography.family, 'Montserrat')

  assert.equal(themes.classic.chartBrand.light, themes.classic.light.brand)

  assert.equal(themes.classic.onSuccess.dark, themes.classic.dark.canvas)
})

test('per-scheme named status overrides require both schemes and resolved colors', () => {
  const changed = structuredClone(source)

  changed.$extensions['com.santi020k.lumen'].readingThemes.classic.onSuccess = { light: '0 0% 100%' }

  assert.throws(() => resolveNamedThemes(changed, site, fonts), /classic onSuccess colors/u)
})

test('Classic, Studio and Mono opt into flat, fully bordered cards', () => {
  for (const [name, theme] of Object.entries(themes)) {
    assert.equal(theme.flatCards, ['classic', 'studio', 'mono'].includes(name) ? true : undefined, name)
  }
  const changed = structuredClone(source)
  changed.$extensions['com.santi020k.lumen'].readingThemes.classic.flatCards = 'yes'
  assert.throws(() => resolveNamedThemes(changed, site, fonts), /Invalid classic flat cards/u)
})

test('maps the santi020k site palette to Lumen roles', () => {
  const colors = { accent: 'accent', brand: 'brand', 'ink-muted': 'muted', 'ink-soft': 'soft' }

  // Dark mode leads with the site accent, and muted ink reads as soft ink in both schemes.
  assert.deepEqual(mapSanti020kSiteColors(colors, 'light'), {
    ...colors,
    brand: 'brand',
    'ink-muted': 'soft',
    'ui-website-brand': 'brand'
  })
  assert.deepEqual(mapSanti020kSiteColors(colors, 'dark'), {
    ...colors,
    brand: 'accent',
    'ink-muted': 'soft',
    'ui-website-brand': 'brand'
  })
})
