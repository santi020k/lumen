# React Setup

This example targets Lumen 5 and 6. Install the runtime adapter, then load the shared foundation once
and the styles for each rendered component. V4 consumers retain their existing full stylesheet.

```bash
pnpm add @santi020k/lumen-react
# Optional CLI for editable recipes and diagnostics
pnpm add -D @santi020k/lumen
```

```tsx
import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/button.css'
import { Button } from '@santi020k/lumen-react/components/button'

export function SaveAction() {
  return <Button type="submit">Save</Button>
}
```

Lumen styles components, not the document. Paint the page once:
`body { margin: 0; background: hsl(var(--canvas)); color: hsl(var(--ink)); font-family: var(--ui-font); }`.

Use only exported component entries; some components still need a root import. Include CSS for
conditional content and compound children. Full styles.css remains supported as an alternative.
Root imports or catalog fallbacks do not prove selective JavaScript delivery; measure the consumer.

Use Lumen's behavior hooks for interactive contracts instead of mounting Astro's progressive
enhancement runtime. Available hooks include behavior for dialogs, popovers, dropdown menus, tabs,
selects, tooltips, toasts, calendars, forms, data views, editors, schedules, resizable panes, and
other behavior-heavy primitives. `CodeTabs` owns its React state, copy controls, persistence, and
cross-instance synchronization. Inspect the current package exports before selecting a hook.
`Dialog` and `AlertDialog` run their own dialog controller: give them `open` and `onOpenChange` (or
`defaultOpen`), compose `DialogHeader`, `DialogTitle`, `DialogBody`, `DialogFooter`, and close with
`DialogClose`. Spread `useDialog` props only onto plain surfaces such as `Drawer` and `Sheet`.

MCP contracts include each component's parts and the Lumen types its props use. When a type is still
missing, read the component's generated declaration file,
`node_modules/@santi020k/lumen-react/dist/types/<component>.d.ts`, such as `dist/types/dialog.d.ts`,
instead of the package README, `dist/components.d.ts`, or compiled source.
Each is about 1 KB and starts with the import and stylesheet lines; `dist/types/index.json` maps every
export to its file. Install editable React recipes with
`pnpm exec lumen add <recipe> [<recipe>...] --target react`; it prints the stylesheet imports, module
imports, and setup notes to apply. `pnpm exec lumen list recipes --target react` lists them.

Import icons known at build time from the static entrypoint:
`import { Icon, Search } from '@santi020k/lumen-react/icons'`, then `<Icon icon={Search} />`.
`<Icon name="search" />` from the root loads the runtime registry, which bundles every icon.
