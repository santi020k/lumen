# Lumen Astro: guide for coding agents

Don't read the whole README (about 87,000 characters) or the files in `runtime/`. This file says
where each fact lives.

## Usage contracts

The Lumen MCP server (`npx -y @santi020k/lumen-mcp`) returns usage contracts for the installed
version: call `lumen_check_compatibility`, then `lumen_get_setup` with `target: "astro"`, then one
`lumen_get_components` call with every component you need. The `lumen-ui` skill
(`npx skills add santi020k/lumen --skill lumen-ui`) carries the workflow and rules.

## Setup

- Install with `pnpm add @santi020k/lumen-astro`. The app provides Astro 5 or newer.
- Components import their own stylesheets and the shared foundation; add no style imports for them.
  Import `@santi020k/lumen-astro/styles/foundation.css` once only for hand-written Lumen markup.
- Mount the runtime once in the layout when a page uses interactive components such as dialogs,
  menus, popovers, tabs, toggles or toasts. It loads controllers only for the features on the page:

  ```astro
  ---
  import UIPrimitives from '@santi020k/lumen-astro/runtime'
  ---

  <UIPrimitives />
  ```

- Enhancement is asynchronous. After inserting Lumen markup from a script, await
  `window.LumenInitUiPrimitives(container)` before reading its state.
- Import components from `@santi020k/lumen-astro`, or one at a time from
  `@santi020k/lumen-astro/components/<PascalName>`.
- Themes: import `@santi020k/lumen-astro/styles/themes/<name>.css` and set
  `data-lumen-preset="<name>"`. For brand colors, generate a palette with `createLumenPalette` from
  `@santi020k/lumen-core`.
- Put the app's default appearance on `<html>` in the root document: `data-theme`,
  `data-lumen-preset`, `data-lumen-palette` and `data-ui-density`. A user preference may change them at
  runtime; the defaults in source let a new page or a sibling app match them.

## Component API

Each component and each part has its own source file:

```text
node_modules/@santi020k/lumen-astro/components/<PascalName>.astro
```

For example `Dialog.astro`, `CardHeader.astro` or `DropdownMenuItem.astro`. Its front matter, the
block between the first two `---` lines, holds the `Props` interface with JSDoc and the stylesheets
the component loads. Read only that block:

```bash
awk '/^---$/ && ++n == 2 {exit} {print}' node_modules/@santi020k/lumen-astro/components/Dialog.astro
```

List the components and parts without reading an index:

```bash
ls node_modules/@santi020k/lumen-astro/components
```
