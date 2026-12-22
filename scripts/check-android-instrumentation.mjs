import { readFileSync } from 'node:fs'

// adb can exit successfully even when the device runner failed or discovered no tests.
const output = readFileSync(0, 'utf8')

process.stdout.write(output)

const summary = output.trimEnd().split('\n').at(-1) ?? ''

if (!/^OK \([1-9]\d* tests?\)$/u.test(summary)) {
  process.stderr.write('Expected a successful Android instrumentation run with at least one test.\n')

  process.exitCode = 1
}
