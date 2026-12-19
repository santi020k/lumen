---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react-native": minor
---

More motion, still off under reduced motion:

- `data-ui-motion="calm|standard|expressive"` sets how much components move. It retunes durations,
  the move and press springs, the press scale and the card hover lift together. Aura and Signal
  default to expressive and Studio to calm. Core exports `lumenMotionIntensityModels`,
  `readLumenMotionIntensity` and `resolveLumenMotionDuration` from `/motion-intensity`. In React
  Native, `createLumenTheme({ motionIntensity })` and `LumenProvider`'s `motionIntensity` prop scale
  the theme durations and pick the toast spring.
- Toggles, toggle groups, segmented controls, selection cards and tab triggers press in. Dialogs,
  alert dialogs and toasts move on the move spring.
- `transitionName` on Astro and React `Card`, `CardTitle`, `Image`, `MediaThumbnail` and `Avatar`
  makes them shared elements in view transitions. The opt-in
  `@santi020k/lumen/styles/page-transitions.css` turns on cross-document transitions. Core exports
  `normalizeLumenTransitionName` and `mergeLumenTransitionStyle` from `/shared-transition`.
- The toast stack in all three web adapters, Astro `TagGroup` removal and Astro and Elements
  `DataTable` sorting glide into place with the `MotionGroup` controller.
- `hideOnScroll` on a sticky `SiteHeader` (`hide-on-scroll` in Elements) slides it away while the
  page scrolls down. Core exports `resolveLumenSiteHeaderScrollHide`.
- The copy check in `Code`, `SecretValue`, `MessageActions` and `ShareLinks`, the `PasswordField`
  eye and the `SiteHeader` menu toggle settle in instead of swapping.
- `Skeleton` takes `loaded` (an attribute in Elements) to wrap the real content and crossfade to it.
  Core exports `resolveLumenSkeletonState` and `resolveLumenSkeletonSemantics`.
- `TextRoll` rolls its children or default slot as one line when `text` is unset.
