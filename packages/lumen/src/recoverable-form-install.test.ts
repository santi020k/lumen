import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { addLumenRegistryItem } from './installer.js'
import { getLumenRegistryItem } from './registry.js'

const files = [
  'src/lumen/recoverable-form.css',
  'src/lumen/recoverable-form-model.ts',
  'src/lumen/recoverable-form.tsx'
] as const

test('installs the recoverable form React source, model and scoped stylesheet', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-recoverable-form-'))

  try {
    const result = await addLumenRegistryItem('recoverable-form', { cwd: directory, target: 'react' })

    expect(result.files).toEqual(expect.arrayContaining([...files]))

    const source = await readFile(join(directory, 'src/lumen/recoverable-form.tsx'), 'utf8')
    const stylesheet = await readFile(join(directory, 'src/lumen/recoverable-form.css'), 'utf8')

    expect(source).toContain('@santi020k/lumen-react')
    expect(source).toMatch(/export const RecoverableForm\b/u)
    expect(source).toMatch(/export interface RecoverableFormProps\b/u)
    // Drafts are opt-in and the default allowlist leaves out personal data.
    expect(source).toContain('defaultAutosave = false')
    expect(source).toMatch(/defaultDraftFields = \['projectName', 'summary', 'timeline'\]/u)
    expect(source).toContain('useLumenBeforeUnload')
    expect(source).toContain('useLumenFormSteps')
    expect(source).toContain('useLumenAsyncCheck')

    expect(stylesheet).toContain('.lumen-recoverable-form')
    expect(stylesheet).toContain('.lumen-recoverable-form__step[hidden]')
    expect(stylesheet).not.toMatch(/#[\da-f]{3,8}\b|\brgba?\(/iu)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})

test('declares a React-only setup for the recoverable form', () => {
  const entry = getLumenRegistryItem('recoverable-form')
  const setup = entry && 'setup' in entry ? entry.setup : undefined

  expect(entry?.type).toBe('recipe')
  expect(Object.keys(setup ?? {})).toEqual(['react'])
})
