---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-mcp": patch
---

Add directional page transitions, shaped by santi020k.com's route motion.

- The opt-in `@santi020k/lumen/styles/route-motion.css` (also in Core) styles view transitions
  only while the root carries `data-ui-route-motion`: `next` and `prev` pan along sections or,
  when enabled, numbered archive pages (mirrored on right-to-left pages), `deeper` rises into an opened page,
  `up` settles back, and `fade` swaps the same page under another prefix. Reduced motion keeps
  pages still; `--ui-route-pan` and `--ui-route-rise` tune the travel.
- Core's `resolveLumenRouteMove` decides the move from the previous and next URLs, the section
  roots in navigation order, an optional path normalizer, the opt-in `archivePages`, and the
  history direction, and
  `runLumenViewTransition` accepts `{ routeMove }` to mark one transition for any router.
- `@santi020k/lumen-astro/route-motion` exports `bindLumenRouteMotion` for `ClientRouter`. It reads
  section roots from `[data-ui-route-section]` links and clears its marks when each transition
  settles.
