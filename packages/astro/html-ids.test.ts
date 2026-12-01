import { expect, test } from 'vitest'

import { removeLumenHtmlIds } from './internal/html-ids.js'

test('removes id attributes in every quoting style while keeping other attributes', () => {
  expect(removeLumenHtmlIds('<li id="a" class="x"><a href="/a" ID=\'b\'>A</a></li>')).toBe(
    '<li class="x"><a href="/a">A</a></li>'
  )
  expect(removeLumenHtmlIds('<li data-id="keep" id=plain>One</li>')).toBe('<li data-id="keep">One</li>')
  expect(removeLumenHtmlIds('<input id = "a" aria-describedby="hint"/>')).toBe('<input aria-describedby="hint"/>')
  expect(removeLumenHtmlIds('<img alt="id=&quot;x&quot;" src="a.png">')).toBe(
    '<img alt="id=&quot;x&quot;" src="a.png">'
  )
})

test('leaves text, comments, end tags, and raw text content unchanged', () => {
  expect(removeLumenHtmlIds('a < b and id="text"')).toBe('a < b and id="text"')
  expect(removeLumenHtmlIds('<!-- <b id="x"> --><b id="y">B</b>')).toBe('<!-- <b id="x"> --><b>B</b>')
  expect(removeLumenHtmlIds('<script>const s = \'<i id="x">\'</script><i id="y"></i>')).toBe(
    '<script>const s = \'<i id="x">\'</script><i></i>'
  )
  expect(removeLumenHtmlIds('<li id="a"')).toBe('<li')
  expect(removeLumenHtmlIds('<li title="unterminated')).toBe('<li title="unterminated')
})

test('stays linear for adversarial-length input', () => {
  const inputs = [
    '<'.repeat(200_000),
    `<a${' id'.repeat(100_000)}>`,
    `<a title="${'x'.repeat(200_000)}`,
    '<script>'.concat('</scrip'.repeat(50_000)),
    '<!--'.concat('-'.repeat(200_000)),
    `<li${' a=b'.repeat(60_000)} id="x">`
  ]

  const started = performance.now()

  for (const input of inputs) removeLumenHtmlIds(input)

  expect(performance.now() - started).toBeLessThan(1000)
  expect(removeLumenHtmlIds(`<a${' id'.repeat(100_000)}>`)).toBe('<a>')
})
