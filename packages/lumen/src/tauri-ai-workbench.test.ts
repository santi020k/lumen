import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, test as it } from 'vitest'

import {
  createTauriAiTransport,
  createTauriApprovalHandler,
  demoTauriAiRuntime,
  parseTauriAiStreamFrame,
  type TauriChannelLike,
  type TauriConversationEvent,
  type TauriIpcRuntime
} from '../templates/react/tauri-ai-workbench/src/lumen/tauri-ai-transport.js'

import { addLumenRegistryItem } from './installer.js'
import { createLumenShadcnRegistryItem } from './shadcn-registry.js'

class FakeChannel<T> implements TauriChannelLike<T> {
  onmessage: ((message: T) => void) | null = null
}

const isFakeChannel = (value: unknown): value is TauriChannelLike<unknown> =>
  typeof value === 'object' && value !== null && 'onmessage' in value

describe('tauri-ai-workbench recipe', () => {
  it('installs runnable React source, scoped CSS, Rust command reference, and Tauri capability', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-tauri-workbench-'))

    try {
      const preview = await addLumenRegistryItem('tauri-ai-workbench', { cwd, dryRun: true, target: 'react' })
      const result = await addLumenRegistryItem('tauri-ai-workbench', { cwd, target: 'react' })

      expect(result.files).toEqual(preview.files)
      expect(result.files).toEqual([
        'src/lumen/tauri-ai-capability.json',
        'src/lumen/tauri-ai-commands.rs',
        'src/lumen/tauri-ai-transport.ts',
        'src/lumen/tauri-ai-workbench.css',
        'src/lumen/tauri-ai-workbench.tsx'
      ])

      const tsx = await readFile(join(cwd, 'src/lumen/tauri-ai-workbench.tsx'), 'utf8')
      const css = await readFile(join(cwd, 'src/lumen/tauri-ai-workbench.css'), 'utf8')
      const rust = await readFile(join(cwd, 'src/lumen/tauri-ai-commands.rs'), 'utf8')
      const capability = await readFile(join(cwd, 'src/lumen/tauri-ai-capability.json'), 'utf8')

      expect(tsx).toContain('@santi020k/lumen-react')
      expect(tsx).toContain('export const TauriAIWorkbenchDemo')
      expect(tsx).toContain('data-lumen-preset="studio"')
      expect(css).toContain('.lumen-tauri-ai-workbench')
      expect(css).not.toMatch(/#[\da-f]{3,8}\b|\brgba?\(/iu)
      expect(rust).toContain('lumen_stream_prompt')
      expect(rust).toContain('lumen_cancel_stream')
      expect(rust).toContain('lumen_resolve_approval')
      expect(JSON.parse(capability)).toMatchObject({
        identifier: 'lumen-ai-workbench',
        permissions: ['core:default'],
        windows: ['main']
      })

      const bridge = await createLumenShadcnRegistryItem('tauri-ai-workbench')

      expect(bridge.files.find(file => file.target === 'src/lumen/tauri-ai-workbench.tsx')?.content).toBe(tsx)
      expect(bridge.dependencies).toContain('@santi020k/lumen-react')
      expect(bridge.dependencies).toContain('@tauri-apps/api')
    } finally {
      await rm(cwd, { force: true, recursive: true })
    }
  })

  it('streams reasoning, deltas, tools, sources, and approvals over a Tauri channel', async () => {
    const runtime = demoTauriAiRuntime(0)
    const transport = createTauriAiTransport({ runtime })
    const controller = new AbortController()
    const events: TauriConversationEvent[] = []

    for await (const event of transport({
      history: [],
      prompt: 'Check local index',
      signal: controller.signal
    })) {
      events.push(event)
    }

    expect(events.some(event => event.type === 'reasoning')).toBe(true)
    expect(events.some(event => event.type === 'delta' && event.text.includes('Check local index'))).toBe(true)
    expect(events.some(event => event.type === 'tool' && event.tool.status === 'success')).toBe(true)
    expect(events.some(event => event.type === 'source' && event.source.id === 'tauri-guide')).toBe(true)
    expect(events.some(event => event.type === 'approval' && event.approval.id === 'apply-patch')).toBe(true)
  })

  it('forwards AbortSignal cancellation to the Rust cancel command and stops emitting frames', async () => {
    const canceledIds: string[] = []
    let activeChannel: TauriChannelLike<unknown> | undefined

    const runtime: TauriIpcRuntime = {
      Channel: FakeChannel,
      invoke: async (command, args = {}) => {
        if (command === 'lumen_cancel_stream' && typeof args.requestId === 'string') {
          canceledIds.push(args.requestId)

          return
        }

        if (command === 'lumen_stream_prompt') {
          if (isFakeChannel(args.onEvent)) activeChannel = args.onEvent

          activeChannel?.onmessage?.({ data: { text: 'first' }, event: 'delta' })
          await new Promise<void>(resolve => {
            setTimeout(resolve, 40)
          })
          activeChannel?.onmessage?.({ data: { text: 'late-ignored' }, event: 'delta' })
          activeChannel?.onmessage?.({ event: 'done' })
        }
      }
    }

    const transport = createTauriAiTransport({
      createRequestId: () => 'req-cancel-1',
      runtime
    })
    const controller = new AbortController()
    const events: TauriConversationEvent[] = []

    for await (const event of transport({ history: [], prompt: 'Stop early', signal: controller.signal })) {
      events.push(event)
      controller.abort()
    }

    expect(events).toEqual([{ text: 'first', type: 'delta' }])
    expect(canceledIds).toEqual(['req-cancel-1'])
  })

  it('rejects malformed frames and falls back safely to uncertain on approval errors', async () => {
    expect(() => parseTauriAiStreamFrame(null)).toThrow(TypeError)
    expect(() => parseTauriAiStreamFrame({ data: { text: 42 }, event: 'delta' })).toThrow(TypeError)
    expect(() =>
      parseTauriAiStreamFrame({ data: { detail: 'x', id: 't1', label: 'Tool', status: 'bogus' }, event: 'tool' })
    ).toThrow(TypeError)

    const throwingApproval = createTauriApprovalHandler({
      invoke: () => Promise.reject(new Error('ipc disconnected'))
    })

    await expect(throwingApproval('act-1', 'approve')).resolves.toMatchObject({ status: 'uncertain' })

    const invalidPayloadApproval = createTauriApprovalHandler({
      invoke: () => Promise.resolve({ message: 'unknown', status: 'maybe' })
    })

    await expect(invalidPayloadApproval('act-2', 'reject')).resolves.toMatchObject({ status: 'uncertain' })

    const okApproval = createTauriApprovalHandler({ invoke: demoTauriAiRuntime(0).invoke })

    await expect(okApproval('act-3', 'approve')).resolves.toMatchObject({ status: 'approved' })
  })
})
