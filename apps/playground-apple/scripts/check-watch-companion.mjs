import { spawnSync } from 'node:child_process'
import { lstat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// cspell:words plutil

const phoneIdentifier = 'com.santi020k.lumen.playground.apple'
const watchIdentifier = `${phoneIdentifier}.watch`

export const validateWatchCompanionMetadata = (phone, watch, version, build) => {
  if (phone.CFBundleIdentifier !== phoneIdentifier || watch.CFBundleIdentifier !== watchIdentifier)
    throw new Error('The iPhone archive must contain the expected Apple Watch companion bundle.')

  if (
    watch.WKCompanionAppBundleIdentifier !== phoneIdentifier ||
    watch.WKApplication !== true ||
    watch.WKWatchOnly === true ||
    watch.WKRunsIndependentlyOfCompanionApp !== true
  )
    throw new Error('The embedded Apple Watch app must be an independent companion of the iPhone app.')

  if (
    !version ||
    !build ||
    phone.CFBundleShortVersionString !== version ||
    watch.CFBundleShortVersionString !== version ||
    phone.CFBundleVersion !== build ||
    watch.CFBundleVersion !== build
  )
    throw new Error('The embedded Apple Watch version and build must match the iPhone release candidate.')
}

export const checkWatchCompanion = async (appPath, version, build) => {
  const phonePath = resolve(appPath)
  const watchPath = join(phonePath, 'Watch', 'LumenWatchPlayground.app')

  for (const path of [phonePath, watchPath]) {
    const entry = await lstat(path).catch(() => undefined)

    if (!entry?.isDirectory() || entry.isSymbolicLink())
      throw new Error(`The iPhone archive is missing its embedded Apple Watch companion: ${path}`)
  }

  const readInfo = path => {
    const result = spawnSync('plutil', ['-convert', 'json', '-o', '-', join(path, 'Info.plist')], {
      encoding: 'utf8'
    })

    if (result.status !== 0) throw new Error(`Could not read archived app metadata: ${path}`)

    const value = JSON.parse(result.stdout)

    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error(`Expected archived app metadata dictionary: ${path}`)

    return value
  }

  validateWatchCompanionMetadata(readInfo(phonePath), readInfo(watchPath), version, build)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [appPath, version, build] = process.argv.slice(2)

  if (!appPath || !version || !build) throw new Error('Supply the iPhone archive app, version, and build number.')

  await checkWatchCompanion(appPath, version, build)

  process.stdout.write('Independent Apple Watch companion archive metadata passed.\n')
}
