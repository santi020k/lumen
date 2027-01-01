#!/usr/bin/env node
import { checkFiles } from './coverage.mjs'

const usage =
  'Usage: lumen-biome [--preset recommended|strict|migration] [--json] [--] <file.astro|file.css|file.jsx|file.tsx> ...'

/** Reads options until the first file or `--`; everything after `--` is a file path. */
function parseArgs(argv) {
  const files = []
  let preset = 'recommended'
  let json = false
  let index = 0
  for (; index < argv.length; index++) {
    const arg = argv[index]
    if (arg === '--') {
      index++
      break
    }
    if (arg === '--json') json = true
    else if (arg === '--preset') {
      if (index + 1 >= argv.length) throw new Error(usage)
      preset = argv[++index]
    } else if (arg.startsWith('-') && arg !== '-') throw new Error(`Unknown option ${arg}\n${usage}`)
    else break
  }
  files.push(...argv.slice(index))
  return { files, preset, json }
}

try {
  const { files, preset, json } = parseArgs(process.argv.slice(2))
  if (!files.length) throw new Error(usage)
  const findings = checkFiles(files, preset)
  if (findings.some(finding => finding.severity === 2)) process.exitCode = 1
  if (json) process.stdout.write(JSON.stringify({ findings }))
  else {
    for (const { file, line, column, severity, ruleId, message } of findings) {
      const level = severity === 2 ? 'error' : 'warning'
      process.stdout.write(`${file}:${line}:${column} ${level} [${ruleId}] ${message}\n`)
    }
  }
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 2
}
