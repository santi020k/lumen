import { createHash } from 'node:crypto'
import { lstat, readFile, realpath } from 'node:fs/promises'
import { resolve, sep } from 'node:path'

import { replaceFileAtomically } from './atomic-write.js'
import type { LumenDiagnosticFinding, LumenDiagnosticReport } from './integration-diagnostics.js'
import { getMarkupStart } from './source-parsing.js'
import { readStyleImportStatements } from './style-imports.js'
import { terminalLine } from './terminal-output.js'

type LumenDoctorFixKind = 'duplicate-stylesheet-import' | 'duplicate-runtime-mount' | 'particles-stylesheet'

interface LumenDoctorFixChange {
  line: number
  before: string
  after?: string
}

interface LumenDoctorFix {
  file: string
  kind: LumenDoctorFixKind
  rule: string
  severity: LumenDiagnosticFinding['severity']
  description: string
  changes: LumenDoctorFixChange[]
  status: 'applied' | 'planned' | 'skipped'
  reason?: string
}

export interface LumenDoctorFixReport {
  dryRun: boolean
  fixes: LumenDoctorFix[]
  /** Findings that need a person: no safe automatic edit exists for them. */
  manual: LumenDiagnosticFinding[]
}

interface PlannedEdit {
  fix: LumenDoctorFix
  path: string
  original: string
  updated: string
}

const styleImports = [
  '@santi020k/lumen-astro/styles.css',
  '@santi020k/lumen-elements/styles.css',
  '@santi020k/lumen-react/styles.css'
]

const particlesStylesheet =
  /^(@santi020k\/lumen(?:-(?:astro|core|elements|react))?\/styles\/components\/)particles\.css$/u

const lineEnding = (source: string): string => (source.includes('\r\n') ? '\r\n' : '\n')

