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

- For known icons, use `import { Ellipsis, Icon, Menu } from '@santi020k/lumen-react/icons'` and
  `<Icon icon={Menu} decorative />`. Import the icon stylesheet as usual. Reserve the root
  `Icon name` for runtime names so a static menu doesn't emit chunks for the whole catalog.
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

## Write first, then check

Lumen components wrap native HTML, so most screens need no lookup beyond this card. Write the code,
run the type check or `lumen_validate`, and look up only what fails.

```tsx
<Button variant="default|secondary|outline|ghost|link|destructive" size="default|sm|lg|icon" loading asChild>
<Card variant density="compact|comfortable|spacious"><CardHeader><CardTitle/><CardDescription/></CardHeader><CardContent/><CardFooter/></Card>
<Stack gap="related|group|section">  <Grid>  <PageHeader title description actions eyebrow />
<Field invalid describedBy="hint"><Label htmlFor="id"/><Input id="id"/><p id="hint"/><FieldError/></Field>
<Select id options={[{ value, label }]} value onValueChange placeholder />
<Combobox label list="options-id" options emptyMessage onChange />
<Combobox label list="choices-id" mode="select" options value onValueChange />
<Switch checked onChange={e => set(e.currentTarget.checked)} aria-label />   // Checkbox the same
<RadioGroup aria-label><label><input type="radio" name value/> Text</label></RadioGroup>
<Table><table><TableHeader><TableRow><th scope="col"/></TableRow></TableHeader><TableBody><TableRow><TableCell/></TableRow></TableBody></table></Table>
<Tabs defaultValue><TabsList><TabsTrigger value/></TabsList><TabsPanel value/></Tabs> // TabsContent aliases TabsPanel
<Dialog open onOpenChange aria-labelledby><DialogHeader><DialogTitle id/></DialogHeader><DialogBody/><DialogFooter><DialogClose/></DialogFooter></Dialog>
<Accordion><details><summary/>…</details></Accordion>
<Alert variant="default|success|warning|destructive"><strong/><p/></Alert>
<Badge variant="default|secondary|outline|success|warning|destructive|info">
<Empty><h2/><p/>actions</Empty>   <Avatar src alt fallback />   <Progress value max />
<Stat><StatLabel/><StatValue/><StatTrend/></Stat>
<ToastProvider>…</ToastProvider> + useToast().create({ title, description, variant })
<ThemeToggle />  or  useThemeToggle()
```

Names from shadcn/ui or Radix that Lumen doesn't have: `DialogContent`, `DialogTrigger`,
`SelectItem`, `AccordionItem`,
`AvatarImage`, `AlertTitle`, `EmptyState` (use `Empty`), `FormField`, `Toaster` (use
`ToastProvider`), `ThemeProvider`, `useTheme`, `Text` and `Heading` (use native elements). Props
they don't have: `onCheckedChange` (use `onChange`), `label` on `Switch` or `Select` (use `Label`
or a `<label>`), `leftIcon` (put the icon in the children), `tone` on `Badge` or `Alert` (use
`variant`). `lumen_validate` gives the Lumen form for each.
