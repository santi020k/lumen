import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// cspell:words rawfile

const defaultRepositoryRoot = fileURLToPath(new URL('../../..', import.meta.url))

/** Copy the canonical Inter font and its license into the native host's generated raw resources. */
export const prepareHarmonyFonts = async ({
  repositoryRoot = defaultRepositoryRoot,
  outputDirectory = join(repositoryRoot, 'apps/playground-harmony/harmony/entry/src/main/resources/rawfile/fonts')
} = {}) => {
  const catalog = JSON.parse(await readFile(join(repositoryRoot, 'fonts/lumen.fonts.json'), 'utf8'))
  const inter = catalog.fonts.inter

  if (inter.family !== 'Inter' || inter.variable !== 'Inter.ttf' || inter.license !== 'OFL-1.1') {
    throw new Error('Update the HarmonyOS native font registration for the changed Inter catalog entry.')
  }

  const [font, license] = await Promise.all([
    readFile(join(repositoryRoot, 'fonts/inter/Inter.ttf')),
    readFile(join(repositoryRoot, 'fonts/inter/OFL.txt'))
  ])

  if (createHash('sha256').update(font).digest('hex') !== inter.sha256['Inter.ttf']) {
    throw new Error('Checksum mismatch for fonts/inter/Inter.ttf.')
  }

  await mkdir(outputDirectory, { recursive: true })
  await Promise.all([
    writeFile(join(outputDirectory, 'Inter.ttf'), font),
    writeFile(join(outputDirectory, 'Inter.OFL.txt'), license)
  ])
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await prepareHarmonyFonts()
