import { Badge, Button, Card, Stack } from '@santi020k/lumen-react'
import { useState } from 'react'

import auraTheme from '../../../../packages/gpui-theme/themes/lumen-aura.json'
import classicTheme from '../../../../packages/gpui-theme/themes/lumen-classic.json'
import defaultTheme from '../../../../packages/gpui-theme/themes/lumen-default.json'
import dotsTheme from '../../../../packages/gpui-theme/themes/lumen-dots.json'
import luminousTheme from '../../../../packages/gpui-theme/themes/lumen-luminous.json'
import monoTheme from '../../../../packages/gpui-theme/themes/lumen-mono.json'
import paperTheme from '../../../../packages/gpui-theme/themes/lumen-paper.json'
import signalTheme from '../../../../packages/gpui-theme/themes/lumen-signal.json'
import studioTheme from '../../../../packages/gpui-theme/themes/lumen-studio.json'
import voltageTheme from '../../../../packages/gpui-theme/themes/lumen-voltage.json'

interface GpuiThemeHighlight {
  'editor.background'?: string
  'editor.foreground'?: string
  syntax?: Record<string, { color?: string; font_style?: string; font_weight?: number }>
}

interface GpuiThemeConfig {
  name: string
  mode: string
  'font.family': string
  'font.size': number
  'mono_font.family': string
  'mono_font.size': number
  radius: number
  'radius.lg': number
  shadow: boolean
  colors: Record<string, string>
  highlight?: GpuiThemeHighlight
}

interface GpuiThemeSet {
  name: string
  author: string
  themes: GpuiThemeConfig[]
}

const defaultPresetEntry = { id: 'studio', label: 'Studio', set: studioTheme }

const presets: readonly { id: string; label: string; set: GpuiThemeSet }[] = [
  defaultPresetEntry,
  { id: 'mono', label: 'Mono', set: monoTheme },
  { id: 'default', label: 'Default', set: defaultTheme },
  { id: 'paper', label: 'Paper', set: paperTheme },
  { id: 'luminous', label: 'Luminous', set: luminousTheme },
  { id: 'voltage', label: 'Voltage', set: voltageTheme },
  { id: 'signal', label: 'Signal', set: signalTheme },
  { id: 'classic', label: 'Classic', set: classicTheme },
  { id: 'aura', label: 'Aura', set: auraTheme },
  { id: 'dots', label: 'Dots', set: dotsTheme }
]

const swatchKeys = [
  ['Canvas', 'background'],
  ['Surface', 'popover.background'],
  ['Sidebar', 'sidebar.background'],
  ['Border', 'border'],
  ['Primary', 'primary.background'],
  ['Ring', 'ring'],
  ['Success', 'success.background'],
  ['Warning', 'warning.background'],
  ['Danger', 'danger.background'],
  ['Info', 'info.background']
] as const

const chartKeys = ['chart.1', 'chart.2', 'chart.3', 'chart.4', 'chart.5'] as const

