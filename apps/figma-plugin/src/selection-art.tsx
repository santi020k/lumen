import { createLumenPalette, createLumenReadingThemePack } from '@santi020k/lumen-core'
import { useMemo } from 'react'

import { paletteSeeds } from './palette.js'
import { type ExportTarget, isBrandMode, isNativeTarget } from './targets.js'

// Sample the current token catalog without applying export settings to the Figma panel.
const sampleColors = (target: ExportTarget) => {
  if (isNativeTarget(target)) return null
  if (target.palette) return createLumenPalette(paletteSeeds(target.palette))
  const { appearance } = target
  if (appearance === 'field') return createLumenPalette(paletteSeeds('field'))
  if (appearance === 'project' || appearance === 'glass' || appearance === 'lumen' || isBrandMode(appearance))
    return null

  return createLumenReadingThemePack(appearance).modes
}

export const SelectionArt = ({ target }: { target: ExportTarget }) => {
  const colors = useMemo(() => sampleColors(target), [target])
  const scheme = isNativeTarget(target) ? undefined : target.scheme
  const theme = isBrandMode(target.appearance) ? target.appearance : scheme
  const style = colors
    ? {
        '--light-paper': colors.light.surface,
        '--dark-paper': colors.dark.surface,
        '--light-accent': colors.light.brand,
        '--dark-accent': colors.dark.brand,
        '--light-ink': colors.light.ink,
        '--dark-ink': colors.dark.ink,
        color: 'hsl(var(--sample-brand))'
      }
    : undefined

  return (
    <svg
      aria-hidden="true"
      className="selection-art"
      data-theme={theme}
      fill="none"
      focusable="false"
      style={style}
      viewBox="0 0 130 96"
    >
      <g stroke="currentColor" strokeLinejoin="round">
        <rect
          fill="currentColor"
          fillOpacity=".12"
          height="60"
          rx="7"
          strokeOpacity=".35"
          transform="rotate(-12 65 48)"
          width="89"
          x="16"
          y="13"
        />
        <rect fill="hsl(var(--sample-paper))" height="60" rx="6" strokeWidth="1.6" width="90" x="24" y="22" />
        <path d="M24 36h90" strokeOpacity=".35" />
        <g fill="currentColor" stroke="none">
          <circle cx="32" cy="29" r="2" />
          <circle cx="39" cy="29" r="2" opacity=".55" />
          <circle cx="46" cy="29" r="2" opacity=".3" />
          <rect height="30" rx="4" width="26" x="32" y="44" opacity=".16" />
          <path d="M36 68l7-12 4 6 3-4 5 10Z" />
          <circle cx="50" cy="51" r="3" />
          <rect height="8" rx="3" width="26" x="66" y="66" />
        </g>
        <path d="M67 47h36m-36 8h25" stroke="hsl(var(--sample-ink))" strokeLinecap="round" strokeWidth="3.5" />
        <g fill="hsl(var(--sample-paper))" strokeWidth="1.5">
          <rect height="6" width="6" x="21" y="19" />
          <rect height="6" width="6" x="111" y="19" />
          <rect height="6" width="6" x="21" y="79" />
          <rect height="6" width="6" x="111" y="79" />
        </g>
      </g>
    </svg>
  )
}
