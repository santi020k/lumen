---
'@santi020k/lumen-astro': patch
'@santi020k/lumen-elements': patch
'@santi020k/lumen-react': patch
---

Reveal tall content reliably by observing viewport entry alongside the configured threshold.

Behavior change: ScrollReveal and RevealGroup now reveal on entry for every section, including
normal-height content with a custom threshold. The ratio no longer delays the entrance; one-time
reveals disconnect before later ratio notifications. Consumers depending on fraction-based entrance
timing must review this change before upgrading. Zero-threshold overrides are no longer needed for
tall content. Reduced motion and no-JavaScript output stay readable.