/** Interactive browser preview of the generated gpui-component ThemeSet JSON files. */
export const GpuiThemePlayground = () => {
  const [presetId, setPresetId] = useState<string>('studio')
  const [mode, setMode] = useState<'light' | 'dark'>('dark')
  const [copied, setCopied] = useState(false)

  const selected = presets.find(entry => entry.id === presetId) ?? defaultPresetEntry
  const theme = selected.set.themes.find(entry => entry.mode === mode) ?? selected.set.themes[0]

  if (!theme) return null

  const c = theme.colors
  const jsonText = JSON.stringify(selected.set, null, 2)

  const writeJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonText)
    } catch {
      return
    }

    setCopied(true)
    setTimeout(() => {
      setCopied(false)
    }, 1600)
  }

  const copyJson = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return

    writeJson().catch(() => undefined)
  }

  return (
    <Card aria-label="GPUI ThemeSet interactive preview">
      <Stack gap="group">
        <Stack direction="horizontal" gap="related" wrap>
          {presets.map(entry => (
            <Button
              key={entry.id}
              size="sm"
              type="button"
              variant={entry.id === selected.id ? 'default' : 'outline'}
              onClick={() => {
                setPresetId(entry.id)
                setCopied(false)
              }}
            >
              {entry.label}
            </Button>
          ))}
          <Button
            size="sm"
            type="button"
            variant="secondary"
            onClick={() => {
              setMode(current => (current === 'dark' ? 'light' : 'dark'))
            }}
          >
            {mode === 'dark' ? 'Mode: Dark' : 'Mode: Light'}
          </Button>
          <Button size="sm" type="button" variant="outline" onClick={copyJson}>
            {copied ? 'Copied JSON' : 'Copy ThemeSet JSON'}
          </Button>
        </Stack>

        <div
          style={{
            background: c.background,
            border: `1px solid ${c.border}`,
            borderRadius: `${theme['radius.lg']}px`,
            boxShadow: theme.shadow ? '0 10px 28px rgba(0, 0, 0, 0.16)' : 'none',
            color: c.foreground,
            display: 'grid',
            fontFamily:
              selected.id === 'mono'
                ? '"Lumen JetBrains Mono", "JetBrains Mono", ui-monospace, monospace'
                : `"Lumen ${theme['font.family']}", "${theme['font.family']}", system-ui, sans-serif`,
            fontSize: `${theme['font.size']}px`,
            gridTemplateColumns: 'minmax(11rem, 13rem) 1fr',
            overflow: 'hidden'
          }}
        >
          <aside
            style={{
              background: c['sidebar.background'],
              borderInlineEnd: `1px solid ${c['sidebar.border']}`,
              color: c['sidebar.foreground'],
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              padding: '0.875rem'
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', opacity: 0.72 }}>
              WORKSPACE
            </div>
            <div
              style={{
                background: c['sidebar.primary.background'],
                borderRadius: `${theme.radius}px`,
                color: c['sidebar.primary.foreground'],
                fontWeight: 600,
                padding: '0.45rem 0.65rem'
              }}
            >
              Agent Studio
            </div>
            <div
              style={{
                background: c['sidebar.accent.background'],
                borderRadius: `${theme.radius}px`,
                color: c['sidebar.accent.foreground'],
                padding: '0.45rem 0.65rem'
              }}
            >
              Local Models
            </div>
            <div style={{ color: c['muted.foreground'], padding: '0.45rem 0.65rem' }}>Diff Inspector</div>
            <div style={{ marginTop: 'auto', fontSize: '0.75rem', color: c['muted.foreground'] }}>
              {theme['font.family']} · r={theme.radius}px
            </div>
          </aside>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', padding: '1rem' }}>
            <div
              style={{
                alignItems: 'center',
                borderBlockEnd: `1px solid ${c.border}`,
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
                justifyContent: 'space-between',
                paddingBlockEnd: '0.65rem'
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>{theme.name}</div>
                <div style={{ color: c['muted.foreground'], fontSize: '0.8125rem' }}>
                  gpui-component ThemeSet · {theme.shadow ? 'Elevated shadows' : 'Flat hairline surfaces'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <span
                  style={{
                    background: c['secondary.background'],
                    border: `1px solid ${c.border}`,
                    borderRadius: `${theme.radius}px`,
                    color: c['secondary.foreground'],
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    padding: '0.35rem 0.7rem'
                  }}
                >
                  Secondary
                </span>
                <span
                  style={{
                    background: c['primary.background'],
                    borderRadius: `${theme.radius}px`,
                    color: c['primary.foreground'],
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    padding: '0.35rem 0.7rem'
                  }}
                >
                  Run Action
                </span>
              </div>
            </div>

            <div
              style={{
                background: c['popover.background'],
                border: `1px solid ${c['input.border']}`,
                borderRadius: `${theme.radius}px`,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
                padding: '0.75rem'
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {(
                  [
                    ['Success', c['success.background'], c['success.foreground']],
                    ['Warning', c['warning.background'], c['warning.foreground']],
                    ['Danger', c['danger.background'], c['danger.foreground']],
                    ['Info', c['info.background'], c['info.foreground']]
                  ] as const
                ).map(([label, bg, fg]) => (
                  <span
                    key={label}
                    style={{
                      background: bg,
                      borderRadius: `${theme.radius}px`,
                      color: fg,
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '0.2rem 0.55rem'
                    }}
                  >
                    {label}
                  </span>
                ))}
              </div>
              <div
                style={{
                  background: theme.highlight?.['editor.background'] ?? c['selection.background'],
                  border: `1px solid ${c.ring}`,
                  borderRadius: `${theme.radius}px`,
                  color: theme.highlight?.['editor.foreground'] ?? c.foreground,
                  fontFamily: `"Lumen ${theme['mono_font.family']}", "${theme['mono_font.family']}", ui-monospace, monospace`,
                  fontSize: `${theme['mono_font.size']}px`,
                  padding: '0.5rem 0.65rem'
                }}
              >
                <span style={{ color: theme.highlight?.syntax?.keyword?.color, fontWeight: 600 }}>let</span>{' '}
                <span style={{ color: theme.highlight?.syntax?.variable?.color }}>theme</span>{' '}
                <span style={{ color: theme.highlight?.syntax?.operator?.color }}>=</span>{' '}
                <span style={{ color: theme.highlight?.syntax?.type?.color }}>LumenPreset</span>::
                <span style={{ color: theme.highlight?.syntax?.function?.color }}>Studio</span>.
                <span style={{ color: theme.highlight?.syntax?.function?.color }}>theme_set_json</span>(){' '}
                <span style={{ color: theme.highlight?.syntax?.comment?.color, fontStyle: 'italic' }}>
                  {'// 100+ keys + syntax'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                <span style={{ color: c['muted.foreground'], fontSize: '0.75rem', marginInlineEnd: '0.25rem' }}>
                  Chart series
                </span>
                {chartKeys.map(key => (
                  <span
                    key={key}
                    title={`${key}: ${c[key]}`}
                    style={{
                      background: c[key],
                      borderRadius: '999px',
                      display: 'inline-block',
                      height: '0.85rem',
                      width: '1.75rem'
                    }}
                  />
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gap: '0.4rem',
                gridTemplateColumns: 'repeat(auto-fill, minmax(7.5rem, 1fr))'
              }}
            >
              {swatchKeys.map(([label, key]) => (
                <div
                  key={key}
                  style={{
                    alignItems: 'center',
                    background: c['muted.background'],
                    border: `1px solid ${c.border}`,
                    borderRadius: `${theme.radius}px`,
                    display: 'flex',
                    gap: '0.45rem',
                    padding: '0.35rem 0.5rem'
                  }}
                >
                  <span
                    style={{
                      background: c[key],
                      border: `1px solid ${c.border}`,
                      borderRadius: '4px',
                      flexShrink: 0,
                      height: '0.9rem',
                      width: '0.9rem'
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600 }}>{label}</div>
                    <div style={{ color: c['muted.foreground'], fontFamily: 'monospace', fontSize: '0.68rem' }}>
                      {c[key]}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <Stack direction="horizontal" gap="related" wrap>
          <Badge variant="secondary">{`packages/gpui-theme/themes/lumen-${selected.id}.json`}</Badge>
          <Badge variant="outline">{`${Object.keys(c).length} color keys`}</Badge>
          <Badge variant="outline">{`radius: ${theme.radius}px / lg: ${theme['radius.lg']}px`}</Badge>
          <Badge variant="outline">{`font: ${theme['font.family']}`}</Badge>
        </Stack>
      </Stack>
    </Card>
  )
}
