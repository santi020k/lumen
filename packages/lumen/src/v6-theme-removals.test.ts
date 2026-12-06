import { describe, expect, test as it } from 'vitest'

import { findLumen6ThemeRemovals, lumen6ThemeRemediation } from './v6-theme-removals.js'

describe('retired v6 theme diagnostics', () => {
  it.each([
    ['styles.css', '@import "@santi020k/lumen/styles/themes/field.css";', 'field'],
    ['styles.css', '@import url("@santi020k/lumen-astro/styles/themes/clay.css") layer(theme);', 'clay'],
    ['styles.css', '@IMPORT url(@santi020k/lumen-core/styles/themes/kinjar.css);', 'kinjar'],
    ['styles.css', '@import/* theme */url( /* theme */ "@santi020k/lumen-elements/styles/themes/clay.css");', 'clay'],
    ['view.tsx', 'import "@santi020k/lumen-react/styles/themes/field.css"', 'field'],
    ['theme.ts', 'import css from "@santi020k/lumen-react/styles/themes/field.css?inline"', 'field'],
    ['view.tsx', 'export { fieldTheme } from "@santi020k/lumen-react-native/themes/field"', 'field'],
    ['view.mjs', 'await import("@santi020k/lumen-react/styles/themes/clay.css")', 'clay'],
    ['page.astro', '---\nimport "@santi020k/lumen-astro/styles/themes/kinjar.css"\n---\n<main />', 'kinjar'],
    ['page.html', '<style>@import "@santi020k/lumen-elements/styles/themes/kinjar.css";</style>', 'kinjar'],
    ['page.html', '<script type="module">import "@santi020k/lumen-elements/styles/themes/field.css"</script>', 'field']
  ])('recognizes a removed import in %s: %s', (file, source, removed) => {
    expect(findLumen6ThemeRemovals(source, file)).toEqual([expect.objectContaining({ kind: 'theme-import', removed })])
  })

  it.each([
    ['view.tsx', 'const View = () => <div data-lumen-preset="field" />', 'field'],
    ['view.tsx', 'const View = () => <div data-lumen-preset={"clay"} />', 'clay'],
    ['page.astro', "<html data-lumen-preset={'kinjar'}></html>", 'kinjar'],
    ['page.astro', '{visible && <main data-lumen-preset="field" />}', 'field'],
    ['page.html', '<main data-lumen-preset=clay></main>', 'clay'],
    [
      'theme.ts',
      'import { createThemePreset as makePreset } from "@santi020k/lumen-core"; makePreset("studio")',
      'studio'
    ],
    [
      'view.tsx',
      'import { LumenProvider as Provider } from "@santi020k/lumen-react-native"; const View = () => <Provider preset="studio" />',
      'studio'
    ],
    [
      'view.tsx',
      'import { LumenProvider } from "@santi020k/lumen-react-native/foundations"; const View = () => <LumenProvider preset={"studio"} />',
      'studio'
    ]
  ])('recognizes a removed literal preset in %s: %s', (file, source, removed) => {
    expect(findLumen6ThemeRemovals(source, file)).toEqual([expect.objectContaining({ kind: 'theme-preset', removed })])
  })

  it.each([
    ['styles.css', '/* @import "@santi020k/lumen/styles/themes/field.css"; */'],
    ['styles.css', '.sample { content: \'@import "@santi020k/lumen/styles/themes/field.css";\'; }'],
    ['styles.css', '@import "./styles/themes/field.css"; @import "@other/lumen/styles/themes/studio.css";'],
    ['styles.css', '@import "@santi020k/lumen/styles/themes/classic.css";'],
    [
      'view.tsx',
      '// import "@santi020k/lumen/styles/themes/field.css"\nconst example = \'<div data-lumen-preset="field" />\''
    ],
    ['view.tsx', 'const View = () => <div title=\'<div data-lumen-preset="field">\' data-lumen-preset={theme} />'],
    ['view.tsx', 'const View = () => <div data-lumen-palette="field" data-theme="santi020k-mono-light" />'],
    ['view.tsx', 'const View = () => <OtherProvider preset="studio" />'],
    [
      'view.tsx',
      'import { LumenThemeScope } from "@santi020k/lumen-react-native/foundations"; const View = () => <LumenThemeScope preset="studio" />'
    ],
    ['view.tsx', `const View = () => <div data-lumen-preset={\`field-\${suffix}\`} />`],
    [
      'view.tsx',
      'import type { LumenProvider } from "@santi020k/lumen-react-native"; const View = () => <LumenProvider preset="studio" />'
    ],
    ['theme.ts', 'import { createThemePreset } from "other-library"; createThemePreset("studio")'],
    ['theme.ts', 'import { createThemePreset } from "@santi020k/lumen-core"; createThemePreset(preset)'],
    ['theme.ts', 'const example = "@santi020k/lumen/styles/themes/studio.css"; import(example)'],
    ['page.astro', '---\nconst sample = \'<div data-lumen-preset="field">\'\n---\n<main data-lumen-palette="field" />'],
    ['page.astro', '{/* <div data-lumen-preset="field"> */}\n{\'<div data-lumen-preset="field">\'}'],
    [
      'page.html',
      '<!-- <div data-lumen-preset="field"><style>@import "@santi020k/lumen/styles/themes/field.css";</style> -->'
    ],
    ['page.html', '<script>const sample = \'<div data-lumen-preset="field">\';</script>']
  ])('ignores comments, unrelated text and supported or dynamic values in %s: %s', (file, source) => {
    expect(findLumen6ThemeRemovals(source, file)).toEqual([])
  })

  it.each([
    ['styles.css', '@import "@santi020k/lumen/styles/themes/studio.css";'],
    ['styles.css', '@import url("@santi020k/lumen-elements/styles/themes/studio.css");'],
    ['theme.ts', 'import css from "@santi020k/lumen-react/styles/themes/studio.css?inline"'],
    ['theme.mjs', 'await import("@santi020k/lumen-core/styles/themes/studio.css")'],
    ['theme.ts', 'export { studioTheme } from "@santi020k/lumen-react-native/themes/studio"'],
    [
      'view.tsx',
      'import "@santi020k/lumen-react/styles/themes/studio.css"; const View = () => <main data-lumen-preset="studio" />'
    ],
    ['view.tsx', 'const View = () => <main data-lumen-preset={"studio"} />'],
    [
      'page.astro',
      '---\nimport "@santi020k/lumen-astro/styles/themes/studio.css"\n---\n<main data-lumen-preset="studio" />'
    ],
    [
      'page.html',
      '<style>@import "@santi020k/lumen-elements/styles/themes/studio.css";</style><main data-lumen-preset=studio></main>'
    ],
    [
      'view.tsx',
      'import { LumenProvider } from "@santi020k/lumen-react-native"; import { studioTheme } from "@santi020k/lumen-react-native/themes/studio"; const View = () => <LumenProvider definition={studioTheme} />'
    ]
  ])('keeps the Studio product theme supported in %s: %s', (file, source) => {
    expect(findLumen6ThemeRemovals(source, file)).toEqual([])
  })

  it.each([
    { removed: 'field', base: 'over the default style' },
    { removed: 'clay', base: 'over the default style' },
    { removed: 'kinjar', base: 'over Luminous' }
  ] as const)('names the $removed palette replacement and appearance review', ({ removed, base }) => {
    const guidance = lumen6ThemeRemediation({ kind: 'theme-preset', native: false, removed, source: removed })

    expect(guidance).toContain(`lumenPaletteStarters.${removed}.seeds`)
    expect(guidance).toContain(`data-lumen-palette="${removed}"`)
    expect(guidance).toContain('Verify light/dark')
    expect(guidance).toContain('#retired-field-clay-and-kinjar-themes-and-the-studio-preset')
    expect(guidance).toContain(base)
  })

  it.each([
    { native: false, replacement: 'data-lumen-preset="studio"', product: 'styles/themes/studio.css' },
    { native: true, replacement: 'definition={studioTheme}', product: '@santi020k/lumen-react-native/themes/studio' }
  ])(
    'offers the current Studio theme and previous appearance fallback (native: $native)',
    ({ native, replacement, product }) => {
      const guidance = lumen6ThemeRemediation({ kind: 'theme-preset', native, removed: 'studio', source: 'studio' })

      expect(guidance).toContain(replacement)
      expect(guidance).toContain(product)
      expect(guidance).toContain('lumenPaletteStarters.studio.seeds')
      expect(guidance).toContain("elevation: 'flat' and radiusScale: 0.6")
      expect(guidance).toContain('Review its density, typography and radii')
      expect(guidance).toContain('#retired-field-clay-and-kinjar-themes-and-the-studio-preset')
    }
  )

  it('offers native palette exports for retired named themes', () => {
    expect(lumen6ThemeRemediation({ kind: 'theme-import', native: true, removed: 'field', source: 'field' })).toContain(
      'exportLumenThemePackNative'
    )
  })

  it('handles long comments, strings and incomplete tags without matching their examples', () => {
    const sample = '@import "@santi020k/lumen/styles/themes/field.css";'
    const css = `/* ${sample.repeat(3_000)} */\n@import "@santi020k/lumen/styles/themes/clay.css";`

    expect(css.length).toBeGreaterThan(100_000)
    expect(findLumen6ThemeRemovals(css, 'styles.css')).toEqual([
      expect.objectContaining({ kind: 'theme-import', removed: 'clay' })
    ])
    expect(findLumen6ThemeRemovals(`<main title="${'x'.repeat(100_000)}`, 'page.html')).toEqual([])
  })
})
