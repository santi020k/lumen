import {
  isLumenWorkflowMotionReduced,
  type LumenFormErrorInput,
  lumenDialogFormSubmitEventName,
  readLumenDialogFormSubmitDetail
} from '@santi020k/lumen-core'

type PrimitivesInit = (scope: ParentNode) => Promise<void>

const metricLabels: Record<string, string> = { conversion: 'Conversion', orders: 'Orders', revenue: 'Revenue' }
const currency = new Intl.NumberFormat('en-US', { currency: 'USD', maximumFractionDigits: 0, style: 'currency' })
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const bound = new Map<HTMLElement, AbortController>()

const isPrimitivesInit = (value: unknown): value is PrimitivesInit => typeof value === 'function'

const initPrimitives = async (scope: ParentNode): Promise<void> => {
  const init: unknown = Reflect.get(window, 'LumenInitUiPrimitives')

  if (isPrimitivesInit(init)) await init(scope)
}

const wait = (milliseconds: number): Promise<void> =>
  new Promise(resolve => {
    window.setTimeout(resolve, milliseconds)
  })

const formatMetric = (metric: string, value: number): string => {
  if (metric === 'revenue') return currency.format(value)

  if (metric === 'conversion') return `${value.toFixed(1)}%`

  return integer.format(value)
}

const selectRadio = (group: HTMLElement | null, value: string): void => {
  const radio = [...(group?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [])].find(
    input => input.value === value
  )

  if (!radio || radio.checked || radio.disabled) return

  radio.checked = true
  radio.dispatchEvent(new Event('change', { bubbles: true }))
}

const isEditable = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.matches('input:not([type=radio], [type=checkbox]), textarea, select, [role="combobox"], [role="textbox"]'))

