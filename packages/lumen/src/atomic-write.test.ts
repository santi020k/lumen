import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import { replaceFileAtomically } from './atomic-write.js'

let root = ''

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'lumen-atomic-write-'))
})

afterEach(async () => {
  await rm(root, { force: true, recursive: true })
})

describe('replaceFileAtomically', () => {
  it('replaces the file and leaves no temporary file', async () => {
    await writeFile(join(root, 'a.css'), 'old')

    await replaceFileAtomically(join(root, 'a.css'), 'new', { label: 'lumen-test' })

    expect(await readFile(join(root, 'a.css'), 'utf8')).toBe('new')
    expect(await readdir(root)).toEqual(['a.css'])
  })

  it('tries another name when a temporary file already exists and never touches it', async () => {
    await writeFile(join(root, 'a.css'), 'old')
    await writeFile(join(root, '.a.css.lumen-test-taken.tmp'), 'someone else')

    const names = ['taken', 'free']

    await replaceFileAtomically(join(root, 'a.css'), 'new', { label: 'lumen-test', suffix: () => names.shift() ?? 'x' })

    expect(await readFile(join(root, 'a.css'), 'utf8')).toBe('new')
    expect(await readFile(join(root, '.a.css.lumen-test-taken.tmp'), 'utf8')).toBe('someone else')
  })

  it('gives up on repeated collisions without removing the existing temporary file', async () => {
    await writeFile(join(root, 'a.css'), 'old')
    await writeFile(join(root, '.a.css.lumen-test-taken.tmp'), 'someone else')

    await expect(
      replaceFileAtomically(join(root, 'a.css'), 'new', { label: 'lumen-test', suffix: () => 'taken' })
    ).rejects.toMatchObject({ code: 'EEXIST' })
    expect(await readFile(join(root, 'a.css'), 'utf8')).toBe('old')
    expect(await readFile(join(root, '.a.css.lumen-test-taken.tmp'), 'utf8')).toBe('someone else')
  })

  it('removes its own temporary file when the rename fails', async () => {
    await mkdir(join(root, 'dir.css'))
    await writeFile(join(root, 'dir.css', 'child'), '')

    await expect(replaceFileAtomically(join(root, 'dir.css'), 'new', { label: 'lumen-test' })).rejects.toThrow()
    expect(await readdir(root)).toEqual(['dir.css'])
  })
})
