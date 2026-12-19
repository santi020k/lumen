/**
 * Names and props that coding agents bring from shadcn/ui, Radix and similar React libraries, each with
 * the way Lumen writes the same thing. They come from asking models with no documentation to write a
 * Lumen screen (see docs/ai-efficiency.md#guess-the-api). lumen_validate attaches them to unknown names
 * and props, and lumen_get_setup lists them for React, so an agent can write the Lumen form from what it
 * already knows instead of looking each part up.
 *
 * Lumen components wrap native HTML. Where those libraries add a part component, Lumen usually takes the
 * native element inside the Lumen wrapper: `<Table><table><thead><tr><th>`, `<Accordion><details><summary>`.
 */
export interface LumenTranslation {
  /** What to write instead, in one sentence. */
  use: string
  /** A short Lumen snippet, when one makes the sentence concrete. */
  example?: string
  /** A prop of the Lumen component whose allowed values the validator lists after the sentence. */
  valuesOf?: string
}

const dialogParts: LumenTranslation = {
  example:
    '<Dialog open={open} onOpenChange={setOpen} aria-labelledby="t"><DialogHeader><DialogTitle id="t">Title</DialogTitle></DialogHeader><DialogBody>…</DialogBody><DialogFooter><DialogClose variant="outline">Cancel</DialogClose><Button>Save</Button></DialogFooter></Dialog>',
  use: 'Dialog renders its own panel: put DialogHeader, DialogTitle, DialogBody and DialogFooter directly inside <Dialog open onOpenChange>.'
}

const alertDialogParts: LumenTranslation = {
  example:
    '<AlertDialog open={open} onOpenChange={setOpen} aria-labelledby="t" aria-describedby="d"><DialogHeader><DialogTitle id="t">Delete?</DialogTitle></DialogHeader><DialogBody><p id="d">This can’t be undone.</p></DialogBody><DialogFooter><DialogClose variant="outline">Cancel</DialogClose><Button variant="destructive">Delete</Button></DialogFooter></AlertDialog>',
  use: 'AlertDialog takes the Dialog parts: DialogHeader, DialogTitle, DialogBody, DialogFooter, DialogClose for Cancel and a Button for the action.'
}

const nativeTable: LumenTranslation = {
  example:
    '<Table><table><thead><tr><th scope="col">Name</th></tr></thead><tbody><tr><td>Vega</td></tr></tbody></table></Table>',
  use: 'Table wraps a native <table>: write <thead>, <tbody>, <tr>, <th> and <td> inside it (TableCell adds record labels and numeric cells).'
}

const nativeAccordion: LumenTranslation = {
  example: '<Accordion><details><summary>Billing</summary><p>Invoices and payment methods.</p></details></Accordion>',
  use: 'Accordion wraps native <details>: each item is <details>, its trigger <summary>, and its content follows the <summary>.'
}

const tooltipParts: LumenTranslation = {
  example:
    'const tooltip = useTooltip()\n<Tooltip {...tooltip.rootProps}><Button aria-label="Refresh" size="icon">…</Button><TooltipContent {...tooltip.tooltipProps}>Refresh</TooltipContent></Tooltip>',
  use: 'Put the trigger element directly inside Tooltip, then TooltipContent; useTooltip() returns rootProps and tooltipProps.'
}

const selectParts: LumenTranslation = {
  example:
    '<Field><Label htmlFor="zone">Time zone</Label><Select id="zone" options={[{ value: "utc", label: "UTC" }]} value={zone} onValueChange={setZone} placeholder="Choose" /></Field>',
  use: 'Select takes an options array ({ value, label } or strings) and value/onValueChange; it renders its own trigger and list.'
}

const comboboxParts: LumenTranslation = {
  example:
    '<Combobox id="country" list="country-options" label="Country" options={countries} emptyMessage="No matches" onValueChange={setCountry} />',
  use: 'Combobox is one input with list (an id), options, emptyMessage and onValueChange; it renders its own list.'
}

const radioParts: LumenTranslation = {
  example:
    '<RadioGroup aria-label="Priority"><label><input type="radio" name="priority" value="normal" /> Normal</label><label><input type="radio" name="priority" value="high" /> High</label></RadioGroup>',
  use: 'RadioGroup wraps native radio inputs: <label><input type="radio" name value /> Text</label> for each choice.'
}

const emptyParts: LumenTranslation = {
  example:
    '<Empty><h2>No satellites match</h2><p>Try another search.</p><Button onClick={clear}>Clear filters</Button></Empty>',
  use: 'Empty takes a native heading, a <p> and actions as children.'
}

const avatarParts: LumenTranslation = {
  example: '<Avatar src={user.photo} alt={user.name} fallback="AB" />',
  use: 'Avatar takes src, alt and fallback (the initials) as props.'
}

const alertParts: LumenTranslation = {
  example:
    '<Alert variant="warning"><strong>Two satellites in safe mode</strong><p>Vega and Lyra need attention.</p></Alert>',
  use: 'Alert takes a <strong> title and a <p> as children; variant is default, success, warning or destructive.'
}

