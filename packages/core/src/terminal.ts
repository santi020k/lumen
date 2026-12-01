/** Shared Terminal and InstallCommand contracts used by every web adapter. */

export const lumenTerminalLineKinds = ['command', 'output', 'comment'] as const

export type LumenTerminalLineKind = (typeof lumenTerminalLineKinds)[number]

export const lumenTerminalLineTones = ['default', 'muted', 'success', 'warning', 'danger', 'brand'] as const

export type LumenTerminalLineTone = (typeof lumenTerminalLineTones)[number]

export interface LumenTerminalLine {
  /** Defaults to `command`, which shows the prompt and is included in the copied text. */
  kind?: LumenTerminalLineKind
  text: string
  tone?: LumenTerminalLineTone
}

/** The prompt shown before command lines. It is decorative and never copied. */
export const lumenTerminalDefaultPrompt = '$'

const isLineKind = (value: unknown): value is LumenTerminalLineKind =>
  typeof value === 'string' && (lumenTerminalLineKinds as readonly string[]).includes(value)
const isLineTone = (value: unknown): value is LumenTerminalLineTone =>
  typeof value === 'string' && (lumenTerminalLineTones as readonly string[]).includes(value)

export const resolveLumenTerminalLineKind = (line: LumenTerminalLine): LumenTerminalLineKind =>
  isLineKind(line.kind) ? line.kind : 'command'

export const resolveLumenTerminalLineTone = (line: LumenTerminalLine): LumenTerminalLineTone =>
  isLineTone(line.tone) ? line.tone : 'default'

/** Class names for one rendered line, identical across Astro, React, and Elements. */
export const getLumenTerminalLineClassName = (line: LumenTerminalLine): string => {
  const kind = resolveLumenTerminalLineKind(line)
  const tone = resolveLumenTerminalLineTone(line)

  return ['ui-terminal__line', `ui-terminal__line--${kind}`, tone === 'default' ? '' : `ui-terminal__line--${tone}`]
    .filter(Boolean)
    .join(' ')
}

/** Joins only the command lines, without prompts, so pasting runs exactly what is shown. */
export const getLumenTerminalCopyValue = (lines: readonly LumenTerminalLine[]): string =>
  lines
    .filter(line => resolveLumenTerminalLineKind(line) === 'command')
    .map(line => line.text)
    .join('\n')

const toTerminalLine = (value: unknown): LumenTerminalLine | undefined => {
  if (typeof value === 'string') return { text: value }

  if (typeof value !== 'object' || value === null || !('text' in value) || typeof value.text !== 'string') {
    return undefined
  }

  const line: LumenTerminalLine = { text: value.text }

  if ('kind' in value && isLineKind(value.kind)) line.kind = value.kind

  if ('tone' in value && isLineTone(value.tone)) line.tone = value.tone

  return line
}

/**
 * Reads untrusted line data, such as a JSON attribute. Strings become command lines, and entries
 * without string `text` are dropped. Invalid JSON yields no lines.
 */
export const parseLumenTerminalLines = (value: unknown): LumenTerminalLine[] => {
  let source = value

  if (typeof value === 'string') {
    try {
      source = JSON.parse(value) as unknown
    } catch {
      return []
    }
  }

  if (!Array.isArray(source)) return []

  return source.flatMap((entry: unknown) => {
    const line = toTerminalLine(entry)

    return line ? [line] : []
  })
}
