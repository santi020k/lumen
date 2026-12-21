import { readdirSync, readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { gpuiPresets } from './gpui'

test('the GPUI guide and its preview cover every generated preset and both modes', () => {
  const themes = new URL('../../../../packages/gpui-theme/themes/', import.meta.url)
  const preview = readFileSync(new URL('../components/GpuiThemePlayground.tsx', import.meta.url), 'utf8')
  const files = readdirSync(themes).filter(name => name.startsWith('lumen-') && name.endsWith('.json'))

  expect(gpuiPresets.map(row => row.file).sort()).toEqual(files.map(file => `themes/${file}`).sort())

  for (const { file, preset, font } of gpuiPresets) {
    const name = preset.slice('LumenPreset::'.length)
    const themeSet: unknown = JSON.parse(readFileSync(new URL(`../${file}`, themes), 'utf8'))

    expect(preview).toContain(`packages/gpui-theme/${file}`)
    expect(themeSet).toMatchObject({
      name: `Lumen ${name}`,
      themes: [
        { 'font.family': font, mode: 'light' },
        { 'font.family': font, mode: 'dark' }
      ]
    })
  }
})
