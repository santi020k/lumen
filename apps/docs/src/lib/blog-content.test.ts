import { describe, expect, test as it } from 'vitest'

import {
  countBlogWords,
  extractCodeFences,
  getCodeLanguageLabel,
  splitBlogBlocks,
  splitBlogSections
} from './blog-content'

describe('splitBlogSections', () => {
  it('keeps the introduction and splits each second-level section with its id', () => {
    const { intro, sections } = splitBlogSections(
      '<p>Intro.</p><h2 id="roles">Roles, <code>not</code> colors</h2><p>One.</p><h3 id="sub">Sub</h3><p>Two.</p><h2 id="end">End</h2><p>Three.</p>'
    )

    expect(intro).toBe('<p>Intro.</p>')
    expect(sections).toEqual([
      {
        bodyHtml: '<p>One.</p><h3 id="sub">Sub</h3><p>Two.</p>',
        headingHtml: 'Roles, <code>not</code> colors',
        id: 'roles'
      },
      { bodyHtml: '<p>Three.</p>', headingHtml: 'End', id: 'end' }
    ])
  })

  it('returns the whole body as the introduction when there are no sections', () => {
    expect(splitBlogSections('<p>Only prose.</p>')).toEqual({ intro: '<p>Only prose.</p>', sections: [] })
  })

  it('ignores escaped heading markup inside code samples', () => {
    const { sections } = splitBlogSections('<h2 id="a">A</h2><pre><code>&lt;h2&gt;title&lt;/h2&gt;</code></pre>')

    expect(sections).toHaveLength(1)
    expect(sections[0]?.bodyHtml).toBe('<pre><code>&lt;h2&gt;title&lt;/h2&gt;</code></pre>')
  })

  it('rejects headings without an id or a closing tag', () => {
    expect(() => splitBlogSections('<h2>Missing id</h2>')).toThrow('has no id')
    expect(() => splitBlogSections('<h2 id="open">Never closed')).toThrow('is not closed')
  })

  it('splits adversarially long input in linear time', () => {
    const html = '<h2 id="s">S</h2><p>x</p>'.repeat(20_000)

    expect(splitBlogSections(html).sections).toHaveLength(20_000)
  })
})

describe('countBlogWords', () => {
  it('counts prose words and skips fenced code and bare Markdown syntax', () => {
    const markdown = ['## Two words', '', 'One, two - three.', '```css', '.a { color: red; }', '```', '- item'].join(
      '\n'
    )

    expect(countBlogWords(markdown)).toBe(6)
  })

  it('returns zero for empty input', () => {
    expect(countBlogWords('')).toBe(0)
  })
})

describe('extractCodeFences', () => {
  it('returns each fence with its language and exact source, in order', () => {
    const markdown = [
      'Intro',
      '```css',
      '.a {',
      '  color: red;',
      '}',
      '```',
      'Text',
      '```tsx title',
      'const x = 1',
      '```'
    ].join('\n')

    expect(extractCodeFences(markdown)).toEqual([
      { code: '.a {\n  color: red;\n}', language: 'css' },
      { code: 'const x = 1', language: 'tsx' }
    ])
  })

  it('keeps fence markers inside a fence body out of the language and drops an unclosed fence', () => {
    expect(extractCodeFences('```\nplain\n```')).toEqual([{ code: 'plain', language: '' }])
    expect(extractCodeFences('```json\n{')).toEqual([])
  })
})

describe('splitBlogBlocks', () => {
  const fences = [
    { code: 'a', language: 'css' },
    { code: 'b', language: 'swift' }
  ]

  it('pairs each highlighted block with the next fence and keeps the prose around it', () => {
    const cursor = { next: 0 }
    const blocks = splitBlogBlocks('<p>One</p><pre class="x"><code>a</code></pre><p>Two</p>', fences, cursor)

    expect(blocks).toEqual([
      { html: '<p>One</p>', kind: 'html' },
      { code: 'a', html: '<pre class="x"><code>a</code></pre>', kind: 'code', label: 'CSS', language: 'css' },
      { html: '<p>Two</p>', kind: 'html' }
    ])
    expect(cursor.next).toBe(1)
    expect(splitBlogBlocks('<pre>b</pre>', fences, cursor)[0]).toMatchObject({ code: 'b', label: 'Swift' })
  })

  it('leaves a block without a matching fence as plain HTML', () => {
    expect(splitBlogBlocks('<pre>z</pre>', [], { next: 0 })).toEqual([{ html: '<pre>z</pre>', kind: 'html' }])
  })

  it('returns prose untouched when there is no code', () => {
    expect(splitBlogBlocks('<p>Only</p>', fences, { next: 0 })).toEqual([{ html: '<p>Only</p>', kind: 'html' }])
    expect(splitBlogBlocks('', fences, { next: 0 })).toEqual([])
  })
})

describe('getCodeLanguageLabel', () => {
  it('names known languages and falls back for the rest', () => {
    expect(getCodeLanguageLabel('tsx')).toBe('TSX')
    expect(getCodeLanguageLabel('kotlin')).toBe('Kotlin')
    expect(getCodeLanguageLabel('yaml')).toBe('YAML')
    expect(getCodeLanguageLabel('')).toBe('Code')
  })
})
