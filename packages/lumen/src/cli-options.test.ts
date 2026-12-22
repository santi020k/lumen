import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { describe, expect, test as it } from 'vitest'

import { parseCliOptions, resolveAuditRenderedCwd } from './cli-options.js'

const execFileAsync = promisify(execFile)
const binPath = fileURLToPath(new URL('../bin/lumen.mjs', import.meta.url))
const distCliPath = fileURLToPath(new URL('../dist/cli.js', import.meta.url))

describe('CLI option validation', () => {
  it('previews a scoped icon codemod by default and requires an explicit apply', () => {
    const argv = ['codemod', 'react-native-icons', '--cwd', './mobile', '--json']

    expect(parseCliOptions(argv)).toMatchObject({ apply: false, cwd: './mobile', json: true })
    expect(parseCliOptions([...argv, '--apply'])).toMatchObject({ apply: true })
    expect(() => parseCliOptions([...argv, '--apply', '--dry-run'])).toThrow('either --dry-run or --apply')
    expect(() => parseCliOptions(['rollout', '--apply', '--dry-run'])).toThrow('either --dry-run or --apply')
  })

  it.each([
    ['other'],
    ['react-native-icons', '../elsewhere'],
    ['react-native-icons', '--cwd=elsewhere'],
    ['react-native-icons', '--cwd', 'mobile', '--cwd', 'other'],
    ['react-native-icons', '--force']
  ])('rejects ambiguous codemod apply arguments %#', (...args) => {
    expect(() => parseCliOptions(['codemod', ...args, '--apply'])).toThrow('Usage: lumen codemod')
  })

  it('audit-tokens uses --cwd instead of treating --cwd as a filename', () => {
    const parsed = parseCliOptions(['audit-tokens', '--cwd', './src'])

    expect(parsed.name).toBeUndefined()
    expect(parsed.cwd).toBe('./src')
  })

  it('collects every add name around flags and their values', () => {
    const parsed = parseCliOptions([
      'add',
      'dashboard-shell',
      '--target',
      'react',
      'records-workbench',
      '--cwd',
      'app',
      '--dry-run',
      'form-dialog',
      '--json'
    ])

    expect(parsed.name).toBe('dashboard-shell')
    expect(parsed.names).toEqual(['dashboard-shell', 'records-workbench', 'form-dialog'])
    expect(parsed.targetValue).toBe('react')
    expect(parsed.json).toBe(true)
    expect(parseCliOptions(['list', 'recipes', '--target', 'react']).names).toEqual(['recipes'])
    expect(parseCliOptions(['add']).names).toEqual([])
  })

  it('preserves first value for duplicate valid scalar flags while accumulating --exclude', () => {
    const parsed = parseCliOptions([
      'rollout',
      '--cwd',
      'first-cwd',
      '--cwd',
      'second-cwd',
      '--report',
      'first.json',
      '--report',
      'second.json',
      '--exclude',
      'a',
      '--exclude',
      'b'
    ])

    expect(parsed.cwd).toBe('first-cwd')
    expect(parsed.reportPath).toBe('first.json')
    expect(parsed.excludeValues).toEqual(['a', 'b'])
    expect(resolveAuditRenderedCwd(['audit-rendered', '--cwd', 'first-cwd', '--cwd', 'second-cwd'])).toBe('first-cwd')
  })

  it('rejects repeated required-value flags when any occurrence is missing or flag-shaped', () => {
    expect(() => parseCliOptions(['rollout', '--report', 'valid.json', '--report', '--apply'])).toThrow(
      'Provide a path after --report.'
    )
    expect(() => parseCliOptions(['add', 'Button', '--cwd', 'a', '--cwd'])).toThrow('Provide a path after --cwd.')
  })

  it.each([
    [['rollout', '--report', '--apply'], 'Provide a path after --report.'],
    [['rollout', '--report'], 'Provide a path after --report.'],
    [['add', 'Button', '--cwd', '--dry-run'], 'Provide a path after --cwd.'],
    [['add', 'Button', '--registry', '--dry-run'], 'Provide a path or URL after --registry.'],
    [['add', 'Button', '--registry-token', '--apply'], 'Provide a token after --registry-token.'],
    [['rollout', '--exclude', '--apply'], 'Provide a path after --exclude.'],
    [['init', '--framework', '--tailwind'], 'Missing or invalid framework. Use --framework astro, react, or elements.']
  ])('rejects missing or flag-shaped value for %j', (argv, expected) => {
    expect(() => parseCliOptions(argv)).toThrow(expected)
  })

  it('parses Create options without treating their values as positional arguments', () => {
    const parsed = parseCliOptions([
      'create',
      '--config',
      'theme.json',
      '--framework',
      'react-native',
      '--theme',
      'glass',
      '--template',
      'blank',
      '--scheme',
      'dark',
      '--hue',
      '180',
      '--accent-hue',
      '40',
      '--cwd',
      'app'
    ])

    expect(parsed.name).toBeUndefined()
    expect(parsed.rollout.repositories).toEqual([process.cwd()])
    expect(parsed.cwd).toBe('app')
    expect(parsed.create).toEqual({
      configPath: 'theme.json',
      choices: {
        framework: 'react-native',
        theme: 'glass',
        template: 'blank',
        scheme: 'dark',
        hue: '180',
        accentHue: '40'
      }
    })
  })

  it.each(['--config', '--theme', '--template', '--scheme', '--hue', '--accent-hue'])(
    'validates every occurrence of Create option %s',
    flag => {
      expect(() => parseCliOptions(['create', flag, 'valid', flag])).toThrow()
      expect(() => parseCliOptions(['create', flag, 'valid', flag, '--dry-run'])).toThrow()
    }
  )

  it('keeps the first valid Create scalar and leaves omitted config-file overrides absent', () => {
    expect(parseCliOptions(['create', '--theme', 'glass', '--theme', 'paper']).create.choices).toEqual({
      theme: 'glass'
    })
    expect(parseCliOptions(['create', '--config', 'first.json', '--config', 'second.json']).create).toEqual({
      configPath: 'first.json',
      choices: {}
    })
  })

  it('does not echo registry token values on validation errors', () => {
    const secret = 'secret-lumen-token-value'

    expect(() => parseCliOptions(['add', 'Button', '--registry-token', secret, '--cwd', '--dry-run'])).toThrow(
      'Provide a path after --cwd.'
    )
    expect(() => parseCliOptions(['add', 'Button', '--registry-token', secret, '--cwd', '--dry-run'])).not.toThrow(
      secret
    )
  })

  it('audit-rendered passes its own flags through while validating --cwd', () => {
    expect(
      resolveAuditRenderedCwd(['audit-rendered', 'http://127.0.0.1:4321', '--build-report', 'r.json'])
    ).toBeUndefined()
    expect(resolveAuditRenderedCwd(['audit-rendered', 'http://127.0.0.1:4321', '--cwd', './app'])).toBe('./app')
    expect(() => resolveAuditRenderedCwd(['audit-rendered', '--cwd'])).toThrow('Provide a path after --cwd.')
  })

  it.skipIf(!existsSync(distCliPath))(
    'Create CLI reads configuration, applies overrides, and writes a new starter',
    async () => {
      const root = await mkdtemp(join(tmpdir(), 'lumen-cli-create-'))
      const destination = join(root, 'starter')
      const configPath = join(root, 'config.json')

      try {
        await writeFile(
          configPath,
          JSON.stringify({ schemaVersion: 1, framework: 'react', theme: 'paper', scheme: 'dark' })
        )

        await execFileAsync(process.execPath, [
          binPath,
          'create',
          '--config',
          configPath,
          '--theme',
          'glass',
          '--cwd',
          destination
        ])

        const saved: unknown = JSON.parse(await readFile(join(destination, 'lumen-create.json'), 'utf8'))

        expect(saved).toMatchObject({ framework: 'react', theme: 'glass', scheme: 'dark' })
        expect(await readFile(join(destination, 'package.json'), 'utf8')).toContain('@santi020k/lumen-react')

        for (const flag of ['--force', '--merge']) {
          await expect(
            execFileAsync(process.execPath, [binPath, 'create', '--cwd', destination, flag])
          ).rejects.toThrow('Lumen Create never overwrites files.')
        }

        await expect(
          execFileAsync(process.execPath, [binPath, 'create', '--theme', 'paper', '--theme', '--dry-run'])
        ).rejects.toThrow('Missing value for --theme.')
      } finally {
        await rm(root, { recursive: true, force: true })
      }
    },
    // Four CLI processes start here; on a loaded machine each can take more than a second.
    30_000
  )

  it.skipIf(!existsSync(distCliPath))(
    'bin/lumen.mjs runs help and rejects invalid args',
    async () => {
      const { stdout } = await execFileAsync(process.execPath, [binPath, 'help'])

      expect(stdout).toContain('Lumen registry helper')

      await expect(execFileAsync(process.execPath, [binPath, 'rollout', '--report', '--apply'])).rejects.toMatchObject({
        code: 1
      })
    },
    // Two CLI processes start here; on a loaded machine, such as a parallel pre-push run, each can take
    // more than the default five seconds allows.
    30_000
  )

  it.skipIf(!existsSync(distCliPath))('help lists the icon codemod and retires versioned migrations', async () => {
    const { stdout } = await execFileAsync(process.execPath, [binPath, 'help'])

    expect(stdout).toContain('lumen codemod react-native-icons')
    expect(stdout).toContain('Retired in Lumen 7')
    expect(stdout).not.toContain('lumen migrate v5')
    expect(stdout).not.toContain('--dependencies')
  })

  it.skipIf(!existsSync(distCliPath))('explains how to upgrade without a general migration', async () => {
    await expect(execFileAsync(process.execPath, [binPath, 'migrate', 'v7', '--dry-run'])).rejects.toThrow(
      'run lumen doctor and lumen audit-consumer . --version 7.0.0'
    )
  })

  it.skipIf(!existsSync(distCliPath)).each([
    ['v2', 5],
    ['v3', 5],
    ['v4', 5],
    ['v5', 6]
  ])('points the removed %s migration to the Lumen %i CLI', async (version, cliMajor) => {
    await expect(execFileAsync(process.execPath, [binPath, 'migrate', version, '--dry-run'])).rejects.toThrow(
      `npx @santi020k/lumen@${cliMajor} migrate ${version} --dry-run`
    )
  })
})
