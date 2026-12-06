# Lumen Elements: guide for coding agents

Don't read the whole README (about 100,000 characters) or the bundles in `dist/`. This file says
where each fact lives.

## Usage contracts

The Lumen MCP server (`npx -y @santi020k/lumen-mcp`) returns usage contracts for the installed
version: call `lumen_check_compatibility`, then `lumen_get_setup` with `target: "elements"`, then one
`lumen_get_components` call with every component you need. Each contract gives the tag, its
attributes, example markup and stylesheets. The `lumen-ui` skill
(`npx skills add santi020k/lumen --skill lumen-ui`) carries the workflow and rules.

## Setup

- Install with `pnpm add @santi020k/lumen-elements`.
- Register the elements once per custom-element registry. Pass catalog names to register only the
  ones a surface uses:

  ```ts
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements(['Card', 'Input', 'Button'])
  ```

- Import the foundation once: `@santi020k/lumen-elements/styles/foundation.css`.
- Import each component's stylesheet, including content inserted later:
  `@santi020k/lumen-elements/styles/components/<kebab-name>.css`. The full
  `@santi020k/lumen-elements/styles.css` also works, but it loads every component and theme.
- Lumen styles component roots, not the document. Paint the page once in a global stylesheet:

  ```css
  body {
    margin: 0;
    background: hsl(var(--canvas));
    color: hsl(var(--ink));
    font-family: var(--ui-font);
  }
  ```

- Themes: import `styles/themes/<name>.css` and set `data-lumen-preset="<name>"`. For brand colors,
  generate a palette with `createLumenPalette` from `@santi020k/lumen-core`.
- Put the app's default appearance on `<html>` in the root document: `data-theme`,
  `data-lumen-preset`, `data-lumen-palette` and `data-ui-density`. A user preference may change them at
  runtime; the defaults in source let a new page or a sibling app match them.

## Component API

A registered element's tag is `lumen-` plus the component's kebab-case name: `DropdownMenu` is
`<lumen-dropdown-menu>`. The elements share one large module, so the package has no small
per-component declaration file. Get attributes from the MCP contract. Without the MCP, read the
component's page at `https://lumen.santi020k.com/docs/components/<kebab-name>`, which has an
Elements example, or search the README for the tag and read only the matching section:

```bash
grep -n "lumen-dropdown-menu" node_modules/@santi020k/lumen-elements/README.md
```

List the components without reading an index. Each stylesheet is named after its component; a few,
such as `dropdown-menu-item.css`, style parts of another element and have no tag of their own:

```bash
ls node_modules/@santi020k/lumen-elements/styles/components
```
