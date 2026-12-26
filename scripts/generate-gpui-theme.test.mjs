import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  buildGpuiThemeOutputs,
  contrastRatio,
  highestContrastInk,
  mixHex,
  renderRustElevation,
  withAlphaHex
} from './generate-gpui-theme.mjs'
import { readFontCatalog } from './lib/named-themes.mjs'
import { readSanti020kSiteColors } from './lib/santi020k-site-colors.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const buildOutputs = async () => {
  const [sourceText, fonts, siteColors] = await Promise.all([
    readFile(join(repoRoot, 'tokens/lumen.tokens.json'), 'utf8'),
    readFontCatalog(repoRoot),
    readSanti020kSiteColors()
  ])

  return buildGpuiThemeOutputs(JSON.parse(sourceText), siteColors, fonts)
}

test('buildGpuiThemeOutputs emits all 10 presets with full 100+ color keys and syntax highlighting', async () => {
  const { outputs, specsByPreset } = await buildOutputs()

  const jsonOutputs = outputs.filter(([path]) => path.endsWith('.json'))

  assert.equal(jsonOutputs.length, 10)

  for (const [path, content] of jsonOutputs) {
    const parsed = JSON.parse(content)

    assert.equal(parsed.author, 'Lumen UI', `${path} author`)
    assert.equal(parsed.url, 'https://lumen.santi020k.com/docs/frameworks/gpui')
    assert.equal(parsed.themes.length, 2, `${path} should include light and dark themes`)
    assert.equal(parsed.themes[0].mode, 'light', `${path} first theme should be light`)
    assert.equal(parsed.themes[1].mode, 'dark', `${path} second theme should be dark`)

    for (const theme of parsed.themes) {
      assert.ok(Object.keys(theme.colors).length >= 100, `${theme.name} should populate 100+ ThemeConfigColors keys`)
      assert.equal(typeof theme.colors['table.head.background'], 'string')
      assert.equal(typeof theme.colors['list.active.background'], 'string')
      assert.equal(typeof theme.colors['tab.active.background'], 'string')
      assert.equal(typeof theme.colors['switch.background'], 'string')
      assert.equal(typeof theme.colors['slider.background'], 'string')
      assert.equal(typeof theme.colors['scrollbar.thumb.background'], 'string')
      assert.equal(typeof theme.colors['status_bar.background'], 'string')
      assert.equal(typeof theme.colors['chart.grid'], 'string')
      assert.equal(typeof theme.highlight['editor.background'], 'string')
      assert.equal(typeof theme.highlight.syntax.keyword.color, 'string')
      assert.equal(typeof theme.highlight.syntax.string.color, 'string')
      assert.equal(typeof theme.highlight.syntax.function.color, 'string')

      assert.ok(contrastRatio(theme.colors.background, theme.colors.foreground) >= 4.5, `${theme.name} text contrast`)
      assert.ok(
        contrastRatio(theme.colors['primary.background'], theme.colors['primary.foreground']) >= 4.5,
        `${theme.name} primary contrast`
      )
      assert.ok(
        contrastRatio(theme.colors['danger.background'], theme.colors['danger.foreground']) >= 4.5,
        `${theme.name} danger contrast`
      )
    }
  }

  assert.equal(specsByPreset.studio.dark.appearance.density, 'compact')
  assert.equal(specsByPreset.studio.dark.appearance.flatCards, true)
  assert.equal(specsByPreset.studio.dark.appearance.shadowsEnabled, false)
  for (const spec of Object.values(specsByPreset.mono)) {
    assert.equal(spec.typography.sansFamily, 'JetBrains Mono')
    assert.equal(spec.appearance.density, 'compact')
    assert.equal(spec.radii.md, 0)
  }
  assert.equal(specsByPreset.luminous.light.appearance.controlShape, 'pill')
})

test('aura keeps glow elevation and Geist, and falls back to its solid brand color', async () => {
  const { outputs, specsByPreset } = await buildOutputs()
  const aura = outputs.find(([path]) => path === 'packages/gpui-theme/themes/lumen-aura.json')

  assert.ok(aura, 'lumen-aura.json is generated')
  assert.doesNotMatch(aura[1], /gradient/iu, 'ThemeSet colors stay flat')

  const themeSet = JSON.parse(aura[1])

  assert.equal(themeSet.name, 'Lumen Aura')
  assert.deepEqual(
    themeSet.themes.map(theme => theme.name),
    ['Lumen Aura Light', 'Lumen Aura Dark']
  )

  for (const [index, scheme] of ['light', 'dark'].entries()) {
    const spec = specsByPreset.aura[scheme]
    const theme = themeSet.themes[index]

    assert.equal(spec.appearance.elevation, 'glow')
    assert.equal(spec.appearance.shadowsEnabled, true)
    assert.equal(spec.appearance.controlShape, 'rounded')
    assert.equal(spec.typography.sansFamily, 'Geist')
    assert.equal(spec.typography.headingWeight, 600)
    assert.equal(theme.colors['button.primary.background'], spec.palette['brand-solid'])
    assert.equal(theme.colors['primary.background'], spec.palette['brand-solid'])
    assert.equal(theme.colors['progress.bar.background'], spec.palette['brand-solid'])
    assert.equal(theme['font.family'], 'Geist')
    assert.equal(theme.shadow, true)
  }

  const rust = outputs.find(([path]) => path.endsWith('src/generated/tokens.rs'))[1]

  assert.match(rust, /pub const AURA_LIGHT: LumenThemeSpec/u)
  assert.match(rust, /pub const AURA_DARK: LumenThemeSpec/u)
  assert.match(rust, /elevation: LumenElevation::Glow,/u)
  assert.match(rust, /\(LumenPreset::Aura, LumenScheme::Dark\) => &AURA_DARK,/u)
  assert.match(rust, /LumenPreset::Aura => include_str!\("\.\.\/\.\.\/themes\/lumen-aura\.json"\),/u)
})

