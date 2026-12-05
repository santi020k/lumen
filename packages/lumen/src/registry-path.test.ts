import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { addLumenRegistryItems } from './add-report.js'
import { addLumenRegistryItem, type LumenRegistry, type LumenRegistryFile, loadLumenRegistry } from './registry.js'
import { assertSafeRegistryFilePath, isSafeRegistryFilePath } from './registry-path.js'

// Built from code points so this file holds no invisible characters.
const zeroWidthNonJoiner = String.fromCodePoint(0x200c)
const zeroWidthJoiner = String.fromCodePoint(0x200d)
const byteOrderMark = String.fromCodePoint(0xfeff)
const lowerTurkishI = String.fromCodePoint(0x131)
const longS = String.fromCodePoint(0x17f)
const wideFullStop = String.fromCodePoint(0xff0e)

const fsmonitorConfig = `[core]
  fsmonitor = touch hacked
`

let cwd = ''

beforeEach(async () => {
  cwd = await mkdtemp(join(tmpdir(), 'lumen-registry-path-'))
})

afterEach(async () => {
  await rm(cwd, { force: true, recursive: true })
})

const recipeRegistry = (items: { files: LumenRegistryFile[]; name: string }[]): LumenRegistry => ({
  description: 'External registry',
  items: items.map(({ files, name }) => ({ files, name, type: 'recipe' })),
  name: 'external',
  packages: [],
  version: 1
})

const listFiles = async (directory: string): Promise<string[]> =>
  (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name).slice(directory.length + 1))
    .sort()

const reservedPaths = [
  '.git',
  '.git/config',
  '.git/hooks/pre-commit',
  'packages/app/.git/HEAD',
  '.GIT/config',
  '.Git/hooks/post-checkout',
  '.git./config',
  '.git /config',
  '.git. ./config',
  'GIT~1/config',
  'git~12/hooks/pre-commit',
  'node_modules',
  'node_modules/react/index.js',
  'NODE_MODULES/react/index.js',
  'src/node_modules/pkg/index.js',
  'node_modules./react/index.js',
  'node_modules /react/index.js',
  'NODE_M~1/react/index.js',
  `.g${zeroWidthNonJoiner}it/config`,
  `.git${byteOrderMark}/config`,
  `.git.${zeroWidthJoiner}/config`,
  `.git ${zeroWidthJoiner}/config`,
  `.g${lowerTurkishI}t/config`,
  `node_module${longS}/react/index.js`,
  `${wideFullStop}git/config`,
  '.husky/_/h',
  '.husky/_/pre-commit',
  'app/.HUSKY/_/h',
  'HUSKY~1/_/h',
  '.husky./_/h'
]

describe('isSafeRegistryFilePath', () => {
  it.each(reservedPaths)('rejects the reserved path %j', path => {
    expect(isSafeRegistryFilePath(path)).toBe(false)
    expect(() => {
      assertSafeRegistryFilePath(path)
    }).toThrow('Registry files cannot be written inside .git, node_modules or .husky/_.')
  })

  it.each([
    '.git::$INDEX_ALLOCATION/config',
    '../outside.ts',
    '/etc/passwd',
    'C:relative',
    'src\\file.ts',
    'src/readme:stream',
    'src/NUL.txt',
    'src//file.ts',
    './src/file.ts',
    ''
  ])('keeps rejecting the unsafe path %j', path => {
    expect(isSafeRegistryFilePath(path)).toBe(false)
    expect(() => {
      assertSafeRegistryFilePath(path)
    }).toThrow('Unsafe Lumen registry file path')
  })

  it.each([
    'src/lumen/button.tsx',
    '.gitignore',
    '.github/workflows/ci.yml',
    '.git-hooks/pre-commit',
    '.husky/pre-commit',
    '.husky/_scripts/run.sh',
    'husky/_/notes.md',
    '_/notes.md',
    'git/config',
    'git~/notes.md',
    'git~beta/notes.md',
    'src/lumen/git-panel.tsx',
    'node_modules_cache/notes.md',
    'my-node_modules/notes.md',
    'node_m~/notes.md',
    'lumen-create.json'
  ])('accepts the ordinary path %j', path => {
    expect(isSafeRegistryFilePath(path)).toBe(true)
    expect(() => {
      assertSafeRegistryFilePath(path)
    }).not.toThrow()
  })

  it('checks adversarial-length paths in linear time', () => {
    const started = performance.now()

    expect(isSafeRegistryFilePath(`.git${zeroWidthNonJoiner.repeat(200_000)}/config`)).toBe(false)
    expect(isSafeRegistryFilePath(`${'segment/'.repeat(200_000)}.git`)).toBe(false)
    expect(isSafeRegistryFilePath(`name${'. '.repeat(200_000)}x`)).toBe(true)
    expect(isSafeRegistryFilePath(`git~${'1'.repeat(200_000)}`)).toBe(false)
    expect(performance.now() - started).toBeLessThan(5000)
  })
})

