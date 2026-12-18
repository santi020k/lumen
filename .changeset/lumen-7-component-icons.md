---
"@santi020k/lumen-core": minor
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Stop loading every Lucide icon in dev servers and server rendering. Lumen components imported the few icons they draw from `@santi020k/lumen-core/icon-data`, which re-exports Lucide's barrel, so importing the core, React or Elements root loaded 2,154 icon modules. They now import them from the new `@santi020k/lumen-core/component-icons`, a small generated copy. The React root's unbundled module graph falls from 2,464 to 310 modules, `@santi020k/lumen-react/server` from 2,178 to 24, the Elements root from 2,311 to 157, and the core root from 2,266 to 112. Production bundles are unchanged.
