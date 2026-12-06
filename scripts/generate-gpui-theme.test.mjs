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

test('buildGpuiThemeOutputs emits all 8 presets with full 100+ color keys and syntax highlighting', async () => {
  const { outputs, specsByPreset } = await buildOutputs()

  const jsonOutputs = outputs.filter(([path]) => path.endsWith('.json'))

  assert.equal(jsonOutputs.length, 8)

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
