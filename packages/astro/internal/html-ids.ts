// Elements whose content is raw text: markup-like text inside them is copied unchanged.
const rawTextElements = new Set(['iframe', 'noscript', 'script', 'style', 'textarea', 'title'])
const isAsciiLetter = (character: string): boolean => (character >= 'a' && character <= 'z') || (character >= 'A' && character <= 'Z')

const isSpace = (character: string): boolean => (
  character === ' ' || character === '\t' || character === '\n' || character === '\f' || character === '\r'
)

const endsName = (character: string): boolean => character === '' || isSpace(character) || character === '/' || character === '>'

/** Finds the case-insensitive `</name` that closes a raw text element, or the end of the input. */
const findRawTextEnd = (html: string, from: number, name: string): number => {
  let position = html.indexOf('</', from)

  while (position !== -1) {
    const candidate = html.slice(position + 2, position + 2 + name.length).toLowerCase()

    if (candidate === name && endsName(html.charAt(position + 2 + name.length))) return position

    position = html.indexOf('</', position + 2)
  }

  return html.length
}

/** Returns the index after an attribute value that starts at `from` (just after `=`). */
const skipAttributeValue = (html: string, from: number): number => {
  let index = from

  while (isSpace(html.charAt(index))) index += 1

  const quote = html.charAt(index)

  if (quote === '"' || quote === '\'') {
    const close = html.indexOf(quote, index + 1)

    return close === -1 ? html.length : close + 1
  }

  while (index < html.length && !isSpace(html.charAt(index)) && html.charAt(index) !== '>') index += 1

  return index
}

/** Reads one attribute starting at a non-space name character and returns its lowercased name. */
const readAttribute = (html: string, from: number): { end: number, name: string } => {
  let index = from

  // A leading `=` belongs to the attribute name, as in the HTML tokenizer.
  if (html.charAt(index) === '=') index += 1

  while (!endsName(html.charAt(index)) && html.charAt(index) !== '=') index += 1

  const name = html.slice(from, index).toLowerCase()
  let valueStart = index

  while (isSpace(html.charAt(valueStart))) valueStart += 1

  return { end: html.charAt(valueStart) === '=' ? skipAttributeValue(html, valueStart + 1) : index, name }
}

interface StartTag {
  end: number
  markup: string
  name: string
}

/** Copies one start tag beginning at `<`, leaving out `id` attributes. */
const copyStartTag = (html: string, from: number): StartTag => {
  let index = from + 1

  while (!endsName(html.charAt(index))) index += 1

  const name = html.slice(from + 1, index).toLowerCase()
  const parts = [html.slice(from, index)]

  while (index < html.length) {
    const start = index

    while (isSpace(html.charAt(index)) || html.charAt(index) === '/') index += 1

    if (index >= html.length || html.charAt(index) === '>') {
      index = Math.min(index + 1, html.length)

      parts.push(html.slice(start, index))

      break
    }

    const attribute = readAttribute(html, index)

    index = attribute.end

    if (attribute.name !== 'id') parts.push(html.slice(start, index))
  }

  return { end: index, markup: parts.join(''), name }
}

/**
 * Removes `id` attributes from serialized HTML so a duplicated copy, such as the Marquee loop clone,
 * never repeats document IDs. A single forward scan keeps the cost linear in the input length;
 * comments and raw text element content are copied unchanged.
 */
export const removeLumenHtmlIds = (html: string): string => {
  const parts: string[] = []
  let index = 0

  while (index < html.length) {
    const open = html.indexOf('<', index)

    if (open === -1) {
      parts.push(html.slice(index))

      break
    }

    parts.push(html.slice(index, open))

    if (html.startsWith('<!--', open)) {
      const close = html.indexOf('-->', open + 4)
      const end = close === -1 ? html.length : close + 3

      parts.push(html.slice(open, end))

      index = end

      continue
    }

    if (!isAsciiLetter(html.charAt(open + 1))) {
      parts.push('<')

      index = open + 1

      continue
    }

    const tag = copyStartTag(html, open)

    parts.push(tag.markup)

    index = tag.end

    if (rawTextElements.has(tag.name)) {
      const end = findRawTextEnd(html, index, tag.name)

      parts.push(html.slice(index, end))

      index = end
    }
  }

  return parts.join('')
}
