---
"@santi020k/lumen-mcp": minor
---

Cover the Lumen 6 surface in the MCP catalog:

- `lumen_get_component`, `lumen_list_components`, and `lumen_search` accept `framework: "dioxus"`
  and return `lumen-dioxus` contracts: crate setup, Rust props, an example, and renderer notes.
  `lumen_diagnose` reports Dioxus coverage, and recipes stay web-only. Component `frameworks` lists
  now include `"dioxus"`; `lumen_validate` and `lumen_get_recipe` still accept only Astro, React, and
  Elements, so filter that value out before passing a component's frameworks to them.
- The new `lumen_get_setup` tool returns install commands at exact catalog versions, style imports,
  one-time runtime setup, theme steps, and a verification checklist for Astro, React, Elements,
  Dioxus, React Native, SwiftUI, and Compose.
- `lumen_get_tokens` lists `themes`: the core presets and the optional Classic, Paper, Field, Clay,
  Luminous, Voltage, Signal, KinJar, and santi020k stylesheet themes, with their attributes,
  stylesheet imports, fonts, key colors, and native APIs.
- The new `lumen_search_icons` tool finds canonical Lucide and brand icon names with per-target
  usage, and returns the replacement for names Lumen 6 removed.
- `lumen_validate` reports removed icon names, `Card variant="glass"`, the PhoneInput `countries`
  prop, imports of removed exports, and unknown icon names. Each issue's `ruleId` is now a closed
  enum that includes the new `unknown-icon` rule.
- The `lumen-build`, `lumen-review`, and `lumen-migrate` prompts bring the Lumen agent workflows to
  clients that support MCP prompts.

The snapshot schema version is now 9.
