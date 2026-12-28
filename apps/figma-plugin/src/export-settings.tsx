import { Callout, ColorPicker, Field, Label, Segmented, Select } from '@santi020k/lumen-react'
import { isBrandColor, isPaletteStarter, type Palette, paletteStarters } from './palette.js'
import { PickerSamples, PlatformIcon } from './selection-art.js'
import {
  adapterVersion,
  appearancesFor,
  brandFamilyOf,
  brandMode,
  defaultFor,
  type ExportTarget,
  isBrandFamily,
  isBrandMode,
  isNativeTarget,
  isPlatform,
  isVersion,
  isWebPlatform,
  nativeBaseline,
  nativeVersionsFor,
  platforms,
  readTarget,
  startingModeFor,
  supportsAppearance,
  supportsPalette,
  supportsV6Features,
  versions,
  type WebPlatform,
  type WebTarget
} from './targets.js'

const platformOptions = Object.entries(platforms).map(([value, { label }]) => ({ value, label }))

const versionOptions = (platform: WebPlatform) =>
  versions.map(value => ({
    value,
    label:
      platform === 'astro'
        ? `Lumen Astro ${value}`
        : `Lumen ${value} · ${platforms[platform].label} ${adapterVersion(platform, value)}`
  }))

const startingModes = [
  { value: 'project', label: 'Project' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
] as const

// A starting brand color for the custom palette; the designer replaces it with their own.
const defaultBrandColor = '#2563eb'

const paletteOptions = [
  { value: 'none', label: 'Appearance colors' },
  ...Object.entries(paletteStarters).map(([value, label]) => ({ value, label: `${label} starter` })),
  { value: 'custom', label: 'Custom color' }
]

const paletteChoice = (palette: Palette | undefined) => {
  if (!palette) return 'none'

  return isPaletteStarter(palette) ? palette : 'custom'
}

interface ExportSettingsProps {
  busy: boolean
  target: ExportTarget
  changeTarget: (next: ExportTarget) => void
}

interface WebSettingsProps extends ExportSettingsProps {
  target: WebTarget
}

const PaletteSettings = ({ busy, target, changeTarget }: WebSettingsProps) => {
  const platform = target.platform ?? 'astro'
  const { palette } = target

  const choosePalette = (next: Palette | undefined) => {
    const updated = readTarget(platform, target.version, target.appearance, target.scheme, next)

    if (updated) changeTarget(updated)
  }

  return (
    <>
      <Field
        className="palette-field"
        data-choice={paletteChoice(palette)}
        style={{ color: 'inherit', ...{ '--custom-swatch': isBrandColor(palette) ? palette : defaultBrandColor } }}
      >
        <Label htmlFor="lumen-palette" id="palette-label">
          Brand palette
        </Label>
        <Select
          aria-labelledby="palette-label"
          disabled={busy}
          id="lumen-palette"
          onValueChange={value => {
            if (value === 'none') choosePalette(undefined)
            else if (value === 'custom') choosePalette(isBrandColor(palette) ? palette : defaultBrandColor)
            else if (isPaletteStarter(value)) choosePalette(value)
          }}
          options={paletteOptions}
          value={paletteChoice(palette)}
        />
      </Field>
      {isBrandColor(palette) && (
        <Field className="brand-color-field">
          <Label htmlFor="lumen-brand-color">Brand color</Label>
          <div className="brand-color-control">
            <ColorPicker
              aria-describedby="lumen-brand-color-value"
              disabled={busy}
              id="lumen-brand-color"
              onChange={event => {
                const value = event.currentTarget.value.toLowerCase()

                if (isBrandColor(value)) choosePalette(value)
              }}
              value={palette}
            />
            <output htmlFor="lumen-brand-color" id="lumen-brand-color-value">
              {palette}
            </output>
          </div>
        </Field>
      )}
      {palette && (
        <Callout className="palette-note" label="Generated palette">
          Exports contrast-checked light and dark colors with createLumenPalette.
          {target.appearance === 'aura' && " It replaces Aura's brand gradient with a solid brand fill."} The Figma
          selection keeps its library colors.
        </Callout>
      )}
    </>
  )
}

const WebSettings = ({ busy, target, changeTarget }: WebSettingsProps) => {
  const platform = target.platform ?? 'astro'
  const family = brandFamilyOf(target.appearance)

  return (
    <>
      <Field>
        <Label htmlFor="lumen-version" id="version-label">
          Target version
        </Label>
        <Select
          aria-labelledby="version-label"
          disabled={busy}
          id="lumen-version"
          onValueChange={version => {
            if (!isVersion(version)) return

            const appearance = supportsAppearance(version, target.appearance) ? target.appearance : 'project'
            const current = supportsV6Features(version)
            const next = readTarget(
              platform,
              version,
              appearance,
              current ? target.scheme : undefined,
              current && supportsPalette(version, appearance) ? target.palette : undefined
            )

            if (next) changeTarget(next)
          }}
          options={versionOptions(platform)}
          value={target.version}
        />
      </Field>
      <Field className="appearance-field" data-choice={family ?? target.appearance}>
        <Label htmlFor="lumen-appearance" id="appearance-label">
          Project appearance
        </Label>
        <Select
          aria-labelledby="appearance-label"
          disabled={busy}
          id="lumen-appearance"
          onValueChange={appearance => {
            if (appearance === family) return

            const mode = startingModeFor(target)
            const selected = isBrandFamily(appearance)
              ? brandMode(appearance, mode === 'dark' ? 'dark' : 'light')
              : appearance
            const branded = isBrandMode(selected)
            const scheme = supportsV6Features(target.version) && !branded && mode !== 'project' ? mode : undefined
            const next = readTarget(platform, target.version, selected, scheme, branded ? undefined : target.palette)

            if (next) changeTarget(next)
          }}
          options={appearancesFor(target.version)}
          value={family ?? target.appearance}
        />
      </Field>
      {supportsPalette(target.version, target.appearance) && (
        <PaletteSettings busy={busy} changeTarget={changeTarget} target={target} />
      )}
      {(supportsV6Features(target.version) || family) && (
        <div className="starting-mode">
          <span id="starting-mode-label">Starting mode</span>
          <Segmented
            aria-labelledby="starting-mode-label"
            name="starting-mode"
            value={startingModeFor(target)}
            options={startingModes
              .filter(mode => mode.value !== 'project' || !family)
              .map(mode => ({ ...mode, disabled: busy }))}
            onValueChange={value => {
              if (value !== 'light' && value !== 'dark' && value !== 'project') return
              const appearance = family && value !== 'project' ? brandMode(family, value) : target.appearance
              const next = readTarget(
                platform,
                target.version,
                appearance,
                !family && value !== 'project' ? value : undefined,
                target.palette
              )
              if (next) changeTarget(next)
            }}
          />
        </div>
      )}
    </>
  )
}

export const ExportSettings = ({ busy, target, changeTarget }: ExportSettingsProps) => {
  const platform = target.platform ?? 'astro'

  return (
    <div className="settings-fields" data-platform={platform}>
      <PickerSamples />
      <Field className="platform-field">
        <Label htmlFor="lumen-platform" id="platform-label">
          <PlatformIcon platform={platform} /> Export target
        </Label>
        <Select
          aria-labelledby="platform-label"
          disabled={busy}
          id="lumen-platform"
          onValueChange={value => {
            if (!isPlatform(value)) return

            const next =
              isWebPlatform(value) && !isNativeTarget(target) ? { ...target, platform: value } : defaultFor(value)

            changeTarget(next)
          }}
          options={platformOptions}
          value={platform}
        />
      </Field>
      {isNativeTarget(target) ? (
        <>
          <Field className="platform-field">
            <Label htmlFor="lumen-version" id="version-label">
              Target version
            </Label>
            <Select
              aria-labelledby="version-label"
              disabled={busy}
              id="lumen-version"
              onValueChange={version => {
                const next = readTarget(platform, version, 'project')

                if (next) changeTarget(next)
              }}
              options={nativeVersionsFor(target.platform).map(version => ({ value: version, label: version }))}
              value={target.version}
            />
          </Field>
          <p className="native-version">{nativeBaseline[target.platform]} · Uses project appearance</p>
        </>
      ) : (
        <WebSettings busy={busy} changeTarget={changeTarget} target={target} />
      )}
    </div>
  )
}