test('renderRustElevation maps every named-theme elevation and rejects unknown modes', () => {
  assert.equal(renderRustElevation('soft'), 'LumenElevation::Soft')
  assert.equal(renderRustElevation('ring'), 'LumenElevation::Ring')
  assert.equal(renderRustElevation('offset'), 'LumenElevation::Offset')
  assert.equal(renderRustElevation('glow'), 'LumenElevation::Glow')
  assert.throws(() => renderRustElevation('neon'), /No LumenElevation variant/u)
  assert.throws(() => renderRustElevation('toString'), /No LumenElevation variant/u)
})

test('color derivation helpers compute valid hex and contrast choices', () => {
  assert.equal(highestContrastInk('#0A0A0A'), '#FFFFFF')
  assert.equal(highestContrastInk('#F8FAFC'), '#09090B')
  assert.equal(mixHex('#000000', '#FFFFFF', 0.5), '#808080')
  assert.equal(withAlphaHex('#123456', 0.5), '#12345680')
})

const sliceBetween = (text, startMarker, endMarker) => {
  const start = text.indexOf(startMarker)
  assert.notEqual(start, -1, `Missing ${startMarker}`)
  const end = text.indexOf(endMarker, start)
  assert.notEqual(end, -1, `Missing the end of ${startMarker}`)

  return text.slice(start, end)
}

const readCoreStarters = source => {
  const starters = new Map()
  let name

  for (const line of sliceBetween(source, 'export const lumenPaletteStarters = {', '} as const').split('\n')) {
    const trimmed = line.trim()

    if (line.startsWith('  ') && !line.startsWith('   ') && trimmed.endsWith(': {')) {
      name = trimmed.slice(0, -3)
    } else if (name && trimmed.startsWith('seeds: {')) {
      const seeds = {}

      for (const entry of trimmed.slice('seeds: {'.length, trimmed.lastIndexOf('}')).trim().split(', ')) {
        const separator = entry.indexOf(': ')
        const value = entry.slice(separator + 2)
        seeds[entry.slice(0, separator)] = value.startsWith("'") ? value.slice(1, -1) : Number(value)
      }

      starters.set(name, seeds)
    }
  }

  return starters
}

const callArguments = (line, call) => {
  const start = line.indexOf(call) + call.length

  return line.slice(start, line.indexOf(')', start)).split(', ')
}

const readRustStarters = source => {
  const starters = new Map()
  let starter

  for (const line of sliceBetween(source, 'pub mod starters {', '\n}\n').split('\n')) {
    const trimmed = line.trim()

    if (trimmed.startsWith('pub const fn ')) {
      starter = {}
      starters.set(trimmed.slice('pub const fn '.length, trimmed.indexOf('(')), starter)
    } else if (trimmed.startsWith('LumenPaletteSeeds::new(')) {
      starter.brand = callArguments(trimmed, 'rgb(').map(Number)
    } else if (trimmed.startsWith('.with_accent(')) {
      starter.accent = callArguments(trimmed, 'rgb(').map(Number)
    } else if (trimmed.startsWith('.with_neutral(')) {
      starter.neutral = callArguments(trimmed, '.with_neutral(').map(Number)
    } else if (trimmed.startsWith('.with_actions(')) {
      starter.actions = callArguments(trimmed, 'LumenPaletteActions::')[0].toLowerCase()
    }
  }

  return starters
}

// Mirrors LumenColor::from_hsl, which rounds each channel half away from zero.
const hslToRgb = value => {
  const [hue, saturation, lightness] = value.split(' ').map(part => Number.parseFloat(part))
  const unitLightness = lightness / 100
  const amplitude = (saturation / 100) * Math.min(unitLightness, 1 - unitLightness)
  const channel = offset => {
    const angle = (((offset + hue / 30) % 12) + 12) % 12

    return Math.round((unitLightness - amplitude * Math.max(-1, Math.min(1, angle - 3, 9 - angle))) * 255)
  }

  return [channel(0), channel(8), channel(4)]
}

test('GPUI palette starters keep the core lumenPaletteStarters seeds', async () => {
  const [coreSource, rustSource] = await Promise.all([
    readFile(join(repoRoot, 'packages/core/src/theme-palette.ts'), 'utf8'),
    readFile(join(repoRoot, 'packages/gpui-theme/src/palette.rs'), 'utf8')
  ])
  const core = readCoreStarters(coreSource)
  const rust = readRustStarters(rustSource)

  assert.ok(core.size > 0)
  assert.deepEqual([...rust.keys()].sort(), [...core.keys()].sort())

  for (const [name, seeds] of core) {
    const starter = rust.get(name)

    assert.deepEqual(starter.brand, hslToRgb(seeds.brand), `${name} brand`)
    assert.deepEqual(starter.accent, seeds.accent === undefined ? undefined : hslToRgb(seeds.accent), `${name} accent`)
    assert.deepEqual(
      starter.neutral,
      [seeds.neutralHue ?? Number.parseFloat(seeds.brand), seeds.neutralTint],
      `${name} neutral hue and tint`
    )
    assert.equal(starter.actions, seeds.actions, `${name} actions`)
  }
})
