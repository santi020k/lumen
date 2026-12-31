import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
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

const withProject = async (dependencies: Record<string, string>, run: (directory: string) => Promise<void>) => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-recoverable-form-'))

  try {
    await writeFile(join(directory, 'package.json'), JSON.stringify({ dependencies }))

    await run(directory)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
}

test('drops .js from bundled sibling imports for Next consumers only', async () => {
  await withProject({ next: '16.0.0', react: '19.0.0' }, async directory => {
    await addLumenRegistryItem('recoverable-form', { cwd: directory, target: 'react' })

    const source = await readFile(join(directory, 'src/lumen/recoverable-form.tsx'), 'utf8')

    expect(source).toContain("from './recoverable-form-model'")
    expect(source).not.toContain("'./recoverable-form-model.js'")
    expect(source).toContain('@santi020k/lumen-react')
  })

  await withProject({ react: '19.0.0', vite: '7.0.0' }, async directory => {
    await addLumenRegistryItem('recoverable-form', { cwd: directory, target: 'react' })

    const source = await readFile(join(directory, 'src/lumen/recoverable-form.tsx'), 'utf8')

    expect(source).toContain("from './recoverable-form-model.js'")
  })
})

test('leaves custom registry files unchanged for Next consumers', async () => {
  const source = [
    "import { model } from './model.js'",
    "import { other } from './missing.js'",
    "export const path = './model.js'",
    ''
  ].join('\n')

  await withProject({ next: '16.0.0' }, async directory => {
    await addLumenRegistryItem('custom-form', {
      cwd: directory,
      registry: {
        description: 'Test registry',
        items: [
          {
            files: [
              { path: 'src/lumen/form.tsx', source },
              { path: 'src/lumen/model.ts', source: 'export const model = 1\n' }
            ],
            name: 'custom-form',
            type: 'recipe'
          }
        ],
        name: 'test',
        packages: [],
        version: 1
      },
      target: 'react'
    })

    expect(await readFile(join(directory, 'src/lumen/form.tsx'), 'utf8')).toBe(source)
  })
})

test('declares a React-only setup for the recoverable form', () => {
  const entry = getLumenRegistryItem('recoverable-form')
  const setup = entry && 'setup' in entry ? entry.setup : undefined

  expect(entry?.type).toBe('recipe')
  expect(Object.keys(setup ?? {})).toEqual(['react'])
})
