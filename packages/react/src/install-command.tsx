import type { ComponentPropsWithRef } from 'react'

import { composeClassName, lumenTerminalDefaultPrompt, resolveLumenOptionalText } from '@santi020k/lumen-core'

import { CopyButton } from './components.js'

export interface InstallCommandProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** The exact text that is shown and copied. */
  command: string
  copiedLabel?: string
  /** Accessible name for the copy button. Defaults to "Copy install command", or "Copy {label}". */
  copyLabel?: string
  errorLabel?: string
  /** Accessible name for the group and its scrollable command region. */
  label?: string
  /** Decorative prompt. Hidden from assistive technology and never copied. Pass "" to omit it. */
  prompt?: string
}

/** A one-line command with a copy action. Renders on the server; only CopyButton hydrates. */
export const InstallCommand = ({
  className,
  command,
  copiedLabel,
  copyLabel,
  errorLabel,
  label,
  prompt = lumenTerminalDefaultPrompt,
  ...props
}: InstallCommandProps) => {
  const authoredLabel = resolveLumenOptionalText(label)
  const groupLabel = authoredLabel ?? 'Install command'

  return (
    <div
      aria-label={groupLabel}
      className={composeClassName('ui-install-command', className)}
      data-slot="install-command"
      role="group"
      {...props}
    >
      <span
        aria-label={groupLabel}
        className="ui-install-command__scroll"
        data-slot="install-command-scroll"
        role="region"
        tabIndex={0}
      >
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
      {resolveLumenOptionalText(command) !== undefined && (
        <span className="ui-install-command__actions" data-slot="install-command-actions">
          <CopyButton
            className="ui-install-command__copy"
            copiedLabel={resolveLumenOptionalText(copiedLabel) ?? 'Command copied to clipboard'}
            errorLabel={resolveLumenOptionalText(errorLabel) ?? 'Could not copy the command. Select and copy it manually.'}
            label={resolveLumenOptionalText(copyLabel) ?? (authoredLabel === undefined ? 'Copy install command' : `Copy ${authoredLabel}`)}
            size="sm"
            value={command}
            variant="ghost"
          >
            Copy
          </CopyButton>
        </span>
      )}
    </div>
  )
}
