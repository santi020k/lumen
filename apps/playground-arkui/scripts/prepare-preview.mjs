import { execFile } from 'node:child_process'
import { readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { prepareArkUIProject, sha256 } from './prepare-native.mjs'
import { encodePreviewColors } from './preview-colors.mjs'

// cspell:words fonttools fvar

const execute = promisify(execFile)
const moduleFontPath = 'src/main/resources/rawfile/lumen-fonts'
const fontScript = fileURLToPath(new URL('./instantiate-static-fonts.py', import.meta.url))

/** Use a Python that already has fontTools, or uv's cache; never install anything. */
export const resolveFontToolsCommand = (environment = process.env) =>
  environment.LUMEN_FONTTOOLS_PYTHON
    ? { command: environment.LUMEN_FONTTOOLS_PYTHON, args: ['-I', fontScript] }
    : {
        command: 'uv',
        args: ['run', '--offline', '--with', 'fonttools', 'python', '-I', fontScript]
      }

const instantiateWithFontTools = async (pairs, environment = process.env) => {
  const { command, args } = resolveFontToolsCommand(environment)

  try {
    await execute(command, [...args, ...pairs.flat()], { env: environment })
  } catch (cause) {
    throw new Error(
      'Cannot generate preview fonts. Cache fontTools in uv or set LUMEN_FONTTOOLS_PYTHON to a Python with fontTools.',
      { cause }
    )
  }
}

/** Read the sfnt table directory; a bounded linear scan, safe for any input. */
export const isVariableFont = font => {
  const count = font.length >= 12 ? font.readUInt16BE(4) : 0

  for (let index = 0; index < count && 28 + index * 16 <= font.length; index++) {
    if (font.toString('latin1', 12 + index * 16, 16 + index * 16) === 'fvar') return true
  }

  return false
}

const writeJson = (path, value) => writeFile(path, `${JSON.stringify(value, null, 2)}\n`)

/**
 * Prepare one self-contained DevEco consumer project for Previewer. The library module sits inside the
 * consumer as a local dependency, so DevEco Studio or ohpm syncs it without a separately built HAR.
 * Variable fonts are replaced by their default instances because Previewer on macOS renders registered
 * variable fonts as garbled glyphs. `source/` keeps the original bytes.
 */
export const preparePreviewProject = async ({
  repositoryRoot,
  platform = process.platform,
  instantiate = instantiateWithFontTools
} = {}) => {
  const prepared = await prepareArkUIProject({ repositoryRoot, preview: true })

  try {
    return await configurePreview(prepared, platform, instantiate)
  } catch (error) {
    // A partially converted project would still open in DevEco Studio.
    await rm(prepared.directory, { recursive: true })
    throw error
  }
}

const configurePreview = async (prepared, platform, instantiate) => {
  const { directory, libraryProject, consumerProject, evidence, evidencePath } = prepared
  const module = join(consumerProject, 'lumen_arkui')
  const consumerProfilePath = join(consumerProject, 'build-profile.json5')
  const entryPackagePath = join(consumerProject, 'entry/oh-package.json5')
  const consumerProfile = JSON.parse(await readFile(consumerProfilePath, 'utf8'))
  const libraryProfile = JSON.parse(await readFile(join(libraryProject, 'build-profile.json5'), 'utf8'))
  const entryPackage = JSON.parse(await readFile(entryPackagePath, 'utf8'))

  await rename(join(libraryProject, 'lumen_arkui'), module)
  await rm(libraryProject, { recursive: true })
  consumerProfile.modules.push(...libraryProfile.modules)
  entryPackage.dependencies['@santi020k/lumen-arkui'] = 'file:../lumen_arkui'
  await writeJson(consumerProfilePath, consumerProfile)
  await writeJson(entryPackagePath, entryPackage)

  if (platform === 'darwin') {
    for (const palette of ['tokens/Tokens.generated.ts', 'theme/NamedThemes.generated.ts']) {
      const path = join(module, 'src/main/ets', palette)

      await writeFile(path, encodePreviewColors(await readFile(path, 'utf8')))
    }
    evidence.previewColorSpace = 'display-p3'
  }

  const sourceFonts = join(directory, 'source/packages/arkui', moduleFontPath)
  const variableFonts = []

  for (const file of (await readdir(sourceFonts)).filter(name => name.endsWith('.ttf')).sort()) {
    const content = await readFile(join(sourceFonts, file))

    if (isVariableFont(content)) variableFonts.push({ file, variableSha256: sha256(content) })
  }

  if (variableFonts.length > 0) {
    await instantiate(variableFonts.map(({ file }) => [join(sourceFonts, file), join(module, moduleFontPath, file)]))
  }

  for (const font of variableFonts) {
    const instance = await readFile(join(module, moduleFontPath, font.file))

    const staticSha256 = sha256(instance)

    if (instance.length === 0 || staticSha256 === font.variableSha256 || isVariableFont(instance)) {
      throw new Error(`fontTools did not create a static preview font for ${font.file}.`)
    }

    font.staticSha256 = staticSha256
  }

  evidence.previewFonts = variableFonts
  await writeJson(evidencePath, evidence)

  return { directory, consumerProject, evidencePath, evidence }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await preparePreviewProject()

  process.stdout.write(
    `DevEco Previewer consumer project: ${result.consumerProject}\nEvidence: ${result.evidencePath}\n`
  )
}
