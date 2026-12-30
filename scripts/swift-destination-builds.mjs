// cspell:words ARCHS
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'

const maximumOutput = 50 * 1024 * 1024

const readPositiveInteger = (value, name) => {
  if (!/^[1-9]\d*$/u.test(String(value))) throw new Error(`${name} must be a positive integer`)

  return Number(value)
}

/**
 * Splits the machine between simulator destinations. At most two destinations build at once by
 * default, and the per-build job limit keeps their combined compiler jobs within the CPU count.
 */
export const planSwiftDestinationBuilds = ({
  cpuCount = availableParallelism(),
  destinationCount,
  requested = process.env.LUMEN_SWIFT_DESTINATION_JOBS
}) => {
  const cpus = Math.max(1, Math.floor(cpuCount))
  const destinations = readPositiveInteger(destinationCount, 'destinationCount')
  const limit =
    requested === undefined || requested === ''
      ? Math.min(2, Math.ceil(cpus / 2))
      : readPositiveInteger(requested, 'LUMEN_SWIFT_DESTINATION_JOBS')
  const concurrency = Math.min(cpus, destinations, limit)

  return { concurrency, jobsPerBuild: Math.max(1, Math.floor(cpus / concurrency)) }
}

/**
 * Gives one destination its own derived data, cloned packages and SwiftPM cache so concurrent
 * builds never write the same package state.
 */
export const createSwiftDestinationState = (root, platform) => {
  const derivedData = join(root, `DerivedData-${platform}`)

  return {
    clonedSourcePackages: join(derivedData, 'SourcePackages'),
    consumerDirectory: join(root, `consumer-${platform}`),
    derivedData,
    packageCache: join(root, `SwiftPMCache-${platform}`)
  }
}

export const createXcodebuildArguments = ({ destination, jobs, scheme, state }) => [
  '-scheme',
  scheme,
  '-destination',
  destination,
  '-derivedDataPath',
  state.derivedData,
  '-clonedSourcePackagesDirPath',
  state.clonedSourcePackages,
  '-packageCachePath',
  state.packageCache,
  '-jobs',
  String(readPositiveInteger(jobs, 'jobs')),
  // A generic simulator destination otherwise builds every simulator architecture. The API
  // baseline reads arm64 symbol graphs only, as its own builds do.
  'ARCHS=arm64',
  'ONLY_ACTIVE_ARCH=YES',
  'CODE_SIGNING_ALLOWED=NO',
  'build'
]

const abortError = signal => {
  const error = new Error('Command stopped after another build failed', { cause: signal.reason })

  error.name = 'AbortError'

  return error
}

/**
 * Runs a command without blocking the event loop. When the signal aborts, the child is stopped and
 * the promise settles only after it exits, so callers never delete files a build still uses.
 */
export const runCommand = (command, arguments_, { cwd, env = process.env, signal, stderr = process.stderr } = {}) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError(signal))

      return
    }

    const child = spawn(command, arguments_, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
    const output = { stderr: '', stdout: '' }
    const append = name => chunk => {
      output[name] = (output[name] + chunk).slice(-maximumOutput)
    }
    const stop = () => child.kill('SIGTERM')
    let spawnError

    child.stdout.setEncoding('utf8').on('data', append('stdout'))

    child.stderr.setEncoding('utf8').on('data', append('stderr'))

    signal?.addEventListener('abort', stop, { once: true })

    let settled = false

    child.on('error', error => {
      spawnError = error

      // A command that never started has no process to wait for.
      if (child.pid === undefined && !settled) {
        settled = true

        signal?.removeEventListener('abort', stop)

        reject(error)
      }
    })

    child.on('close', (status, exitSignal) => {
      if (settled) return

      settled = true

      signal?.removeEventListener('abort', stop)

      if (status === 0 && !spawnError) {
        resolve(output.stdout)

        return
      }

      if (signal?.aborted) {
        reject(abortError(signal))

        return
      }

      stderr.write(output.stdout)

      stderr.write(output.stderr)

      const reason = exitSignal ? `signal ${exitSignal}` : `status ${status}`

      reject(spawnError ?? new Error(`${command} ${arguments_.join(' ')} failed with ${reason}`))
    })
  })

/**
 * Runs tasks with at most `concurrency` active at once and returns results in task order. After a
 * failure no new task starts, active tasks receive an abort signal, and the returned promise
 * rejects only once every active task has settled.
 */
export const runBounded = async (tasks, { concurrency }) => {
  const limit = readPositiveInteger(concurrency, 'concurrency')
  const controller = new AbortController()
  const results = Array.from({ length: tasks.length })
  const failures = []
  let next = 0

  const worker = async () => {
    while (!controller.signal.aborted && next < tasks.length) {
      const index = next

      next += 1

      try {
        results[index] = await tasks[index](controller.signal)
      } catch (error) {
        // Aborted siblings fail as a consequence of the first failure; report only real failures.
        if (!controller.signal.aborted) {
          failures.push(error)

          controller.abort(error)
        } else if (error?.name !== 'AbortError') {
          failures.push(error)
        }
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker))

  if (failures.length === 1) throw failures[0]

  if (failures.length > 1) throw new AggregateError(failures, failures.map(error => error?.message).join('\n'))

  return results
}
