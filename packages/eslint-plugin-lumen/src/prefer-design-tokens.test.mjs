import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { Linter, RuleTester } from 'eslint'

import { preferDesignTokens } from './rules/prefer-design-tokens.js'

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const languageOptions = { parserOptions: { ecmaFeatures: { jsx: true } } }
const colors = {
  color: '--ui-color-ink',
  background: '--ui-color-surface',
  'background-color': '--ui-color-surface',
  border: '--ui-color-line'
}

const color = (property, value) => ({ data: { property, token: colors[property], value }, messageId: 'hardcodedColor' })

/** A spacing or radius finding whose suggestion produces `output`; `output: null` means no suggestion. */
const length = (messageId, property, value, replacement, output) => ({
  data: { property, replacement, value },
  messageId,
  suggestions: output === null ? [] : [{ data: { replacement }, messageId: 'useToken', output }]
})

new RuleTester({ languageOptions }).run('prefer-design-tokens', preferDesignTokens, {
  invalid: [
    {
      code: "<div style={{ padding: '1rem' }} />",
      errors: [
        length('spacing', 'padding', '1rem', 'var(--ui-space-lg)', "<div style={{ padding: 'var(--ui-space-lg)' }} />")
      ]
    },
    {
      code: '<div style={{ marginInline: 16 }} />',
      errors: [
        length(
          'spacing',
          'margin-inline',
          '16px',
          'var(--ui-space-lg)',
          "<div style={{ marginInline: 'var(--ui-space-lg)' }} />"
        )
      ]
    },
    {
      code: '<div style={{ padding: "0 .5rem 1.5REM auto" }} />',
      errors: [
        length(
          'spacing',
          'padding',
          '0 .5rem 1.5REM auto',
          '0 var(--ui-space-sm) var(--ui-space-xl) auto',
          '<div style={{ padding: "0 var(--ui-space-sm) var(--ui-space-xl) auto" }} />'
        )
      ]
    },
    {
      code: "<Box style={{ 'row-gap': '2rem', borderRadius: '6px' }} />",
      errors: [
        length(
          'spacing',
          'row-gap',
          '2rem',
          'var(--ui-space-2xl)',
          "<Box style={{ 'row-gap': 'var(--ui-space-2xl)', borderRadius: '6px' }} />"
        ),
        length(
          'radius',
          'border-radius',
          '6px',
          'var(--ui-radius-sm)',
          "<Box style={{ 'row-gap': '2rem', borderRadius: 'var(--ui-radius-sm)' }} />"
        )
      ]
    },
    {
      code: "<div style={{ color: '#fff', backgroundColor: 'rgb(0 0 0 / 50%)', border: '1px solid #E5E7EB' }} />",
      errors: [
        color('color', '#fff'),
        color('background-color', 'rgb(0 0 0 / 50%)'),
        color('border', '1px solid #E5E7EB')
      ]
    },
    {
      code: "<div style={{ background: 'linear-gradient(oklch(70% 0.1 250), transparent)' }} />",
      errors: [color('background', 'linear-gradient(oklch(70% 0.1 250), transparent)')]
    },
    {
      code: '<div style="color: #111; padding: 8px 12px;" />',
      errors: [
        color('color', '#111'),
        length(
          'spacing',
          'padding',
          '8px 12px',
          'var(--ui-space-sm) var(--ui-space-md)',
          '<div style="color: #111; padding: var(--ui-space-sm) var(--ui-space-md);" />'
        )
      ]
    },
    {
      code: '<div style={`border-radius: 0.625rem`} />',
      errors: [
        length(
          'radius',
          'border-radius',
          '0.625rem',
          'var(--ui-radius)',
          '<div style={`border-radius: var(--ui-radius)`} />'
        )
      ]
    },
    {
      // The escape shifts offsets inside the string, so the finding comes without a suggestion.
      code: "<div style={'margin:\\u0020 1rem'} />",
      errors: [length('spacing', 'margin', '1rem', 'var(--ui-space-lg)', null)]
    }
  ],
  valid: [
    "<div style={{ padding: 'var(--ui-space-lg)', borderRadius: 'var(--ui-radius)' }} />",
    "<div style={{ color: 'hsl(var(--ink))', background: 'hsl(var(--surface))' }} />",
    "<div style={{ background: 'color-mix(in oklch, var(--ui-color-brand) 16%, #fff)' }} />",
    "<div style={{ padding: 0, margin: '0', gap: '0rem', marginInline: 'auto' }} />",
    "<div style={{ padding: '10px', margin: '1rem 10px', gap: '1em' }} />",
    "<div style={{ padding: '1rem !important', margin: 'calc(1rem + 2px)' }} />",
    '<div style={{ margin: -16 }} />',
    '<div style={{ padding: size, gap: theme.gap }} />',
    "<div style={{ [key]: '1rem' }} />",
    '<div style={{ padding }} />',
    `<div style={{ ...base, padding: \`\${n}rem\` }} />`,
    '<div style={styles} />',
    "<div style={{ width: '1rem', fontSize: '16px', lineHeight: '#fff' }} />",
    "<div style={{ background: 'url(#gradient)' }} />",
    "<div style={{ color: 'red', borderColor: 'transparent', fill: 'currentColor' }} />",
    "<div style={{ color: '#ffff1', outlineColor: '#123g', caretColor: 'a#fff' }} />",
    "<div style={{ '--accent': '#f00', '--gap': '1rem' }} />",
    '<div style="width: 1rem; font-size: 16px" />',
    '<div data-style={{ padding: "1rem" }} className="p-4 text-[#fff]" />',
    "const style = { padding: '1rem', color: '#fff' }"
  ]
})

