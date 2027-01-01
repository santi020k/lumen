// Formats generated file content with the repository's Biome configuration so generators emit exactly what
// `biome format --write` would leave behind. Generators pass their final content through these helpers before
// writing and before comparing in --check mode.
import { spawn, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { availableParallelism } from 'node:os'
import { extname, isAbsolute, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))

const biomeFormattedExtensions = new Set([
  '.cjs',
  '.css',
  '.grit',
  '.cts',
  '.js',
  '.json',
  '.jsonc',
  '.jsx',
  '.mjs',
  '.mts',
  '.ts',
  '.tsx'
])

const nativeBinaries = {
  'darwin-arm64': '@biomejs/cli-darwin-arm64/biome',
  'darwin-x64': '@biomejs/cli-darwin-x64/biome',
  'linux-arm64': '@biomejs/cli-linux-arm64/biome',
  'linux-x64': '@biomejs/cli-linux-x64/biome',
  'win32-arm64': '@biomejs/cli-win32-arm64/biome.exe',
  'win32-x64': '@biomejs/cli-win32-x64/biome.exe'
}

let resolvedCommand

// Prefers the platform binary because generators format hundreds of files and skipping the Node launcher
// makes each call several times faster. Falls back to the package launcher (musl, other platforms).
const biomeCommand = () => {
  if (resolvedCommand) return resolvedCommand

  let biomeRequire

  try {
    biomeRequire = createRequire(createRequire(import.meta.url).resolve('@biomejs/biome/package.json'))
  } catch (error) {
    throw new Error('Biome is not installed. Run `pnpm install` so generators can format their output.', {
      cause: error
    })
  }

  const native = nativeBinaries[`${process.platform}-${process.arch}`]
  const isMusl = process.platform === 'linux' && !process.report?.getReport().header.glibcVersionRuntime

  if (native && !isMusl) {
    try {
      resolvedCommand = { args: [], file: biomeRequire.resolve(native) }

      return resolvedCommand
    } catch {
      // Fall through to the launcher, which knows every supported platform.
    }
  }

  resolvedCommand = { args: [biomeRequire.resolve('@biomejs/biome/bin/biome')], file: process.execPath }

  return resolvedCommand
}

const toStdinPath = path => (isAbsolute(path) ? relative(repositoryRoot, path) : path).replaceAll('\\', '/')

// Pawl's Biome preset ignores generated names (`**/*.generated.*`, `**/*.gen.*` and `**/__generated__`). Biome only
// applies that ignore to a path that already exists, so formatting these would make a generator's output depend on
// whether the file was there before, and every `--check` of a file first written formatted would report it stale.
// Leave them as the generator wrote them, which is what `biome format --write` does.
const isBiomeIgnoredGeneratedPath = path => {
  const segments = path.replaceAll('\\', '/').split('/')
  const name = segments.at(-1) ?? ''

  return segments.includes('__generated__') || name.includes('.generated.') || name.includes('.gen.')
}

export const isBiomeFormatted = path =>
  biomeFormattedExtensions.has(extname(path).toLowerCase()) && !isBiomeIgnoredGeneratedPath(path)

const formatArguments = path => [...biomeCommand().args, 'format', `--stdin-file-path=${toStdinPath(path)}`]

const formatError = (path, detail) =>
  new Error(`Biome could not format generated output ${toStdinPath(path)}:\n${String(detail).trim()}`)

// Returns `content` formatted as Biome formats `path` (relative to the repository root or absolute).
// Files Biome does not format, such as Swift or Kotlin sources, are returned unchanged.
export const formatGenerated = (path, content) => {
  if (!isBiomeFormatted(path)) return content

  const result = spawnSync(biomeCommand().file, formatArguments(path), {
    cwd: repositoryRoot,
    encoding: 'utf8',
    input: content,
    maxBuffer: 256 * 1024 * 1024
  })

  if (result.error) throw formatError(path, result.error.message)

  if (result.status !== 0) throw formatError(path, result.stderr || result.stdout)

  return result.stdout
}

const formatAsync = (path, content) =>
  new Promise((resolve, reject) => {
    if (!isBiomeFormatted(path)) {
      resolve(content)

      return
    }

    const child = spawn(biomeCommand().file, formatArguments(path), { cwd: repositoryRoot })
    const stdout = []
    const stderr = []

    child.stdout.on('data', chunk => stdout.push(chunk))
    child.stderr.on('data', chunk => stderr.push(chunk))
    child.on('error', error => reject(formatError(path, error.message)))

    child.on('close', code => {
      if (code === 0) resolve(Buffer.concat(stdout).toString('utf8'))
      else reject(formatError(path, Buffer.concat(stderr).toString('utf8') || Buffer.concat(stdout).toString('utf8')))
    })

    child.stdin.end(content)
  })

// Formats many outputs concurrently. Accepts a Map or an iterable of [path, content] entries and resolves to a
// Map with the same keys in the same order.
export const formatGeneratedFiles = async (entries, concurrency = Math.max(1, availableParallelism())) => {
  const pending = [...entries]
  const formatted = new Array(pending.length)
  let next = 0

  const worker = async () => {
    while (next < pending.length) {
      const index = next++
      const [path, content] = pending[index]

      formatted[index] = [path, await formatAsync(path, content)]
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, worker))

  return new Map(formatted)
}
