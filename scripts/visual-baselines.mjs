import { execFile } from 'node:child_process'
import { access, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

// Playwright's screenshot baselines live in a repository of their own, so a refresh of the full-page
// set no longer adds hundreds of megabytes to Lumen's history. Each Lumen revision pins the
// baselines revision it was checked against, and the suites fetch only that commit.
export const checkoutFolder = '.visual-baselines'
export const pinFile = 'tests/visual/baselines.json'

// The folder of the baselines repository that each Playwright suite compares against.
export const suiteFolders = new Map([
  ['framework-visual', 'tests/frameworks'],
  ['visual', 'tests/visual']
])

const execute = promisify(execFile)
const revisionPattern = /^[0-9a-f]{40}$/u
const exists = path =>
  access(path).then(
    () => true,
    () => false
  )

const git = async (cwd, ...args) => {
  try {
    const { stdout } = await execute('git', args, { cwd, maxBuffer: 16 * 1024 * 1024 })

    return stdout.trim()
  } catch (error) {
    throw new Error(`git ${args[0]} failed in ${cwd}: ${(error.stderr || error.message).trim()}`, { cause: error })
  }
}

const succeeds = (cwd, ...args) =>
  git(cwd, ...args).then(
    () => true,
    () => false
  )

export const readPin = async root => {
  const pin = JSON.parse(await readFile(join(root, pinFile), 'utf8'))

  if (typeof pin.repository !== 'string' || pin.repository === '' || pin.repository.startsWith('-')) {
    throw new Error(`${pinFile} needs the baselines repository URL.`)
  }

  if (typeof pin.revision !== 'string' || !revisionPattern.test(pin.revision)) {
    throw new Error(`${pinFile} needs the full 40-character baselines revision.`)
  }

  return { repository: pin.repository, revision: pin.revision }
}

const foldersFor = suites =>
  suites.map(suite => {
    const folder = suiteFolders.get(suite)

    if (!folder) throw new Error(`Unknown visual suite "${suite}". Use ${[...suiteFolders.keys()].join(' or ')}.`)

    return folder
  })

// A full clone, such as the one the baselines were seeded from, already holds every folder.
const sparseFolders = async checkout => {
  if ((await git(checkout, 'config', '--bool', '--default', 'false', 'core.sparseCheckout')) !== 'true') {
    return
  }

  const list = await git(checkout, 'sparse-checkout', 'list')

  return list === '' ? [] : list.split('\n')
}

/**
 * Checks out the pinned baselines for the given suites in `.visual-baselines`. Only that commit and
 * only the suites' folders are downloaded. When the checkout is already at the pinned revision with
 * those folders, nothing is fetched, so locally updated screenshots stay in place.
 */
export const fetchBaselines = async (root, suites = [...suiteFolders.keys()]) => {
  const folders = foldersFor(suites)
  const { repository, revision } = await readPin(root)
  const checkout = join(root, checkoutFolder)

  if (await exists(join(checkout, '.git'))) {
    const current = await sparseFolders(checkout)

    if (current && folders.some(folder => !current.includes(folder))) {
      await git(checkout, 'sparse-checkout', 'set', '--cone', ...new Set([...current, ...folders]))
    }
  } else {
    await git(root, '-c', 'init.defaultBranch=main', 'init', '--quiet', checkoutFolder)
    await git(checkout, 'remote', 'add', 'origin', repository)
    await git(checkout, 'sparse-checkout', 'set', '--cone', ...folders)
  }

  const head = await git(checkout, 'rev-parse', '--verify', '--quiet', 'HEAD').catch(() => '')

  if (head === revision) return revision

  if (head !== '' && (await git(checkout, 'status', '--porcelain')) !== '') {
    throw new Error(
      `${checkoutFolder} has screenshots that aren't published. Publish them with ` +
        '`pnpm run push:visual-baselines`, or discard them there, before moving to the pinned revision.'
    )
  }

  await git(checkout, 'remote', 'set-url', 'origin', repository)

  if (!(await succeeds(checkout, 'cat-file', '-e', `${revision}^{commit}`))) {
    await git(checkout, 'fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', revision)
  }

  await git(checkout, 'checkout', '--quiet', '--detach', revision)

  return revision
}

/**
 * Commits the screenshots Playwright updated in `.visual-baselines`, pushes them to the baselines
 * repository's `main` branch and pins the new commit. Returns `undefined` when nothing changed.
 */
export const pushBaselines = async (root, message) => {
  const checkout = join(root, checkoutFolder)

  if (!(await exists(join(checkout, '.git')))) {
    throw new Error(`There is no ${checkoutFolder} checkout. Update the screenshots with test:visual:update first.`)
  }

  if ((await git(checkout, 'status', '--porcelain')) === '') return

  const pin = await readPin(root)
  const head = await git(checkout, 'rev-parse', 'HEAD')

  if (head !== pin.revision) {
    throw new Error(
      `${checkoutFolder} is at ${head}, but ${pinFile} pins ${pin.revision}. Fetch the pinned revision first.`
    )
  }

  await git(checkout, 'add', '--all')
  await git(checkout, 'commit', '--quiet', '--message', message)

  const revision = await git(checkout, 'rev-parse', 'HEAD')

  try {
    await git(checkout, 'push', '--quiet', 'origin', 'HEAD:refs/heads/main')
  } catch (error) {
    // Keep the screenshots as uncommitted changes, so the next attempt starts from the pin again.
    await git(checkout, 'reset', '--quiet', '--soft', pin.revision)

    throw new Error(
      `${error.message}\nThe baselines repository moved past ${pin.revision}. Update Lumen to the newer pin, ` +
        'update the screenshots again and publish them.',
      { cause: error }
    )
  }

  await writeFile(join(root, pinFile), `${JSON.stringify({ ...pin, revision }, null, 2)}\n`)

  return revision
}

const usage =
  'Usage: visual-baselines.mjs fetch [visual|framework-visual ...]\n' +
  '       visual-baselines.mjs push [--message <text>]\n'

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const root = resolve(import.meta.dirname, '..')
  const [command, ...rest] = process.argv.slice(2)

  try {
    if (command === 'fetch') {
      const revision = await fetchBaselines(root, rest.length > 0 ? rest : undefined)

      process.stdout.write(`Visual baselines at ${revision.slice(0, 12)} in ${checkoutFolder}.\n`)
    } else if (command === 'push' && (rest.length === 0 || (rest.length === 2 && rest[0] === '--message'))) {
      const lumenRevision = await git(root, 'rev-parse', '--short', 'HEAD')
      const revision = await pushBaselines(root, rest[1] ?? `test: refresh the screenshots from lumen ${lumenRevision}`)

      process.stdout.write(
        revision
          ? `Published ${revision.slice(0, 12)} and pinned it in ${pinFile}. Commit that file with your change.\n`
          : 'No screenshot changed, so there is nothing to publish.\n'
      )
    } else {
      process.stderr.write(usage)
      process.exitCode = 1
    }
  } catch (error) {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  }
}
