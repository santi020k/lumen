import { renderToStaticMarkup } from 'react-dom/server'

import { expect, test } from 'vitest'

import { QRCode } from './qr-code.js'

const wifi = 'WIFI:T:WPA;S:Guest;P:secret-pass;;'

test('names the code and shows its value', () => {
  const html = renderToStaticMarkup(<QRCode size={120} value="https://example.com" />)

  expect(html).toContain('style="--ui-qr-code-size:120px"')
  expect(html).toContain('alt="QR code for https://example.com"')
  expect(html).toContain('<figcaption class="ui-qr-code__value">https://example.com</figcaption>')
})

test('keeps a private value out of the text when it has a label and caption', () => {
  const html = renderToStaticMarkup(<QRCode caption="Guest Wi-Fi" label="Join the guest Wi-Fi" value={wifi} />)

  expect(html).toContain('alt="Join the guest Wi-Fi"')
  expect(html).toContain('>Guest Wi-Fi</figcaption>')
  expect(html).not.toContain('secret-pass')
})

test('draws the logo over the code and colors the frame', () => {
  const html = renderToStaticMarkup(
    <QRCode background="#faf5ff" logo="/logo.svg" shape="fluid" showValue={false} value="https://example.com" />
  )

  expect(html).toMatch(/<img alt="" class="ui-qr-code__logo" src="\/logo\.svg" style="width:[\d.]+%"\/>/u)
  expect(html).toContain('--ui-qr-code-background:#faf5ff')
  expect(html).not.toContain('figcaption')
})

test('explains a value that does not fit instead of throwing', () => {
  const value = 'a'.repeat(5000)

  expect(renderToStaticMarkup(<QRCode showValue={false} value={value} />)).toContain(
    '<span class="ui-qr-code__error">Unable to generate QR code</span>'
  )
  expect(renderToStaticMarkup(<QRCode value={value}>Use the link instead</QRCode>)).toContain(
    '<div class="ui-qr-code__frame">Use the link instead</div>'
  )
})

test('shows an existing image or the children without a value', () => {
  expect(renderToStaticMarkup(<QRCode src="/qr.png" />)).toContain('src="/qr.png"')
  expect(renderToStaticMarkup(<QRCode>Pending</QRCode>)).toContain('<div class="ui-qr-code__frame">Pending</div>')
})
