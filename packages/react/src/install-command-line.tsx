import { composeClassName, lumenTerminalDefaultPrompt, resolveLumenOptionalText } from '@santi020k/lumen-core'
import type { ReactNode } from 'react'

import { CopyButton } from './components.js'

import type { InstallCommandProps } from './install-command.js'

/** A one-line command with a copy action. Renders on the server; only CopyButton hydrates. */
export const InstallCommandLine = ({
  choices,
  className,
  command,
  copiedLabel,
  copyLabel,
  errorLabel,
  label,
  prompt = lumenTerminalDefaultPrompt,
  ...props
}: InstallCommandProps & { choices?: ReactNode }) => {
  const authoredLabel = resolveLumenOptionalText(label)
  const groupLabel = authoredLabel ?? 'Install command'

  return (
    // biome-ignore lint/a11y/useSemanticElements: the labelled group holds a command and its copy action, not form controls, matching the Astro InstallCommand markup.
    <div
      aria-label={groupLabel}
      className={composeClassName('ui-install-command', className)}
      data-slot="install-command"
      role="group"
      {...props}
    >
      {choices}
      {/* biome-ignore lint/a11y/useSemanticElements: the scrolling command stays an inline span inside the group, matching the Astro InstallCommand markup. */}
      <span
        aria-label={groupLabel}
        className="ui-install-command__scroll"
        data-slot="install-command-scroll"
        role="region"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the command scrolls horizontally, so it must stay keyboard reachable (WCAG 2.1.1).
        tabIndex={0}
      >
        {prompt !== '' && (
          <span aria-hidden="true" className="ui-install-command__prompt">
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
            errorLabel={
              resolveLumenOptionalText(errorLabel) ?? 'Could not copy the command. Select and copy it manually.'
            }
            label={
              resolveLumenOptionalText(copyLabel) ??
              (authoredLabel === undefined ? 'Copy install command' : `Copy ${authoredLabel}`)
            }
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