const fieldParts: LumenTranslation = {
  example:
    '<Field invalid={Boolean(error)} describedBy="email-hint"><Label htmlFor="email">Email</Label><Input id="email" type="email" required /><p id="email-hint">We never share it.</p><FieldError>{error}</FieldError></Field>',
  use: 'Field groups Label, the control, a hint <p> named by describedBy, and FieldError.'
}

const headerParts: LumenTranslation = {
  example:
    '<AppHeader leading={<strong>Orbit</strong>} actions={<ThemeToggle />}><nav aria-label="Main"><a href="#fleet" aria-current="page">Fleet</a></nav></AppHeader>',
  use: 'AppHeader takes leading, status and actions props and the main content as children; links are native <a> in a <nav>. Sites use SiteHeader with brand and actions.'
}

const themeProvider: LumenTranslation = {
  example: '<ThemeToggle /> // or: const { isDark, toggleTheme } = useThemeToggle()',
  use: 'No provider: the theme is data-theme on <html>. Use ThemeToggle or useThemeToggle() to switch it.'
}

const toaster: LumenTranslation = {
  example:
    '<ToastProvider placement="bottom-right"><App /></ToastProvider>\nconst toast = useToast(); toast.create({ title: "Saved", variant: "success" })',
  use: 'Wrap the app once in ToastProvider, which renders the viewport, and call useToast().create({ title, description, variant }).'
}

const typography: LumenTranslation = {
  use: 'Use native <h1>–<h6> and <p>, or Typography; Lumen styles them with its tokens. PageHeader gives a page title, description and actions.'
}

/** Exports and parts from other libraries, by the name an agent imports or renders. */
const partTranslations: Readonly<Record<string, LumenTranslation>> = {
  AccordionContent: nativeAccordion,
  AccordionItem: nativeAccordion,
  AccordionTrigger: nativeAccordion,
  AlertDescription: alertParts,
  AlertDialogAction: alertDialogParts,
  AlertDialogCancel: alertDialogParts,
  AlertDialogContent: alertDialogParts,
  AlertDialogDescription: alertDialogParts,
  AlertDialogFooter: alertDialogParts,
  AlertDialogHeader: alertDialogParts,
  AlertDialogTitle: alertDialogParts,
  AlertDialogTrigger: alertDialogParts,
  AlertTitle: alertParts,
  AppHeaderActions: headerParts,
  AppHeaderBrand: headerParts,
  AppHeaderNav: headerParts,
  AppHeaderNavLink: headerParts,
  AvatarFallback: avatarParts,
  AvatarImage: avatarParts,
  ComboboxContent: comboboxParts,
  ComboboxEmpty: comboboxParts,
  ComboboxInput: comboboxParts,
  ComboboxItem: comboboxParts,
  ComboboxList: comboboxParts,
  ComboboxTrigger: comboboxParts,
  DialogContent: dialogParts,
  DialogDescription: {
    example:
      '<Dialog aria-labelledby="t" aria-describedby="d"><DialogHeader><DialogTitle id="t">Invite</DialogTitle><p id="d">They get an email.</p></DialogHeader>…</Dialog>',
    use: 'Write the description as a <p id> in DialogHeader or DialogBody and point the Dialog’s aria-describedby at it.'
  },
  DialogTrigger: {
    example:
      '<Button onClick={() => setOpen(true)}>Invite</Button>\n<Dialog open={open} onOpenChange={setOpen}>…</Dialog>',
    use: 'Open a Dialog from state: a Button sets open, and <Dialog open onOpenChange> closes on Escape and returns focus to it.'
  },
  EmptyStateAction: emptyParts,
  EmptyStateDescription: emptyParts,
  EmptyStateTitle: emptyParts,
  FieldDescription: fieldParts,
  FieldLabel: fieldParts,
  FieldMessage: fieldParts,
  FormControl: fieldParts,
  FormDescription: fieldParts,
  FormField: fieldParts,
  FormItem: fieldParts,
  FormLabel: fieldParts,
  FormMessage: fieldParts,
  Heading: typography,
  NavLink: headerParts,
  Paragraph: typography,
  RadioGroupItem: radioParts,
  SelectContent: selectParts,
  SelectGroup: selectParts,
  SelectItem: selectParts,
  SelectLabel: selectParts,
  SelectTrigger: selectParts,
  SelectValue: selectParts,
  Tab: { example: '<TabsTrigger value="profile">Profile</TabsTrigger>', use: 'Use TabsTrigger inside TabsList.' },
  TabList: { use: 'Use TabsList, with a TabsTrigger for each tab.' },
  TabPanel: { use: 'Use TabsPanel value="…" for each tab’s content.' },
  TableBody: nativeTable,
  TableCaption: nativeTable,
  TableFooter: nativeTable,
  TableHead: nativeTable,
  TableHeader: nativeTable,
  TableHeaderCell: nativeTable,
  TableRow: nativeTable,
  TabsContent: {
    example: '<TabsPanel value="profile">…</TabsPanel>',
    use: 'Use TabsPanel value="…" for each tab’s content.'
  },
  Text: typography,
  ThemeProvider: themeProvider,
  Toaster: toaster,
  TooltipProvider: { use: 'Not needed: remove it. Tooltip works on its own.' },
  TooltipTrigger: tooltipParts,
  useTheme: themeProvider
}

