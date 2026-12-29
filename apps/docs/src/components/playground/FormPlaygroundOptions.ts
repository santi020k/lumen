import {
  lumenFieldVariants,
  lumenFormDensities,
  lumenFormPresets,
  lumenLabelPlacements,
  resolveLumenFormAppearance
} from '@santi020k/lumen-core'

// Shared by the server render and the browser script, so both read the same lists and defaults.

export const formPresets = [
  { label: 'Lumen', value: 'default' },
  { label: 'Lumen Classic', value: 'classic' },
  { label: 'Paper', value: 'paper' },
  { label: 'Luminous', value: 'luminous' },
  { label: 'Voltage', value: 'voltage' },
  { label: 'Studio', value: 'studio' },
  { label: 'Mono', value: 'mono' },
  { label: 'Aura', value: 'aura' },
  { label: 'Dots', value: 'dots' },
  { label: 'Signal', value: 'signal' }
] as const

export type FormPreset = (typeof formPresets)[number]['value']

export const formSchemes = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' }
] as const

export type FormScheme = (typeof formSchemes)[number]['value']

const option = <T extends string>(value: T) => ({ label: value.charAt(0).toUpperCase() + value.slice(1), value })

// Leave the corresponding prop out until the visitor overrides the theme.
const themeDefault = { label: 'Theme default', value: 'theme' } as const

export const formVariants = [themeDefault, ...lumenFieldVariants.map(option)]
export const formStyles = [themeDefault, ...lumenFormPresets.map(option)]
export const formDensities = [themeDefault, ...lumenFormDensities.map(option)]
export const formPlacements = lumenLabelPlacements.map(option)

export const formStates = [
  { label: 'Normal', value: 'normal' },
  { label: 'Empty', value: 'empty' },
  { label: 'Invalid', value: 'invalid' },
  { label: 'Disabled', value: 'disabled' },
  { label: 'Read only', value: 'readonly' }
] as const

export type FormPreviewState = (typeof formStates)[number]['value']

export const formExamples = [
  { label: 'Sign in', short: 'Sign in', value: 'login', icon: 'log-in' },
  { label: 'Checkout', short: 'Checkout', value: 'checkout', icon: 'shopping-bag' },
  { label: 'Settings', short: 'Settings', value: 'settings', icon: 'settings' },
  { label: 'Dashboard filters', short: 'Filters', value: 'filters', icon: 'list-filter' }
] as const

export type FormExample = (typeof formExamples)[number]['value']

/** Each example panel carries this id, so `/playground#form-checkout` opens it directly. */
export const formExampleId = (example: string) => `form-${example}`

export const readFormExample = (hash: string): FormExample | undefined =>
  formExamples.find(example => `#${formExampleId(example.value)}` === hash)?.value

export const readFormPreset = (value: unknown): FormPreset | undefined =>
  formPresets.find(preset => preset.value === value)?.value

export const readFormScheme = (value: unknown): FormScheme => (value === 'dark' ? 'dark' : 'light')

export const readFormState = (value: unknown): FormPreviewState =>
  formStates.find(state => state.value === value)?.value ?? 'normal'

export const formStateAnnouncements: Record<FormPreviewState, string> = {
  normal: 'Sample values restored.',
  empty: 'Fields cleared.',
  invalid: 'Sample errors shown.',
  disabled: 'Fields disabled.',
  readonly: 'Fields are read only.'
}

export interface FormSnippetOptions {
  density: string
  formPreset: string
  placement: string
  preset: string
  scheme: string
  variant: string
}

/** The form attributes for a look, written exactly as Form writes its props. Unknown values are left out. */
export const formAppearance = ({
  density,
  formPreset,
  placement,
  variant
}: Omit<FormSnippetOptions, 'preset' | 'scheme'>) =>
  resolveLumenFormAppearance({ density, fieldVariant: variant, labelPlacement: placement, preset: formPreset })

// One field from each example, as the example renders it with form-controls.
const sampleFields = {
  login: {
    component: 'TextField',
    lines: ['label="Email"', 'name="email"', 'type="email"', 'autocomplete="username"', 'required']
  },
  checkout: {
    component: 'SelectField',
    lines: [
      'label="Country"',
      'name="country"',
      "options={['Canada', 'Colombia', 'Spain']}",
      'placeholder="Choose a country"',
      'required'
    ]
  },
  settings: {
    component: 'TextareaField',
    lines: ['label="Bio"', 'name="bio"', 'hint="Up to 160 characters."', 'maxlength={160}', 'rows={3}']
  },
  filters: {
    component: 'TextField',
    lines: ['label="Search"', 'name="q"', 'type="search"', 'placeholder="Name or owner"']
  }
} as const

/** A small standalone example with the current theme, form look and one field from the selected form. */
export const formSnippet = (look: FormSnippetOptions, value?: string): string => {
  const appearance = formAppearance(look)
  const example = formExamples.find(item => item.value === value)?.value ?? 'login'
  const field = sampleFields[example]
  const labelPlacement = appearance['data-ui-label-placement']
  const formProps = [
    appearance['data-ui-form-preset'] && `preset="${appearance['data-ui-form-preset']}"`,
    appearance['data-ui-density'] && `density="${appearance['data-ui-density']}"`,
    appearance['data-ui-field-variant'] && `fieldVariant="${appearance['data-ui-field-variant']}"`,
    labelPlacement && labelPlacement !== 'top' && `labelPlacement="${labelPlacement}"`
  ]
    .filter(Boolean)
    .join(' ')

  return [
    '---',
    "import { Form } from '@santi020k/lumen-astro'",
    `import { ${field.component} } from '@santi020k/lumen-astro/form-controls'`,
    '---',
    '',
    `<div data-theme="lumen-${readFormScheme(look.scheme)}" data-lumen-preset="${readFormPreset(look.preset) ?? 'default'}">`,
    formProps ? `  <Form ${formProps}>` : '  <Form>',
    `    <${field.component}`,
    ...field.lines.map(line => `      ${line}`),
    '    />',
    '  </Form>',
    '</div>'
  ].join('\n')
}
