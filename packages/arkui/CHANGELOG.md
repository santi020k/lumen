# @santi020k/lumen-arkui

## Unreleased

### Minor Changes

- Style `LumenQRCode` with six module shapes, four marker styles, gradients and a local logo.
  Verify the Canvas rendering in DevEco Studio before release.

- Add `LumenDotField`, `LumenDotSurface`, `LumenDotStatus` and `LumenDotShape` with the lattice, timing
  and colors of the web components. They draw on a Canvas, stop off screen and in the background, and
  draw one still frame while `reducedMotion` is true, which is the default. The `.ets` components still
  need a native build and a check on a phone.

## 7.0.0

### Major Changes

- Align the ArkUI source module and private workspace package with Lumen 7. The adapter remains a
  pilot pending verification on a phone and delivery through the protected ohpm workflow.

### Minor Changes

- Add named light and dark palettes with bundled font selection, including the new Mono family.
  Generate common English and Spanish string resources for host controls.

## 6.0.0

### Major Changes

- Share the Lumen major version. The private ArkUI pilot moves from 0.x to 6.0.0 so its version
  matches the rest of Lumen 6. It is still unpublished.

- Replace the default Lumen visual foundation with cool neutral surfaces, graphite primary actions,
  violet selection accents and bundled Inter typography; the 6/10/12px corner scale is unchanged.
  Theme exports and native foundations share the new defaults; existing named themes retain their own palettes.
  Applications using default tokens adopt this appearance automatically on upgrading to v6. Existing
  custom theme overrides remain authoritative. React Native custom fonts still require host font
  registration; Android keeps its system fallback unless static font weights are registered.

### Minor Changes

- Complete source coverage for all 120 non-wearable native registry components, including
  date/phone/color controls, charts, tables and trees, navigation, overlays, media, offline QR,
  Tour, Mentions, and AI surfaces. Add controlled examples shared by documentation and the
  native HAR consumer.
- Bundle and register Inter, Manrope, Bricolage Grotesque, Montserrat, and Geist from the
  canonical font catalog, with system fallback and application-owned custom families. Select Geist
  with `LumenFontFamily.Geist`. ArkUI has no named themes yet, so Aura's gradient and glow elevation
  don't apply.
- Keep ArkUI unpublished and labeled pilot until final-revision native/device verification and
  supported delivery are established. API 12 remains the compatibility minimum.

- Add the complete generated shared icon catalog with `LumenIcon` and accessible
  `LumenIconButton` actions. Add a dedicated native consumer harness for reproducible SDK 24
  builds and source/artifact evidence. The adapter remains an unpublished pilot pending
  current-revision native, device, and delivery verification.

- Improve warning copy and selection boundary contrast, and guard disabled/loading actions
  when native callbacks arrive. Custom palettes remain application-owned.

- Add optional danger and success button tone independently of primary, secondary, and quiet action
  hierarchy. Preserve existing intent defaults and accessible loading/disabled behavior. Matching
  SwiftUI and Compose adapters support the same contract. Compose adds an optional `tone` parameter
  that defaults to `null`.

  Correct solid success foreground fallback in React Native, SwiftUI, and Compose so default dark
  success fills use readable ink while explicit theme on-success overrides remain authoritative.
