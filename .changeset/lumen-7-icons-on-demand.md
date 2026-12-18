---
"@santi020k/lumen": major
"@santi020k/lumen-core": major
"@santi020k/lumen-elements": major
"@santi020k/lumen-react": major
---

Load named icons on demand. The `@santi020k/lumen-core` root entry no longer re-exports
`getLumenIcon`, `lumenIcons`, `lumenIconNames`, `renderLumenIconSvg` and `resolveLumenIconName`;
import them from `@santi020k/lumen-core/icons` on a server or in a build script. Browser code loads
one icon at a time with `loadLumenIcon`, `getLoadedLumenIcon` and `renderLoadedLumenIconSvg` from
the new `@santi020k/lumen-core/icon-loader`, and the root entry adds `renderLumenIconDataSvg`.

React `Icon` and `SpeedDial` and the Elements `lumen-icon` load named icons this way, so a React
bundle with `Icon` falls from 165.6 KB to 2.6 KB gzip. The first icon also loads a 36 KB map of icon
modules, and each icon adds a few hundred bytes. React `Icon` shows its children until a named icon
loads, and takes `icon` for imported artwork. Server rendering includes named icons loaded before
rendering, and streaming renders wait for them. The Elements `lumen-icon` keeps its first content
until the icon loads and never shows a previous icon. Tests that read an icon `svg` right after
render must wait for it. `lumen doctor` reports `moved-icon-catalog-export` for each root import.
