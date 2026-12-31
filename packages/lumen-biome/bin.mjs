#!/usr/bin/env node
import { checkFiles } from './coverage.mjs'

const args = process.argv.slice(2)
const preset = args[0] === '--preset' ? args.splice(0, 2)[1] : 'recommended'
try {
  if (!args.length)
    throw new Error(
      'Usage: lumen-biome [--preset recommended|strict|migration] <file.astro|file.css|file.jsx|file.tsx> ...'
    )
  for (const { file, line, column, severity, ruleId, message } of checkFiles(args, preset)) {
    const level = severity === 2 ? 'error' : 'warning'
    process.stdout.write(`${file}:${line}:${column} ${level} [${ruleId}] ${message}\n`)
    if (severity === 2) process.exitCode = 1
  }
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 2
}
