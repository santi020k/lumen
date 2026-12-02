import { Field, Label, Note, RadioGroup, Select } from '@santi020k/lumen-react'
import {
  adapterVersion,
  appearancesFor,
  defaultFor,
  type ExportTarget,
  isBrandMode,
  isNativeTarget,
  isPlatform,
  isV6Target,
  isVersion,
  isWebPlatform,
  nativeBaseline,
  nativeVersionsFor,
  platforms,
  readTarget,
  startingModeFor,
  supportsAppearance,
  versions,
  type WebPlatform
} from './targets.js'

const platformOptions = Object.entries(platforms).map(([value, { label }]) => ({ value, label }))

const versionOptions = (platform: WebPlatform) =>
  versions.map(value => ({
    value,
    label:
      (platform === 'astro'
        ? `Lumen Astro ${value}`
        : `Lumen ${value} · ${platforms[platform].label} ${adapterVersion(platform, value)}`) +
      (value === '6.0.0' ? ' · Preview' : '')
  }))

const startingModes = [
  { value: 'project', label: 'Project' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
] as const

interface ExportSettingsProps {
  busy: boolean
  target: ExportTarget
  changeTarget: (next: ExportTarget) => void
}

export const ExportSettings = ({ busy, target, changeTarget }: ExportSettingsProps) => {
  const platform = target.platform ?? 'astro'

  return (
    <div className="settings-fields" data-platform={platform}>
      <Field className="platform-field">
        <Label htmlFor="lumen-platform" id="platform-label">
          Export target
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
              options={nativeVersionsFor(target.platform).map(version => ({
                value: version,
                label: `${version}${version === defaultFor(target.platform).version ? ' · v6 preview' : ''}`
              }))}
              value={target.version}
            />
          </Field>
          <p className="native-version">{nativeBaseline[target.platform]} · Uses project appearance</p>
        </>
      ) : (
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
                const next = readTarget(platform, version, appearance, version === '6.0.0' ? target.scheme : undefined)

                if (next) changeTarget(next)
              }}
              options={versionOptions(target.platform ?? 'astro')}
              value={target.version}
            />
          </Field>
          <Field>
            <Label htmlFor="lumen-appearance" id="appearance-label">
              Project appearance
            </Label>
            <Select
              aria-labelledby="appearance-label"
              disabled={busy}
              id="lumen-appearance"
              onValueChange={appearance => {
                if (appearance === 'santi020k' && isBrandMode(target.appearance)) return

                const mode = startingModeFor(target)
                const selected =
                  appearance === 'santi020k' ? `santi020k-${mode === 'dark' ? 'dark' : 'light'}` : appearance
                const scheme =
                  target.version === '6.0.0' && !isBrandMode(selected) && mode !== 'project' ? mode : undefined
                const next = readTarget(platform, target.version, selected, scheme)

                if (next) changeTarget(next)
              }}
              options={appearancesFor(target.version)}
              value={isBrandMode(target.appearance) ? 'santi020k' : target.appearance}
            />
          </Field>
          {(target.version === '6.0.0' || isBrandMode(target.appearance)) && (
            <RadioGroup className="starting-mode" disabled={busy}>
              <legend>Starting mode</legend>
              {startingModes
                .filter(mode => mode.value !== 'project' || !isBrandMode(target.appearance))
                .map(({ value, label }) => (
                  <Label key={value}>
                    <input
                      checked={startingModeFor(target) === value}
                      name="starting-mode"
                      onChange={() => {
                        const branded = isBrandMode(target.appearance)
                        const appearance = branded ? `santi020k-${value}` : target.appearance
                        const next = readTarget(
                          platform,
                          target.version,
                          appearance,
                          !branded && value !== 'project' ? value : undefined
                        )

                        if (next) changeTarget(next)
                      }}
                      type="radio"
                      value={value}
                    />
                    {label}
                  </Label>
                ))}
            </RadioGroup>
          )}
        </>
      )}
      {isV6Target(target) && (
        <Note borderPosition="none" className="release-note" label="Lumen 6 preview">
          Confirm the target version is published before installing.
        </Note>
      )}
    </div>
  )
}
