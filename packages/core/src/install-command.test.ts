// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'

import { bindLumenInstallManagers, formatLumenInstallCommand, lumenPackageManagers } from './install-command.js'

test('formats package arguments without copying the prompt or losing flags', () => {
  expect(lumenPackageManagers.map(manager => formatLumenInstallCommand(' a b ', manager))).toEqual([
    'pnpm add a b',
    'npm install a b',
    'yarn add a b',
    'bun add a b'
  ])
  expect(formatLumenInstallCommand('a', 'npm', 'dev')).toBe('npm install -D a')
  expect(lumenPackageManagers.map(manager => formatLumenInstallCommand('a --help', manager, 'exec'))).toEqual([
    'pnpm dlx a --help',
    'npx a --help',
    'yarn dlx a --help',
    'bunx a --help'
  ])
  expect(formatLumenInstallCommand('  ', 'pnpm')).toBe('')
})

test('shares one preference across commands and releases each subscriber on disconnect', () => {
  const page = document.implementation.createHTMLDocument()
  const first = page.createElement('span')
  const second = page.createElement('span')
  const change = vi.fn()
  const stop = bindLumenInstallManagers(first, change)
  const disconnect = bindLumenInstallManagers(second, vi.fn())

  expect(first.querySelector('[aria-pressed="true"]')?.textContent).toBe('pnpm')
  second.querySelectorAll('button')[1]?.click()
  expect(change).toHaveBeenLastCalledWith('npm')
  expect(first.querySelector('[aria-pressed="true"]')?.textContent).toBe('npm')
  stop()
  second.querySelectorAll('button')[3]?.click()
  expect(change).toHaveBeenCalledTimes(2)
  disconnect()
})
