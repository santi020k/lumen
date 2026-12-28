import { type ExportTarget, isPlatform, type Platform, readTarget } from './targets.js'

export interface DesignNode {
  id: string
  name: string
  type: string
  text: string | null
  component: { key: string; setKey: string | null; name: string } | null
  properties: Record<string, string | boolean>
  layout: { direction: string; gap: number; padding: number[]; wrap: boolean } | null
  tokens: { name: string; field: string }[]
  unboundPaints: number
  children: DesignNode[]
}

export interface Finding {
  deprecated?: boolean
  nodeId: string
  name: string
  status: 'verified' | 'inferred' | 'unsupported' | 'review'
  message: string
}

export interface Analysis {
  schemaVersion: 1
  status: 'stable'
  target: Platform
  lumenVersion: ExportTarget['version']
  layout: string
  selection: DesignNode
  findings: Finding[]
  code: string
  handoff: string
}

export type PluginMessage =
  | { type: 'selection'; name: string | null }
  | { type: 'result'; result: PluginResult }
  | { type: 'error'; message: string }
  | { type: 'preferences'; target: ExportTarget }
  | { type: 'notice'; message: string }

export type PluginResult = Pick<Analysis, 'target' | 'code' | 'layout' | 'handoff' | 'findings' | 'lumenVersion'> & {
  selectionName: string
}

export interface PluginBridge {
  analyze: (target: ExportTarget) => void
  subscribe: (listener: (message: PluginMessage) => void) => () => void
  /** Scrolls the canvas to a node from the latest inspected findings without changing the selection. */
  locate?: (nodeId: string) => void
  /** Saves the export choices, never design data, for the next session. */
  remember?: (target: ExportTarget) => void
}

/** Figma node IDs are short, such as `12:34` or `I12:34;56:78` for nested instances. */
export const maxNodeIdLength = 512

export const isNodeId = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= maxNodeIdLength

/** Rebuilds a target from only its known fields, so stored or posted data never carries extra keys. */
export const readExportTarget = (value: unknown): ExportTarget | null => {
  if (!isRecord(value)) return null

  return readTarget(value.platform, value.version, value.appearance, value.scheme, value.palette)
}

/** Notices are short status lines; longer text is cut rather than rejected. */
const maxNoticeLength = 500

export const noticeMessage = (message: string): PluginMessage => ({
  type: 'notice',
  message: message.slice(0, maxNoticeLength)
})

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFinding = (value: unknown): value is Finding =>
  isRecord(value) &&
  (value.deprecated === undefined || typeof value.deprecated === 'boolean') &&
  typeof value.nodeId === 'string' &&
  typeof value.name === 'string' &&
  typeof value.message === 'string' &&
  ['verified', 'inferred', 'unsupported', 'review'].includes(String(value.status))

const isResult = (value: unknown): value is PluginResult =>
  isRecord(value) &&
  typeof value.code === 'string' &&
  typeof value.handoff === 'string' &&
  typeof value.selectionName === 'string' &&
  isPlatform(value.target) &&
  readTarget(value.target, value.lumenVersion, 'project') !== null &&
  typeof value.layout === 'string' &&
  Array.isArray(value.findings) &&
  value.findings.length <= 10_000 &&
  value.findings.every(isFinding)

export const isPluginMessage = (value: unknown): value is PluginMessage => {
  if (!isRecord(value)) return false

  if (value.type === 'selection') return value.name === null || typeof value.name === 'string'

  if (value.type === 'error') return typeof value.message === 'string'

  if (value.type === 'notice') return typeof value.message === 'string' && value.message.length <= maxNoticeLength

  if (value.type === 'preferences') return readExportTarget(value.target) !== null

  return value.type === 'result' && isResult(value.result)
}

export const resultMessage = (analysis: Analysis): PluginMessage => ({
  type: 'result',
  result: {
    target: analysis.target,
    code: analysis.code,
    handoff: analysis.handoff,
    layout: analysis.layout,
    findings: analysis.findings,
    lumenVersion: analysis.lumenVersion,
    selectionName: analysis.selection.name
  }
})
