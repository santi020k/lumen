// Generates GPUI theme JSON sets (gpui-component ThemeSet format with full ThemeConfigColors
// and Zed-compatible HighlightThemeStyle syntax themes) plus typed Rust token definitions for
// packages/gpui-theme from tokens/lumen.tokens.json and fonts/lumen.fonts.json.
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { formatGenerated } from './format-generated.mjs'
import { readFontCatalog, resolveNamedThemes } from './lib/named-themes.mjs'
import { readSanti020kSiteColors } from './lib/santi020k-site-colors.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const tokensPath = join(repoRoot, 'tokens/lumen.tokens.json')

const gpuiThemeSchemaUrl = 'https://github.com/longbridge/gpui-kit/raw/refs/heads/main/.theme-schema.json'
const gpuiDocsUrl = 'https://lumen.santi020k.com/docs/frameworks/gpui'

const presetOrder = ['default', 'studio', 'mono', 'paper', 'luminous', 'voltage', 'signal', 'classic', 'aura', 'dots']
const schemes = ['light', 'dark']

const presetDisplayNames = {
  aura: 'Aura',
  classic: 'Classic',
  default: 'Default',
  dots: 'Dots',
  luminous: 'Luminous',
  mono: 'Mono',
  paper: 'Paper',
  signal: 'Signal',
  studio: 'Studio',
  voltage: 'Voltage'
}

const presetEnumVariants = {
  aura: 'Aura',
  classic: 'Classic',
  default: 'Default',
  dots: 'Dots',
  luminous: 'Luminous',
  mono: 'Mono',
  paper: 'Paper',
  signal: 'Signal',
  studio: 'Studio',
  voltage: 'Voltage'
}

const colorRoles = [
  'canvas',
  'surface',
  'surface-muted',
  'surface-strong',
  'line',
  'ink',
  'ink-soft',
  'ink-muted',
  'brand',
  'brand-solid',
  'brand-soft',
  'on-brand',
  'accent',
  'success',
  'warning',
  'danger',
  'on-danger'
]

const chartNamedRoles = [
  'axis',
  'grid',
  'reference',
  'selection',
  'tooltip-background',
  'tooltip-foreground',
  'sequential-low',
  'sequential-mid',
  'sequential-high',
  'diverging-negative',
  'diverging-mid',
  'diverging-positive'
]

const toCamelCase = value => value.replaceAll(/-([a-z0-9])/gu, (_, character) => character.toUpperCase())
const toSnakeCase = value => value.replaceAll('-', '_')

