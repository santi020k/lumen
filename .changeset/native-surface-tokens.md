---
"@santi020k/lumen-tokens": minor
---

Add the v6 surface foundations that native adapters need to match the web design:

- `shadow.light` and `shadow.dark` (`sm`, `md`, `lg`) mirror `--ui-shadow-sm`, `-md` and `-lg` as
  design-token shadow values.
- `control.height` (`sm` 36, `md` 44, `lg` 48 on touch), `control.focus` (ring width, halo width
  and halo opacity) and `control.disabled-opacity`.
- `mix` weights for sRGB color mixing: `card-border`, `invalid-border`, `tone-surface` and
  `tone-border`. Adapters mix theme colors at runtime, so custom themes derive matching surfaces.

The platform generators emit these as `lumenShadows`, `lumenControlHeights`, `lumenControlMetrics`
and `lumenColorMix` in TypeScript, and as `LumenShadows`, `LumenControlMetrics` and `LumenColorMix`
in SwiftUI, Compose and ArkTS.
