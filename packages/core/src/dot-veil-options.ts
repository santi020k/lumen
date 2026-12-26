/** What a DotVeil shows and says. It has no DOM code, so server-rendered markup uses it too. */
import { formatLumenMessageTemplate, resolveLumenMessageOverrides } from './message-template.js'

export type LumenDotVeilState = 'closed' | 'open'

/** Text of the button. Both take `{label}`, the name of what the veil covers. */
export interface LumenDotVeilLabels {
  hide: string
  show: string
}

export const lumenDotVeilLabels: Readonly<LumenDotVeilLabels> = Object.freeze({
  hide: 'Hide {label}',
  show: 'Show {label}'
})

/** The button text for each state. Missing or blank copy falls back to the default. */
export const resolveLumenDotVeilLabels = (label: string, overrides?: unknown): LumenDotVeilLabels => {
  const { hide, show } = resolveLumenMessageOverrides({ ...lumenDotVeilLabels }, overrides)

  return {
    hide: formatLumenMessageTemplate(hide, { label }).trim(),
    show: formatLumenMessageTemplate(show, { label }).trim()
  }
}

/** Dispatched on the root of an Astro or Elements DotVeil after it opens or closes. */
export const lumenDotVeilChangeEvent = 'ui:dot-veil-change'

export interface LumenDotVeilChangeDetail {
  open: boolean
}
