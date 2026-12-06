import { describe, expect, test as it } from 'vitest'

import {
  type LumenRichTextDocument,
  normalizeLumenRichTextSelection,
  replaceLumenRichText,
  toggleLumenRichTextFormat
} from './rich-text-recipes.js'

describe('portable rich text edits', () => {
  it('formats only the selection and preserves overlapping formats', () => {
    const original = { text: 'hello world', spans: [{ start: 0, end: 5, format: 'italic' as const }] }
    const bold = toggleLumenRichTextFormat(original, { start: 1, end: 4 }, 'bold')
    expect(bold.spans).toEqual([...original.spans, { start: 1, end: 4, format: 'bold' }])
    expect(toggleLumenRichTextFormat(bold, { start: 2, end: 3 }, 'bold').spans).toEqual([
      ...original.spans,
      { start: 1, end: 2, format: 'bold' },
      { start: 3, end: 4, format: 'bold' }
    ])
    expect(original.spans).toHaveLength(1)
  })
  it('does not rewrite the document for a caret and clamps reversed invalid ranges', () => {
    const document = { text: 'abc', spans: [] }
    expect(toggleLumenRichTextFormat(document, { start: 1, end: 1 }, 'bold')).toBe(document)
    expect(normalizeLumenRichTextSelection('abc', { start: 9, end: -2 })).toEqual({ start: 0, end: 3 })
    expect(normalizeLumenRichTextSelection('abc', { start: Number.NaN, end: Number.POSITIVE_INFINITY })).toEqual({
      start: 0,
      end: 0
    })
  })
  it('preserves formatting across insertion, deletion, emoji and replacement', () => {
    const document = { text: 'ab😀cd', spans: [{ start: 2, end: 4, format: 'bold' as const }] }
    expect(replaceLumenRichText(document, 'xab😀cd').spans).toEqual([{ start: 3, end: 5, format: 'bold' }])
    expect(replaceLumenRichText(document, 'abcd').spans).toEqual([])
    expect(replaceLumenRichText(document, 'abOKcd').spans).toEqual([{ start: 2, end: 4, format: 'bold' }])
  })

  it('rejects malformed span ranges before moving or toggling their offsets', () => {
    const original: LumenRichTextDocument = {
      text: 'abc',
      spans: [
        { start: -1, end: 1, format: 'bold' },
        { start: 0, end: -1, format: 'bold' },
        { start: 0.5, end: 2, format: 'bold' },
        { start: 0, end: 1.5, format: 'italic' },
        { start: Number.NaN, end: 1, format: 'italic' },
        { start: 0, end: Number.POSITIVE_INFINITY, format: 'underline' },
        { start: Number.NEGATIVE_INFINITY, end: 1, format: 'bold' },
        { start: 2, end: 1, format: 'underline' },
        { start: 1, end: 1, format: 'bold' },
        { start: 0, end: Number.MAX_SAFE_INTEGER, format: 'bold' },
        { start: 3, end: 4, format: 'italic' },
        { start: 0, end: 1, format: 'italic' }
      ]
    }
    expect(replaceLumenRichText(original, 'abcd').spans).toEqual([{ start: 0, end: 1, format: 'italic' }])
    expect(replaceLumenRichText(original, '').spans).toEqual([])
    expect(toggleLumenRichTextFormat(original, { start: 0, end: 3 }, 'bold').spans).toEqual([
      { start: 0, end: 1, format: 'italic' },
      { start: 0, end: 3, format: 'bold' }
    ])
    expect(original.spans).toHaveLength(12)
  })

  it('keeps a long pasted document and its distant valid spans intact', () => {
    const text = `${'a'.repeat(100_000)}😀`
    const original: LumenRichTextDocument = {
      text,
      spans: [
        { start: 100_000, end: 100_002, format: 'bold' },
        { start: 0, end: Number.MAX_VALUE, format: 'italic' }
      ]
    }
    expect(replaceLumenRichText(original, `prefix ${text}`)).toEqual({
      text: `prefix ${text}`,
      spans: [{ start: 100_007, end: 100_009, format: 'bold' }]
    })
  })
})