describe('prefer-design-tokens style strings', () => {
  it('suggests string fixes without SourceCode#getRange, which ESLint 9.0 to 9.7 lack', () => {
    /** @type {import('eslint').Rule.RuleModule} */
    const legacy = {
      ...preferDesignTokens,
      create(context) {
        const sourceCode = new Proxy(context.sourceCode, {
          get(target, key) {
            if (key === 'getRange') throw new Error('SourceCode#getRange is unavailable before ESLint 9.8')
            const value = Reflect.get(target, key)
            return typeof value === 'function' ? value.bind(target) : value
          }
        })
        return preferDesignTokens.create(Object.create(context, { sourceCode: { value: sourceCode } }))
      }
    }
    const code = 'const view = <div style="color: #111; padding: 8px 12px;" />'
    const config = {
      languageOptions,
      plugins: { lumen: { rules: { 'prefer-design-tokens': legacy } } },
      rules: { 'lumen/prefer-design-tokens': 'warn' }
    }
    const messages = new Linter().verify(code, [config], 'page.js')

    assert.deepEqual(
      messages.map(({ messageId }) => messageId),
      ['hardcodedColor', 'spacing']
    )
    const [fix] = messages[1].suggestions.map(suggestion => suggestion.fix)

    assert.equal(
      code.slice(0, fix.range[0]) + fix.text + code.slice(fix.range[1]),
      'const view = <div style="color: #111; padding: var(--ui-space-sm) var(--ui-space-md);" />'
    )
  })

  it('scans an adversarially long style string in linear time', () => {
    const code = `<div style="${'::;'.repeat(50_000)}color: ${'#'.repeat(50_000)}${' a'.repeat(50_000)}; padding: ${'1rem '.repeat(50_000)}x" />`
    const config = {
      languageOptions,
      plugins: { lumen: { rules: { 'prefer-design-tokens': preferDesignTokens } } },
      rules: { 'lumen/prefer-design-tokens': 'warn' }
    }
    const started = performance.now()
    const messages = new Linter().verify(code, [config], 'page.js')

    assert.deepEqual(messages, [])
    assert.ok(performance.now() - started < 5000)
  })
})
