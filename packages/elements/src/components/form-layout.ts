import {
  createLumenElementClass,
  defineLumenElement,
  type LumenCustomElementRegistry,
  type LumenElementConfig
} from '../element-base.js'

/**
 * Related fields in one frame. Author an optional name with `data-slot="field-group-legend"` and
 * reference it with `aria-labelledby`, then put the fields in `data-slot="field-group-fields"`. Give
 * a field `data-ui-field-span="half"` or `"third"` to share a row.
 */
export const lumenFieldGroupElementConfig = {
  baseClassName: 'ui-field-group',
  defaults: { 'data-slot': 'field-group' },
  role: 'group',
  tagName: 'lumen-field-group'
} as const satisfies LumenElementConfig

/**
 * Checkbox or radio cards as rows in one frame. Author the question with
 * `data-slot="choice-list-legend"`, reference it with `aria-labelledby`, and put the cards in
 * `data-slot="choice-list-items"`. Radio cards share one `name`.
 */
export const lumenChoiceListElementConfig = {
  baseClassName: 'ui-choice-list',
  defaults: { 'data-slot': 'choice-list' },
  role: 'group',
  tagName: 'lumen-choice-list'
} as const satisfies LumenElementConfig

/**
 * A titled part of a form. Author `form-section-header`, holding a heading with
 * `data-slot="form-section-title"` and a `form-section-description`, then `form-section-fields`.
 * Reference the heading with `aria-labelledby`.
 */
export const lumenFormSectionElementConfig = {
  baseClassName: 'ui-form-section',
  defaults: { 'data-slot': 'form-section' },
  role: 'region',
  tagName: 'lumen-form-section'
} as const satisfies LumenElementConfig

/** The form's closing row. An optional status with `data-slot="form-actions-status"` comes first. */
export const lumenFormActionsElementConfig = {
  attributeClasses: { sticky: { true: 'ui-form-actions--sticky' } },
  baseClassName: 'ui-form-actions',
  defaults: { 'data-slot': 'form-actions' },
  tagName: 'lumen-form-actions'
} as const satisfies LumenElementConfig

export const LumenFieldGroupElement = createLumenElementClass(lumenFieldGroupElementConfig)
export const LumenChoiceListElement = createLumenElementClass(lumenChoiceListElementConfig)
export const LumenFormSectionElement = createLumenElementClass(lumenFormSectionElementConfig)
export const LumenFormActionsElement = createLumenElementClass(lumenFormActionsElementConfig)

export const defineLumenFieldGroup = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenFieldGroupElementConfig, LumenFieldGroupElement, registry)
}

export const defineLumenChoiceList = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenChoiceListElementConfig, LumenChoiceListElement, registry)
}

export const defineLumenFormSection = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenFormSectionElementConfig, LumenFormSectionElement, registry)
}

export const defineLumenFormActions = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenFormActionsElementConfig, LumenFormActionsElement, registry)
}
