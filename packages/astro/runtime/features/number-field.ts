import { numberFieldScope, queryScope } from '../scope.js'

const enhanced = new Map<HTMLElement, AbortController>()

const owned = <Target extends Element>(root: HTMLElement, selector: string, type: new () => Target): Target[] =>
  Array.from(root.querySelectorAll(selector)).filter(
    (element): element is Target => element instanceof type && element.closest('[data-ui-number-field]') === root
  )

/** Native stepping needs a number input with a numeric step; `step="any"` keeps the plain field. */
const canStep = (input: HTMLInputElement): boolean => input.type === 'number' && input.step.toLowerCase() !== 'any'

const bindNumberField = (root: HTMLElement): void => {
  const [input] = owned(root, 'input', HTMLInputElement)
  const buttons = owned(root, '[data-ui-number-field-step]', HTMLButtonElement)

  if (!input || buttons.length !== 2 || buttons.some(button => !button.getAttribute('aria-label')?.trim())) return

  const controller = new AbortController()
  const { signal } = controller

  const sync = (): void => {
    const hidden = !canStep(input)

    for (const button of buttons) {
      button.hidden = hidden
      button.disabled = input.disabled || input.readOnly

      if (input.id) button.setAttribute('aria-controls', input.id)
      else button.removeAttribute('aria-controls')
    }
  }

  for (const button of buttons) {
    // A button inside a form submits it by default; these only step the value.
    button.type = 'button'

    button.addEventListener(
      'click',
      () => {
        if (!canStep(input) || input.readOnly || input.matches(':disabled')) return

        const previous = input.value

        if (button.dataset.uiNumberFieldStep === 'decrement') input.stepDown()
        else input.stepUp()

        if (input.value === previous) return

        input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
        input.dispatchEvent(new Event('change', { bubbles: true }))
      },
      { signal }
    )
  }

  const observer = new MutationObserver(sync)

  observer.observe(input, { attributeFilter: ['disabled', 'id', 'readonly', 'step', 'type'], attributes: true })

  // Without script the buttons do nothing, so they return to hidden whenever the controller stops.
  signal.addEventListener('abort', () => {
    observer.disconnect()

    for (const button of buttons) button.hidden = true
  })

  sync()

  enhanced.set(root, controller)
}

export const cleanupNumberFields = (): void => {
  for (const controller of enhanced.values()) controller.abort()

  enhanced.clear()
}

export const initNumberFields = (scope: ParentNode): void => {
  for (const [root, controller] of enhanced) {
    if (root.isConnected && root.matches(numberFieldScope.selector)) continue

    controller.abort()
    enhanced.delete(root)
  }

  // Elements and React own their instances; the Astro runtime enhances authored markup only.
  for (const root of queryScope(scope, numberFieldScope.selector)) {
    if (!enhanced.has(root)) bindNumberField(root)
  }
}

export const runtimeController = { init: initNumberFields, cleanup: cleanupNumberFields }