export const parseHexRgb = hex => {
  if (typeof hex !== 'string' || !/^#[\da-f]{6}$/iu.test(hex)) {
    throw new TypeError(`Expected a 6-digit hex color, received ${JSON.stringify(hex)}.`)
  }

  return {
    b: Number.parseInt(hex.slice(5, 7), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    hex: hex.toUpperCase(),
    r: Number.parseInt(hex.slice(1, 3), 16)
  }
}

const byteHex = value =>
  Math.min(255, Math.max(0, Math.round(value)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase()

export const mixHex = (firstHex, secondHex, weight) => {
  const first = parseHexRgb(firstHex)
  const second = parseHexRgb(secondHex)
  const ratio = Math.min(1, Math.max(0, weight))
  const r = first.r + (second.r - first.r) * ratio
  const g = first.g + (second.g - first.g) * ratio
  const b = first.b + (second.b - first.b) * ratio

  return `#${byteHex(r)}${byteHex(g)}${byteHex(b)}`
}

export const withAlphaHex = (hex, alpha) => {
  const { hex: normalized } = parseHexRgb(hex)
  const clamped = Math.min(1, Math.max(0, alpha))

  return `${normalized}${byteHex(clamped * 255)}`
}

const linearChannel = channel => {
  const unit = channel / 255

  return unit <= 0.040_45 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
}

export const relativeLuminance = hex => {
  const { r, g, b } = parseHexRgb(hex)

  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b)
}

export const contrastRatio = (firstHex, secondHex) => {
  const first = relativeLuminance(firstHex)
  const second = relativeLuminance(secondHex)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)

  return (lighter + 0.05) / (darker + 0.05)
}

export const highestContrastInk = (backgroundHex, lightInk = '#FFFFFF', darkInk = '#09090B') =>
  contrastRatio(backgroundHex, lightInk) >= contrastRatio(backgroundHex, darkInk) ? lightInk : darkInk

const formatRustFloat = value => {
  const rounded = Math.round(value * 10_000) / 10_000

  return Number.isInteger(rounded) ? `${rounded}.0` : String(rounded)
}

const rustColorExpr = hex => {
  const { r, g, b } = parseHexRgb(hex)

  return `LumenColor::rgb(${r}, ${g}, ${b})`
}

const readColorMap = (group, path) => {
  const entries = {}

  for (const role of colorRoles) {
    const token = group[role]

    if (!token || typeof token.$value !== 'string') {
      throw new TypeError(`Missing color token at ${path}.${role}.`)
    }

    entries[role] = parseHexRgb(token.$value).hex
  }

  return entries
}

const readChartColorMap = (group, path) => {
  const named = {}

  for (const role of chartNamedRoles) {
    const token = group[role]

    if (!token || typeof token.$value !== 'string') {
      throw new TypeError(`Missing visualization color token at ${path}.${role}.`)
    }

    named[role] = parseHexRgb(token.$value).hex
  }

  const series = []

  for (let index = 1; index <= 8; index += 1) {
    const token = group[`series-${index}`]

    if (!token || typeof token.$value !== 'string') {
      throw new TypeError(`Missing visualization color token at ${path}.series-${index}.`)
    }

    series.push(parseHexRgb(token.$value).hex)
  }

  return { named, series }
}

const readPx = (token, path) => {
  const value = token?.$value

  if (value?.unit !== 'px' || typeof value.value !== 'number' || !Number.isFinite(value.value)) {
    throw new TypeError(`Expected a px dimension at ${path}.`)
  }

  return value.value
}

const resolvePresetPalette = (source, namedThemes, presetName, scheme) => {
  if (presetName === 'default') return readColorMap(source.color[scheme], `color.${scheme}`)

  const theme = namedThemes[presetName]

  if (!theme) throw new Error(`Missing named theme ${presetName}.`)

  const palette = {}

  for (const role of colorRoles) {
    const value = theme[scheme][toCamelCase(role)]

    if (typeof value !== 'string') throw new TypeError(`Missing ${presetName}.${scheme}.${role}.`)

    palette[role] = parseHexRgb(value).hex
  }

  return palette
}

const resolvePresetSpec = (source, namedThemes, presetName, scheme, foundation) => {
  const palette = resolvePresetPalette(source, namedThemes, presetName, scheme)
  const baseChart = readChartColorMap(source.visualization.color[scheme], `visualization.color.${scheme}`)
  const namedTheme = presetName === 'default' ? null : namedThemes[presetName]

  const series = [...baseChart.series]

  if (namedTheme?.chartBrand?.[scheme]) {
    series[0] = parseHexRgb(namedTheme.chartBrand[scheme]).hex
  }

  const radii = {
    '2xl': foundation.radii['2xl'],
    '3xl': foundation.radii['3xl'],
    full: foundation.radii.full,
    lg: namedTheme?.radii?.lg ?? foundation.radii.lg,
    md: namedTheme?.radii?.md ?? foundation.radii.md,
    sm: namedTheme?.radii?.sm ?? foundation.radii.sm,
    xl: foundation.radii.xl
  }

  const typography = {
    fontSizeBase: foundation.fontSizeBase,
    headingTracking: namedTheme?.typography?.headingTracking ?? 0,
    headingWeight: namedTheme?.typography?.headingWeight ?? 700,
    monoFamily: 'JetBrains Mono',
    monoFontSize: 13,
    sansFamily: namedTheme?.typography?.family ?? 'Inter',
    serifHeadings: namedTheme?.serifHeadings ?? false
  }

  const flatCards = namedTheme?.flatCards ?? false
  const appearance = {
    borderWidth: namedTheme?.borderWidth ?? 1,
    controlShape: namedTheme?.controlShape ?? 'rounded',
    density: namedTheme?.density ?? 'comfortable',
    elevation: namedTheme?.elevation ?? 'soft',
    flatCards,
    shadowsEnabled: !flatCards
  }

  const onSuccess = namedTheme?.onSuccess?.[scheme]
    ? parseHexRgb(namedTheme.onSuccess[scheme]).hex
    : highestContrastInk(palette.success)

  const onWarning = highestContrastInk(palette.warning)
  const onInfo = highestContrastInk(palette.accent)

  return {
    appearance,
    chart: { named: baseChart.named, series },
    displayName: `Lumen ${presetDisplayNames[presetName]} ${scheme === 'light' ? 'Light' : 'Dark'}`,
    onInfo,
    onSuccess,
    onWarning,
    palette,
    preset: presetName,
    radii,
    scheme,
    typography
  }
}

const buildGpuiHighlight = spec => {
  const p = spec.palette
  const series = spec.chart.series
  const subtle = spec.scheme === 'dark' ? mixHex(p.surface, p['surface-muted'], 0.5) : p['surface-muted']
  const style = (color, extra = {}) => ({ color, ...extra })

  return {
    conflict: p.danger,
    created: p.success,
    deleted: p.danger,
    'editor.active_line.background': subtle,
    'editor.active_line_number': p.ink,
    'editor.background': p.surface,
    'editor.foreground': p.ink,
    'editor.gutter.background': p.canvas,
    'editor.invisible': withAlphaHex(p.line, 0.45),
    'editor.line_number': p['ink-muted'],
    hidden: p['ink-muted'],
    hint: p.accent,
    modified: p.warning,
    predictive: p['ink-muted'],
    syntax: {
      attribute: style(p.warning),
      boolean: style(p.accent),
      comment: style(p['ink-muted'], { font_style: 'italic' }),
      comment_doc: style(p['ink-soft'], { font_style: 'italic' }),
      constant: style(series[4]),
      constructor: style(series[3]),
      embedded: style(p.ink),
      emphasis: style(p.ink, { font_style: 'italic' }),
      'emphasis.strong': style(p.ink, { font_weight: 700 }),
      enum: style(series[3]),
      function: style(p.brand),
      hint: style(p['ink-muted']),
      keyword: style(p.accent, { font_weight: 600 }),
      label: style(series[2]),
      link_text: style(p.brand, { font_style: 'underline' }),
      link_uri: style(series[3]),
      number: style(p.warning),
      operator: style(p['ink-soft']),
      predictive: style(p['ink-muted'], { font_style: 'italic' }),
      preproc: style(p.accent),
      primary: style(p.ink),
      property: style(series[3]),
      punctuation: style(p['ink-soft']),
      'punctuation.bracket': style(p['ink-soft']),
      'punctuation.delimiter': style(p['ink-muted']),
      'punctuation.list_marker': style(p.brand),
      'punctuation.special': style(p.accent),
      string: style(p.success),
      'string.escape': style(p.warning),
      'string.regex': style(series[4]),
      'string.special': style(series[1]),
      'string.special.symbol': style(series[4]),
      tag: style(p.brand),
      'tag.doctype': style(p['ink-muted']),
      'text.code.span': style(series[3]),
      'text.literal': style(p.success),
      title: style(p.brand, { font_weight: 700 }),
      type: style(series[3]),
      variable: style(p.ink),
      'variable.special': style(p.accent),
      variant: style(series[4])
    },
    warning: p.warning
  }
}

// ThemeSet colors are flat, so a theme's brandGradient falls back to brand-solid, the color its
// web gradient layers over.
export const buildGpuiComponentThemeConfig = spec => {
  const p = spec.palette
  const hoverTarget = spec.scheme === 'dark' ? p.canvas : p.surface
  const activeTarget = spec.scheme === 'dark' ? p.ink : p.ink
  const primaryHover = mixHex(p['brand-solid'], hoverTarget, 0.14)
  const primaryActive = mixHex(p['brand-solid'], hoverTarget, 0.24)
  const secondaryHover = mixHex(p['surface-muted'], p['surface-strong'], 0.6)
  const secondaryActive = p['surface-strong']
  const dangerHover = mixHex(p.danger, hoverTarget, 0.14)
  const dangerActive = mixHex(p.danger, hoverTarget, 0.24)
  const successHover = mixHex(p.success, hoverTarget, 0.14)
  const successActive = mixHex(p.success, hoverTarget, 0.24)
  const warningHover = mixHex(p.warning, hoverTarget, 0.14)
  const warningActive = mixHex(p.warning, hoverTarget, 0.24)
  const infoHover = mixHex(p.accent, hoverTarget, 0.14)
  const infoActive = mixHex(p.accent, hoverTarget, 0.24)
  const linkHover = mixHex(p.brand, activeTarget, 0.18)
  const linkActive = mixHex(p.brand, activeTarget, 0.3)
  const listActiveBg = withAlphaHex(p.brand, spec.scheme === 'dark' ? 0.18 : 0.12)
  const dropTargetBg = withAlphaHex(p.brand, 0.22)
  const rowBorder = withAlphaHex(p.line, spec.scheme === 'dark' ? 0.55 : 0.65)
  const evenRowBg = mixHex(p.surface, p['surface-muted'], 0.45)

  return {
    colors: {
      'accent.background': p['surface-strong'],
      'accent.foreground': p.ink,
      'accordion.background': p.surface,
      background: p.canvas,
      border: p.line,
      'button.active.background': secondaryActive,
      'button.background': p.surface,
      'button.danger.active.background': dangerActive,
      'button.danger.background': p.danger,
      'button.danger.foreground': p['on-danger'],
      'button.danger.hover.background': dangerHover,
      'button.foreground': p.ink,
      'button.hover.background': secondaryHover,
      'button.info.active.background': infoActive,
      'button.info.background': p.accent,
      'button.info.foreground': spec.onInfo,
      'button.info.hover.background': infoHover,
      'button.primary.active.background': primaryActive,
      'button.primary.background': p['brand-solid'],
      'button.primary.foreground': p['on-brand'],
      'button.primary.hover.background': primaryHover,
      'button.secondary.active.background': secondaryActive,
      'button.secondary.background': p['surface-muted'],
      'button.secondary.foreground': p.ink,
      'button.secondary.hover.background': secondaryHover,
      'button.success.active.background': successActive,
      'button.success.background': p.success,
      'button.success.foreground': spec.onSuccess,
      'button.success.hover.background': successHover,
      'button.warning.active.background': warningActive,
      'button.warning.background': p.warning,
      'button.warning.foreground': spec.onWarning,
      'button.warning.hover.background': warningHover,
      caret: p.brand,
      'chart.1': spec.chart.series[0],
      'chart.2': spec.chart.series[1],
      'chart.3': spec.chart.series[2],
      'chart.4': spec.chart.series[3],
      'chart.5': spec.chart.series[4],
      'chart.bearish': p.danger,
      'chart.bullish': p.success,
      'chart.grid': withAlphaHex(spec.chart.named.grid, 0.7),
      'danger.active.background': dangerActive,
      'danger.background': p.danger,
      'danger.foreground': p['on-danger'],
      'danger.hover.background': dangerHover,
      'description_list.label.background': p['surface-muted'],
      'description_list.label.foreground': p['ink-soft'],
      'drag.border': p.brand,
      'drop_target.background': dropTargetBg,
      foreground: p.ink,
      'group_box.background': p['surface-muted'],
      'group_box.foreground': p.ink,
      'group_box.title.foreground': p['ink-soft'],
      'info.active.background': infoActive,
      'info.background': p.accent,
      'info.foreground': spec.onInfo,
      'info.hover.background': infoHover,
      'input.border': p.line,
      link: p.brand,
      'link.active': linkActive,
      'link.hover': linkHover,
      'list.active.background': listActiveBg,
      'list.active.border': p.brand,
      'list.background': p.surface,
      'list.even.background': evenRowBg,
      'list.head.background': p['surface-muted'],
      'list.highlight.foreground': p.brand,
      'list.hover.background': p['surface-muted'],
      'muted.background': p['surface-muted'],
      'muted.foreground': p['ink-muted'],
      'popover.background': p.surface,
      'popover.foreground': p.ink,
      'primary.active.background': primaryActive,
      'primary.background': p['brand-solid'],
      'primary.foreground': p['on-brand'],
      'primary.hover.background': primaryHover,
      'progress.bar.background': p['brand-solid'],
      ring: p.brand,
      'scrollbar.background': withAlphaHex(p.canvas, 0),
      'scrollbar.thumb.background': withAlphaHex(p['ink-muted'], 0.45),
      'scrollbar.thumb.hover.background': withAlphaHex(p['ink-muted'], 0.75),
      'secondary.active.background': secondaryActive,
      'secondary.background': p['surface-muted'],
      'secondary.foreground': p.ink,
      'secondary.hover.background': secondaryHover,
      'selection.background': p['brand-soft'],
      'sidebar.accent.background': p['surface-strong'],
      'sidebar.accent.foreground': p.ink,
      'sidebar.background': p['surface-muted'],
      'sidebar.border': p.line,
      'sidebar.foreground': p.ink,
      'sidebar.primary.background': p['brand-solid'],
      'sidebar.primary.foreground': p['on-brand'],
      'skeleton.background': p['surface-strong'],
      'slider.background': p['brand-solid'],
      'slider.thumb.background': p.surface,
      'status_bar.background': p['surface-muted'],
      'status_bar.border': p.line,
      'success.active.background': successActive,
      'success.background': p.success,
      'success.foreground': spec.onSuccess,
      'success.hover.background': successHover,
      'switch.background': p['surface-strong'],
      'switch.thumb.background': p.surface,
      'tab.active.background': p.surface,
      'tab.active.foreground': p.ink,
      'tab.background': withAlphaHex(p.canvas, 0),
      'tab.foreground': p['ink-soft'],
      'tab_bar.background': p['surface-muted'],
      'tab_bar.segmented.background': p['surface-muted'],
      'table.active.background': listActiveBg,
      'table.active.border': p.brand,
      'table.background': p.surface,
      'table.even.background': evenRowBg,
      'table.foot.background': p['surface-muted'],
      'table.foot.foreground': p['ink-soft'],
      'table.head.background': p['surface-muted'],
      'table.head.foreground': p['ink-muted'],
      'table.hover.background': p['surface-muted'],
      'table.row.border': rowBorder,
      'title_bar.background': p.canvas,
      'title_bar.border': p.line,
      'warning.active.background': warningActive,
      'warning.background': p.warning,
      'warning.foreground': spec.onWarning,
      'warning.hover.background': warningHover
    },
    'font.family': spec.typography.sansFamily,
    'font.size': spec.typography.fontSizeBase,
    highlight: buildGpuiHighlight(spec),
    mode: spec.scheme,
    'mono_font.family': spec.typography.monoFamily,
    'mono_font.size': spec.typography.monoFontSize,
    name: spec.displayName,
    radius: Math.round(spec.radii.md),
    'radius.lg': Math.round(spec.radii.lg),
    shadow: spec.appearance.shadowsEnabled
  }
}

export const buildGpuiComponentThemeSet = (presetName, lightSpec, darkSpec) => ({
  $schema: gpuiThemeSchemaUrl,
  author: 'Lumen UI',
  name: `Lumen ${presetDisplayNames[presetName]}`,
  themes: [buildGpuiComponentThemeConfig(lightSpec), buildGpuiComponentThemeConfig(darkSpec)],
  url: gpuiDocsUrl
})

const renderRustPalette = palette => {
  const fields = colorRoles.map(role => `        ${toSnakeCase(role)}: ${rustColorExpr(palette[role])},`).join('\n')

  return `LumenPalette {\n${fields}\n    }`
}

const renderRustChart = chart => {
  const named = chartNamedRoles
    .map(role => `        ${toSnakeCase(role)}: ${rustColorExpr(chart.named[role])},`)
    .join('\n')
  const series = chart.series.map(hex => `            ${rustColorExpr(hex)},`).join('\n')

  return `LumenChartPalette {\n${named}\n        series: [\n${series}\n        ],\n    }`
}

const renderRustControlShape = value => (value === 'pill' ? 'LumenControlShape::Pill' : 'LumenControlShape::Rounded')

const rustElevations = {
  glow: 'LumenElevation::Glow',
  offset: 'LumenElevation::Offset',
  ring: 'LumenElevation::Ring',
  soft: 'LumenElevation::Soft'
}

// Throws on an unknown mode so a new elevation can't silently become Soft in the Rust tokens.
export const renderRustElevation = value => {
  if (!Object.hasOwn(rustElevations, value)) {
    throw new TypeError(`No LumenElevation variant for elevation ${JSON.stringify(value)}.`)
  }

  return rustElevations[value]
}

const renderRustDensity = value => (value === 'compact' ? 'LumenDensity::Compact' : 'LumenDensity::Comfortable')

const renderRustSpecConst = spec => {
  const constName = `${spec.preset.toUpperCase()}_${spec.scheme.toUpperCase()}`
  const presetVariant = `LumenPreset::${presetEnumVariants[spec.preset]}`
  const schemeVariant = spec.scheme === 'light' ? 'LumenScheme::Light' : 'LumenScheme::Dark'

  return `/// ${spec.displayName} theme specification.
pub const ${constName}: LumenThemeSpec = LumenThemeSpec {
    preset: ${presetVariant},
    scheme: ${schemeVariant},
    name: ${JSON.stringify(spec.displayName)},
    palette: ${renderRustPalette(spec.palette)},
    chart: ${renderRustChart(spec.chart)},
    on_success: ${rustColorExpr(spec.onSuccess)},
    on_warning: ${rustColorExpr(spec.onWarning)},
    on_info: ${rustColorExpr(spec.onInfo)},
    radii: LumenRadii {
        sm: ${formatRustFloat(spec.radii.sm)},
        md: ${formatRustFloat(spec.radii.md)},
        lg: ${formatRustFloat(spec.radii.lg)},
        xl: ${formatRustFloat(spec.radii.xl)},
        xl2: ${formatRustFloat(spec.radii['2xl'])},
        xl3: ${formatRustFloat(spec.radii['3xl'])},
        full: ${formatRustFloat(spec.radii.full)},
    },
    typography: LumenTypography {
        sans_family: ${JSON.stringify(spec.typography.sansFamily)},
        mono_family: ${JSON.stringify(spec.typography.monoFamily)},
        serif_headings: ${spec.typography.serifHeadings},
        heading_weight: ${spec.typography.headingWeight},
        heading_tracking: ${formatRustFloat(spec.typography.headingTracking)},
        font_size_base: ${formatRustFloat(spec.typography.fontSizeBase)},
        mono_font_size: ${formatRustFloat(spec.typography.monoFontSize)},
    },
    appearance: LumenAppearance {
        control_shape: ${renderRustControlShape(spec.appearance.controlShape)},
        elevation: ${renderRustElevation(spec.appearance.elevation)},
        border_width: ${formatRustFloat(spec.appearance.borderWidth)},
        density: ${renderRustDensity(spec.appearance.density)},
        flat_cards: ${spec.appearance.flatCards},
        shadows_enabled: ${spec.appearance.shadowsEnabled},
    },
};`
}

export const buildRustTokensSource = (foundation, specsByPreset) => {
  const specConsts = presetOrder
    .flatMap(preset => [
      renderRustSpecConst(specsByPreset[preset].light),
      renderRustSpecConst(specsByPreset[preset].dark)
    ])
    .join('\n\n')

  const specMatchArms = presetOrder
    .flatMap(preset => {
      const variant = presetEnumVariants[preset]
      const upper = preset.toUpperCase()

      return [
        `        (LumenPreset::${variant}, LumenScheme::Light) => &${upper}_LIGHT,`,
        `        (LumenPreset::${variant}, LumenScheme::Dark) => &${upper}_DARK,`
      ]
    })
    .join('\n')

  const jsonMatchArms = presetOrder
    .map(
      preset =>
        `        LumenPreset::${presetEnumVariants[preset]} => include_str!("../../themes/lumen-${preset}.json"),`
    )
    .join('\n')

  return `// Generated by scripts/generate-gpui-theme.mjs from tokens/lumen.tokens.json; do not edit.

use crate::color::LumenColor;
use crate::theme::{
    LumenAppearance, LumenChartPalette, LumenControlShape, LumenControlTokens, LumenDensity,
    LumenElevation, LumenPalette, LumenPreset, LumenRadii, LumenScheme, LumenSpacing,
    LumenThemeSpec, LumenTypography,
};

/// Shared spacing scale in logical pixels.
pub const SPACING: LumenSpacing = LumenSpacing {
    zero: ${formatRustFloat(foundation.spacing.zero)},
    xs: ${formatRustFloat(foundation.spacing.xs)},
    sm: ${formatRustFloat(foundation.spacing.sm)},
    md: ${formatRustFloat(foundation.spacing.md)},
    lg: ${formatRustFloat(foundation.spacing.lg)},
    xl: ${formatRustFloat(foundation.spacing.xl)},
    xl2: ${formatRustFloat(foundation.spacing['2xl'])},
    xl3: ${formatRustFloat(foundation.spacing['3xl'])},
};

/// Shared interactive control geometry and focus metrics.
pub const CONTROL: LumenControlTokens = LumenControlTokens {
    height_sm: ${formatRustFloat(foundation.control.heightSm)},
    height_md: ${formatRustFloat(foundation.control.heightMd)},
    height_lg: ${formatRustFloat(foundation.control.heightLg)},
    focus_ring_width: ${formatRustFloat(foundation.control.focusRingWidth)},
    focus_halo_width: ${formatRustFloat(foundation.control.focusHaloWidth)},
    focus_halo_opacity: ${formatRustFloat(foundation.control.focusHaloOpacity)},
    disabled_opacity: ${formatRustFloat(foundation.control.disabledOpacity)},
};

${specConsts}

/// Returns the static theme specification for a Lumen preset and color scheme.
pub const fn theme_spec(preset: LumenPreset, scheme: LumenScheme) -> &'static LumenThemeSpec {
    match (preset, scheme) {
${specMatchArms}
    }
}

/// Returns the embedded \`gpui-component\` \`ThemeSet\` JSON containing both light and dark modes.
pub const fn theme_set_json(preset: LumenPreset) -> &'static str {
    match preset {
${jsonMatchArms}
    }
}
`
}

export const buildGpuiThemeOutputs = (source, siteColors, fonts) => {
  const namedThemes = resolveNamedThemes(source, siteColors, fonts)

  const foundation = {
    control: {
      disabledOpacity: source.control['disabled-opacity'].$value,
      focusHaloOpacity: source.control.focus['halo-opacity'].$value,
      focusHaloWidth: readPx(source.control.focus['halo-width'], 'control.focus.halo-width'),
      focusRingWidth: readPx(source.control.focus['ring-width'], 'control.focus.ring-width'),
      heightLg: readPx(source.control.height.lg, 'control.height.lg'),
      heightMd: readPx(source.control.height.md, 'control.height.md'),
      heightSm: readPx(source.control.height.sm, 'control.height.sm')
    },
    fontSizeBase: readPx(source.typography['font-size'].sm, 'typography.font-size.sm'),
    radii: {
      '2xl': readPx(source.radius['2xl'], 'radius.2xl'),
      '3xl': readPx(source.radius['3xl'], 'radius.3xl'),
      full: readPx(source.radius.full, 'radius.full'),
      lg: readPx(source.radius.lg, 'radius.lg'),
      md: readPx(source.radius.md, 'radius.md'),
      sm: readPx(source.radius.sm, 'radius.sm'),
      xl: readPx(source.radius.xl, 'radius.xl')
    },
    spacing: {
      '2xl': readPx(source.space['2xl'], 'space.2xl'),
      '3xl': readPx(source.space['3xl'], 'space.3xl'),
      lg: readPx(source.space.lg, 'space.lg'),
      md: readPx(source.space.md, 'space.md'),
      sm: readPx(source.space.sm, 'space.sm'),
      xl: readPx(source.space.xl, 'space.xl'),
      xs: readPx(source.space.xs, 'space.xs'),
      zero: readPx(source.space.zero, 'space.zero')
    }
  }

  const specsByPreset = {}
  const outputs = []

  for (const preset of presetOrder) {
    const light = resolvePresetSpec(source, namedThemes, preset, 'light', foundation)
    const dark = resolvePresetSpec(source, namedThemes, preset, 'dark', foundation)

    specsByPreset[preset] = { dark, light }

    const themeSet = buildGpuiComponentThemeSet(preset, light, dark)

    outputs.push([`packages/gpui-theme/themes/lumen-${preset}.json`, `${JSON.stringify(themeSet, null, 2)}\n`])
  }

  outputs.push(['packages/gpui-theme/src/generated/tokens.rs', buildRustTokensSource(foundation, specsByPreset)])

  return { foundation, outputs, specsByPreset }
}

const writeOutput = async (path, content, checkOnly) => {
  const formatted = formatGenerated(path, content.endsWith('\n') ? content : `${content}\n`)

  if (checkOnly) {
    const current = await readFile(path, 'utf8').catch(() => '')

    if (current !== formatted) {
      throw new Error(`${path.slice(repoRoot.length + 1)} is stale. Run \`pnpm run generate:gpui-theme\`.`)
    }

    return
  }

  await mkdir(dirname(path), { recursive: true })

  const tempPath = `${path}.${process.pid}.tmp`

  try {
    await writeFile(tempPath, formatted, 'utf8')

    await rename(tempPath, path)
  } finally {
    await rm(tempPath, { force: true })
  }
}

const main = async () => {
  const checkOnly = process.argv.includes('--check')
  const [sourceText, fonts, siteColors] = await Promise.all([
    readFile(tokensPath, 'utf8'),
    readFontCatalog(repoRoot),
    readSanti020kSiteColors()
  ])
  const source = JSON.parse(sourceText)
  const { outputs } = buildGpuiThemeOutputs(source, siteColors, fonts)

  for (const [relativePath, content] of outputs) {
    await writeOutput(join(repoRoot, relativePath), content, checkOnly)
  }

  process.stdout.write(
    `lumen-gpui-theme: ${checkOnly ? 'verified' : 'generated'} ${outputs.length} files (${presetOrder.length * schemes.length} themes)\n`
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main()
}
