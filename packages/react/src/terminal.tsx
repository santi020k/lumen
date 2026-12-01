import {
  composeClassName,
  getLumenTerminalCopyValue,
  getLumenTerminalLineClassName,
  type LumenTerminalLine,
  lumenTerminalDefaultPrompt,
  resolveLumenOptionalText,
  resolveLumenTerminalLineKind
} from '@santi020k/lumen-core'
import type { ComponentPropsWithRef, ReactNode } from 'react'

import { CopyButton } from './components.js'

export type { LumenTerminalLine, LumenTerminalLineKind, LumenTerminalLineTone } from '@santi020k/lumen-core'

export interface TerminalProps extends Omit<ComponentPropsWithRef<'figure'>, 'title'> {
  /** Adds a copy action for the command lines, without prompts. */
  copy?: boolean
  copiedLabel?: string
  copyLabel?: string
  /** Text copied in children mode, or to override the joined command lines. */
  copyValue?: string
  errorLabel?: string
  /** Accessible name for the scrollable terminal body. Defaults to `title`, then "Terminal". */
  label?: string
  /** Lines to render. Omit to render `children` as custom content. */
  lines?: readonly LumenTerminalLine[]
  /** Decorative prompt shown before command lines. Hidden from assistive technology and never copied. */
  prompt?: string
  /** Window title, rendered as the figure caption. */
  title?: string
}

const noLines: readonly LumenTerminalLine[] = []

/** Keys from line content plus an occurrence count, so repeated lines stay distinct. */
const keyLines = (lines: readonly LumenTerminalLine[]) => {
  const seen = new Map<string, number>()

  return lines.map(line => {
    const base = `${resolveLumenTerminalLineKind(line)}:${line.text}`
    const occurrence = seen.get(base) ?? 0

    seen.set(base, occurrence + 1)

    return { key: `${base}:${occurrence}`, line }
  })
}

interface TerminalLinesProps {
  lines: readonly LumenTerminalLine[]
  prompt: string
}

const TerminalLines = ({ lines, prompt }: TerminalLinesProps) =>
  keyLines(lines).map(({ key, line }) => {
    const kind = resolveLumenTerminalLineKind(line)

    return (
      <span className={getLumenTerminalLineClassName(line)} data-kind={kind} key={key}>
        {kind === 'command' && prompt !== '' && (
          <span aria-hidden="true" className="ui-terminal__prompt">
            {prompt}
          </span>
        )}
        {line.text}
      </span>
    )
  })

interface TerminalCopyProps {
  copiedLabel?: string | undefined
  copyLabel?: string | undefined
  errorLabel?: string | undefined
  value: string
}

const TerminalCopy = ({ copiedLabel, copyLabel, errorLabel, value }: TerminalCopyProps) => (
  <CopyButton
    className="ui-terminal__copy"
    copiedLabel={resolveLumenOptionalText(copiedLabel) ?? 'Commands copied to clipboard'}
    errorLabel={resolveLumenOptionalText(errorLabel) ?? 'Could not copy commands. Select and copy them manually.'}
    label={resolveLumenOptionalText(copyLabel) ?? 'Copy commands'}
    size="sm"
    value={value}
    variant="ghost"
  >
    Copy
  </CopyButton>
)

const resolveTerminalCopyValue = (copyValue: string | undefined, lines: readonly LumenTerminalLine[]): string =>
  copyValue ?? getLumenTerminalCopyValue(lines)

interface TerminalBodyProps extends TerminalLinesProps {
  children?: ReactNode
  label?: string | undefined
  title?: string | undefined
}

const TerminalBody = ({ children, label, lines, prompt, title }: TerminalBodyProps) => (
  // biome-ignore lint/a11y/useSemanticElements: the output stays a labelled pre region, matching the Astro Terminal markup.
  <pre
    aria-label={resolveLumenOptionalText(label) ?? resolveLumenOptionalText(title) ?? 'Terminal'}
    className="ui-terminal__body"
    data-slot="terminal-body"
    role="region"
    // biome-ignore lint/a11y/noNoninteractiveTabindex: the output scrolls, so it must stay keyboard reachable (WCAG 2.1.1).
    tabIndex={0}
  >
    {lines.length > 0 ? <TerminalLines lines={lines} prompt={prompt} /> : children}
  </pre>
)

/**
 * A terminal window. Renders on the server; only the optional copy action hydrates, through the
 * client CopyButton.
 */
export const Terminal = ({
  children,
  className,
  copy = false,
  copiedLabel,
  copyLabel,
  copyValue,
  errorLabel,
  label,
  lines = noLines,
  prompt = lumenTerminalDefaultPrompt,
  title,
  ...props
}: TerminalProps) => {
  const value = resolveTerminalCopyValue(copyValue, lines)
  const resolvedTitle = resolveLumenOptionalText(title)

  return (
    <figure className={composeClassName('ui-terminal', className)} data-slot="terminal" {...props}>
      {resolvedTitle && (
        <figcaption className="ui-terminal__title" data-slot="terminal-title">
          {resolvedTitle}
        </figcaption>
      )}
      <div className="ui-terminal__chrome" data-slot="terminal-chrome">
        <span aria-hidden="true" className="ui-terminal__dots">
          <span className="ui-terminal__dot" />
          <span className="ui-terminal__dot" />
          <span className="ui-terminal__dot" />
        </span>
        <span className="ui-terminal__actions" data-slot="terminal-actions">
          {copy && value !== '' && (
            <TerminalCopy copiedLabel={copiedLabel} copyLabel={copyLabel} errorLabel={errorLabel} value={value} />
          )}
        </span>
      </div>
      <TerminalBody label={label} lines={lines} prompt={prompt} title={title}>
        {children}
      </TerminalBody>
    </figure>
  )
}
