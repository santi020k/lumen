import type { ComponentPropsWithRef } from 'react'

import { composeClassName, lumenTerminalDefaultPrompt } from '@santi020k/lumen-core'

import { CopyButton } from './components.js'

export interface InstallCommandProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** The exact text that is shown and copied. */
  command: string
  copiedLabel?: string
  /** Accessible name for the copy button. Defaults to "Copy install command", or "Copy {label}". */
  copyLabel?: string
  errorLabel?: string
  /** Accessible name for the group. */
  label?: string
  /** Decorative prompt. Hidden from assistive technology and never copied. Pass "" to omit it. */
  prompt?: string
}

/** A one-line command with a copy action. Renders on the server; only CopyButton hydrates. */
export const InstallCommand = ({
  className,
  command,
  copiedLabel = 'Command copied to clipboard',
  copyLabel,
  errorLabel = 'Could not copy the command. Select and copy it manually.',
  label,
  prompt = lumenTerminalDefaultPrompt,
  ...props
}: InstallCommandProps) => (
  <div
    aria-label={label ?? 'Install command'}
    className={composeClassName('ui-install-command', className)}
    data-slot="install-command"
    role="group"
    {...props}
  >
    <span className="ui-install-command__scroll" data-slot="install-command-scroll" tabIndex={0}>
      {prompt !== '' && (
        <span
          aria-hidden="true"
          className="ui-install-command__prompt"
        >
          {prompt}
        </span>
      )}
      <code className="ui-install-command__code">{command}</code>
    </span>
    <span className="ui-install-command__actions" data-slot="install-command-actions">
      <CopyButton
        className="ui-install-command__copy"
        copiedLabel={copiedLabel}
        errorLabel={errorLabel}
        label={copyLabel ?? (label === undefined ? 'Copy install command' : `Copy ${label}`)}
        size="sm"
        value={command}
        variant="ghost"
      >
        Copy
      </CopyButton>
    </span>
  </div>
)
