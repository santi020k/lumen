---
"@santi020k/lumen-react-native": minor
---

Bring React Native surfaces, actions and fields to the v6 web look.

- Themes without a named depth treatment now use the token shadow scale for their scheme: cards,
  neutral alerts, primary buttons and resting fields rest on the small shadow, toasts on the large
  one, and menus, alert dialogs and sheets layer both. Muted cards, tone alerts and zero-elevation
  presets such as Studio stay flat. Dark soft themes no longer cast a near-white brand glow.
- Default cards draw a border mixed from the line toward the surface; named depth themes keep the
  full line.
- Tone alerts, toasts, banners, badges and stats use opaque tone surfaces mixed into the surface and
  line instead of translucent washes, with ink copy. Banners drop the left stripe for an even
  hairline and a leading tone icon. Toast and banner dismissal is an `x` icon button, and chip
  removal draws an `x` icon.
- Fields render 16pt text and gain focus, invalid, read-only and disabled states: a brand edge and
  halo on focus, a danger-mixed edge when invalid, and muted fills at full opacity for read-only and
  disabled fields. `LumenTextField` treats `readOnly` as read-only rather than disabled. The password
  field toggles visibility with an eye icon button inside the field.
- Secondary buttons drop their line border; tonal secondary and quiet buttons follow the web tone
  mix. Disabled buttons use a flat neutral palette at full opacity; loading buttons keep their
  colors and dim. Large buttons and icon buttons are 48pt tall.
- Components render their text in the theme font.
- New exports: `mixLumenColors`, `lumenShadows`, `lumenControlHeights`, `lumenControlMetrics` and
  `lumenColorMix`.
