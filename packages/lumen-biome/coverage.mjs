import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire, SourceMap } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { convertToTSX } from '@astrojs/compiler/sync'

import { parse } from '@babel/parser'
import { contracts } from './css/contracts.js'
import { cssFindings } from './css/css.js'
import { presets, severity } from './css/registry.js'

function checkTree(code, file, preset, findings, map) {
  const { program } = parse(code, {
    sourceType: 'module',
    sourceFilename: file,
    plugins: ['estree', 'jsx', 'typescript', 'decorators-legacy'],
    allowAwaitOutsideFunction: true
  })
  const report = (node, name, message) => {
    const level = severity(name, preset)
    if (!level) return
    const { line, column } = node.loc.start
    const original = map?.findEntry(line - 1, column)
    findings.push({
      file,
      message,
      ruleId: `lumen/${name}`,
      severity: level,
      line: (original?.originalLine ?? line - 1) + 1,
      column: (original?.originalColumn ?? column) + 1
    })
  }
  contracts(program, report)
}

function analyze(directory, preset, pages) {
  const plugin = fileURLToPath(new URL(`./${preset}.grit`, import.meta.url))
  writeFileSync(
    join(directory, 'biome.json'),
    JSON.stringify({
      root: true,
      linter: { rules: { preset: 'none' } },
      plugins: [plugin]
    })
  )
  const require = createRequire(import.meta.url)
  const biome = createRequire(require.resolve('@biomejs/biome/package.json')).resolve('@biomejs/biome/bin/biome')
  const result = spawnSync(
    process.execPath,
    [biome, 'lint', '--reporter=json', '--max-diagnostics=none', '--colors=off', '.'],
    {
      cwd: directory,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024
    }
  )
  if (result.error) throw result.error
  const start = result.stdout.indexOf('{')
  if (start < 0) throw new Error(result.stderr || 'Biome produced no report.')
  const { diagnostics } = JSON.parse(result.stdout.slice(start))
  if (result.status !== 0 && !diagnostics.some(item => item.severity === 'error')) {
    throw new Error(result.stderr || 'Biome failed to analyze the templates.')
  }
  const findings = []
  for (const item of diagnostics) {
    if (item.category !== 'plugin') {
      if (item.severity === 'error' || item.severity === 'fatal') throw new Error(item.message)
      continue
    }
    const { path, start: point } = item.location
    const { file, map } = pages.get(basename(path))
    const position = map.findEntry(point.line - 1, point.column - 1)
    const match = /^\[(lumen\/[\w-]+)\]\s*(.*)$/su.exec(item.message)
    if (!match || position.originalLine === undefined) throw new Error(`${file} — ${item.message}`)
    findings.push({
      file,
      ruleId: match[1],
      message: match[2],
      severity: item.severity === 'error' ? 2 : 1,
      line: position.originalLine + 1,
      column: position.originalColumn + 1
    })
  }
  return findings
}

// Biome's JavaScript Grit matcher needs JSX. Keep generated files isolated from project config and indexes.
export function checkFiles(files, preset = 'recommended') {
  if (!presets.includes(preset)) throw new Error(`Unknown preset ${preset}`)
  const directory = mkdtempSync(join(tmpdir(), 'lumen-templates-'))
  const pages = new Map()
  const findings = []
  try {
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      if (file.endsWith('.css')) {
        for (const finding of cssFindings(source, preset)) findings.push({ file, ...finding })
        continue
      }
      if (/\.[jt]sx$/u.test(file)) {
        checkTree(source, file, preset, findings)
        continue
      }
      if (!file.endsWith('.astro')) throw new Error(`Expected Astro, JSX, TSX or CSS input, got ${file}`)
      const result = convertToTSX(source, { filename: file, includeScripts: false, includeStyles: false })
      const error = result.diagnostics.find(diagnostic => diagnostic.severity === 1)
      if (error) throw new Error(`${file} — ${error.text}`)
      const name = `page${pages.size}.tsx`
      const map = new SourceMap(result.map)
      pages.set(name, { file, map })
      const code = result.code.replace(/\n\/\/# sourceMappingURL=data:application\/json[^\n]*\s*$/u, '')
      checkTree(code, file, preset, findings, map)
      writeFileSync(join(directory, name), code)
      for (const style of result.metaRanges.styles ?? []) {
        if (style.type !== 'tag' || style.lang !== 'css') continue
        const lines = source.slice(0, style.position.start).split('\n')
        for (const finding of cssFindings(style.content, preset)) {
          findings.push({
            file,
            ...finding,
            line: finding.line + lines.length - 1,
            column: finding.column + (finding.line === 1 ? lines.at(-1).length : 0)
          })
        }
      }
    }
    if (pages.size) findings.push(...analyze(directory, preset, pages))
    return findings
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}
