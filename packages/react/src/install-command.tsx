import type { LumenInstallOperation } from '@santi020k/lumen-core'
import type { ComponentPropsWithRef } from 'react'

import { InstallCommandLine } from './install-command-line.js'
import { InstallManagers } from './install-managers.js'

export interface InstallCommandProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** The exact text to show and copy, or arguments when managers is enabled. */
  command: string
  /** Treat command as package names or arguments and show the shared manager picker. */
  managers?: boolean
  operation?: LumenInstallOperation | undefined
  copiedLabel?: string
  /** Accessible name for the copy button. Defaults to "Copy install command", or "Copy {label}". */
  copyLabel?: string
  errorLabel?: string
  /** Accessible name for the group and its scrollable command region. */
  label?: string
  /** Decorative prompt. Hidden from assistive technology and never copied. Pass "" to omit it. */
  prompt?: string
}

export const InstallCommand = ({ command, managers, operation, ...props }: InstallCommandProps) =>
  managers && command.trim() ? (
    <InstallManagers {...props} command={command} operation={operation} />
  ) : (
    <InstallCommandLine {...props} command={command} />
  )