/** The quoted module path that a single-line import or @import statement loads, or undefined. */
const statementSpecifier = (line: string): string | undefined => {
  const trimmed = line.trim()

  if (!/^@?import[\s'"]/u.test(trimmed)) return undefined

  const quote = ['"', "'"].map(mark => trimmed.indexOf(mark)).filter(index => index >= 0)
  const start = Math.min(...quote)

  if (!Number.isFinite(start)) return undefined

  const close = trimmed.indexOf(trimmed[start] ?? '', start + 1)

  if (close < 0) return undefined

  // Only plain side-effect stylesheet imports qualify. Bindings or media queries make an edit unsafe.
  const head = trimmed
    .slice(0, start)
    .replace(/url\($/u, '')
    .trim()

  if (head !== 'import' && head !== '@import') return undefined

  const tail = trimmed
    .slice(close + 1)
    .replace(/^\)/u, '')
    .trim()

  if (tail !== '' && tail !== ';') return undefined

  return trimmed.slice(start + 1, close)
}

// Match only a whole, standalone line at a parser-confirmed statement offset. This
// leaves examples, conditional imports and lines with trailing comments untouched.
const removeDuplicateStyleImports = (
  source: string,
  file: string
): { changes: LumenDoctorFixChange[]; updated: string } => {
  const seen = new Set<string>()
  const duplicates = new Map<number, number>()

  for (const statement of readStyleImportStatements(source, file)) {
    if (!statement.editable || !statement.plain || !styleImports.includes(statement.specifier)) continue
    if (seen.has(statement.specifier)) duplicates.set(statement.start, statement.end)
    else seen.add(statement.specifier)
  }

  const newline = lineEnding(source)
  const changes: LumenDoctorFixChange[] = []
  const kept: string[] = []
  let offset = 0

  for (const [index, line] of source.split(newline).entries()) {
    const start = offset + line.length - line.trimStart().length
    const end = duplicates.get(start)

    if (end !== undefined && end === offset + line.trimEnd().length) {
      changes.push({ before: line, line: index + 1 })
    } else kept.push(line)

    offset += line.length + newline.length
  }

  return { changes, updated: kept.join(newline) }
}

const runtimeMountLine = /^\s*<UIPrimitives\s*\/>\s*$/u

const removeDuplicateRuntimeMounts = (source: string): { changes: LumenDoctorFixChange[]; updated: string } => {
  const newline = lineEnding(source)
  const lines = source.split(newline)
  const changes: LumenDoctorFixChange[] = []
  const kept: string[] = []
  // Only collapse siblings in plain Astro markup. Expressions can render different
  // branches, and literal examples in comments or raw text are not mounts.
  const start = getMarkupStart(source, 'layout.astro')
  if (/[{}]|<!--|<(?:script|style|textarea|title|pre|code)\b|is:raw/iu.test(source.slice(start))) {
    return { changes, updated: source }
  }

  let mounted = false
  let offset = 0

  for (const [index, line] of lines.entries()) {
    const markup = offset >= start
    offset += line.length + newline.length
    if (markup && runtimeMountLine.test(line)) {
      if (mounted) {
        changes.push({ before: line, line: index + 1 })

        continue
      }

      mounted = true
    } else if (line.trim() && !/^\s*<slot\s*\/>\s*$/u.test(line)) {
      mounted = false
    }

    kept.push(line)
  }

  return { changes, updated: kept.join(newline) }
}

const replaceParticlesStylesheet = (source: string): { changes: LumenDoctorFixChange[]; updated: string } => {
  const newline = lineEnding(source)
  const changes: LumenDoctorFixChange[] = []

  const lines = source.split(newline).map((line, index) => {
    const specifier = statementSpecifier(line)
    const match = specifier ? particlesStylesheet.exec(specifier) : null

    if (!specifier || !match) return line

    // The specifier is the first quoted text on the line, so splice at that quote.
    const start = Math.min(...['"', "'"].map(mark => line.indexOf(mark)).filter(index => index >= 0)) + 1
    const after = `${line.slice(0, start)}${match[1] ?? ''}dot-field.css${line.slice(start + specifier.length)}`

    changes.push({ after, before: line, line: index + 1 })

    return after
  })

  return { changes, updated: lines.join(newline) }
}

const fixers: Readonly<
  Record<
    LumenDoctorFixKind,
    {
      applies: (finding: LumenDiagnosticFinding) => boolean
      description: string
      edit: (source: string, file: string) => { changes: LumenDoctorFixChange[]; updated: string }
    }
  >
> = {
  'duplicate-runtime-mount': {
    applies: item =>
      item.file.endsWith('.astro') &&
      item.rule === 'astro-runtime-duplicate' &&
      item.message.includes('more than once in this file'),
    description: 'Remove repeated sibling <UIPrimitives /> mounts in plain Astro markup.',
    edit: removeDuplicateRuntimeMounts
  },
  'duplicate-stylesheet-import': {
    applies: item => item.rule === 'framework-style-duplicate' && item.message.includes('more than once in this file'),
    description: 'Keep the first adapter stylesheet import and remove the repeated ones in the same file.',
    edit: removeDuplicateStyleImports
  },
  'particles-stylesheet': {
    applies: item => item.rule === 'deprecated-particles' && item.remediation.includes('dot-field.css'),
    description: 'Replace the deprecated particles.css import with dot-field.css from the same package.',
    edit: replaceParticlesStylesheet
  }
}

const fixKinds: readonly LumenDoctorFixKind[] = [
  'duplicate-runtime-mount',
  'duplicate-stylesheet-import',
  'particles-stylesheet'
]

const isInside = (root: string, path: string): boolean => path === root || path.startsWith(`${root}${sep}`)

const hash = (value: string): string => createHash('sha256').update(value).digest('hex')

/** Resolves a finding's file to a regular file inside the repository, refusing symbolic links. */
const safeTarget = async (root: string, file: string): Promise<string | undefined> => {
  const path = resolve(root, file)

  if (!isInside(root, path)) return undefined

  try {
    const details = await lstat(path)

    if (!details.isFile() || details.isSymbolicLink()) return undefined

    const real = await realpath(path)

    return isInside(await realpath(root), real) ? path : undefined
  } catch {
    return undefined
  }
}

const planEdits = async (
  report: LumenDiagnosticReport
): Promise<{ edits: PlannedEdit[]; manual: LumenDiagnosticFinding[]; skipped: LumenDoctorFix[] }> => {
  const root = report.repository
  const edits = new Map<string, PlannedEdit>()
  const manual: LumenDiagnosticFinding[] = []
  const skipped: LumenDoctorFix[] = []

  for (const item of report.findings) {
    const kind = fixKinds.find(candidate => fixers[candidate].applies(item))

    if (!kind) {
      manual.push(item)

      continue
    }

    const key = `${kind}\u0000${item.file}`

    if (edits.has(key)) continue

    const fixer = fixers[kind]
    const base = {
      changes: [],
      description: fixer.description,
      file: item.file,
      kind,
      rule: item.rule,
      severity: item.severity
    }
    const path = await safeTarget(root, item.file)

    if (!path) {
      skipped.push({
        ...base,
        reason: 'The file is outside the project, missing, or a symbolic link.',
        status: 'skipped'
      })

      continue
    }

    const original = await readFile(path, 'utf8')
    const { changes, updated } = fixer.edit(original, item.file)

    if (!changes.length || updated === original) {
      skipped.push({
        ...base,
        reason: 'No line matched the safe pattern. Review the finding by hand.',
        status: 'skipped'
      })

      continue
    }

    edits.set(key, { fix: { ...base, changes, status: 'planned' }, original, path, updated })
  }

  return { edits: [...edits.values()], manual, skipped }
}

/** Writes through a sibling temporary file, after checking that nobody changed the file since planning. */
const writeSafely = async (edit: PlannedEdit, expected: string): Promise<string | undefined> => {
  const current = await readFile(edit.path, 'utf8')

  if (hash(current) !== expected) return 'The file changed after the plan was made. Run lumen doctor --fix again.'

  try {
    await replaceFileAtomically(edit.path, edit.updated, { label: 'lumen-fix', mode: (await lstat(edit.path)).mode })
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }

  return undefined
}

/**
 * Plans, and unless dryRun is set applies, the safe fixes for a doctor report. Each fix removes an exact
 * repeated line or swaps one deprecated stylesheet path; everything else stays a manual finding.
 */
export const fixLumenDiagnostics = async (
  report: LumenDiagnosticReport,
  options: { dryRun: boolean }
): Promise<LumenDoctorFixReport> => {
  const { edits, manual, skipped } = await planEdits(report)

  // Two fix kinds can touch the same file. Apply them in sequence on the latest content.
  const byPath = new Map<string, PlannedEdit[]>()

  for (const edit of edits) byPath.set(edit.path, [...(byPath.get(edit.path) ?? []), edit])

  const fixes: LumenDoctorFix[] = [...skipped]

  for (const [, group] of byPath) {
    if (options.dryRun) {
      fixes.push(...group.map(edit => edit.fix))

      continue
    }

    const first = group[0]

    if (!first) continue

    let updated = first.original

    for (const edit of group) updated = fixers[edit.fix.kind].edit(updated, edit.fix.file).updated

    const failure = await writeSafely({ ...first, updated }, hash(first.original))

    fixes.push(
      ...group.map(edit =>
        failure
          ? { ...edit.fix, reason: failure, status: 'skipped' as const }
          : { ...edit.fix, status: 'applied' as const }
      )
    )
  }

  return { dryRun: options.dryRun, fixes, manual }
}

export const formatLumenDoctorFixes = (report: LumenDoctorFixReport): string => {
  const verb = { applied: 'Fixed', planned: 'Would fix', skipped: 'Skipped' } as const

  const fixLines = report.fixes.flatMap(fix => [
    `${verb[fix.status]} ${fix.file} (${fix.kind}): ${fix.description}`,
    ...fix.changes.flatMap(change => [
      `  ${change.line}: - ${change.before.trim()}`,
      ...(change.after === undefined ? [] : [`  ${change.line}: + ${change.after.trim()}`])
    ]),
    ...(fix.reason ? [`  ${fix.reason}`] : [])
  ])

  const appliedSummary = report.dryRun
    ? 'Dry run: no files changed. Run lumen doctor --fix to apply.'
    : 'Run lumen doctor again to confirm the remaining findings.'
  const summary = report.fixes.length ? appliedSummary : 'No safe automatic fixes apply.'

  const findingNoun = report.manual.length === 1 ? 'finding' : 'findings'

  return [
    ...fixLines,
    ...(report.manual.length
      ? [
          '',
          `${report.manual.length} ${findingNoun} need a manual change:`,
          ...report.manual.map(item => `  [${item.severity}] ${item.file} ${item.rule}: ${item.remediation}`)
        ]
      : []),
    '',
    summary
  ]
    .map(terminalLine)
    .join('\n')
}
