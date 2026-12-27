import type { qualityReport } from '../data/quality-report'

type Report = ReturnType<typeof qualityReport>

const isReport = (value: unknown): value is Report =>
  typeof value === 'object' &&
  value !== null &&
  'name' in value &&
  typeof value.name === 'string' &&
  'platforms' in value &&
  typeof value.platforms === 'string' &&
  'checks' in value &&
  Array.isArray(value.checks) &&
  value.checks.every(
    (check: unknown) =>
      typeof check === 'object' &&
      check !== null &&
      'label' in check &&
      typeof check.label === 'string' &&
      'status' in check &&
      typeof check.status === 'string' &&
      'summary' in check &&
      typeof check.summary === 'string' &&
      'source' in check &&
      typeof check.source === 'string'
  )

const setText = (root: HTMLElement, selector: string, value: string): void => {
  const element = root.querySelector(selector)

  if (element) element.textContent = value
}

export const initializeQualityDashboard = (): void => {
  const root = document.querySelector<HTMLElement>('[data-quality-dashboard]')
  const input = root?.querySelector<HTMLInputElement>('#quality-component')
  const status = root?.querySelector<HTMLElement>('[data-quality-status]')

  if (!root || !input || !status || root.dataset.bound) return

  root.dataset.bound = 'true'
  const names = Array.from(root.querySelectorAll('[data-ui-combobox-option]'), option => option.textContent.trim())
  const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-quality-check]'))
  let request: AbortController | undefined

  const lookup = async () => {
    request?.abort()
    const controller = new AbortController()
    request = controller
    const query = input.value.trim().toLowerCase()
    const name = names.find(item => item.toLowerCase() === query)

    if (!name) {
      status.textContent = 'Choose a component from the list.'
      input.focus()
      return
    }

    status.textContent = `Loading evidence for ${name}…`

    try {
      const response = await fetch(`/quality/${encodeURIComponent(name)}.json`, { signal: controller.signal })
      if (!response.ok) throw new Error('Evidence unavailable')

      const report: unknown = await response.json()

      if (controller.signal.aborted) return

      if (
        !isReport(report) ||
        report.name !== name ||
        report.checks.length !== rows.length ||
        rows.some((row, index) => row.querySelector('dt')?.textContent !== report.checks[index]?.label)
      ) {
        throw new Error('Unexpected evidence format')
      }

      setText(root, '[data-quality-name]', name)
      setText(root, '[data-quality-platforms]', report.platforms)
      report.checks.forEach((check, index) => {
        const row = rows[index]

        if (!row) return

        setText(row, '[data-quality-label]', check.status)
        setText(row, '[data-quality-summary]', check.summary)
        setText(row, '[data-quality-source]', check.source)
      })
      status.textContent = `Showing evidence for ${name}.`
    } catch {
      if (!controller.signal.aborted) status.textContent = `Could not load ${name}. Try again.`
    }
  }

  root.querySelector('[data-quality-submit]')?.addEventListener('click', () => {
    lookup().catch(reportError)
  })
}
