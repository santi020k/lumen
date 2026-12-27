# Native QRCode

`LumenQRCode` encodes controlled `value` text locally with no network, permissions,
remote image service or embedded scanner. React Native uses the existing `uqr`
engine; SwiftUI uses Core Image; Compose uses ZXing core 3.6.0. ArkUI uses its offline encoder. Public renderers
accept a required accessible `label`, `size` (default 160), `quietZone` (default
four modules, valid range 4–32), error correction (default M), localized
`errorLabel`, and `showValue` (default true). Swift uses `.low`, `.medium`,
`.quartile`, `.high`; Compose uses `Low`, `Medium`, `Quartile`, `High`; React
Native uses `L`, `M`, `Q`, `H`.

QR modules default to black on white in both appearance modes, matching the reference
encoder and maximizing reader interoperability. Surrounding captions use Lumen
semantic colors. The quiet zone is inside the supplied size. Sizes must be finite,
positive, and at most 4096 platform units. Empty, over-capacity or invalid inputs
render the localized error instead of a matrix; application values are unchanged.
Inputs longer than 7089 UTF-16 units are rejected before encoding, the maximum QR
numeric capacity. Actual capacity depends on mode, UTF-8 byte count and correction.

The pure React Native `encodeLumenQRCode` and Compose `encodeLumenQRCode` functions
return a ready matrix or a categorized error. Swift `LumenQRCodeMatrix` throws
`LumenQRCodeError`. Matrix engines can choose different standard masks, so their
images need not be identical. Content must decode identically. Remote `src` is
not accepted: hosts should use the existing Image primitive for already generated
image assets.

## Differences from the web component

React Native shares the web renderer’s module paths, position markers, colors, gradients and logo
placement. Use `shape`, `corners`, `color`, `cornerColor`, `background`, `gradient` and `gradientColor`.
Pass a local image or a React element as `logo` for offline use. A URL may trigger an image request.
A logo reserves the center and raises correction to H. The component may raise correction when the
matrix size stays the same. The standalone matrix helper keeps the requested level.

SwiftUI and Compose accept a `LumenQRCodeStyle` in the `style` argument. ArkUI uses
`qrStyle` and a separate `logo` resource. You can keep existing calls unchanged.

- Choose `square`, `rounded`, `dots`, `fluid`, `bars` or `leaf` for `shape`. Omit `corners` to
  match the shape, or set it to `square`, `rounded`, `circle` or `leaf`.
- Set `color`, `background`, `cornerColor` and `gradientColor` with opaque three- or six-digit hex.
  Both ends of a gradient must be dark enough against the field. The minimum contrast is 3:1.
  A valid `gradientColor` enables a diagonal gradient. Set `gradient` to `radial` for a circular blend.
- Supply a local SwiftUI `Image`, Compose `ImageBitmap` or ArkUI `Resource` for a logo. The encoder
  requests high correction and at least version 3. SwiftUI uses a version 3 encoder for short
  values when Core Image selects a smaller version. `logoSize` defaults to 0.2 and is limited to
  0.1 through 0.22 before rounding to module boundaries.

Run `pnpm run generate:qr-drawings` after changing the web renderer. The fixtures give all three
ports the same matrix so their module and marker paths can be compared byte for byte.
Scan each design on the target device before using it in production.

| Setting          | Web and Dioxus                                 | Native                  |
| ---------------- | ---------------------------------------------- | ----------------------- |
| Error correction | `L`, raised when a stronger level adds no size | `M`                     |
| Quiet zone       | One module, plus the frame's own padding       | Four modules            |
| Caption          | `caption`, or the value                        | The value               |
| Existing image   | `src`                                          | Use the Image primitive |

To encode a Wi-Fi network, contact, email, call, message or place in React Native, pass the text from
`createLumenQRCodeValue` in `@santi020k/lumen-core/qr-code` as `value`. A Wi-Fi value holds the
password, so set `showValue` to `false`.

## Parity examples

Dedicated `QRCodeParityExample` fragments in each phone playground expose Unicode,
empty, oversized and restored values plus English/Spanish labels. The Apple and Android examples also provide menus
for module shape, marker corners and color. Verify a successful scan at narrow widths in light
and dark appearance, caption wrapping, localized errors, VoiceOver/TalkBack names
and values, and controlled changes. Physical-device scans remain qualification
work. Compose tests decode its matrix with ZXing; Swift tests decode its rendered
matrix with Vision. React Native tests cover deterministic standard finder and
quiet-zone geometry and adversarial input; Compose also independently decodes a
Unicode matrix fixture produced by the React Native uqr engine.

ZXing release and dependency evidence:
[official releases](https://github.com/zxing/zxing/releases),
[Maven Central 3.6.0](https://repo1.maven.org/maven2/com/google/zxing/core/3.6.0/).
The noncompact UTF-8 `Encoder.encode` path uses charset APIs available on API 19
and avoids newer scanner and compaction APIs. Android minSdk remains 23.

## Rendered regression coverage

`QRCodeParityTests` exercises the iOS playground's real buttons in light and dark
appearance: Unicode content, Spanish labels, empty and oversized errors, then
restoration. It checks the image's accessible value and retains screenshot
attachments. Vision's inference context is unavailable inside the iOS simulator,
so exported screenshots are independently decoded with host Vision instead.

`qrCodeNativeSwiftUIRenderingCanBeScannedAtNarrowAndDesktopWidths` renders the
actual SwiftUI Canvas at widths 390 and 1280 in both appearances and decodes its
pixels with Vision. Set `LUMEN_QRCODE_CAPTURE_DIR` to an existing temporary directory
when screenshots are needed. The test normally leaves no files.

`QRCodeParityTest` exercises the Android example with Compose's native test
harness and saves temporary screenshots under the app's external files directory.
The React Native example exposes `qrcode-parity-example` for the repository's
Playwright capture harness. Preview evidence remains separate from physical-device
scanner qualification.
