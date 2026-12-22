# React Setup

This example covers Lumen 5 through 7. Install the runtime adapter, then load the shared foundation once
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

## Coming from shadcn/ui or Radix

Lumen components wrap native HTML. Where shadcn/ui or Radix add a part component, Lumen usually takes
the native element inside the Lumen wrapper. These names don't exist in Lumen:

| Other libraries                                                | Lumen                                                                                                                                                          |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DialogContent`, `DialogTrigger`, `DialogDescription`          | `<Dialog open onOpenChange>` holds `DialogHeader`, `DialogTitle`, `DialogBody`, `DialogFooter`; a `Button` sets `open`; a `<p id>` named by `aria-describedby` |
| `AlertDialogContent`, `AlertDialogAction`, `AlertDialogCancel` | `AlertDialog` with the Dialog parts, `DialogClose` for Cancel and a `Button` for the action                                                                    |
| `TableHeader`, `TableBody`, `TableRow`, `TableHead`            | `<Table><table><thead><tr><th>`; `TableCell` only for record labels and numeric cells                                                                          |
| `AccordionItem`, `AccordionTrigger`, `AccordionContent`        | `<Accordion><details><summary>Title</summary>…</details></Accordion>`                                                                                          |
| `SelectTrigger`, `SelectContent`, `SelectItem`, `SelectValue`  | `<Select options value onValueChange placeholder />`                                                                                                           |
| `ComboboxInput`, `ComboboxContent`, `ComboboxItem`             | `<Combobox list options emptyMessage onValueChange />`                                                                                                         |
| `TabsContent`                                                  | `TabsPanel`                                                                                                                                                    |
| `TooltipTrigger`, `TooltipProvider`                            | `useTooltip()` with the trigger directly inside `Tooltip`, then `TooltipContent`                                                                               |
| `RadioGroupItem`                                               | `<RadioGroup><label><input type="radio" name value /> Text</label></RadioGroup>`                                                                               |
| `AvatarImage`, `AvatarFallback`                                | `<Avatar src alt fallback />`                                                                                                                                  |
| `AlertTitle`, `AlertDescription`                               | `<Alert variant><strong>…</strong><p>…</p></Alert>`                                                                                                            |
| `EmptyState` and its parts                                     | `<Empty><h2/><p/>actions</Empty>`                                                                                                                              |
| `FormField`, `FormItem`, `FormLabel`, `FormMessage`            | `<Field invalid describedBy><Label htmlFor/>control<FieldError/></Field>`                                                                                      |
| `Toaster`                                                      | `ToastProvider` around the app, then `useToast().create({ title, description, variant })`                                                                      |
| `ThemeProvider`, `useTheme`                                    | No provider: `ThemeToggle` or `useThemeToggle()`                                                                                                               |
| `Text`, `Heading`                                              | Native `<h1>`–`<h6>` and `<p>`, or `Typography`; `PageHeader` for a page title and actions                                                                     |
| `onCheckedChange`, `label` on `Switch` or `Checkbox`           | Native `onChange` with `event.currentTarget.checked`; name it with a `<label>`                                                                                 |
| `leftIcon`, `startIcon`                                        | The icon as a child before the text                                                                                                                            |
| `tone` or `color` on `Badge` or `Alert`                        | `variant`                                                                                                                                                      |

`lumen_validate` reports each of these with the Lumen form, so write first and let it correct you.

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
In Lumen 7 the root `<Icon name="search" />` loads the named icon on demand and shows its
children while it loads. For server-rendered HTML, stream the page or preload named icons
with `loadLumenIcon` from `@santi020k/lumen-core/icon-loader`.
