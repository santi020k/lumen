import { stripVTControlCharacters } from 'node:util'

// Preserve formatting owned by the CLI. A filename, registry note or diagnostic is one line.
export const terminalLine = (value: string): string =>
  stripVTControlCharacters(value).replaceAll(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ')

interface Finding {
  severity: string
  classification?: string
}

const blocking = (item: Finding) => item.severity === 'error' || item.classification === 'compatibility-failure'

// Cap presentation only. The complete report still determines the exit status and rollout policy.
export const printableReport = <Report extends { findings: Finding[] }>(
  report: Report,
  json: boolean,
  format: (report: Report) => string
): string => {
  const render = (value: Report) => (json ? JSON.stringify(value, undefined, 2) : format(value))
  const budget = 32_000
  const count = report.findings.length
  if (count <= 100) {
    const text = render(report)
    if (text.length <= budget) return text
  }

  const findings: Report['findings'][number][] = []
  let remaining = budget - render({ ...report, findings: [] }).length - 256
  for (const errors of [true, false]) {
    for (const finding of report.findings) {
      if (findings.length === 100) break
      if (blocking(finding) !== errors) continue
      const size = JSON.stringify(finding, undefined, 2).length + 128
      if (size > remaining) continue
      findings.push(finding)
      remaining -= size
    }
  }
  const omittedFindings = count - findings.length
  if (!json && findings.length === 0 && omittedFindings > 0) {
    return `Partial report. ${omittedFindings} findings exceed the output limit. Inspect a smaller project or use the full programmatic report.`
  }
  const result = render({ ...report, findings, omittedFindings })
  const suffix =
    !json && omittedFindings
      ? `\nPartial report. ${omittedFindings} findings omitted. Run on a smaller project for details.`
      : ''
  if (result.length + suffix.length <= budget) return result + suffix

  // Even an empty findings list can exceed the budget if the report metadata is too large.
  const message = 'Partial report. Output exceeds the limit. Use the full programmatic report.'
  if (!json) return message
  const healthy = 'healthy' in report && typeof report.healthy === 'boolean' ? report.healthy : undefined
  return JSON.stringify({ findings: [], healthy, message, omittedFindings: count, omittedMetadata: true })
}
