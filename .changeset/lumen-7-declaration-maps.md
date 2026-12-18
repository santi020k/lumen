---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-icons-brand": patch
"@santi020k/lumen-mcp": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-react-hook-form": patch
"@santi020k/lumen-react-native": patch
---

Stop publishing declaration maps. Every `.d.ts.map` pointed at a `src` folder that no package
publishes, so editors could not follow them. The packages drop 3,529 files and about 1.85 MB, 2,887
files and 1.3 MB of them from `@santi020k/lumen-react-native`, which also stops shipping
`dist/static-icon-exports.generated.*`, about 485 KB that its `exports` map never exposed. Inside
the repository the maps still link workspace packages to their sources.
