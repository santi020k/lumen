import { expect, test } from 'vitest'

import { printableReport, terminalLine } from './terminal-output.js'

test('keeps untrusted values on one line without terminal control sequences', () => {
  expect(terminalLine('a\u001b[31mb\u001b[0m\nc\r\u2028d')).toBe('ab c  d')
  expect(terminalLine(`${'a'.repeat(100_000)}\nnext`).endsWith(' next')).toBe(true)
})

test('limits text and JSON, retaining blocking results and leaving the report untouched', () => {
  const findings = Array.from({ length: 500 }, () => ({ severity: 'advisory', text: 'x'.repeat(1000) }))
  findings.push({ severity: 'error', text: 'fix this first' })
  const format = (report: { findings: typeof findings }) => report.findings.map(item => item.text).join('\n')
  const text = printableReport({ findings }, false, format)
  expect(text.startsWith('fix this first')).toBe(true)
  expect(text).toContain('findings omitted')
  const json = printableReport({ findings }, true, format)
  expect(json.length).toBeLessThanOrEqual(32_000)
  const parsed: unknown = JSON.parse(json)
  if (!parsed || typeof parsed !== 'object' || !('findings' in parsed) || !Array.isArray(parsed.findings))
    throw new Error('Expected the report to include a findings array.')
  expect(parsed).toHaveProperty('omittedFindings', findings.length - parsed.findings.length)
  expect(parsed.findings[0]).toMatchObject({ severity: 'error', text: 'fix this first' })
  expect(findings).toHaveLength(501)
})

test('keeps the output bounded when the metadata alone exceeds the budget', () => {
  const report = { findings: [{ severity: 'error' }], healthy: false, repository: 'a'.repeat(100_000) }
  const format = () => report.repository
  expect(printableReport(report, false, format).length).toBeLessThanOrEqual(32_000)
  const json = printableReport(report, true, format)
  expect(json.length).toBeLessThanOrEqual(32_000)
  expect(JSON.parse(json)).toMatchObject({ findings: [], healthy: false, omittedFindings: 1, omittedMetadata: true })
})
