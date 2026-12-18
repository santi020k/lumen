---
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

Add `WorkspacePanel`, a titled panel that groups a heading, optional controls and the content they
describe. Its title names the section; `description`, `actions`, `padded`, `headingLevel` and
`layout="rail"` cover the rest. Astro and React render it, `lumen-workspace-panel` generates the
header text from `heading`, `description` and `heading-level` or takes authored `data-slot` parts,
and core adds `resolveLumenWorkspacePanelLayout` and `getLumenWorkspacePanelBodyClasses`. The rules
now ship as the `workspace-panel` component stylesheet in every web adapter, and the 6.2 React
path `@santi020k/lumen-react/styles/workspace-panel.css` imports it.
