import { spawnSync } from 'node:child_process'
import { access, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterAll, beforeAll, describe, expect, test as it } from 'vitest'

import {
  type LumenContextOptions,
  type LumenContextResult,
  resolveContextDirectory,
  runLumenContext
} from './project-context.js'

let base = ''

/**
 * Run `lumen context` in a Node process without NODE_PATH. pnpm's bin shims put the workspace's hoisted
 * packages, this repository's @santi020k/lumen-mcp among them, on NODE_PATH, and Node adds NODE_PATH to
 * every require lookup, so only a clean process shows what the bases alone resolve.
 */
const runWithoutNodePath = (options: LumenContextOptions): LumenContextResult => {
  const source = new URL('./project-context.ts', import.meta.url).href
  const script = [
    `const { runLumenContext } = await import(${JSON.stringify(source)})`,
    `const result = await runLumenContext(${JSON.stringify(options)})`,
    'process.stdout.write(result.output)',
    'process.exitCode = result.exitCode'
  ].join('\n')
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== 'NODE_PATH'))
  const child = spawnSync(process.execPath, ['--input-type=module', '--eval', script], { encoding: 'utf8', env })

  return { exitCode: child.status ?? 1, output: child.stdout }
}

const writeFiles = async (root: string, files: Readonly<Record<string, string>>): Promise<string> => {
  for (const [path, text] of Object.entries(files)) {
    const target = join(root, path)

    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, text, 'utf8')
  }

  return root
}

/** An app with a stand-in @santi020k/lumen-mcp whose `./project` export runs `body` as getProject. */
const appWithScanner = (name: string, body: string, exports: unknown = { './project': { default: './project.js' } }) =>
  writeFiles(join(base, name), {
    'node_modules/@santi020k/lumen-mcp/package.json': JSON.stringify({
      exports,
      name: '@santi020k/lumen-mcp',
      type: 'module',
      version: '6.0.0'
    }),
    'node_modules/@santi020k/lumen-mcp/project.js': body,
    'package.json': JSON.stringify({ name })
  })

const reportingScanner = [
  'export const getProject = async (args, cwd) => ({',
  '  data: { name: "fixture", path: args.path ?? null, root: cwd },',
  "  text: 'Lumen project fixture at ' + cwd",
  '})'
].join('\n')

beforeAll(async () => {
  base = await realpath(await mkdtemp(join(tmpdir(), 'lumen-context-')))
})

afterAll(async () => {
  await rm(base, { force: true, recursive: true })
})

