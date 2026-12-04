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
  withAlphaHex
} from './generate-gpui-theme.mjs'
import { readFontCatalog } from './lib/named-themes.mjs'
import { readSanti020kSiteColors } from './lib/santi020k-site-colors.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('buildGpuiThemeOutputs emits all 7 presets with full 100+ color keys and syntax highlighting', async () => {
  const [sourceText, fonts, siteColors] = await Promise.all([
    readFile(join(repoRoot, 'tokens/lumen.tokens.json'), 'utf8'),
    readFontCatalog(repoRoot),
    readSanti020kSiteColors()
  ])
  const { outputs, specsByPreset } = buildGpuiThemeOutputs(JSON.parse(sourceText), siteColors, fonts)

  const jsonOutputs = outputs.filter(([path]) => path.endsWith('.json'))

  assert.equal(jsonOutputs.length, 7)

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

test('color derivation helpers compute valid hex and contrast choices', () => {
  assert.equal(highestContrastInk('#0A0A0A'), '#FFFFFF')
  assert.equal(highestContrastInk('#F8FAFC'), '#09090B')
  assert.equal(mixHex('#000000', '#FFFFFF', 0.5), '#808080')
  assert.equal(withAlphaHex('#123456', 0.5), '#12345680')
})
