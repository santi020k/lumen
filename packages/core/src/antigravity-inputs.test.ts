import { expect, test } from 'vitest'

import { normalizeLumenCode, tokenizeLumenCode } from './code.js'
import { registerLumenIconPack, renderLumenIconSvg, resolveLumenIconName } from './icons.js'
import { parseThemeCss } from './theme.js'

test.each(['constructor', 'toString', '__proto__'])('rejects inherited icon names: %s', name => {
  expect(resolveLumenIconName(name)).toBeUndefined()
  expect(renderLumenIconSvg(name)).toBe('')
})

test('keeps tag-free HTML prose without syntax colors', () => {
  expect(tokenizeLumenCode('Hello World', 'html').every(token => token.kind === undefined)).toBe(true)
  expect(
    tokenizeLumenCode('Hello World', 'html')
      .map(token => token.value)
      .join('')
  ).toBe('Hello World')
})

test('preserves markup attribute classification after > inside quoted attribute values', () => {
  const tokens = tokenizeLumenCode('<div title="a > b" data-expr=\'x > y\' class="hero">Hello</div>', 'html')

  expect(tokens.find(token => token.value === 'div')?.kind).toBe('keyword')
  expect(tokens.find(token => token.value === 'title')?.kind).toBe('type')
  expect(tokens.find(token => token.value === 'data-expr')?.kind).toBe('type')
  expect(tokens.find(token => token.value === 'class')?.kind).toBe('type')
  expect(tokens.find(token => token.value === 'Hello')?.kind).toBeUndefined()
})

test('tokenizes adversarial long YAML, Markdown, and Markup inputs in linear time', () => {
  const start = performance.now()
  const yamlSource = 'a.'.repeat(25_000)
  const escapedQuotes = '\\"'.repeat(20_000)
  const markdownBrackets = '[a'.repeat(25_000)
  const markdownLinks = '[a](b'.repeat(25_000)
  const markupAttributes = `<div ${'a '.repeat(25_000)}>`

  expect(
    tokenizeLumenCode(yamlSource, 'yaml')
      .map(token => token.value)
      .join('')
  ).toBe(yamlSource)
  expect(
    tokenizeLumenCode(escapedQuotes, 'yaml')
      .map(token => token.value)
      .join('')
  ).toBe(escapedQuotes)
  expect(
    tokenizeLumenCode(escapedQuotes, 'html')
      .map(token => token.value)
      .join('')
  ).toBe(escapedQuotes)
  expect(
    tokenizeLumenCode(markdownBrackets, 'markdown')
      .map(token => token.value)
      .join('')
  ).toBe(markdownBrackets)
  expect(
    tokenizeLumenCode(markdownLinks, 'markdown')
      .map(token => token.value)
      .join('')
  ).toBe(markdownLinks)
  expect(tokenizeLumenCode(markupAttributes, 'html').at(-1)?.kind).toBe('symbol')
  expect(performance.now() - start).toBeLessThan(1_000)
})

test('preserves EOF inline code, unmatched delimiters, Unicode whitespace, and contiguous token offsets', () => {
  const eofMarkdown = '## Install\nUse `pnpm add`'
  const eofMarkdownTokens = tokenizeLumenCode(eofMarkdown, 'markdown')

  expect(eofMarkdownTokens.find(token => token.value === '`pnpm add`')?.kind).toBe('string')
  expect(eofMarkdownTokens.map(token => token.value).join('')).toBe(eofMarkdown)

  const unmatchedSamples = [
    ['```unclosed fence\n`inline`\n<!-- unclosed comment', 'markdown'],
    ['<!-- unclosed comment <div>ok</div>', 'html'],
    ['"unclosed \\"quote\\" and more', 'yaml']
  ] as const

  for (const [sample, language] of unmatchedSamples) {
    const tokens = tokenizeLumenCode(sample, language)
    let expectedStart = 0

    for (const token of tokens) {
      expect(token.start).toBe(expectedStart)
      expectedStart += token.value.length
    }

    expect(tokens.map(token => token.value).join('')).toBe(sample)
  }

  const nbspJsonTokens = tokenizeLumenCode('{"enabled"\u00A0: true}', 'json5')
  const nbspYamlTokens = tokenizeLumenCode('name\u00A0: Astro', 'yaml')
  const nbspMarkdownTokens = tokenizeLumenCode('##\u00A0Heading\n-\u00A0Item', 'markdown')

  expect(nbspJsonTokens.find(token => token.value === '"enabled"')?.kind).toBe('keyword')
  expect(nbspYamlTokens.find(token => token.value === 'name')?.kind).toBe('keyword')
  expect(nbspMarkdownTokens.find(token => token.value === '##')?.kind).toBe('keyword')
  expect(nbspMarkdownTokens.find(token => token.value === '-\u00A0')?.kind).toBe('symbol')
})

test('parses exact theme custom properties linearly across Unicode, escaped, and unterminated inputs', () => {
  const start = performance.now()

  expect(parseThemeCss(`--brand: ${' '.repeat(100_000)}`)).toEqual({})
  expect(parseThemeCss(`${'--brand: 10\n'.repeat(25_000)}--accent: 168 76% 36%;`)).toEqual({
    brand: `${'10\n--brand: '.repeat(24_999)}10\n--accent: 168 76% 36%`
  })
  expect(performance.now() - start).toBeLessThan(500)

  expect(
    parseThemeCss(
      [
        ':root {',
        '  --custom--brand: 0 100% 50%;',
        '  --café--brand: 0 100% 50%;',
        '  --foo\\--brand: 0 100% 50%;',
        '  --\\62 rand: 0 100% 50%;',
        '  ---brand: 0 100% 50%;',
        '  --brand: 221 83% 53%;',
        '  --brand: 120 50% 40%;',
        '}'
      ].join('\n')
    )
  ).toEqual({
    brand: '221 83% 53%'
  })

  expect(parseThemeCss(':root { --brand:   ; --brand: 221 83% 53%; }')).toEqual({
    brand: ''
  })
})