const iconChild: LumenTranslation = {
  example: '<Button><Plus aria-hidden="true" /> New command</Button>',
  use: 'Put the icon inside the component as a child, before or after the text.'
}

const checkedChange: LumenTranslation = {
  example: '<Switch checked={on} onChange={event => setOn(event.currentTarget.checked)} aria-label="Email alerts" />',
  use: 'Switch and Checkbox are native inputs: use checked or defaultChecked with onChange and event.currentTarget.checked.'
}

const fieldLabel: LumenTranslation = {
  example: '<Field><Label htmlFor="name">Name</Label><Input id="name" /></Field>',
  use: 'Name the control with Field and Label (htmlFor matching its id), or wrap a Switch or Checkbox in a <label>.'
}

const variantTone: LumenTranslation = {
  use: 'Use variant for the tone.',
  valuesOf: 'variant'
}

/** Props from other libraries, as "Component.prop", or "*.prop" for any Lumen component that lacks the prop. */
const propTranslations: Readonly<Record<string, LumenTranslation>> = {
  '*.endIcon': iconChild,
  '*.leftIcon': iconChild,
  '*.rightIcon': iconChild,
  '*.startIcon': iconChild,
  'Accordion.collapsible': nativeAccordion,
  'Accordion.type': {
    example: '<Accordion><details name="faq"><summary>…</summary>…</details></Accordion>',
    use: 'Accordion has no type: items are native <details>; give them the same name attribute to keep one open.'
  },
  'Alert.description': alertParts,
  'Alert.title': alertParts,
  'Alert.tone': variantTone,
  'Avatar.initials': avatarParts,
  'Avatar.name': avatarParts,
  'Badge.color': variantTone,
  'Badge.tone': variantTone,
  'Button.icon': iconChild,
  'Checkbox.label': fieldLabel,
  'Checkbox.onCheckedChange': checkedChange,
  'Input.label': fieldLabel,
  'Pagination.onPageChange': {
    example: `<Pagination current={page} total={pages} href={next => \`#page-\${next}\`} />`,
    use: 'Pagination renders links: pass current, total and href(page); read the page from the URL or the link’s click.'
  },
  'Pagination.page': {
    use: 'Pagination takes current, total and href(page) instead of page and onPageChange.'
  },
  'Pagination.totalPages': { use: 'Pagination takes total for the page count.' },
  'Select.label': fieldLabel,
  'Skeleton.circle': { use: 'Use shape="circle".' },
  'Skeleton.variant': { use: 'Use shape for its outline, and width and height for its size.' },
  'Stack.spacing': {
    use: 'Use gap: "related", "group" or "section" for the relationship, or a size from "xs" to "3xl".'
  },
  'Switch.label': fieldLabel,
  'Switch.onCheckedChange': checkedChange,
  'Table.striped': {
    use: 'Table has no stripes; it has layout ("scroll", "condensed" or "records") and stickyHeader.'
  },
  'Textarea.label': fieldLabel
}

/** How Lumen writes an export or part that another library has, when Lumen has none by that name. */
export const translationFor = (name: string): LumenTranslation | undefined =>
  Object.hasOwn(partTranslations, name) ? partTranslations[name] : undefined

/** How Lumen writes a prop that another library's component takes. */
export const propTranslationFor = (component: string, prop: string): LumenTranslation | undefined => {
  const key = `${component}.${prop}`

  if (Object.hasOwn(propTranslations, key)) return propTranslations[key]

  const any = `*.${prop}`

  return Object.hasOwn(propTranslations, any) ? propTranslations[any] : undefined
}

/** Every translated export name, for tests and for listing. */
export const translatedNames = (): string[] => Object.keys(partTranslations)

/** Every translated prop key, "Component.prop" or "*.prop". */
export const translatedProps = (): string[] => Object.keys(propTranslations)

/** One line for a translation: the sentence, then the example when there is one. */
export const translationText = (translation: LumenTranslation): string =>
  translation.example ? `${translation.use} For example: ${translation.example}` : translation.use

/**
 * The guide lumen_get_setup gives React projects: the names agents most often bring from other
 * libraries, each with the Lumen form. Built from the same table lumen_validate uses.
 */
export const reactTranslationGuide = (): string[] => {
  const groups = new Map<LumenTranslation, string[]>()

  for (const [name, translation] of Object.entries(partTranslations)) {
    groups.set(translation, [...(groups.get(translation) ?? []), name])
  }

  return [
    'Lumen components wrap native HTML. Where shadcn/ui or Radix use a part component, Lumen usually takes the native element inside the Lumen wrapper. These names don’t exist in Lumen:',
    ...[...groups].map(([translation, names]) => `- ${names.join(', ')}: ${translation.use}`)
  ]
}
