import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/**
 * `lumen context` prints the same summary as the MCP tool lumen_get_project. The scanner lives in
 * `@santi020k/lumen-mcp`, which this CLI loads at run time instead of depending on, so installs that
 * never run `lumen context` don't pull in the MCP server.
 */
const projectModule = '@santi020k/lumen-mcp/project'

const installHint =
  "lumen context loads it from the current directory or from this CLI's install, never from the scanned path. " +
  'Install it as a development dependency where you run the command (pnpm add -D @santi020k/lumen-mcp, or npm install -D @santi020k/lumen-mcp), ' +
  'or run it without installing: npx -p @santi020k/lumen -p @santi020k/lumen-mcp lumen context. The CLI does not install tools.'

type GetProject = (args: { path?: string | undefined }, cwd: string) => Promise<unknown>

interface ProjectResult {
  data: unknown
  isError?: boolean | undefined
  text: string
}

type ProjectModule = { getProject: GetProject } | { message: string }

export interface LumenContextOptions {
  /** The directory the command runs in; defaults to process.cwd(). */
  cwd?: string | undefined
  /** The app to summarize. */
  directory: string
  json: boolean
  /**
   * Files module resolution starts from; defaults to `cwd`, then this CLI's install. The scanned directory
   * is never a base unless it is `cwd`, so summarizing a cloned repository never runs that repository's code.
   */
  moduleBases?: readonly string[] | undefined
}

export interface LumenContextResult {
  exitCode: number
  output: string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isGetProject = (value: unknown): value is GetProject => typeof value === 'function'

const isProjectResult = (value: unknown): value is ProjectResult =>
  isRecord(value) &&
  'data' in value &&
  typeof value.text === 'string' &&
  (value.isError === undefined || typeof value.isError === 'boolean')

const errorCode = (error: unknown): string | undefined =>
  isRecord(error) && typeof error.code === 'string' ? error.code : undefined

const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error))

const upgradeHint =
  'Upgrade @santi020k/lumen-mcp to the release that matches @santi020k/lumen (pnpm add -D @santi020k/lumen-mcp@latest).'

const outdatedMessage = `The installed @santi020k/lumen-mcp has no ${projectModule} export. ${upgradeHint}`

/** Resolve the scanner from the working directory first, then from this CLI's own install. */
const loadProjectModule = async (bases: readonly string[]): Promise<ProjectModule> => {
  let resolved: string | undefined
  let outdated = false

  for (const base of bases) {
    try {
      resolved = createRequire(base).resolve(projectModule)

      break
    } catch (error) {
      // A package without the subpath export is installed but too old; keep looking in the next base.
      outdated ||= errorCode(error) === 'ERR_PACKAGE_PATH_NOT_EXPORTED'
    }
  }

  if (!resolved)
    return {
      message: outdated
        ? outdatedMessage
        : `lumen context needs @santi020k/lumen-mcp, which isn't installed. ${installHint}`
    }

  let loaded: unknown

  try {
    loaded = await import(pathToFileURL(resolved).href)
  } catch (error) {
    return { message: `${projectModule} could not be loaded from ${resolved}: ${errorMessage(error)}` }
  }

  const getProject = isRecord(loaded) ? loaded.getProject : undefined

  return isGetProject(getProject) ? { getProject } : { message: outdatedMessage }
}

const failure = (message: string, json: boolean): LumenContextResult => ({
  exitCode: 1,
  output: json ? JSON.stringify({ found: false, message }, undefined, 2) : message
})

/**
 * The directory `lumen context` summarizes: the positional path or `--cwd`, resolved against the working
 * directory. Both may be given only when they name the same directory.
 */
export const resolveContextDirectory = (
  positional: string | undefined,
  cwdOption: string | undefined,
  workingDirectory: string
): string => {
  const fromPositional = positional === undefined ? undefined : resolve(workingDirectory, positional)
  const fromOption = cwdOption === undefined ? undefined : resolve(workingDirectory, cwdOption)

  if (fromPositional !== undefined && fromOption !== undefined && fromPositional !== fromOption)
    throw new Error(
      `lumen context got two different projects: ${positional} and --cwd ${cwdOption}. Pass the path once, as [path] or --cwd.`
    )

  return fromPositional ?? fromOption ?? workingDirectory
}

/** Summarize the Lumen app in `directory` with the lumen_get_project scanner from @santi020k/lumen-mcp. */
export const runLumenContext = async (options: LumenContextOptions): Promise<LumenContextResult> => {
  const cwd = resolve(options.cwd ?? process.cwd())
  const directory = resolve(cwd, options.directory)
  const bases = options.moduleBases ?? [resolve(cwd, 'package.json'), fileURLToPath(import.meta.url)]
  const loaded = await loadProjectModule(bases)

  if ('message' in loaded) return failure(loaded.message, options.json)

  let result: unknown

  try {
    result = await loaded.getProject({}, directory)
  } catch (error) {
    return failure(`Can't summarize the project at ${directory}: ${errorMessage(error)}`, options.json)
  }

  if (!isProjectResult(result))
    return failure(`${projectModule} returned an unexpected result. ${upgradeHint}`, options.json)

  return {
    exitCode: result.isError ? 1 : 0,
    output: options.json ? JSON.stringify(result.data, undefined, 2) : result.text
  }
}
