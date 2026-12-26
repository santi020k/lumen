import {
  type LumenFieldVariant,
  type LumenLabelPlacement,
  normalizeLumenFieldVariant,
  normalizeLumenLabelPlacement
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

/** `theme` leaves the variant out, so each preset shows its own field look. */
export const formVariants = [
  { label: 'Theme default', value: 'theme' },
  { label: 'Outline', value: 'outline' },
  { label: 'Filled', value: 'filled' },
  { label: 'Underline', value: 'underline' },
  { label: 'Quiet', value: 'quiet' },
  { label: 'Soft', value: 'soft' },
  { label: 'Inset', value: 'inset' }
] as const satisfies readonly { label: string; value: LumenFieldVariant | 'theme' }[]

export const formPlacements = [
  { label: 'Top', value: 'top' },
  { label: 'Inside', value: 'inside' },
  { label: 'Start', value: 'start' }
] as const satisfies readonly { label: string; value: LumenLabelPlacement }[]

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
  placement: string
  preset: string
  scheme: string
  variant: string
}

const sampleFields = {
  login: { label: 'Email', name: 'email', attributes: 'type="email" autocomplete="username"' },
  checkout: { label: 'Full name', name: 'name', attributes: 'autocomplete="shipping name"' },
  settings: { label: 'Display name', name: 'displayName', attributes: 'autocomplete="nickname"' },
  filters: { label: 'Search', name: 'q', attributes: 'type="search"' }
}

/** A small standalone example with the current theme and one field from the selected form. */
export const formSnippet = ({ placement, preset, scheme, variant }: FormSnippetOptions, value?: string): string => {
  const fieldVariant = normalizeLumenFieldVariant(variant)
  const labelPlacement = normalizeLumenLabelPlacement(placement)
  const example = formExamples.find(item => item.value === value)?.value ?? 'login'
  const field = sampleFields[example]
  const formProps = [
    fieldVariant && `fieldVariant="${fieldVariant}"`,
    labelPlacement && labelPlacement !== 'top' && `labelPlacement="${labelPlacement}"`
  ]
    .filter(Boolean)
    .join(' ')

  return [
    '---',
    "import { Field, Form, Input } from '@santi020k/lumen-astro'",
    '---',
    '',
    `<div data-theme="lumen-${readFormScheme(scheme)}" data-lumen-preset="${readFormPreset(preset) ?? 'default'}">`,
    formProps ? `  <Form ${formProps}>` : '  <Form>',
    `    <Field label="${field.label}" name="${field.name}"${example === 'filters' ? '' : ' required'}>`,
    `      {(control) => <Input {...control} ${field.attributes} />}`,
    '    </Field>',
    '  </Form>',
    '</div>'
  ].join('\n')
}
