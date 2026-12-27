import { setLumenButtonLoading } from '@santi020k/lumen-core'

/**
 * Property playgrounds for the web component pages. The server renders the real public component
 * with the defaults; the browser script applies edits to that markup with DOM APIs (no HTML
 * strings) and regenerates the matching Astro snippet. Keep the class names below in sync with the
 * component sources in `packages/astro/components/`.
 */

export type LabValue = boolean | number | string

export type LabValues = Record<string, LabValue>

export type LabControl =
  | { kind: 'choice'; label: string; name: string; options: [string, ...string[]]; value: string }
  | { kind: 'number'; label: string; max: number; min: number; name: string; step?: number; value: number }
  | { kind: 'text'; label: string; maxLength?: number; name: string; value: string }
  | { kind: 'toggle'; label: string; name: string; value: boolean }

export interface LabDefinition {
  controls: LabControl[]
  /** Astro markup for the given values, without the import block. */
  markup: (values: LabValues, id: string) => string
  /** Imports used by the markup. */
  imports: string[]
  /** Updates the server-rendered preview in place. */
  apply: (preview: HTMLElement, values: LabValues) => void
}

const MAX_TEXT = 60

/** Escapes text for an Astro template body. Linear single-character replacement. */
const escapeText = (value: string) =>
  value.slice(0, MAX_TEXT).replaceAll(/[&<>{}]/g, character => `&#${character.charCodeAt(0)};`)

