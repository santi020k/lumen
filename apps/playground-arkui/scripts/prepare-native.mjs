import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstat, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

// cspell:words ohpmrc netrc deveco

const execute = promisify(execFile)
const defaultRepositoryRoot = fileURLToPath(new URL('../../..', import.meta.url))
const appPath = 'apps/playground-arkui'
const templatePath = `${appPath}/harmony/`
const packagePath = 'packages/arkui/'
const sourcePaths = [packagePath, `${appPath}/harmony`, `${appPath}/scripts`]

export const sha256 = content => createHash('sha256').update(content).digest('hex')

const isCredentialPath = path => {
  const name = basename(path).toLowerCase()

  return (
    name === '.env' ||
    name.startsWith('.env.') ||
    ['.npmrc', '.ohpmrc', '.netrc', 'local.properties'].includes(name) ||
    /\.(?:p12|p7b|pfx|pem|key|cer|crt)$/u.test(name)
  )
}

const git = async (repositoryRoot, args) => {
  const { stdout } = await execute('git', args, { cwd: repositoryRoot, maxBuffer: 16 * 1024 * 1024 })

  return stdout
}

const write = async (path, content) => {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content)
}

/**
 * Snapshot versioned inputs and files not ignored; exclude dependencies, signing material, and old output.
 * `preview` marks a DevEco Previewer-only snapshot that release checks reject.
 */
export const prepareArkUIProject = async ({ repositoryRoot = defaultRepositoryRoot, preview = false } = {}) => {
  const [revision, initialStatus, listedFiles] = await Promise.all([
    git(repositoryRoot, ['rev-parse', 'HEAD']),
    git(repositoryRoot, ['status', '--porcelain=v1', '--untracked-files=all']),
    git(repositoryRoot, ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...sourcePaths])
  ])
  const files = [...new Set(listedFiles.split('\0').filter(Boolean))].sort()

  const inputs = []

  for (const path of files) {
    if (path === `${templatePath}build-profile.json5`) {
      throw new Error('Local harmony/build-profile.json5 must not be a snapshot input; use the unsigned templates.')
    }

    const source = join(repositoryRoot, path)
    let info

    try {
      info = await lstat(source)
    } catch (error) {
      // A tracked deletion must stay deleted in the snapshot, rather than restoring its indexed bytes.
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') continue

      throw error
    }

    if (!info.isFile()) throw new Error(`ArkUI snapshot input must be a regular file: ${path}`)
    if (isCredentialPath(path))
      throw new Error(`Remove local credential/configuration material from snapshot inputs: ${path}`)

    const content = await readFile(source)

    if (basename(path).startsWith('build-profile') && content.includes('signingConfigs')) {
      throw new Error(`ArkUI source build profiles must remain unsigned: ${path}`)
    }

    inputs.push({ path, content })
  }

  if (
    !inputs.some(input => input.path === `${packagePath}Index.ets`) ||
    !inputs.some(input => input.path === `${templatePath}build-profile.template.json5`)
  ) {
    throw new Error('ArkUI source and consumer templates must be present in the repository checkout.')
  }

  const outputRoot = join(repositoryRoot, appPath, '.native-build')

  await mkdir(outputRoot, { recursive: true })

  const directory = await mkdtemp(join(outputRoot, preview ? 'preview-' : 'run-'))
  const libraryProject = join(directory, 'library')
  const consumerProject = join(directory, 'consumer')
  const evidencePath = join(directory, 'evidence.json')
  const sourceFiles = inputs.map(({ path, content }) => ({ path, sha256: sha256(content), bytes: content.length }))
  const snapshotSha256 = sha256(JSON.stringify(sourceFiles))

  for (const { path, content } of inputs) {
    // Preserve every input, including the build scripts, for later evidence inspection.
    await write(join(directory, 'source', path), content)

    if (path.startsWith(packagePath)) {
      await write(join(libraryProject, 'lumen_arkui', path.slice(packagePath.length)), content)
    } else if (path.startsWith(templatePath)) {
      const template = path.slice(templatePath.length)

      if (template === 'build-profile.template.json5') {
        await write(join(consumerProject, 'build-profile.json5'), content)
      } else if (template === 'build-profile.har.json5') {
        await write(join(libraryProject, 'build-profile.json5'), content)
      } else {
        await write(join(consumerProject, template), content)

        // Bundle the same English source the native project compiles, without a second registry.
        if (/^entry\/src\/main\/ets\/examples\/ArkUI\w+Example\.ets$/u.test(template)) {
          const example = basename(template, '.ets')
          await write(join(consumerProject, 'entry/src/main/resources/rawfile/examples', `${example}.txt`), content)
        }

        if (!template.startsWith('entry/')) await write(join(libraryProject, template), content)
      }
    }
  }

  const [finalRevision, finalStatus] = await Promise.all([
    git(repositoryRoot, ['rev-parse', 'HEAD']),
    git(repositoryRoot, ['status', '--porcelain=v1', '--untracked-files=all'])
  ])

  if (revision !== finalRevision)
    throw new Error(`HEAD changed while preparing ${relative(repositoryRoot, directory)}.`)

  const workingTreeDirty = initialStatus.length > 0 || finalStatus.length > 0
  const evidence = {
    schemaVersion: 1,
    preparedAt: new Date().toISOString(),
    sourceRevision: revision.trim(),
    workingTreeDirty,
    snapshotSha256,
    sourceFiles,
    target: { compileSdk: '6.1.1(24)', targetSdk: '6.1.1(24)', compatibleSdk: '5.0.0(12)' },
    nodeVersion: process.version,
    ...(preview && { purpose: 'deveco-previewer' }),
    status: preview ? 'preview-only' : 'prepared',
    deviceVerification: 'not-performed',
    stages: [],
    artifacts: []
  }

  await write(
    join(consumerProject, 'entry/src/main/ets/BuildEvidence.ets'),
    `export const sourceRevision: string = '${evidence.sourceRevision}'\n` +
      `export const snapshotSha256: string = '${preview ? 'previewer-only ' : ''}${snapshotSha256}'\n` +
      `export const workingTreeDirty: boolean = ${workingTreeDirty}\n`
  )
  await write(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`)

  return { directory, libraryProject, consumerProject, evidencePath, evidence }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await prepareArkUIProject()

  process.stdout.write(`ArkUI snapshot prepared: ${result.directory}\nEvidence: ${result.evidencePath}\n`)
}
