import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { chmod, copyFile, readdir, utimes } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { promisify } from 'node:util'

const execute = promisify(execFile)
const timestamp = new Date('2000-01-01T00:00:00Z')

// Only call on a disposable staging copy. ZIP timestamps and permissions otherwise depend on
// the checkout, and a directory walk can yield a different file order on each runner.
export const archiveStagedPlugin = async (directory, archive) => {
  const files = []

  for (const entry of await readdir(directory, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue
    if (!entry.isFile()) throw new Error(`Unexpected plugin entry: ${entry.name}`)

    const path = join(entry.parentPath, entry.name)

    await chmod(path, 0o644)
    await utimes(path, timestamp, timestamp)
    files.push(relative(directory, path))
  }

  const zip = join(directory, 'bundle.zip')

  await execute('zip', ['-X', '-q', '-9', zip, ...files.sort()], {
    cwd: directory,
    env: { ...process.env, TZ: 'UTC' }
  })

  await copyFile(zip, archive, constants.COPYFILE_EXCL)
}