/** Escapes a double-quoted attribute value. */
const escapeAttribute = (value: string) =>
  value.slice(0, MAX_TEXT).replaceAll(/[&"<>{}]/g, character => `&#${character.charCodeAt(0)};`)

const text = (values: LabValues, name: string) => {
  const value = values[name]

  return typeof value === 'string' ? value.slice(0, MAX_TEXT) : ''
}

const flag = (values: LabValues, name: string) => values[name] === true

const num = (values: LabValues, name: string) => {
  const value = values[name]

  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** Joins attributes, dropping empty entries. */
const attributes = (entries: (false | string | undefined)[]) => {
  const list = entries.filter((entry): entry is string => Boolean(entry))

  return list.length > 0 ? ` ${list.join(' ')}` : ''
}

const stringAttribute = (name: string, value: string, fallback = '') =>
  value && value !== fallback ? `${name}="${escapeAttribute(value)}"` : undefined

const target = (preview: HTMLElement, name: string): HTMLElement | null => {
  const element = preview.querySelector(`[data-lab-target="${name}"]`)

  return element instanceof HTMLElement ? element : null
}

const swapClasses = (element: Element, prefix: string, all: string[], active: (false | string | undefined)[]) => {
  for (const name of all) element.classList.remove(`${prefix}${name}`)

  for (const name of active) if (name) element.classList.add(`${prefix}${name}`)
}

const setText = (element: Element | null, value: string) => {
  if (element) element.textContent = value
}

const labelledControl = (component: string, id: string, label: string, controlAttributes: string) =>
  `<${component} id="${id}"${controlAttributes} />\n<Label for="${id}">${escapeText(label)}</Label>`

const buttonVariants = ['default', 'secondary', 'outline', 'ghost', 'link', 'destructive']

const badgeVariants = ['default', 'secondary', 'outline', 'success', 'warning', 'info', 'destructive']

const alertVariants = ['default', 'success', 'warning', 'destructive']

const visualSizes: [string, ...string[]] = ['default', 'sm', 'lg']

const progressNumbers = (values: LabValues) => {
  const rawMax = num(values, 'max')
  const max = rawMax > 0 ? rawMax : 100
  const value = Math.min(Math.max(num(values, 'value'), 0), max)

  return { max, percentage: (value / max) * 100, value }
}

export const componentLabs: Record<string, LabDefinition> = {
  Alert: {
    apply: (preview, values) => {
      const alert = target(preview, 'component')
      const variant = text(values, 'variant')

      if (!alert) return

      alert.dataset.variant = variant
      swapClasses(alert, 'ui-alert--', alertVariants, [variant !== 'default' && variant])
      setText(target(preview, 'title'), text(values, 'title'))
      setText(target(preview, 'description'), text(values, 'description'))
    },
    controls: [
      {
        kind: 'choice',
        label: 'Variant',
        name: 'variant',
        options: ['default', 'success', 'warning', 'destructive'],
        value: 'default'
      },
      { kind: 'text', label: 'Title', name: 'title', value: 'Project synced.' },
      { kind: 'text', label: 'Description', name: 'description', value: 'Your design tokens are up to date.' }
    ],
    imports: ['Alert'],
    markup: values =>
      `<Alert${attributes([stringAttribute('variant', text(values, 'variant'), 'default')])}>\n  <strong>${escapeText(text(values, 'title'))}</strong>\n  <p>${escapeText(text(values, 'description'))}</p>\n</Alert>`
  },
  Badge: {
    apply: (preview, values) => {
      const badge = target(preview, 'component')
      const variant = text(values, 'variant')

      if (!badge) return

      badge.dataset.variant = variant
      swapClasses(badge, 'ui-badge--', badgeVariants, [variant])
      const dot = badge.querySelector<HTMLElement>('.ui-status-dot')
      if (dot) dot.hidden = !flag(values, 'dot')
      setText(target(preview, 'label'), text(values, 'label'))
    },
    controls: [
      {
        kind: 'choice',
        label: 'Variant',
        name: 'variant',
        options: ['default', 'secondary', 'outline', 'success', 'warning', 'info', 'destructive'],
        value: 'default'
      },
      { kind: 'text', label: 'Label', name: 'label', value: 'New' },
      { kind: 'toggle', label: 'Status dot', name: 'dot', value: true }
    ],
    imports: ['Badge'],
    markup: values =>
      `<Badge${attributes([stringAttribute('variant', text(values, 'variant'), 'default'), flag(values, 'dot') && 'dot'])}>${escapeText(text(values, 'label'))}</Badge>`
  },
  Button: {
    apply: (preview, values) => {
      const button = target(preview, 'component')
      const variant = text(values, 'variant')
      const size = text(values, 'size')
      const tone = text(values, 'tone')
      const loading = flag(values, 'loading')

      if (!(button instanceof HTMLButtonElement)) return

      swapClasses(
        button,
        'ui-button--',
        [...buttonVariants, 'default-size', 'sm', 'lg', 'tone-danger', 'tone-success'],
        [variant, size === 'default' ? 'default-size' : size, tone !== 'none' && `tone-${tone}`]
      )
      button.disabled = flag(values, 'disabled')
      setLumenButtonLoading(button, loading)
      setText(button.querySelector('.ui-button__content'), text(values, 'label'))
    },
    controls: [
      {
        kind: 'choice',
        label: 'Variant',
        name: 'variant',
        options: ['default', 'secondary', 'outline', 'ghost', 'link', 'destructive'],
        value: 'default'
      },
      { kind: 'choice', label: 'Size', name: 'size', options: ['sm', 'default', 'lg'], value: 'default' },
      { kind: 'choice', label: 'Tone', name: 'tone', options: ['none', 'success', 'danger'], value: 'none' },
      { kind: 'text', label: 'Label', name: 'label', value: 'Save changes' },
      { kind: 'toggle', label: 'Loading', name: 'loading', value: false },
      { kind: 'toggle', label: 'Disabled', name: 'disabled', value: false }
    ],
    imports: ['Button'],
    markup: values =>
      `<Button${attributes([
        stringAttribute('variant', text(values, 'variant'), 'default'),
        stringAttribute('size', text(values, 'size'), 'default'),
        stringAttribute('tone', text(values, 'tone'), 'none'),
        flag(values, 'loading') && 'loading',
        flag(values, 'disabled') && 'disabled'
      ])}>${escapeText(text(values, 'label'))}</Button>`
  },
  Checkbox: {
    apply: (preview, values) => {
      const checkbox = target(preview, 'component')

      if (!(checkbox instanceof HTMLInputElement)) return

      checkbox.checked = flag(values, 'checked')
      checkbox.disabled = flag(values, 'disabled')
      setText(target(preview, 'label'), text(values, 'label'))
    },
    controls: [
      { kind: 'text', label: 'Label', name: 'label', value: 'Accept the terms' },
      { kind: 'toggle', label: 'Checked', name: 'checked', value: false },
      { kind: 'toggle', label: 'Disabled', name: 'disabled', value: false }
    ],
    imports: ['Checkbox', 'Label'],
    markup: (values, id) =>
      labelledControl(
        'Checkbox',
        id,
        text(values, 'label'),
        attributes([flag(values, 'checked') && 'checked', flag(values, 'disabled') && 'disabled'])
      )
  },
  Input: {
    apply: (preview, values) => {
      const input = target(preview, 'component')
      const size = text(values, 'visualSize')

      if (!(input instanceof HTMLInputElement)) return

      swapClasses(input, 'ui-input--', ['sm', 'lg'], [size !== 'default' && size])
      input.placeholder = text(values, 'placeholder')
      input.disabled = flag(values, 'disabled')
      if (flag(values, 'invalid')) input.setAttribute('aria-invalid', 'true')
      else input.removeAttribute('aria-invalid')
      setText(target(preview, 'label'), text(values, 'label'))
    },
    controls: [
      { kind: 'text', label: 'Label', name: 'label', value: 'Email' },
      { kind: 'text', label: 'Placeholder', name: 'placeholder', value: 'you@example.com' },
      { kind: 'choice', label: 'Visual size', name: 'visualSize', options: visualSizes, value: 'default' },
      { kind: 'toggle', label: 'Invalid', name: 'invalid', value: false },
      { kind: 'toggle', label: 'Disabled', name: 'disabled', value: false }
    ],
    imports: ['Input', 'Label'],
    markup: (values, id) =>
      `<Label for="${id}">${escapeText(text(values, 'label'))}</Label>\n<Input${attributes([
        `id="${id}"`,
        stringAttribute('placeholder', text(values, 'placeholder')),
        stringAttribute('visualSize', text(values, 'visualSize'), 'default'),
        flag(values, 'invalid') && 'aria-invalid="true"',
        flag(values, 'disabled') && 'disabled'
      ])} />`
  },
  Progress: {
    apply: (preview, values) => {
      const showValue = flag(values, 'showValue')
      const { max, percentage, value } = progressNumbers(values)

      for (const progress of preview.querySelectorAll<HTMLElement>('[data-lab-progress]')) {
        const isValueVersion = progress.dataset.labProgress === 'value'

        progress.hidden = isValueVersion !== showValue
        progress.setAttribute('aria-valuenow', String(value))
        progress.setAttribute('aria-valuemax', String(max))
        if (isValueVersion) progress.setAttribute('aria-valuetext', `${Math.round(percentage)}%`)

        const bar = progress.querySelector<HTMLElement>('.ui-progress__bar')

        if (bar) bar.style.width = `${percentage}%`
        setText(progress.querySelector('.ui-progress__value'), `${Math.round(percentage)}%`)
      }
    },
    controls: [
      { kind: 'number', label: 'Value', max: 1000, min: 0, name: 'value', value: 60 },
      { kind: 'number', label: 'Max', max: 1000, min: 1, name: 'max', value: 100 },
      { kind: 'toggle', label: 'Show value', name: 'showValue', value: true }
    ],
    imports: ['Progress'],
    markup: values => {
      const { max, value } = progressNumbers(values)

      return `<Progress${attributes([
        `aria-label="Upload progress"`,
        `value={${value}}`,
        max !== 100 && `max={${max}}`,
        flag(values, 'showValue') && 'showValue'
      ])} />`
    }
  },
  Switch: {
    apply: (preview, values) => {
      const toggle = target(preview, 'component')

      if (!(toggle instanceof HTMLInputElement)) return

      toggle.checked = flag(values, 'checked')
      toggle.disabled = flag(values, 'disabled')
      setText(target(preview, 'label'), text(values, 'label'))
    },
    controls: [
      { kind: 'text', label: 'Label', name: 'label', value: 'Email notifications' },
      { kind: 'toggle', label: 'Checked', name: 'checked', value: true },
      { kind: 'toggle', label: 'Disabled', name: 'disabled', value: false }
    ],
    imports: ['Label', 'Switch'],
    markup: (values, id) =>
      labelledControl(
        'Switch',
        id,
        text(values, 'label'),
        attributes([flag(values, 'checked') && 'checked', flag(values, 'disabled') && 'disabled'])
      )
  },
  Textarea: {
    apply: (preview, values) => {
      const textarea = target(preview, 'component')

      if (!(textarea instanceof HTMLTextAreaElement)) return

      textarea.placeholder = text(values, 'placeholder')
      textarea.rows = Math.min(Math.max(Math.round(num(values, 'rows')), 2), 10)
      textarea.disabled = flag(values, 'disabled')
      setText(target(preview, 'label'), text(values, 'label'))
    },
    controls: [
      { kind: 'text', label: 'Label', name: 'label', value: 'Message' },
      { kind: 'text', label: 'Placeholder', name: 'placeholder', value: 'Tell us what you need' },
      { kind: 'number', label: 'Rows', max: 10, min: 2, name: 'rows', value: 4 },
      { kind: 'toggle', label: 'Disabled', name: 'disabled', value: false }
    ],
    imports: ['Label', 'Textarea'],
    markup: (values, id) => {
      const rows = Math.min(Math.max(Math.round(num(values, 'rows')), 2), 10)

      return `<Label for="${id}">${escapeText(text(values, 'label'))}</Label>\n<Textarea${attributes([
        `id="${id}"`,
        stringAttribute('placeholder', text(values, 'placeholder')),
        rows !== 4 && `rows={${rows}}`,
        flag(values, 'disabled') && 'disabled'
      ])} />`
    }
  }
}

export const getComponentLab = (name: string): LabDefinition | undefined =>
  Object.hasOwn(componentLabs, name) ? componentLabs[name] : undefined

export const defaultLabValues = (definition: LabDefinition): LabValues =>
  Object.fromEntries(definition.controls.map(control => [control.name, control.value]))

/** The complete copyable Astro snippet. */
export const buildLabCode = (definition: LabDefinition, values: LabValues, id: string) =>
  `---\nimport { ${definition.imports.join(', ')} } from '@santi020k/lumen-astro'\n---\n\n${definition.markup(values, id)}\n`

/** Reads the current control values from the lab form. */
export const readLabValues = (form: HTMLFormElement, definition: LabDefinition): LabValues => {
  const values: LabValues = {}

  for (const control of definition.controls) {
    const field = form.elements.namedItem(control.name)

    if (control.kind === 'toggle') {
      values[control.name] = field instanceof HTMLInputElement ? field.checked : control.value
    } else if (control.kind === 'choice') {
      const value = field instanceof RadioNodeList ? field.value : ''

      values[control.name] = control.options.includes(value) ? value : control.value
    } else if (control.kind === 'number') {
      const value = field instanceof HTMLInputElement ? Number(field.value) : Number.NaN

      values[control.name] = Number.isFinite(value)
        ? Math.min(Math.max(value, control.min), control.max)
        : control.value
    } else {
      values[control.name] =
        field instanceof HTMLInputElement ? field.value.slice(0, control.maxLength ?? MAX_TEXT) : control.value
    }
  }

  return values
}
