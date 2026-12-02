import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, test as it } from 'vitest'

import { prepareHarmonyFonts } from './prepare-fonts.mjs'

const repositoryRoot = fileURLToPath(new URL('../../..', import.meta.url))
const temporaryDirectories = []

const createDirectory = async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-harmony-fonts-'))

  temporaryDirectories.push(directory)

  return directory
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

describe('HarmonyOS native font resources', () => {
  it('copies the canonical font and full license without changing their bytes', async () => {
    const outputDirectory = await createDirectory()

    await prepareHarmonyFonts({ outputDirectory })

    expect(await readFile(join(outputDirectory, 'Inter.ttf'))).toEqual(
      await readFile(join(repositoryRoot, 'fonts/inter/Inter.ttf'))
    )
    expect(await readFile(join(outputDirectory, 'Inter.OFL.txt'))).toEqual(
      await readFile(join(repositoryRoot, 'fonts/inter/OFL.txt'))
    )
  })

  it('rejects a font that differs from the reviewed catalog checksum', async () => {
    const fixtureRoot = await createDirectory()
    const outputDirectory = join(fixtureRoot, 'output')

    await mkdir(join(fixtureRoot, 'fonts/inter'), { recursive: true })
    await writeFile(
      join(fixtureRoot, 'fonts/lumen.fonts.json'),
      JSON.stringify({
        fonts: {
          inter: {
            family: 'Inter',
            variable: 'Inter.ttf',
            license: 'OFL-1.1',
            sha256: { 'Inter.ttf': createHash('sha256').update('reviewed font').digest('hex') }
          }
        }
      })
    )
    await writeFile(join(fixtureRoot, 'fonts/inter/Inter.ttf'), 'modified font')
    await writeFile(join(fixtureRoot, 'fonts/inter/OFL.txt'), 'license fixture')

    await expect(prepareHarmonyFonts({ repositoryRoot: fixtureRoot, outputDirectory })).rejects.toThrow(
      'Checksum mismatch for fonts/inter/Inter.ttf.'
    )
    await expect(readFile(join(outputDirectory, 'Inter.ttf'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('requires native registration updates when the canonical family changes', async () => {
    const fixtureRoot = await createDirectory()

    await mkdir(join(fixtureRoot, 'fonts'))
    await writeFile(
      join(fixtureRoot, 'fonts/lumen.fonts.json'),
      JSON.stringify({ fonts: { inter: { family: 'Changed Inter', variable: 'Inter.ttf', license: 'OFL-1.1' } } })
    )

    await expect(prepareHarmonyFonts({ repositoryRoot: fixtureRoot })).rejects.toThrow(
      'Update the HarmonyOS native font registration'
    )
  })
})
