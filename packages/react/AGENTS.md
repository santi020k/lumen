# Lumen React: guide for coding agents

Don't read the whole README (about 109,000 characters), `dist/components.d.ts`, or the bundles in
`dist/*.js`. This file says where each fact lives.

## Usage contracts

The Lumen MCP server (`npx -y @santi020k/lumen-mcp`) returns usage contracts for the installed
version: call `lumen_check_compatibility`, then `lumen_get_setup` with `target: "react"`, then one
`lumen_get_components` call with every component you need. The `lumen-ui` skill
(`npx skills add santi020k/lumen --skill lumen-ui`) carries the workflow and rules.

## Setup

- Install with `pnpm add @santi020k/lumen-react`. The app provides React 19 or newer.
- Import the foundation once: `import '@santi020k/lumen-react/styles/foundation.css'`.
- Import each component's stylesheet where it's used, including content rendered conditionally:
  `import '@santi020k/lumen-react/styles/components/<kebab-name>.css'`. The full
  `@santi020k/lumen-react/styles.css` also works, but it loads every component and theme.
- Lumen styles component roots, not the document. Paint the page once in a global stylesheet:

  ```css
  body {
    margin: 0;
    background: hsl(var(--canvas));
    color: hsl(var(--ink));
    font-family: var(--ui-font);
  }
  ```

- Interactive behavior comes from the components and hooks such as `useDialog` and `useTabs`; don't
  mount the Astro runtime.
- Themes: import `styles/themes/<name>.css` and set `data-lumen-preset="<name>"`. For brand colors,
  generate a palette with `createLumenPalette` from `@santi020k/lumen-core`.
- Put the app's default appearance on `<html>` in the root document: `data-theme`,
  `data-lumen-preset`, `data-lumen-palette` and `data-ui-density`. A user preference may change them at
  runtime; the defaults in source let a new page or a sibling app match them.

## Component API

Each public component has its own declaration file of about 1 KB:

```text
node_modules/@santi020k/lumen-react/dist/types/<kebab-name>.d.ts
```

For example `dialog.d.ts`, `date-range-input.d.ts` or `input-otp.d.ts`. The file starts with the
import line and the stylesheets to load, then holds the component, its parts, their props with
JSDoc, its hooks, and the `@santi020k/lumen-core` types it uses. Parts live in their parent's file:
`DropdownMenuItem` is in `dropdown-menu.d.ts`. Read every file you need in one command.

List the components without reading an index:

```bash
ls node_modules/@santi020k/lumen-react/dist/types
```

`dist/types/index.json` maps each component to its file, exports and stylesheets. Search it with
`grep` for one name instead of reading it whole.
