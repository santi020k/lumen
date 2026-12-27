import { createPlayground, type Playground, type PlaygroundControl, type PlaygroundExample } from './playground-engine'
import { toSlug } from './routes'

const presetNames = ['Studio', 'Mono', 'Default', 'Paper', 'Luminous', 'Voltage', 'Signal', 'Classic', 'Aura', 'Dots']
const preset: PlaygroundControl = {
  key: 'preview.preset',
  kind: 'choice',
  label: 'Theme',
  options: presetNames,
  value: 'Studio'
}

export const studioModel = (name: string, example: PlaygroundExample): Playground => {
  const { code, label } = example
  if (code.includes('LumenPreset::Studio') && label.startsWith('GPUI')) {
    return {
      controls: [preset],
      render: values => {
        const selected = values[preset.key] ?? preset.value
        return [
          {
            label,
            code: code.replaceAll(
              'LumenPreset::Studio',
              `LumenPreset::${presetNames.includes(selected) ? selected : preset.value}`
            )
          }
        ]
      }
    }
  }
  if (code.includes('use lumen_gpui::prelude::*;')) {
    const text = code.split('"')[3]
    const control: PlaygroundControl = { key: `${name}.text`, label: 'Text', kind: 'text', value: text ?? '' }
    return {
      controls: text ? [control] : [],
      render: values => {
        const input = values[control.key]
          ?.slice(0, 100)
          .replaceAll('\\', '\\\\')
          .replaceAll('"', '\\"')
          .replaceAll('\n', '\\n')
        return [{ label, code: text && input ? code.replaceAll(`"${text}"`, () => `"${input}"`) : code }]
      }
    }
  }
  const model = createPlayground(name, [example])
  if (name === 'Button' && (label === 'Compose' || label === 'ArkUI')) {
    const original = label === 'Compose' ? 'Text.text' : 'Button.label'
    const controls = model.controls.map(control => ({
      ...control,
      key: control.key.replaceAll(original, 'Button.text')
    }))
    return {
      controls,
      render: values =>
        model.render(
          Object.fromEntries(
            Object.entries(values).map(([key, value]) => [key.replaceAll('Button.text', original), value])
          )
        )
    }
  }
  if (model.controls.length || !['React', 'Elements', 'Astro'].includes(label)) return model
  const tag = label === 'Elements' ? `lumen-${toSlug(name)}` : name
  const start = code.indexOf(`<${tag}`)
  const end = start + tag.length + 1
  if (start < 0 || !/[\s/>]/u.test(code.charAt(end))) return model
  const theme = { ...preset, value: 'Inherit', options: ['Inherit', ...presetNames] }
  return {
    controls: [theme],
    render: values => {
      const selected = values[theme.key] ?? theme.value
      const attribute = presetNames.includes(selected) ? ` data-lumen-preset="${selected.toLowerCase()}"` : ''
      return [{ label, code: code.slice(0, end) + attribute + code.slice(end) }]
    }
  }
}

// Keep the first instance of each property so lists of examples stay compact.
export const visibleControls = (model: Playground) =>
  model.controls.filter(control => !control.key.includes('#')).slice(0, 6)
