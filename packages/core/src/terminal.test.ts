import { describe, expect, test } from 'vitest'

import {
  getLumenTerminalCopyValue,
  getLumenTerminalLineClassName,
  type LumenTerminalLine,
  parseLumenTerminalLines
} from './terminal.js'

const lines: readonly LumenTerminalLine[] = [
  { text: 'pnpm add @santi020k/lumen' },
  { kind: 'output', text: 'Done in 1.2s', tone: 'success' },
  { kind: 'comment', text: '# start the dev server' },
  { kind: 'command', text: 'pnpm dev' }
]

describe('terminal contracts', () => {
  test('copies only command lines, without prompts, joined by newlines', () => {
    expect(getLumenTerminalCopyValue(lines)).toBe('pnpm add @santi020k/lumen\npnpm dev')
    expect(getLumenTerminalCopyValue([])).toBe('')
    expect(getLumenTerminalCopyValue([{ kind: 'output', text: 'only output' }])).toBe('')
  })

  test('maps kinds and tones to shared classes', () => {
    expect(getLumenTerminalLineClassName({ text: 'ls' })).toBe('ui-terminal__line ui-terminal__line--command')
    expect(getLumenTerminalLineClassName({ kind: 'output', text: 'ok', tone: 'success' }))
      .toBe('ui-terminal__line ui-terminal__line--output ui-terminal__line--success')

    for (const tone of ['muted', 'warning', 'danger', 'brand'] as const) {
      expect(getLumenTerminalLineClassName({ kind: 'output', text: 'x', tone })).toContain(`ui-terminal__line--${tone}`)
    }

    expect(getLumenTerminalLineClassName({ kind: 'comment', text: '#', tone: 'default' }))
      .toBe('ui-terminal__line ui-terminal__line--comment')
  })

  test('parses untrusted JSON line data defensively', () => {
    expect(parseLumenTerminalLines('[{"text":"ls","kind":"output","tone":"brand"},"pwd",{"text":1},null,{"text":"x","kind":"bogus","tone":"loud"}]'))
      .toEqual([
        { kind: 'output', text: 'ls', tone: 'brand' },
        { text: 'pwd' },
        { text: 'x' }
      ])
    expect(parseLumenTerminalLines('not json')).toEqual([])
    expect(parseLumenTerminalLines('{"text":"ls"}')).toEqual([])
    expect(parseLumenTerminalLines(undefined)).toEqual([])
  })

  test('handles long input linearly', () => {
    const text = 'a'.repeat(200_000)

    expect(getLumenTerminalCopyValue([{ text }])).toHaveLength(200_000)
    expect(parseLumenTerminalLines(JSON.stringify(Array.from({ length: 5000 }, () => 'x')))).toHaveLength(5000)
  })
})