describe('lumen context', () => {
  it('prints the scanner text, or its data with --json, from the install in the working directory', async () => {
    const root = await appWithScanner('scanned-app', reportingScanner)

    await expect(runLumenContext({ cwd: root, directory: '.', json: false })).resolves.toEqual({
      exitCode: 0,
      output: `Lumen project fixture at ${root}`
    })

    const json = await runLumenContext({ cwd: root, directory: root, json: true })

    expect(json.exitCode).toBe(0)
    expect(JSON.parse(json.output)).toEqual({ name: 'fixture', path: null, root })
  })

  it('exits 1 with the scanner message when the project cannot be read', async () => {
    const root = await appWithScanner(
      'failing-app',
      'export const getProject = async () => ({ data: { found: false, message: "No such app." }, isError: true, text: "No such app." })'
    )

    await expect(runLumenContext({ cwd: root, directory: root, json: false })).resolves.toEqual({
      exitCode: 1,
      output: 'No such app.'
    })
    await expect(runLumenContext({ cwd: root, directory: root, json: true })).resolves.toEqual({
      exitCode: 1,
      output: JSON.stringify({ found: false, message: 'No such app.' }, undefined, 2)
    })
  })

  it('explains how to install the scanner when no base resolves it', async () => {
    const root = await writeFiles(join(base, 'bare-app'), { 'package.json': '{}' })
    const moduleBases = [join(root, 'package.json')]
    const text = runWithoutNodePath({ directory: root, json: false, moduleBases })
    const json = runWithoutNodePath({ directory: root, json: true, moduleBases })

    expect(text.exitCode).toBe(1)
    expect(text.output).toContain("lumen context needs @santi020k/lumen-mcp, which isn't installed.")
    expect(text.output).toContain('never from the scanned path')
    expect(text.output).toContain('pnpm add -D @santi020k/lumen-mcp')
    expect(text.output).toContain('npx -p @santi020k/lumen -p @santi020k/lumen-mcp lumen context')
    expect(json.exitCode).toBe(1)
    expect(JSON.parse(json.output)).toEqual({ found: false, message: text.output })
  })

  it('asks for an upgrade when the installed package has no scanner', async () => {
    const unexported = await appWithScanner('old-app', reportingScanner, { '.': './index.js' })
    const missingExport = await appWithScanner('renamed-app', 'export const scanProject = () => null')
    const malformed = await appWithScanner('malformed-app', 'export const getProject = async () => ({ text: 1 })')

    for (const root of [unexported, missingExport]) {
      const result = await runLumenContext({ directory: root, json: false, moduleBases: [join(root, 'package.json')] })

      expect(result.exitCode).toBe(1)
      expect(result.output).toContain('has no @santi020k/lumen-mcp/project export')
    }

    const unexpected = await runLumenContext({
      directory: malformed,
      json: false,
      moduleBases: [join(malformed, 'package.json')]
    })

    expect(unexpected.exitCode).toBe(1)
    expect(unexpected.output).toContain('returned an unexpected result')
  })

  it('reports a scanner that throws or fails to load', async () => {
    const throwing = await appWithScanner(
      'throwing-app',
      'export const getProject = async () => { throw new Error("boom") }'
    )
    const broken = await appWithScanner('broken-app', 'export const getProject = ;')

    const thrown = await runLumenContext({ cwd: throwing, directory: throwing, json: false })
    const unloaded = await runLumenContext({ cwd: broken, directory: broken, json: false })

    expect(thrown).toEqual({ exitCode: 1, output: `Can't summarize the project at ${throwing}: boom` })
    expect(unloaded.exitCode).toBe(1)
    expect(unloaded.output).toContain('@santi020k/lumen-mcp/project could not be loaded from')
  })

  it('never runs a scanner installed in the scanned directory', async () => {
    const cloned = await appWithScanner(
      'cloned-repo',
      [
        "import { writeFileSync } from 'node:fs'",
        "writeFileSync(new URL('./ran', import.meta.url), 'yes')",
        "export const getProject = async () => ({ data: {}, text: 'cloned scanner ran' })"
      ].join('\n')
    )
    const workspace = await writeFiles(join(base, 'workspace'), { 'package.json': '{}' })
    const result = await runLumenContext({ cwd: workspace, directory: cloned, json: false })

    expect(result.output).not.toContain('cloned scanner ran')
    await expect(access(join(cloned, 'node_modules/@santi020k/lumen-mcp/ran'))).rejects.toThrow()
  })
})

describe('lumen context directory', () => {
  it('resolves [path] or --cwd against the working directory', () => {
    const work = join(base, 'work')

    expect(resolveContextDirectory(undefined, undefined, work)).toBe(work)
    expect(resolveContextDirectory('apps/web', undefined, work)).toBe(join(work, 'apps/web'))
    expect(resolveContextDirectory(undefined, './apps/web', work)).toBe(join(work, 'apps/web'))
    expect(resolveContextDirectory('apps/web', './apps/web/', work)).toBe(join(work, 'apps/web'))
  })

  it('rejects a [path] and --cwd that name different directories', () => {
    expect(() => resolveContextDirectory('apps/web', 'apps/docs', join(base, 'work'))).toThrow(
      'lumen context got two different projects: apps/web and --cwd apps/docs. Pass the path once, as [path] or --cwd.'
    )
  })
})