const bindGallery = (root: HTMLElement, signal: AbortSignal): void => {
  const periods = new Map(
    [...root.querySelectorAll<HTMLElement>('[data-wg-summary]')].map(panel => [panel.dataset.wgSummary, panel])
  )
  const metricValue = (panel: HTMLElement | undefined, key: string) =>
    Number(panel?.querySelector<HTMLElement>(`[data-wg-number="${CSS.escape(key)}"]`)?.dataset.uiAnimatedNumberValue)
  const status = root.querySelector<HTMLElement>('[data-wg-status]')
  const refresh = root.querySelector<HTMLElement>('[data-wg-refresh]')
  const chartHost = root.querySelector<HTMLElement>('[data-wg-chart-host]')
  const dots = root.querySelector<HTMLElement>('[data-wg-dots]')
  const groupControl = root.querySelector<HTMLElement>('[data-wg-group-control]')
  const periodControl = root.querySelector<HTMLElement>('[data-wg-period-control]')
  let sequence = 0

  const announce = (message: string): void => {
    if (status) status.textContent = message
  }

  const currentPeriod = () => periods.get(root.dataset.wgPeriod ?? '')

  const showPeriod = async (value: string): Promise<void> => {
    const data = periods.get(value)

    if (!data || root.dataset.wgPeriod === value) return

    const label = data.dataset.label ?? value
    const run = ++sequence
    const groupRadios = groupControl?.querySelectorAll<HTMLInputElement>('input') ?? []

    root.dataset.wgPeriod = value
    root.setAttribute('aria-busy', 'true')
    refresh?.setAttribute('data-status', 'pending')

    for (const radio of groupRadios) radio.disabled = true

    announce(`Loading ${label}…`)

    // A short simulated request, so the loading state is visible; reduced motion skips the wait.
    await wait(isLumenWorkflowMotionReduced(root) ? 0 : 420)

    if (run !== sequence || signal.aborted) return

    const template = root.querySelector<HTMLTemplateElement>(`template[data-wg-chart="${CSS.escape(value)}"]`)

    if (chartHost && template) chartHost.replaceChildren(template.content.cloneNode(true))

    const previous = root.querySelector<HTMLElement>('[data-wg-summary]:not([hidden])')
    for (const panel of periods.values()) panel.hidden = panel !== data

    // Keep server formatting and accessible labels. Only the starting point changes.
    for (const number of data.querySelectorAll<HTMLElement>('[data-wg-number]')) {
      const next = number.cloneNode(true)
      if (!(next instanceof HTMLElement)) continue
      next.dataset.uiAnimatedNumberFrom = String(metricValue(previous ?? undefined, number.dataset.wgNumber ?? ''))
      delete next.dataset.uiBound
      number.replaceWith(next)
    }

    const revenue = metricValue(data, 'revenue')

    for (const figure of root.querySelectorAll<HTMLElement>('[data-wg-share]')) {
      figure.textContent = currency.format(revenue * Number(figure.dataset.wgShare ?? 0))
    }

    dots?.setAttribute('data-items', data.dataset.dots ?? '')

    for (const radio of groupRadios) radio.disabled = false

    root.removeAttribute('aria-busy')
    refresh?.setAttribute('data-status', 'success')
    announce(`${label} · revenue ${formatMetric('revenue', revenue)}`)

    await initPrimitives(root)
  }

  periodControl?.addEventListener(
    'change',
    event => {
      if (event.target instanceof HTMLInputElement) void showPeriod(event.target.value)
    },
    { signal }
  )

  groupControl?.addEventListener(
    'change',
    event => {
      if (!(event.target instanceof HTMLInputElement) || !dots) return

      const groupBy = event.target.value === 'status' ? 'status' : 'channel'

      dots.setAttribute('data-group-by', groupBy)
      dots.setAttribute('aria-label', `Latest orders grouped by ${groupBy}`)
    },
    { signal }
  )

  // Alert rules: DialogForm validates, locks the dialog while pending and shows returned errors.
  const ruleForm = root.querySelector<HTMLFormElement>('[data-wg-rule-form]')
  const ruleDialog = root.querySelector<HTMLDialogElement>('[data-wg-rule-dialog]')
  const ruleList = root.querySelector<HTMLElement>('[data-wg-rule-list]')
  const ruleEmpty = root.querySelector<HTMLElement>('[data-wg-rule-empty]')
  const ruleSuccess = root.querySelector<HTMLElement>('[data-wg-rule-success]')
  const ruleTemplate = root.querySelector<HTMLTemplateElement>('[data-wg-rule-template]')
  const ruleTrigger = root.querySelector<HTMLElement>('[data-wg-rule-trigger]')
  const names = new Set<string>()
  let saved = false

  const syncEmpty = (): void => {
    if (ruleEmpty) ruleEmpty.hidden = (ruleList?.children.length ?? 0) > 0
  }

  const addRule = (name: string, metric: string, threshold: number): void => {
    const item = ruleTemplate?.content.firstElementChild?.cloneNode(true)

    if (!(item instanceof HTMLElement) || !ruleList) return

    const period = currentPeriod()?.dataset.label?.toLowerCase() ?? 'this period'
    const nameSlot = item.querySelector('[data-wg-rule-name]')
    const detailSlot = item.querySelector('[data-wg-rule-detail]')
    const remove = item.querySelector<HTMLButtonElement>('[data-wg-rule-remove]')

    if (nameSlot) nameSlot.textContent = name

    if (detailSlot)
      detailSlot.textContent = `${metricLabels[metric] ?? metric} below ${formatMetric(metric, threshold)} · ${period}`

    remove?.setAttribute('aria-label', `Remove ${name}`)
    remove?.addEventListener(
      'click',
      () => {
        const next = item.nextElementSibling ?? item.previousElementSibling

        item.remove()
        names.delete(name.toLowerCase())
        syncEmpty()

        if (ruleSuccess) ruleSuccess.hidden = true

        announce(`Removed the rule “${name}”.`)

        const focusTarget = next?.querySelector<HTMLElement>('[data-wg-rule-remove]') ?? ruleTrigger

        focusTarget?.focus()
      },
      { signal }
    )

    ruleList.append(item)
    names.add(name.toLowerCase())
    syncEmpty()

    if (ruleSuccess) {
      ruleSuccess.textContent = `“${name}” is active. Watching for ${(metricLabels[metric] ?? metric).toLowerCase()} below ${formatMetric(metric, threshold)}.`
      ruleSuccess.hidden = false
    }
  }

  ruleForm?.addEventListener(
    lumenDialogFormSubmitEventName,
    event => {
      const detail = readLumenDialogFormSubmitDetail(event)

      if (!detail) return

      const nameValue = detail.values.get('name')
      const metricEntry = detail.values.get('metric')
      const name = typeof nameValue === 'string' ? nameValue.trim() : ''
      const metric = typeof metricEntry === 'string' ? metricEntry : ''
      const threshold = Number(detail.values.get('threshold'))
      const offline = detail.values.has('offline')

      detail.waitUntil(
        new Promise<LumenFormErrorInput>((resolve, reject) => {
          window.setTimeout(
            () => {
              if (offline) {
                reject(new Error('Simulated network failure'))

                return
              }

              const errors: Record<string, string> = {}
              const current = metricValue(currentPeriod(), metric)

              if (!name) errors.name = 'Name the rule.'
              else if (names.has(name.toLowerCase())) errors.name = `A rule named “${name}” already exists.`

              if (threshold >= current) {
                errors.threshold = `${metricLabels[metric] ?? 'This metric'} is ${formatMetric(metric, current)} right now, so the rule would fire at once. Use a lower value.`
              }

              if (Object.keys(errors).length > 0) {
                resolve(errors)

                return
              }

              saved = true
              addRule(name, metric, threshold)
              resolve(undefined)
            },
            isLumenWorkflowMotionReduced(root) ? 250 : 900
          )
        })
      )
    },
    { signal }
  )

  ruleDialog?.addEventListener(
    'close',
    () => {
      if (!saved) return

      saved = false
      ruleForm?.reset()
    },
    { signal }
  )

  syncEmpty()

  // Command menu: the Command primitive filters; this adds listbox navigation and actions.
  const commandDialog = root.querySelector<HTMLDialogElement>('[data-wg-command-dialog]')
  const commandTrigger = root.querySelector<HTMLElement>('[data-wg-command-trigger]')
  const commandInput = root.querySelector<HTMLInputElement>('[data-wg-command-input]')
  const commandEmpty = root.querySelector<HTMLElement>('[data-wg-command-empty]')
  const options = [...root.querySelectorAll<HTMLElement>('[data-wg-command-list] [role="option"]')]
  let active: HTMLElement | undefined

  const visibleOptions = (): HTMLElement[] => options.filter(option => !option.hidden)

  const setActive = (option: HTMLElement | undefined): void => {
    active = option

    for (const item of options) item.setAttribute('aria-selected', String(item === option))

    if (option) {
      commandInput?.setAttribute('aria-activedescendant', option.id)
      option.scrollIntoView({ block: 'nearest' })
    } else commandInput?.removeAttribute('aria-activedescendant')
  }

  const filterCommands = (): void => {
    const query = commandInput?.value.trim().toLowerCase() ?? ''

    // Mirrors the Command primitive's own text filter, so the result doesn't depend on listener order.
    for (const option of options) option.hidden = Boolean(query) && !option.textContent.toLowerCase().includes(query)

    const visible = visibleOptions()

    if (commandEmpty) commandEmpty.hidden = visible.length > 0

    setActive(visible[0])
  }

  const runCommand = (action: string): void => {
    const [kind = '', value = ''] = action.split(':')

    commandDialog?.close()

    if (kind === 'period') selectRadio(periodControl, value)
    else if (kind === 'group') selectRadio(groupControl, value)
    else if (kind === 'rule') window.requestAnimationFrame(() => ruleTrigger?.click())
    else if (kind === 'regions') {
      for (const region of root.querySelectorAll<HTMLDetailsElement>('[data-wg-regions] > details')) {
        region.open = value === 'open'
      }
    }
  }

  commandInput?.addEventListener('input', filterCommands, { signal })
  commandInput?.addEventListener(
    'keydown',
    event => {
      const visible = visibleOptions()
      const index = active ? visible.indexOf(active) : -1

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()

        const step = event.key === 'ArrowDown' ? 1 : -1

        setActive(visible[(index + step + visible.length) % Math.max(visible.length, 1)])
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault()
        setActive(event.key === 'Home' ? visible[0] : visible.at(-1))
      } else if (event.key === 'Enter' && active?.dataset.wgAction) {
        event.preventDefault()
        runCommand(active.dataset.wgAction)
      }
    },
    { signal }
  )

  for (const option of options) {
    option.addEventListener(
      'click',
      () => {
        runCommand(option.dataset.wgAction ?? '')
      },
      { signal }
    )
    option.addEventListener(
      'pointermove',
      () => {
        setActive(option)
      },
      { signal }
    )
  }

  commandTrigger?.addEventListener(
    'click',
    () => {
      window.requestAnimationFrame(() => commandInput?.focus())
    },
    { signal }
  )

  commandDialog?.addEventListener(
    'close',
    () => {
      if (commandInput) commandInput.value = ''

      filterCommands()
    },
    { signal }
  )

  filterCommands()

  document.addEventListener(
    'keydown',
    event => {
      if (
        event.key !== '.' ||
        event.defaultPrevented ||
        event.metaKey ||
        !event.ctrlKey ||
        event.altKey ||
        isEditable(event.target) ||
        document.querySelector('dialog[open]') ||
        !root.isConnected
      ) {
        return
      }

      event.preventDefault()
      commandTrigger?.click()
    },
    { signal }
  )
}

/** Binds every workflow gallery on the page once; call it again after client-side navigation. */
export const initializeWorkflowGallery = (): void => {
  for (const [root, controller] of bound) {
    if (root.isConnected) continue

    controller.abort()
    bound.delete(root)
  }

  for (const root of document.querySelectorAll<HTMLElement>('[data-workflow-gallery]')) {
    if (bound.has(root)) continue

    const controller = new AbortController()

    bound.set(root, controller)
    bindGallery(root, controller.signal)
  }
}
