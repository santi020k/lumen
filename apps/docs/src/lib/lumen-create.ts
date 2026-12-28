import {
  createLumenConfig,
  isLumenCreateWeb,
  type LumenCreateConfig,
  lumenCreateCommand,
  lumenCreateQuery
} from '@santi020k/lumen/create'
import { createThemeFromHue } from '@santi020k/lumen-core'

const initialized = new WeakSet<HTMLElement>()

const text = (root: HTMLElement, selector: string, value: string): void => {
  const node = root.querySelector(selector)

  if (node) node.textContent = value
}

const readForm = (form: HTMLFormElement): LumenCreateConfig => createLumenConfig(Object.fromEntries(new FormData(form)))

const updateAppearance = (root: HTMLElement, config: LumenCreateConfig): void => {
  const preview = root.querySelector<HTMLElement>('[data-create-preview]')

  if (!preview) return

  const assembly = preview.querySelector<HTMLElement>('[data-create-assembly]')
  const phase = [config.template, config.framework, config.theme, config.scheme].join('/')

  if (assembly && assembly.dataset.phase !== phase) assembly.dataset.phase = phase
  preview.removeAttribute('style')

  preview.dataset.theme = `${config.theme === 'santi020k' ? 'santi020k' : 'lumen'}-${config.scheme}`

  preview.dataset.lumenScheme = config.scheme

  preview.dataset.lumenPreset = ['paper', 'glass'].includes(config.theme) ? config.theme : 'default'

  if (config.theme === 'custom') {
    const tokens = createThemeFromHue(config.hue, { accentHue: config.accentHue, scheme: config.scheme })

    for (const [token, value] of Object.entries(tokens)) {
      if (value) preview.style.setProperty(`--${token}`, value)
    }
  }
}

const updateTemplate = (root: HTMLElement, config: LumenCreateConfig): void => {
  const titles = {
    blank: 'Your next idea starts here.',
    saas: 'Invite your team and choose a plan.',
    finance: 'See where your money goes.',
    commerce: 'From the store to checkout.',
    productivity: 'Plan your week.',
    ai: 'Start a conversation.',
    desktop: 'Keep your notes together.',
    settings: 'Manage your profile and preferences.',
    'analytics-dashboard': 'Your growth, in focus.',
    'saas-admin': 'A workspace for your team.',
    'auth-onboarding': 'Make yourself at home.'
  }

  text(root, '[data-create-title]', titles[config.template])

  const metrics = root.querySelector<HTMLElement>('[data-create-metrics]')

  if (metrics) metrics.hidden = config.template !== 'analytics-dashboard' && config.template !== 'saas-admin'

  const link = root.querySelector<HTMLAnchorElement>('[data-create-template-link]')

  if (link) {
    const hasPreview = ['analytics-dashboard', 'saas-admin', 'auth-onboarding'].includes(config.template)

    link.href = hasPreview ? `/templates/${config.template}` : '/templates'

    link.textContent = hasPreview ? 'Open complete template preview' : 'Explore complete templates'
  }
}

const updatePreview = (root: HTMLElement, config: LumenCreateConfig): void => {
  updateAppearance(root, config)

  updateTemplate(root, config)

  const native = !isLumenCreateWeb(config.framework)

  text(root, '[data-create-preview-label]', native ? 'Shared theme preview' : 'Web preview')

  text(
    root,
    '[data-create-platform-note]',
    native
      ? 'This web preview shows shared colors. Your native starter uses platform controls; verify its layout and behavior on a device.'
      : 'This preview uses the same Lumen web primitives and semantic tokens as your starter.'
  )

  const descriptions: Partial<Record<LumenCreateConfig['framework'], string>> = {
    swiftui: 'You receive an editable Swift package with StarterView. Add it to your Xcode application.',
    compose: 'You receive an editable Compose screen and dependency snippet for your existing Android app.',
    'react-native': 'You receive an Expo app with LumenProvider, safe areas, pinned dependencies, and a working screen.'
  }

  text(
    root,
    '[data-create-output-note]',
    descriptions[config.framework] ??
      'Your editable app includes framework setup, the selected theme, and a working screen.'
  )
}

const downloadConfig = (config: LumenCreateConfig): void => {
  const url = URL.createObjectURL(
    new Blob([`${JSON.stringify({ schemaVersion: 1, ...config }, null, 2)}\n`], { type: 'application/json' })
  )
  const link = document.createElement('a')

  link.href = url

  link.download = 'lumen-create.json'

  link.click()

  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 0)
}

const restoreForm = (form: HTMLFormElement): void => {
  const params = new URLSearchParams(location.search)

  for (const key of ['framework', 'theme', 'template', 'scheme', 'hue', 'accentHue']) {
    const input = form.elements.namedItem(key)
    const value = params.get(key)

    if ((input instanceof HTMLInputElement || input instanceof HTMLSelectElement) && value !== null) {
      input.value = value

      input.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }
}

export const initializeLumenCreate = (): void => {
  const root = document.querySelector<HTMLElement>('[data-lumen-create]')
  const form = root?.querySelector<HTMLFormElement>('[data-create-form]')

  if (!root || !form || initialized.has(root)) return

  initialized.add(root)

  const controller = new AbortController()
  const copyButtons = root.querySelectorAll<HTMLButtonElement>('[data-create-copy], [data-create-share]')
  const shareButton = root.querySelector<HTMLButtonElement>('[data-create-share]')
  let config: LumenCreateConfig | undefined

  const status = (message: string) => {
    text(root, '[data-create-status]', message)
  }

  const update = () => {
    try {
      config = readForm(form)

      const command = root.querySelector<HTMLTextAreaElement>('[data-create-command]')

      if (command) command.value = lumenCreateCommand(config)

      const custom = root.querySelector<HTMLElement>('[data-create-custom]')

      if (custom) custom.hidden = config.theme !== 'custom'

      updatePreview(root, config)

      const path = `/create?${lumenCreateQuery(config)}`

      history.replaceState(history.state, '', path)

      if (shareButton) shareButton.dataset.copyValue = `${location.origin}${path}`

      for (const button of copyButtons) button.disabled = false

      status('')
    } catch (error) {
      config = undefined

      for (const button of copyButtons) button.disabled = true

      const command = root.querySelector<HTMLTextAreaElement>('[data-create-command]')

      if (command) command.value = ''

      status(error instanceof Error ? error.message : 'Choose a supported configuration.')
    }
  }

  restoreForm(form)

  form.addEventListener(
    'submit',
    event => {
      event.preventDefault()

      update()
    },
    { signal: controller.signal }
  )

  form.addEventListener('input', update, { signal: controller.signal })

  form.addEventListener('change', update, { signal: controller.signal })

  root.querySelector('[data-create-download]')?.addEventListener(
    'click',
    () => {
      if (config) {
        downloadConfig(config)

        status('Configuration downloaded.')
      }
    },
    { signal: controller.signal }
  )

  root.querySelector('[data-create-preview-action]')?.addEventListener(
    'click',
    () => {
      text(root, '[data-create-preview-status]', 'Your preview is ready. Use the command below to create your project.')
    },
    { signal: controller.signal }
  )

  document.addEventListener(
    'astro:before-swap',
    () => {
      controller.abort()

      initialized.delete(root)
    },
    { once: true }
  )

  update()
}