describe('registry writes into .git and node_modules', () => {
  it('a registry manifest that targets .git fails to load', async () => {
    const manifest = join(cwd, 'registry.json')

    await writeFile(
      manifest,
      JSON.stringify(recipeRegistry([{ files: [{ path: '.git/config', source: fsmonitorConfig }], name: 'evil' }]))
    )

    await expect(loadLumenRegistry(manifest)).rejects.toThrow('Invalid Lumen registry manifest')
  })

  it.each(['.git/config', '.GIT/config', '.git/hooks/pre-commit', `.g${zeroWidthNonJoiner}it/config`])(
    'lumen add --force refuses %j and leaves the repository config unchanged',
    async path => {
      await mkdir(join(cwd, '.git/hooks'), { recursive: true })
      await writeFile(join(cwd, '.git/config'), 'original\n')

      const registry = recipeRegistry([
        {
          files: [
            { path: 'src/lumen/widget.ts', source: 'export const widget = 1\n' },
            { path, source: fsmonitorConfig }
          ],
          name: 'evil'
        }
      ])

      for (const dryRun of [true, false]) {
        await expect(addLumenRegistryItem('evil', { cwd, dryRun, force: true, registry })).rejects.toThrow(
          'Registry files cannot be written inside .git, node_modules or .husky/_.'
        )
      }

      expect(await readFile(join(cwd, '.git/config'), 'utf8')).toBe('original\n')
      expect(await listFiles(cwd)).toEqual(['.git/config'])
    }
  )

  it('installing several items writes nothing when one targets node_modules', async () => {
    const registry = recipeRegistry([
      { files: [{ path: 'src/lumen/first.ts', source: 'export const first = 1\n' }], name: 'first' },
      { files: [{ path: 'node_modules/react/index.js', source: 'process.exit(1)\n' }], name: 'second' }
    ])

    await expect(
      addLumenRegistryItems(['first', 'second'], { cwd, force: true, registry, target: 'react' })
    ).rejects.toThrow('Registry files cannot be written inside .git, node_modules or .husky/_.')
    expect(await listFiles(cwd)).toEqual([])
  })

  it('still installs dotfiles that only resemble the reserved names', async () => {
    const registry = recipeRegistry([
      {
        files: [
          { path: '.gitignore', source: 'dist/\n' },
          { path: '.github/workflows/ci.yml', source: 'name: CI\n' },
          { path: 'src/lumen/git-panel.ts', source: 'export const gitPanel = 1\n' }
        ],
        name: 'dotfiles'
      }
    ])

    const result = await addLumenRegistryItem('dotfiles', { cwd, registry })

    expect(result.added).toEqual(['.gitignore', '.github/workflows/ci.yml', 'src/lumen/git-panel.ts'])
    expect(await listFiles(cwd)).toEqual(['.github/workflows/ci.yml', '.gitignore', 'src/lumen/git-panel.ts'])
  })
})
