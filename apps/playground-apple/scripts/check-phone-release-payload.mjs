import { spawnSync } from 'node:child_process'
import { lstat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// cspell:words plutil

const phoneIdentifier = 'com.santi020k.lumen.playground.apple'

export const validatePhoneReleaseMetadata = (phone, version, build) => {
  if (phone.CFBundleIdentifier !== phoneIdentifier)
    throw new Error('The iPhone archive must contain the expected playground application.')

  if (!version || !build || phone.CFBundleShortVersionString !== version || phone.CFBundleVersion !== build)
    throw new Error('The iPhone archive version and build must match the release candidate.')
}

export const checkPhoneReleasePayload = async (appPath, version, build) => {
  const phonePath = resolve(appPath)
  const entry = await lstat(phonePath)

  if (!entry.isDirectory() || entry.isSymbolicLink())
    throw new Error(`Expected an archived iPhone application directory: ${phonePath}`)

  const watchPath = join(phonePath, 'Watch')
  const watchEntry = await lstat(watchPath).catch(error => {
    if (error.code === 'ENOENT') return

    throw error
  })

  if (watchEntry)
    throw new Error(
      'Apple Watch playgrounds are for local testing only; the iPhone archive must not contain Watch payloads.'
    )

  const result = spawnSync('plutil', ['-convert', 'json', '-o', '-', join(phonePath, 'Info.plist')], {
    encoding: 'utf8'
  })

  if (result.status !== 0) throw new Error(`Could not read archived app metadata: ${phonePath}`)

  const phone = JSON.parse(result.stdout)

  if (!phone || typeof phone !== 'object' || Array.isArray(phone))
    throw new Error(`Expected archived app metadata dictionary: ${phonePath}`)

  validatePhoneReleaseMetadata(phone, version, build)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [appPath, version, build] = process.argv.slice(2)

  if (!appPath || !version || !build) throw new Error('Supply the iPhone archive app, version, and build number.')

  await checkPhoneReleasePayload(appPath, version, build)

  process.stdout.write('iPhone archive metadata passed; local Apple Watch playground excluded.\n')
}
