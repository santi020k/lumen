export const lumenPackageManagers = ['pnpm', 'npm', 'yarn', 'bun'] as const
export type LumenPackageManager = (typeof lumenPackageManagers)[number]
export type LumenInstallOperation = 'add' | 'dev' | 'exec'

const executors = { bun: 'bunx', npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx' }

/** Format display and clipboard text only. Arguments are never interpreted or executed. */
export const formatLumenInstallCommand = (
  command: string,
  manager: LumenPackageManager,
  operation: LumenInstallOperation = 'add'
): string => {
  if (!command.trim()) return ''

  const add = manager === 'npm' ? 'npm install' : `${manager} add`
  const prefix = operation === 'exec' ? executors[manager] : add + (operation === 'dev' ? ' -D' : '')

  return `${prefix} ${command.trim()}`
}

const preferences = new WeakMap<Document, LumenPackageManager>()
const storageKey = 'lumen-package-manager'
const change = 'ui:install-manager-change'

export const readLumenInstallManager = (page: Document): LumenPackageManager => {
  const selected = preferences.get(page)
  if (selected) return selected

  try {
    const stored = page.defaultView?.localStorage.getItem(storageKey)

    return lumenPackageManagers.find(manager => manager === stored) ?? 'pnpm'
  } catch {
    return 'pnpm'
  }
}

export const selectLumenInstallManager = (page: Document, manager: LumenPackageManager): void => {
  if (!lumenPackageManagers.includes(manager)) return
  preferences.set(page, manager)
  try {
    page.defaultView?.localStorage.setItem(storageKey, manager)
  } catch {
    // The current page still shares the preference when persistence is unavailable.
  }

  page.dispatchEvent(new CustomEvent(change, { detail: manager }))
}

export const subscribeLumenInstallManager = (page: Document, notify: () => void): (() => void) => {
  page.addEventListener(change, notify)

  return () => {
    page.removeEventListener(change, notify)
  }
}

/** Mount one set of native controls and keep the displayed command and copy payload in sync. */
export const bindLumenInstallManagers = (
  host: HTMLElement,
  update: (choice: LumenPackageManager) => void
): (() => void) => {
  const page = host.ownerDocument
  const choices = lumenPackageManagers.map(manager => {
    const button = page.createElement('button')

    button.type = 'button'
    button.textContent = manager
    button.addEventListener('click', () => {
      selectLumenInstallManager(page, manager)
    })

    return { button, manager }
  })

  host.replaceChildren(...choices.map(({ button }) => button))

  const sync = (): void => {
    const selected = readLumenInstallManager(page)

    for (const { button, manager } of choices) button.setAttribute('aria-pressed', String(selected === manager))

    update(selected)
  }

  sync()

  return subscribeLumenInstallManager(page, sync)
}
