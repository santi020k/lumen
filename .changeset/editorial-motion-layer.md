---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": patch
"@santi020k/lumen-tokens": minor
"@santi020k/lumen-react-native": minor
---

Add an editorial motion layer shaped by santi020k.com's entrances.

- Motion tokens gain `entrance` (700ms) and `scene` (1000ms) durations and `in-out` and
  `accelerate` easings across CSS (`--ui-duration-entrance`, `--ui-duration-scene`,
  `--ui-ease-in-out`, `--ui-ease-accelerate`), theme tokens, Core `lumenMotion`, and the
  Swift, Compose, React Native, and ArkUI token adapters.
- `ScrollReveal` and `RevealGroup` accept `animation="curtain"`, which uncovers content from
  its bottom edge while direct media settles from a slight zoom, and `animation="rule"`, which
  draws a divider from the start edge. Both clip only while they animate and honor reduced
  motion. A new `distance` prop (`sm`, `md`, `lg`) sets slide-up travel; `md` keeps the
  previous 1.5rem.
- `ScrollReveal`, `RevealGroup`, `SplitText`, and `AnimatedNumber` accept the `entrance` and
  `scene` durations. `animateLumenPresence` accepts them too. `MotionGroup` and `ChartMotion`
  keep the `fast`, `standard`, and `slow` interaction durations.
- The optional Tailwind bridge adds `ease-ui`, `ease-ui-emphasized`, `ease-ui-in-out`, and
  `ease-ui-accelerate` utilities.

Fixes:

- Per-component CSS (`styles/components/scroll-reveal.css`, `reveal-group.css`,
  `split-text.css`, and `animated-number.css`) now includes the reveal variants and motion
  durations. Before, selective imports, the Astro default, dropped `slide-up` and `scale`
  and fell back to the slow duration for every `duration` value.
- `lumen-reveal-group` honors `stagger="0"` instead of falling back to 80ms.
- `lumen-scroll-reveal` and `lumen-reveal-group` observe `distance` changes after connection.
