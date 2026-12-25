---
"@santi020k/lumen": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

Give `QRCode` six module shapes, four position marker styles, colors, gradients and a center logo. Add `label`, `caption`, `showValue`, `correction`, `quietZone` and `errorLabel`. Colors that scanners can't read fall back to black on white, and a value that is too long shows a message instead of throwing.

`<lumen-qr-code>` now draws its `value`. Before, it only showed the image or text you put inside it.

Add `@santi020k/lumen-core/qr-code` with `createLumenQRCode` for standalone SVG files and `createLumenQRCodeValue` for Wi-Fi, contact, email, phone, message and location codes.

Codes use spare room for stronger error correction, so the pattern for the same value can differ from earlier releases. It still opens the same content.