test('rejects inherited names in registered icon packs', () => {
  registerLumenIconPack('audit-pack', {})
  expect(resolveLumenIconName('audit-pack:constructor')).toBeUndefined()
  expect(renderLumenIconSvg('audit-pack:constructor')).toBe('')
})

test('tokenizes closed and adversarial unclosed block comments linearly', () => {
  for (const language of ['ts', 'json', 'sql'] as const) {
    const simpleTokens = tokenizeLumenCode('/* a */', language)
    const starTokens = tokenizeLumenCode('/***/', language)
    const unclosedSlashTokens = tokenizeLumenCode('/*/', language)

    expect(simpleTokens).toEqual([{ kind: 'comment', start: 0, value: '/* a */' }])
    expect(starTokens).toEqual([{ kind: 'comment', start: 0, value: '/***/' }])
    expect(unclosedSlashTokens.map(token => token.value).join('')).toBe('/*/')

    let expectedStart = 0

    for (const token of unclosedSlashTokens) {
      expect(token.start).toBe(expectedStart)
      expectedStart += token.value.length
    }
  }

  expect(tokenizeLumenCode('--[[ a ]]', 'lua')).toEqual([{ kind: 'comment', start: 0, value: '--[[ a ]]' }])

  const start = performance.now()
  const unclosedBlock = '/* '.repeat(25_000)
  const unclosedLua = '--[[\n'.repeat(25_000)

  for (const language of ['ts', 'json', 'sql'] as const) {
    const tokens = tokenizeLumenCode(unclosedBlock, language)
    let expectedStart = 0

    for (const token of tokens) {
      expect(token.start).toBe(expectedStart)
      expectedStart += token.value.length
    }

    expect(tokens.map(token => token.value).join('')).toBe(unclosedBlock)
  }

  const luaTokens = tokenizeLumenCode(unclosedLua, 'lua')
  let luaExpectedStart = 0

  for (const token of luaTokens) {
    expect(token.start).toBe(luaExpectedStart)
    luaExpectedStart += token.value.length
  }

  // The tokenizer works on normalized source, which drops the trailing blank line.
  expect(luaTokens.map(token => token.value).join('')).toBe(normalizeLumenCode(unclosedLua))
  expect(performance.now() - start).toBeLessThan(1_000)
})

test('keeps Markdown line-start matchers within a single line in linear time', () => {
  const blankLineList = tokenizeLumenCode('Intro\n  \n\n- item', 'markdown')

  expect(blankLineList.find(token => token.kind === 'symbol')).toEqual({
    kind: 'symbol',
    start: 10,
    value: '- '
  })

  const newlineAfterDash = tokenizeLumenCode('-\nNext', 'markdown')

  expect(newlineAfterDash.some(token => token.kind === 'symbol')).toBe(false)
  expect(newlineAfterDash.map(token => token.value).join('')).toBe('-\nNext')

  const blockquoteNewline = tokenizeLumenCode('>\nNext', 'markdown')

  expect(blockquoteNewline.find(token => token.kind === 'symbol')).toEqual({
    kind: 'symbol',
    start: 0,
    value: '>'
  })

  const start = performance.now()
  // A leading line keeps the whitespace-only lines inside the source, since normalization trims
  // blank edge lines.
  const adversarial = `Intro\n${' \n'.repeat(25_000)}- item`
  const tokens = tokenizeLumenCode(adversarial, 'markdown')

  expect(tokens.map(token => token.value).join('')).toBe(normalizeLumenCode(adversarial))
  expect(tokens.at(-2)).toMatchObject({ kind: 'symbol', value: '- ' })
  expect(performance.now() - start).toBeLessThan(1_000)
})

test('ignores commented or quoted CSS theme declarations and preserves quoted semicolons', () => {
  expect(
    parseThemeCss(
      [
        ':root {',
        '  /* --brand: 0 100% 50%; */',
        '  --ui-font: "A;B", sans-serif;',
        '  content: "--brand: 0 100% 50%;";',
        '  --brand: 221 83% 53%;',
        '}'
      ].join('\n')
    )
  ).toEqual({
    brand: '221 83% 53%',
    'ui-font': '"A;B", sans-serif'
  })

  const start = performance.now()

  expect(parseThemeCss('/* '.repeat(25_000))).toEqual({})
  expect(parseThemeCss('" '.repeat(25_000))).toEqual({})
  expect(performance.now() - start).toBeLessThan(500)
})

test('treats only word-initial dashes as shell flags', () => {
  const tokens = tokenizeLumenCode('pnpm add @santi020k/lumen-astro --save-dev -D ./my-file.ts', 'bash')
  const flags = tokens.filter(token => token.kind === 'type').map(token => token.value)

  expect(flags).toEqual(['--save-dev', '-D'])
  expect(tokens.some(token => token.value === '-astro')).toBe(false)
  expect(tokens.some(token => token.value === '-file')).toBe(false)
})

test('tokenizes long hyphenated shell words in linear time', () => {
  const word = `a${'-b'.repeat(20000)}`
  const started = performance.now()
  const tokens = tokenizeLumenCode(`echo ${word} --flag`, 'bash')

  expect(tokens.filter(token => token.kind === 'type').map(token => token.value)).toEqual(['--flag'])
  expect(performance.now() - started).toBeLessThan(1000)
})
