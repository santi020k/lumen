'use client'

import {
  formatLumenInstallCommand,
  lumenPackageManagers,
  readLumenInstallManager,
  selectLumenInstallManager,
  subscribeLumenInstallManager
} from '@santi020k/lumen-core'
import { useSyncExternalStore } from 'react'

import type { InstallCommandProps } from './install-command.js'
import { InstallCommandLine } from './install-command-line.js'

const subscribe = (notify: () => void) => subscribeLumenInstallManager(document, notify)
const serverManager = () => 'pnpm' as const
const currentManager = () => readLumenInstallManager(document)

export const InstallManagers = ({ command, operation, ...props }: InstallCommandProps) => {
  const selected = useSyncExternalStore(subscribe, currentManager, serverManager)

  return (
    <InstallCommandLine
      {...props}
      command={formatLumenInstallCommand(command, selected, operation)}
      choices={
        <span className="ui-install-command__managers">
          {lumenPackageManagers.map(manager => (
            <button
              aria-pressed={manager === selected}
              key={manager}
              type="button"
              onClick={() => {
                selectLumenInstallManager(document, manager)
              }}
            >
              {manager}
            </button>
          ))}
        </span>
      }
    />
  )
}
