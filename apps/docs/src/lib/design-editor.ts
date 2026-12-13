import markup from '../components/FieldJournal.astro?raw'
import stylesheet from '../styles/field-journal.css?raw'
import {
  type DesignSettings,
  describeDesign,
  designLink,
  directions,
  exportDesign,
  journalProperties,
  readDesign,
  scales
} from './design-playground'

const loadControls = (form: HTMLFormElement, settings: DesignSettings): void => {
  for (const [key, value] of Object.entries(settings)) {
    const control = form.elements.namedItem(key)

    if (
      control instanceof RadioNodeList ||
      control instanceof HTMLInputElement ||
      control instanceof HTMLSelectElement
    ) {
      control.value = String(value)
      if (control instanceof HTMLSelectElement) control.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }
}

export const initDesignPlayground = (): void => {
  const form = document.querySelector<HTMLFormElement>('#design-editor')

  if (!form || form.dataset.ready) return

  const panel = form.querySelector<HTMLDetailsElement>('#design-controls')
  const preview = form.querySelector<HTMLElement>('#journal-preview')
  const note = form.querySelector<HTMLElement>('#direction-note')
  const link = form.querySelector<HTMLButtonElement>('#copy-settings')
  const task = form.querySelector<HTMLTextAreaElement>('#design-task')
  const evidence = form.querySelector<HTMLTextAreaElement>('#design-evidence')
  const source = form.querySelector<HTMLTextAreaElement>('#design-source')
  const filename = form.querySelector<HTMLElement>('#design-filename')
  const download = form.querySelector<HTMLAnchorElement>('#download-design')

  if (!panel || !preview || !note || !link || !task || !evidence || !source || !filename || !download) return

  panel.open = window.matchMedia('(min-width: 57rem)').matches
  const location = new URL(window.location.href)
  loadControls(form, readDesign(location.searchParams))

  const render = () => {
    const values = new FormData(form)
    const settings = readDesign(values)
    const description = describeDesign(settings)
    if (note.textContent !== description) note.textContent = description

    preview.style.cssText = journalProperties(settings)
    preview.dataset.viewport = values.get('viewport') === 'Phone' ? 'Phone' : 'Fit'
    link.dataset.copyValue = designLink(location, settings)

    for (const { key, unit } of scales) {
      const label = form.querySelector<HTMLElement>(`[data-scale="${key}"]`)
      const value = `${settings[key]}${unit}`

      if (label) label.textContent = value
      form.querySelector(`#journal-${key}`)?.setAttribute('aria-valuetext', value)
    }

    const selectedFormat = values.get('format')
    const format = typeof selectedFormat === 'string' ? selectedFormat : ''
    const content = exportDesign(format, settings, { markup, stylesheet, task: task.value, evidence: evidence.value })

    for (const help of form.querySelectorAll<HTMLElement>('[data-help]')) help.hidden = help.dataset.help !== format

    if (filename.textContent !== content.filename) source.scrollTop = 0
    source.value = content.text
    filename.textContent = content.filename
    download.download = content.filename
    download.href = `data:application/octet-stream;charset=utf-8,${encodeURIComponent(content.text.toWellFormed())}`
  }

  const resetDirection = () => {
    const direction = new FormData(form).get('direction')
    const selected = directions.find(item => item.direction === direction)
    if (selected) loadControls(form, selected)
    render()
  }

  form.addEventListener('submit', event => {
    event.preventDefault()
  })
  form.addEventListener('input', event => {
    if (event.target instanceof HTMLInputElement && event.target.name === 'direction') resetDirection()
    else render()
  })
  form.querySelector('#reset-design')?.addEventListener('click', resetDirection)
  render()
  form.dataset.ready = 'true'
}
