import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, test } from 'vitest'

const starters = ['saas', 'commerce', 'finance'] as const

const readStarter = (name: (typeof starters)[number]) =>
  readFile(resolve(import.meta.dirname, `../templates/starters/${name}/src/lumen/${name}.tsx`), 'utf8')

const importSources = (source: string): string[] =>
  [...source.matchAll(/from '([^']+)'/gu)].map(([, from]) => from ?? '')

describe.each(starters)('%s starter app', name => {
  test('exports StarterApp with a starter-app root', async () => {
    const source = await readStarter(name)

    expect(source).toMatch(/export const StarterApp = \(\) =>/u)
    expect(source).toContain('className="starter-app"')
    expect(source).toContain(`data-starter="${name}"`)
  })

  test('imports only React and public Lumen packages, without stylesheets', async () => {
    const source = await readStarter(name)
    const sources = importSources(source)

    expect(sources.length).toBeGreaterThan(0)
    const allowed = new Set([
      'react',
      '@santi020k/lumen-react',
      '@santi020k/lumen-core',
      '@santi020k/lumen-react/form-controls'
    ])

    expect(sources.every(from => allowed.has(from))).toBe(true)
    expect(sources).toContain('@santi020k/lumen-react/form-controls')
    expect(source).toMatch(/<Form\s+preset=/u)
    expect(source).toContain('<TextField')
    expect(source).toContain('<SelectField')
    expect(source).not.toMatch(/import '[^']*\.css'/u)
  })

  test('offers a reset and an announced status region', async () => {
    const source = await readStarter(name)

    expect(source).toContain('Reset demo')
    expect(source).toMatch(/aria-live="polite"[^>]*role="status"/u)
  })

  test('uses local fixtures only', async () => {
    const source = await readStarter(name)

    expect(source).not.toMatch(/\bfetch\(|XMLHttpRequest|localStorage|sessionStorage|https?:\/\//u)
  })
})

test('the SaaS sign-in never collects a password', async () => {
  const source = await readStarter('saas')

  expect(source).not.toMatch(/type="password"|PasswordField|autoComplete="(current|new)-password"/u)
  expect(source).toContain('never asks for or stores a password')
})

test('the commerce checkout collects no payment card details', async () => {
  const source = await readStarter('commerce')

  expect(source).not.toMatch(/cc-number|cc-csc|card number/iu)
  expect(source).toContain('Place order')
  expect(source).toMatch(/Order \{order\.id\} confirmed/u)
})

test('the finance starter uses AmountField, integer cents and formula-safe CSV', async () => {
  const source = await readStarter('finance')

  expect(source).toContain('<AmountField')
  expect(source).toContain('const decimalToCents')
  expect(source).toMatch(/\^\[=\+\\-@\\t\\r\]/u)
  expect(source).toContain("replaceAll('\"', '\"\"')")
  expect(source).toContain('URL.revokeObjectURL')
})
