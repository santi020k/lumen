// Runs independent read-only or fixture-only package scripts from `validate:repo` side by side.
// Every step still runs, and a step's own exit code decides whether it passed. The group always waits
// for every step, prints each step's buffered output in full, and fails if any step failed, so it
// gates exactly like the `&&` chain it replaces and reports every failure instead of only the first.
// Only list steps that write nothing to the checkout and share no fixtures with another step.
// Set LUMEN_VALIDATION_CONCURRENCY=1 to run the steps one at a time in the listed order.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))

const defaultConcurrency = () => Math.max(1, Math.min(4, availableParallelism() - 1))

export const resolveConcurrency = (value, fallback = defaultConcurrency()) => {
  if (value === undefined || value === '') return fallback

  if (!/^[1-9]\d{0,2}$/u.test(value))
    throw new Error(`LUMEN_VALIDATION_CONCURRENCY must be a whole number from 1 to 999, not "${value}".`)

  return Number(value)
}

export const validateSteps = (steps, scripts) => {
  if (steps.length === 0) throw new Error('Name at least one package script to run.')

  const seen = new Set()

  for (const step of steps) {
    if (!Object.hasOwn(scripts, step)) throw new Error(`package.json has no "${step}" script.`)

    if (seen.has(step)) throw new Error(`"${step}" is listed more than once.`)

    seen.add(step)
  }
}

const runPackageScript = step =>
  new Promise(resolve => {
    const started = performance.now()
    let output = ''
    let settled = false

    const finish = code => {
      if (settled) return

      settled = true

      resolve({ code, output, seconds: (performance.now() - started) / 1000, step })
    }

    const child = spawn('pnpm', ['run', step], {
      cwd: repositoryRoot,
      shell: process.platform === 'win32',
      stdio: ['ignore', 'pipe', 'pipe']
    })

    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')

    child.stdout.on('data', chunk => {
      output += chunk
    })

    child.stderr.on('data', chunk => {
      output += chunk
    })

    child.on('error', error => {
      output += `${error.message}\n`

      finish(1)
    })

    // A step ended by a signal has no exit code; it never counts as a pass.
    child.on('close', (code, signal) => {
      if (signal) output += `Stopped by ${signal}.\n`

      finish(code === 0 && !signal ? 0 : (code ?? 1))
    })
  })

export const runSteps = async ({
  concurrency,
  run = runPackageScript,
  steps,
  write = text => process.stdout.write(text)
}) => {
  const results = []
  const queue = [...steps]

  const worker = async () => {
    for (let step = queue.shift(); step; step = queue.shift()) {
      const result = await run(step)

      results.push({ step, code: result.code })

      const status = result.code === 0 ? 'ok  ' : 'FAIL'
      const body = result.output.trimEnd()

      write(`\n${status} ${result.step} (${result.seconds.toFixed(1)}s)\n${body ? `${body}\n` : ''}`)
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, steps.length) }, worker))

  return results
}

if (import.meta.main === undefined) throw new Error('Validation requires a supported Node.js version.')

if (import.meta.main) {
  const steps = process.argv.slice(2)
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

  validateSteps(steps, scripts)

  const concurrency = resolveConcurrency(process.env.LUMEN_VALIDATION_CONCURRENCY)
  const started = performance.now()

  process.stdout.write(`Running ${steps.length} independent validation steps, ${concurrency} at a time.\n`)

  const results = await runSteps({ concurrency, steps })
  const failures = steps.filter(step => results.find(result => result.step === step)?.code !== 0)
  const seconds = ((performance.now() - started) / 1000).toFixed(1)

  if (failures.length > 0) {
    process.stderr.write(
      `\n${failures.length} of ${steps.length} validation steps failed (${seconds}s): ${failures.join(', ')}\n`
    )

    process.exitCode = 1
  } else {
    process.stdout.write(`\nAll ${steps.length} validation steps passed (${seconds}s).\n`)
  }
}
