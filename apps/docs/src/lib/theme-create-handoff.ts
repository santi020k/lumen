import { createLumenConfig, lumenCreateQuery } from '@santi020k/lumen/create'

const initialized = new WeakSet<HTMLElement>()

export const initializeThemeCreateHandoff = (): void => {
  const root = document.querySelector<HTMLElement>('[data-theme-playground]')
  const link = root?.querySelector<HTMLAnchorElement>('[data-create-theme-handoff]')

  if (!root || !link || initialized.has(root)) return

  initialized.add(root)

  const update = () => {
    const preset = root
      .querySelector('[data-ui-theme-preset][aria-pressed="true"]')
      ?.getAttribute('data-ui-theme-preset')
    const scheme = root
      .querySelector('[data-ui-theme-scheme][aria-pressed="true"]')
      ?.getAttribute('data-ui-theme-scheme')
    const hue = root.querySelector<HTMLInputElement>('[data-ui-theme-brand-hue]')?.value
    const accentHue = root.querySelector<HTMLInputElement>('[data-ui-theme-accent-hue]')?.value
    const theme = preset === 'default' || preset === 'studio' || preset === 'glass' ? preset : 'custom'
    const config = createLumenConfig({ theme, scheme, hue, accentHue })

    link.href = `/create?${lumenCreateQuery(config)}`
  }

  const controller = new AbortController()

  root.addEventListener('ui:theme-change', update, { signal: controller.signal })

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
