/** Local recipe interactions. Applications own checkout, persistence, navigation, and authorization. */
const announce = (root: HTMLElement, text: string): void => {
  const status = root.querySelector<HTMLElement>('[data-block-status]')

  if (status) status.textContent = text
}

const dispatch = (root: HTMLElement, name: string, detail: Readonly<Record<string, string>>): boolean =>
  root.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: true, detail }))

/** Shows the prices for one billing period and hides the others. A free plan has no period and stays visible. */
const updateBilling = (root: HTMLElement, billing: string): void => {
  for (const price of root.querySelectorAll<HTMLElement>('[data-billing-period]'))
    price.hidden = price.dataset.billingPeriod !== billing
}

/** The status element carries the wording for each period, so the recipe markup owns its copy. */
const announceBilling = (root: HTMLElement, billing: string): void => {
  const message = root.querySelector('[data-block-status]')?.getAttribute(`data-status-${billing}`)

  if (message) announce(root, message)
}

const bindPricingBlock = (root: HTMLElement): (() => void) => {
  // Browsers can restore a checked radio after a reload or history navigation, so start from the control.
  const checked = root.querySelector<HTMLInputElement>('[data-billing-control] input:checked')
  let billing = checked?.value ?? 'monthly'

  updateBilling(root, billing)

  if (checked && !checked.defaultChecked) announceBilling(root, billing)

  // The billing control is a Segmented: native radios that fire `change` for pointer and keyboard input.
  const change = (event: Event): void => {
    const { target } = event

    if (!(target instanceof HTMLInputElement) || !target.checked) return

    if (target.closest('[data-billing-control]')?.closest('[data-product-block]') !== root) return

    billing = target.value

    updateBilling(root, billing)

    announceBilling(root, billing)
  }

  const click = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return

    const control = event.target.closest<HTMLElement>('[data-plan]')
    const plan = control?.dataset.plan

    if (!control || !plan || control.closest('[data-product-block]') !== root) return

    // A canceled selection leaves the status to the application, for example while it opens checkout.
    if (!dispatch(root, 'ui:plan-select', { billing, plan })) return

    announce(root, `Selected ${control.dataset.planName ?? plan} with ${billing} billing.`)
  }

  root.addEventListener('change', change)

  root.addEventListener('click', click)

  return () => {
    root.removeEventListener('change', change)

    root.removeEventListener('click', click)
  }
}

const bindFeatureBlock = (root: HTMLElement): (() => void) => {
  const click = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return

    const button = event.target.closest<HTMLElement>('[data-feature]')

    if (button?.closest('[data-product-block]') !== root) return

    const feature = button.dataset.feature ?? 'plan'

    for (const control of root.querySelectorAll<HTMLElement>('[data-feature]'))
      control.setAttribute('aria-pressed', String(control.dataset.feature === feature))

    for (const panel of root.querySelectorAll<HTMLElement>('[data-feature-panel]'))
      panel.hidden = panel.dataset.featurePanel !== feature

    announce(root, `Previewing ${feature}.`)
  }

  root.addEventListener('click', click)

  return () => {
    root.removeEventListener('click', click)
  }
}

export const bindOnboardingBlock = (root: HTMLElement): (() => void) => {
  const form = root.querySelector('form')
  const input = root.querySelector<HTMLInputElement>('input[data-workspace-name], [data-workspace-name] input')

  if (!form || !input) return () => undefined

  let step = 0

  const updateValidity = (): void => {
    const next = root.querySelector<HTMLElement>('[data-onboarding-next]')
    const disabled = !input.value.trim()

    next?.toggleAttribute('disabled', disabled)
  }

  input.addEventListener('input', updateValidity)

  updateValidity()

  const sync = (): void => {
    for (const panel of root.querySelectorAll<HTMLElement>('[data-onboarding-step]'))
      panel.hidden = Number(panel.dataset.onboardingStep) !== step

    const review = root.querySelector<HTMLElement>('[data-workspace-review]')

    if (review) review.textContent = input.value

    const back = root.querySelector<HTMLElement>('[data-onboarding-back]')

    if (back) back.hidden = step !== 1

    const next = root.querySelector<HTMLButtonElement>('[data-onboarding-next]')

    if (next) {
      next.hidden = step === 2

      next.textContent = step === 0 ? 'Continue' : 'Complete setup'
    }

    announce(root, `Step ${step + 1} of 3${step === 2 ? ': draft completed.' : '.'}`)

    root.querySelector<HTMLElement>(`[data-onboarding-step="${step}"] h3`)?.focus()
  }

  const submit = (event: SubmitEvent): void => {
    event.preventDefault()

    if (!input.value.trim() || !form.reportValidity() || step === 2) return

    if (step === 1 && !dispatch(root, 'ui:onboarding-complete', { workspace: input.value.trim() })) return

    step++

    sync()
  }

  const back = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return

    if (event.target.closest('lumen-button[data-onboarding-next]')) {
      form.requestSubmit()

      return
    }

    if (!event.target.closest('[data-onboarding-back], [data-onboarding-edit]')) return

    step = 0

    sync()
  }

  form.addEventListener('submit', submit)

  root.addEventListener('click', back)

  return () => {
    input.removeEventListener('input', updateValidity)

    form.removeEventListener('submit', submit)

    root.removeEventListener('click', back)
  }
}

const bindCommandBlock = (root: HTMLElement): (() => void) => {
  const click = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return

    const command = event.target.closest<HTMLElement>('[data-workspace-command]')

    if (command?.closest('[data-product-block]') !== root || !command.dataset.workspaceCommand) return

    dispatch(root, 'ui:workspace-command', { command: command.dataset.workspaceCommand })

    announce(root, `Selected: ${command.textContent}`)
  }

  root.addEventListener('click', click)

  return () => {
    root.removeEventListener('click', click)
  }
}

const mountedBlocks = new WeakMap<HTMLElement, () => void>()

export const mountProductBlocks = (scope: ParentNode): (() => void) => {
  const cleanups: (() => void)[] = []

  for (const root of scope.querySelectorAll<HTMLElement>('[data-product-block]')) {
    if (mountedBlocks.has(root)) continue

    let binding: (() => void) | undefined

    switch (root.dataset.productBlock) {
      case 'pricing':
        binding = bindPricingBlock(root)

        break

      case 'feature':
        binding = bindFeatureBlock(root)

        break

      case 'onboarding':
        binding = bindOnboardingBlock(root)

        break

      case 'command':
        binding = bindCommandBlock(root)

        break
    }

    if (!binding) continue

    mountedBlocks.set(root, binding)

    const cleanup = binding

    cleanups.push(() => {
      cleanup()

      mountedBlocks.delete(root)
    })
  }

  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}
