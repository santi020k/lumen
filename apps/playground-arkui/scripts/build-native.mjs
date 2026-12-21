import { spawn } from 'node:child_process'
import { constants } from 'node:fs'
import { access, copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { delimiter, dirname, join, relative, resolve as resolvePath } from 'node:path'
import { fileURLToPath } from 'node:url'

import { prepareArkUIProject, sha256 } from './prepare-native.mjs'

// cspell:words DEVECO hvigorw ohpm

/** Require the same SDK target as the checked-in native consumer; never silently downgrade it. */
export const resolveArkUIToolchain = async (environment = process.env) => {
  const studio = environment.LUMEN_DEVECO_CONTENTS
  const sdk = environment.DEVECO_SDK_HOME || (studio ? join(studio, 'sdk') : '')
  const javaHome = environment.JAVA_HOME || (studio ? join(studio, 'jbr/Contents/Home') : '')
  const hvigor = environment.LUMEN_HVIGORW || (studio ? join(studio, 'tools/hvigor/bin/hvigorw') : '')
  const ohpm = environment.LUMEN_OHPM || (studio ? join(studio, 'tools/ohpm/bin/ohpm') : '')

  if (!sdk || !javaHome || !hvigor || !ohpm) {
    throw new Error(
      'Set LUMEN_DEVECO_CONTENTS to the DevEco Studio Contents directory, or set ' +
        'DEVECO_SDK_HOME, JAVA_HOME, LUMEN_HVIGORW and LUMEN_OHPM for Command Line Tools. ' +
        'This consumer requires HarmonyOS SDK 6.1.1 (API 24).'
    )
  }

  let sdkPackage

  try {
    sdkPackage = JSON.parse(await readFile(join(sdk, 'default/sdk-pkg.json'), 'utf8'))
  } catch (cause) {
    throw new Error('Cannot read DEVECO_SDK_HOME/default/sdk-pkg.json; install the HarmonyOS API 24 SDK.', { cause })
  }

  if (
    String(sdkPackage?.data?.apiVersion) !== '24' ||
    sdkPackage?.data?.platformVersion !== '6.1.1' ||
    typeof sdkPackage?.data?.version !== 'string'
  ) {
    throw new Error('The native ArkUI consumer requires HarmonyOS 6.1.1 / API 24; the configured SDK differs.')
  }

  for (const [name, path] of [
    ['Hvigor', hvigor],
    ['ohpm', ohpm],
    ['Java', join(javaHome, 'bin/java')]
  ]) {
    try {
      await access(path, constants.X_OK)
    } catch (cause) {
      throw new Error(`${name} is unavailable; check the DevEco toolchain environment paths.`, { cause })
    }
  }

  return {
    hvigor,
    ohpm,
    sdkVersion: sdkPackage.data.version,
    environment: {
      ...environment,
      DEVECO_SDK_HOME: sdk,
      JAVA_HOME: javaHome,
      PATH: [dirname(hvigor), dirname(ohpm), join(javaHome, 'bin'), environment.PATH || ''].join(delimiter)
    }
  }
}

const run = async (command, args, cwd, env, logPath) => {
  const output = []

  try {
    await new Promise((resolve, reject) => {
      const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })

      child.stdout.on('data', chunk => {
        output.push(chunk)
        process.stdout.write(chunk)
      })
      child.stderr.on('data', chunk => {
        output.push(chunk)
        process.stderr.write(chunk)
      })
      child.once('error', reject)
      child.once('close', (code, signal) => {
        if (code === 0) resolve()
        else reject(new Error(`Native command failed (${signal || code}): ${args.join(' ')}`))
      })
    })
  } finally {
    await writeFile(logPath, Buffer.concat(output))
  }
}

const findArtifact = async (directory, suffix) => {
  const files = await readdir(directory, { withFileTypes: true, recursive: true })
  const matches = files
    .filter(entry => entry.isFile() && entry.name.endsWith(suffix))
    .map(entry => join(entry.parentPath, entry.name))

  if (matches.length !== 1) {
    throw new Error(`Expected one ${suffix} artifact in the fresh build, found ${matches.length}.`)
  }

  return matches[0]
}

export const buildArkUIConsumer = async () => {
  // Fail before copying source or fetching packages when the required SDK is unavailable.
  const toolchain = await resolveArkUIToolchain()
  const prepared = await prepareArkUIProject()
  const { directory, libraryProject, consumerProject, evidence, evidencePath } = prepared
  const saveEvidence = () => writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`)
  const stage = async (name, command, args, cwd) => {
    const logPath = `${evidence.stages.length + 1}-${name}.log`
    const record = {
      name,
      command: [name === 'install' ? 'ohpm' : 'hvigorw', ...args],
      project: relative(directory, cwd),
      log: logPath,
      status: 'running'
    }

    evidence.stages.push(record)
    await saveEvidence()

    try {
      await run(command, args, cwd, toolchain.environment, join(directory, logPath))
      record.status = 'passed'
    } catch (error) {
      record.status = 'failed'
      throw error
    } finally {
      await saveEvidence()
    }
  }
  const preserveArtifact = async (source, name) => {
    const destination = join(directory, 'artifacts', name)

    await mkdir(join(directory, 'artifacts'), { recursive: true })
    await copyFile(source, destination)

    const content = await readFile(destination)

    evidence.artifacts.push({ path: relative(directory, destination), bytes: content.length, sha256: sha256(content) })
    await saveEvidence()

    return destination
  }
  const parameters = ['--mode', 'module', '-p', 'product=default', '-p', 'buildMode=release', '--no-daemon']

  evidence.sdkVersion = toolchain.sdkVersion
  evidence.status = 'building'
  await saveEvidence()
  process.stdout.write(`Building ArkUI snapshot: ${directory}\nEvidence: ${evidencePath}\n`)

  try {
    await stage('install', toolchain.ohpm, ['install', '--all'], libraryProject)
    await stage(
      'assemble-har',
      toolchain.hvigor,
      ['assembleHar', ...parameters, '-p', 'module=lumen_arkui@default'],
      libraryProject
    )

    const har = await preserveArtifact(
      await findArtifact(join(libraryProject, 'lumen_arkui/build'), '.har'),
      'lumen_arkui.har'
    )

    await mkdir(join(consumerProject, 'libs'), { recursive: true })
    await copyFile(har, join(consumerProject, 'libs/lumen_arkui.har'))
    await stage('install', toolchain.ohpm, ['install', '--all'], consumerProject)
    await stage(
      'assemble-hap',
      toolchain.hvigor,
      ['assembleHap', ...parameters, '-p', 'module=entry@default'],
      consumerProject
    )
    await preserveArtifact(
      await findArtifact(join(consumerProject, 'entry/build'), '-unsigned.hap'),
      'entry-default-unsigned.hap'
    )
    evidence.status = 'compiled-unsigned'
  } catch (error) {
    evidence.status = 'failed'
    throw error
  } finally {
    await saveEvidence()
  }

  process.stdout.write(
    `ArkUI HAR and unsigned consumer compiled. Device verification remains pending.\nEvidence: ${evidencePath}\n`
  )

  return prepared
}

if (process.argv[1] && resolvePath(process.argv[1]) === fileURLToPath(import.meta.url)) await buildArkUIConsumer()
