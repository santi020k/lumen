import {
  createLumenElementClass,
  defineLumenElement,
  type LumenCustomElementRegistry,
  type LumenElementConfig
} from '../element-base.js'

/**
 * Settings row layout. Author the parts as children with `data-slot`:
 * `settings-row-leading`, `settings-row-content` (holding a `<label for>` with
 * `data-slot="settings-row-label"` and a `settings-row-description`), and
 * `settings-row-control`. Give the label and description ids, point the label at
 * the control with `for`, and reference the description from the control's
 * `aria-describedby`. Controls that `<label for>` cannot name, such as a
 * segmented radio group, take `aria-labelledby` with the label id instead.
 */
export const lumenSettingsRowElementConfig = {
  baseClassName: 'ui-settings-row',
  defaults: { 'data-slot': 'settings-row' },
  tagName: 'lumen-settings-row'
} as const satisfies LumenElementConfig

export const LumenSettingsRowElement = createLumenElementClass(lumenSettingsRowElementConfig)

export const defineLumenSettingsRow = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSettingsRowElementConfig, LumenSettingsRowElement, registry)
}
