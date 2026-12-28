import { lumenButtonLinkPresets as links } from './button-link.js'
import { lumenButtonPresets as buttons } from './button-presets.js'

const row = { direction: 'horizontal', gap: 'md', wrap: true } as const
const trailing = { ...row, justify: 'end' } as const
const secondary = { variant: 'secondary' } as const
const submit = { type: 'submit' } as const

/** Spread layout onto Stack and the named actions onto ButtonLink or Button.
 * FormActions and DialogFooter already provide their own layout.
 */
export const lumenActionGroups = {
  hero: { layout: row, primary: links.forward, secondary },
  resources: {
    layout: { ...row, gap: 'related' },
    guide: links.forward,
    source: links.source,
    download: { ...secondary, download: true }
  },
  steps: {
    layout: { ...row, justify: 'between' },
    back: { type: 'button', variant: 'outline' },
    next: submit
  },
  edit: {
    layout: trailing,
    discard: { ...secondary, type: 'reset' },
    save: submit
  },
  confirm: {
    layout: trailing,
    cancel: { ...secondary, type: 'button' },
    remove: { type: 'button', variant: 'destructive' }
  },
  toolbar: {
    layout: { ...row, align: 'center', gap: 'sm', role: 'group' },
    action: buttons.compact,
    quiet: buttons.compactGhost,
    icon: buttons.icon
  }
} as const
