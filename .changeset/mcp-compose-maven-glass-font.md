---
"@santi020k/lumen-mcp": patch
---

`lumen_get_native_component` now tells agents to install Compose and Wear OS components from Maven
Central at the catalog version, for example `implementation("com.santi020k:lumen-compose:5.0.0")`.
It no longer points them to a Git checkout and a project dependency. `lumen_get_tokens` and
`lumen_get_setup` report that the `glass` preset self-hosts Inter through the foundation. The React
Native Inter registration note stays limited to the default preset, the only React Native preset
that applies Inter.
