# Consumer UI recipes

These additions address repeated composition work in real applications. They preserve application
ownership of requests, financial rules, drafts, purchases, and persistence.

## Static React icons

For a known icon set, import the renderer and definitions from the new static entrypoint:

```tsx
import { Button } from '@santi020k/lumen-react'
import { Icon, Search, X } from '@santi020k/lumen-react/icons'

<Button><Icon icon={Search} decorative /> Search</Button>
<Icon icon={X} label="Closed" size="sm" />
```

Definitions are also available from `@santi020k/lumen-core/icon-data`. The interface catalog remains
canonical in `icons/lumen.icons.json`; `pnpm run generate:platform-icons` regenerates its explicit
web exports. No additional consumer dependency is required. Static rendering shares SVG and
accessibility behavior with the existing named `Icon`. A label exposes an image role; an unlabeled
icon is decorative. Filled or custom definitions can be supplied directly.

Keep the root `Icon name="…"` API for runtime names and registered icon packs. Mixing it with static
icons still includes its runtime registry. There is no automatic conversion of dynamic names, and
static interface exports do not replace brand-pack registration. Avoid namespace imports or an
application-created dictionary containing every static icon: both defeat selective imports.

Run `pnpm run measure:react-client-icons` after building core and React. It compares real Vite browser
bundles containing Button, Card, Input, Table, and a named versus static search icon. It rejects a
static bundle retaining most of the registry. The initial local measurement was 749,279 versus
196,922 raw bytes and 197,790 versus 61,803 gzip bytes. This is fixture evidence, not a measurement
of any production application. The older Next.js benchmark remains a separate scenario.

## Recoverable project requests

Run `lumen add recoverable-form --target react`. Import the React foundation once. The recipe
includes its styles and a draft storage helper. The sample treats “Atlas” as taken and rejects
the first send so you can try recovery without a server.

```tsx
import { RecoverableForm } from './lumen/recoverable-form'

;<RecoverableForm
  draftId="team-42-project-request"
  draftFields={['projectName', 'timeline']}
  onCheckName={checkAvailability}
  onSubmit={sendRequest}
  onDirtyChange={setNavigationBlocked}
/>
```

Give each account and form a unique lowercase, hyphenated ID. Saving is off by default. A person
who opts in can restore or discard a local draft on their next visit. Drafts expire after seven
days. The default fields are project name, summary and timeline. Exclude any field that could
contain private information. The contact address and confirmation never enter the draft.
Local storage is shared by people using the same browser profile. Clear drafts on sign-out.

Return `'available'` or `'taken'` from the asynchronous name check. Reject the submit promise on
failure to keep the answers and offer a retry. Both handlers receive an abort signal as their
second argument. Verify all answers again on the server. Connect `onDirtyChange` to your router
for in-app navigation. Reload and tab close use the browser's own unsaved-changes prompt.

## Resizable workspace panels

Run `lumen add workspace-panels --target react` and import the React foundation once in your app.
The recipe keeps both panels mounted, so hiding details preserves edits. Give each account and
workspace a distinct storage key to remember the split and visibility. Omit the key for a temporary
layout. The recipe stores only the width and collapsed state.

```tsx
import { WorkspacePanels } from './lumen/workspace-panels'

;<WorkspacePanels
  primaryTitle="Orders"
  primary={orders}
  secondaryTitle="Order details"
  secondary={editor}
  storageKey="orders-layout"
  labels={{
    hide: 'Hide details',
    show: 'Show details',
    reset: 'Reset layout',
    resize: 'Resize orders'
  }}
/>
```

Drag the divider or focus it and use the arrow keys. Hold Shift for larger steps. Home and End
move to the 25% and 75% limits. Double-click the divider or use Reset layout to return to 60%.
Below 48rem of available width the panels stack. Each scrolls independently. Set
`--workspace-height` on a parent to change the default height of 65dvh.

## Responsive record tables

`Table layout="records"` is opt-in in Astro and React; use `<lumen-table layout="records">` in
Elements. The default remains a horizontally scrollable table. Records stack while the table itself
is narrower than 48rem, measured with a container query on the table wrapper rather than the
viewport, so a table in a narrow column stacks on a wide screen. Wider tables keep the normal column
grid. Records and condensed tables set `container-type: inline-size`, so a table inside a
shrink-to-fit parent, such as an `inline-grid` or a `width: max-content` box, needs a definite
width.

Write an ordinary table, with `TableCell` for its cells in Astro and React. Table restores the
semantics the stacked display drops: it adds `table`,
`rowgroup`, `row`, `columnheader`, `rowheader` and `cell` roles where none is written, and copies each
column header's text into its body cells' `data-label`, which the records CSS shows as the cell's
label. React and Elements apply this when the table mounts and keep it current as rows change; Astro
applies it through the `UIPrimitives` runtime.

```astro
<Table layout="records">
  <table>
    <caption>Upcoming collections</caption>
    <thead>
      <tr>
        <TableCell header record="title">Client</TableCell>
        <TableCell header>Due</TableCell>
        <TableCell header numeric>Amount</TableCell>
        <TableCell header><VisuallyHidden>Actions</VisuallyHidden></TableCell>
      </tr>
    </thead>
    <tbody>
      <tr>
        <TableCell record="title">
          <a class="ui-table__row-link" href="/collections/42">Example studio</a>
          <span class="ui-table__meta">Invoice 42</span>
        </TableCell>
        <TableCell>Dec 4</TableCell>
        <TableCell numeric record="trailing">$1,240.00</TableCell>
        <TableCell record="actions"><!-- icon button or menu trigger --></TableCell>
      </tr>
    </tbody>
  </table>
</Table>
```

`TableCell` renders the native `td`, or a `th` with `header`, and writes the record classes below.
Elements and Dioxus write them on native cells: `record="title"` is `class="ui-table__cell--title"`,
`numeric` is `data-numeric="true"`, and a header is `<th scope="col">`.

Roles, `data-label` attributes and `ui-table__label` children you write yourself are kept, so pages
that render without the runtime can still write them, with `TableCell label`; the complete typed React composition is
[record-table.tsx](../apps/next-smoke/app/consumer-recipes/record-table.tsx). `data-label=""` hides a
cell's label. The roles keep each value paired with its column header for assistive technology, and
the generated labels carry empty alternative text so it doesn't hear them twice. Each record card
reads like a list row:

- `record="title"` (`ui-table__cell--title`) leads the first line. Without it, a `th` in the row, or
  else the first plain cell of a row with trailing or action cells, takes that place.
- `record="trailing"` (`ui-table__cell--trailing`) holds the key figure, such as an amount, at the
  end of that line.
- `record="actions"` (`ui-table__cell--actions`) hugs the row's buttons or menu trigger at the end
  of the first line, without a label.
- `record="meta"` (`ui-table__cell--meta`) takes a full-width muted line under the first line, and
  `record="wide"` (`ui-table__cell--wide`) a full-width line among the labeled cells.
- Every other cell shows its column label. Labels on title, trailing, actions and meta cells are
  hidden.

Put a secondary line inside a cell with `ui-table__meta`. Link the record's title with
`ui-table__row-link`: its hit area covers the row, so the row opens without a click handler, while
buttons and links in other cells stay on top and keep working. Set `data-numeric="true"` on number
cells and their headers (`TableCell numeric`) for end alignment and tabular figures. Cells flow in a wrapping row, so a
value too long to share a line, such as an email address, takes its own line; values wrap without
truncation and keep whole words where they fit.

A `tfoot` totals row stacks like the body rows, under a divider. For an empty table, render one row
with a `ui-table__empty` cell spanning every column; for loading, set `aria-busy="true"` on the
`ui-table-wrap` wrapper, not the `table`, which dims rows already shown, and render
`ui-table__skeleton-row` rows in a `tbody` with `aria-hidden="true"`. `DataTable` renders both from
`loading` and its empty message, and sets `aria-busy` on its root. The recipe uses ordinary table children, as required by Lumen's public compound
contract. Give the wrapper `role="region"`, an accessible name, and `tabIndex={0}` when it can
scroll. Labels and values should use the same active locale; never derive labels from
CSS-generated strings.

Use this layout for operational records. Keep spreadsheet previews, multi-level headers, row and
column spans, and tables that depend on side-by-side numeric comparison in the default scroll
layout, or use `layout="condensed"` to keep the grid and hide `secondary` cells
while the table is narrow, as records does too; repeat their values in the title cell inside
`ui-table__meta ui-table__narrow`. Pagination is composed outside the table. The layout does not add
sorting, filtering, or virtualization; sorting and selection remain DataTable contracts, and
filtering belongs to `FilterBar` or React `DataTableView`.

The `/consumer-recipes` route in the Next smoke app exercises long names, maximum amounts, both
languages, and row actions. Browser tests capture light and dark screenshots at 320, 768, 769, and
1440 pixels, and resize the table itself across the 48rem breakpoint.

## React Native sheets

The existing `LumenSheet` now accepts optional `scrollable`, `avoidKeyboard`, `safeAreaInsets`,
`keyboardVerticalOffset`, `presentation`, and `dismissible` props:

```tsx
const insets = useSafeAreaInsets() // From the application's existing provider.

<LumenSheet
  title="Edit record"
  visible={open}
  onDismiss={() => setOpen(false)}
  dismissible={!pending}
  presentation="adaptive"
  safeAreaInsets={insets}
  avoidKeyboard
  scrollable
  actions={<LumenButton loading={pending} onPress={save}>Save</LumenButton>}
>
  <LumenTextField accessibilityLabel="Name" value={name} onChangeText={setName} />
</LumenSheet>
```

A scrolling body leaves the heading and actions outside the scroll region. Adaptive presentation
uses a centered, bounded dialog on windows at least 768 points wide. Pass the application's safe
area insets; Lumen does not add a second provider or require a new dependency. Keyboard avoidance
uses React Native's platform behavior. Set `keyboardVerticalOffset` for an external navigation
header when needed; do not also wrap the same content in another keyboard-avoidance container.

The sheet honors the system reduced-motion preference. Its visible title names the modal; supply
`accessibilityLabel` when rendering a sheet without a title. Decorative backdrop targets do not enter
keyboard navigation.

Defaults preserve bottom-sheet presentation, direct children, and ordinary dismissal. Dismissal
locking affects backdrop taps and platform back requests; applications must also disable their own
close actions. Native keyboard overlap still requires device testing in the consuming navigation
and Android window configuration. Web rendering cannot prove that behavior.

## Whole-unit amount entry

[whole-amount-field.tsx](../apps/next-smoke/app/consumer-recipes/whole-amount-field.tsx) is a copyable
consumer recipe built from Field, Label, and NumberField. It retains editable text, so clearing the
field does not become zero. The numeric keyboard and explicit instructions accept ungrouped ASCII
digits; a separately formatted preview follows the locale and currency. Group separators,
exponents, negatives, fractional amounts, unsafe integers, and values above the application's
maximum are rejected rather than guessed or rounded.

This recipe deliberately models whole units, such as whole Colombian pesos. It does not parse
arbitrary localized currency text or convert fractional currencies. Define a minor-unit contract
first for those requirements. Field errors are linked to the input and participate in native form validation; an empty required input uses
native required validation. The caller must enforce validity at submission and validate again at
the API boundary. Currency formatting is presentation, not financial validation.

## Adaptive SwiftUI editor

[adaptive-editor.swift](recipes/adaptive-editor.swift) is a consumer-owned composition using
LumenSurface and SwiftUI layout. Supply preview, controls, and actions. It places controls beside
the preview in a sufficiently wide landscape window, below it in narrow windows, and below it at
accessibility text sizes. Controls scroll independently, while a safe-area action region can wrap
from horizontal to vertical. Use LumenButton, LumenSlider, and other public controls inside slots.

Keep crop geometry, undo history, photo rendering, draft ownership, and export coordination in the
application. Do not copy fixed preview sizes between products. Verify minimum-height windows,
landscape, split view, large text, and long localized action labels in the consuming editor.

## Searchable icon picker for macOS

Copy [SearchableIconPicker.swift](../packages/lumen/templates/swiftui/SearchableIconPicker.swift)
from the Lumen package into your macOS target. The picker is a template, not part of the Swift
package, and is marked `@available(macOS 14, *)`: gate it with `if #available(macOS 14, *)` when
the target still supports macOS 13. It opens a single-selection popover with focus in the search
field. Supply identifiable options, a selection
binding, a display name and an icon view. An optional `detail` closure adds a second line to each result.
Typing filters the names and preserves the order of the supplied options. Up and Down highlight a
match while focus stays in the search field, so they work with macOS Keyboard navigation off, and
VoiceOver announces each highlighted match. Up from the first match keeps it highlighted. Return
chooses the highlighted match, or else the first one, which VoiceOver then announces. With Keyboard navigation on, Tab also reaches the
result buttons, which Return and Space activate. Escape closes the popover.

## macOS desktop shell and menu-bar panel

In the Apple Playground for macOS, choose **Examples → Open Desktop Recipes**. The
[SwiftUI example](../apps/playground-apple/Sources/LumenApplePlayground/PlaygroundExamplesView.swift)
uses a native `NavigationSplitView` with a branded header, a `LumenSearchField`, and
`LumenListRow` navigation grouped by `LumenSectionHeader`. Keep search and the status footer
outside the sidebar's `ScrollView`. The window owns the selected destination and the search
query, so filtering the sidebar leaves the current detail open.

In the recipe window, enable **Preferences → Show in menu bar** to try the activity panel.
Host the panel in a native `MenuBarExtra` with `.menuBarExtraStyle(.window)`, and apply the
Lumen theme at the scene root. Give the panel a stable frame, scroll the activity body inside
it, and put the **Open Desktop Recipes** action below the scroll view so it stays visible.
Size the frame for your app's content and verify that longer lists can scroll without resizing
the menu-bar window.

In **Preferences → Activity history**, the info icon opens contextual help through
`LumenTooltip`. The adjacent choice button hosts a `LumenListBox` in a `.lumenPopover`.
Supply an accessible name for the info icon and keep the selected value in a binding.
`autoFocus: true` moves keyboard focus to the list and highlights the current choice when
the popover opens. The selection updates the **Activity** view, and **Done** dismisses the popover.

The **Templates** destination shows a searchable grid built with `LumenSearchField`,
actionable `LumenCard` tiles, and `LumenEmptyState`. Search matches names and categories.
Each card has one action, and the selected template remains selected when it is filtered
out of the grid.

## Executable consumer workflows

The [consumer workflows preview](https://lumen.santi020k.com/docs/web/consumer-workflows) uses
synthetic records and editable forms. Install the React sources with:

```bash
lumen add validated-form --target react
lumen add operational-records --target react
```

The React `operational-records` install also includes `src/lumen/records-workspace.tsx`.
Render `<RecordsWorkspace />` with Lumen React styles and matching versions of Lumen React and
Core. Try pasting a tab-separated customer name and billing email into the first name field.
One invalid value rejects the entire paste. Use Undo and Redo to revisit accepted edits.
Switch currency formats, expand the activity months and resize the table into cards while editing.

Open **Filter customers** to combine conditions. The URL carries the current filters and the
browser stores named filters locally. Keep sensitive values out of filters and shared URLs.
The sample rows reset on reload. Connect your own authorized data source before using real records.

For schema validation, forms inside dialogs, captcha widgets, and character limits, see
[form recipes](form-recipes.md) and the `schema-form`, `form-dialog`, and `captcha-field` recipes.

`ValidatedFormRecipe` combines native validity with the host's `validate` callback. Return field
errors with `controlId` matching the visible control. Submission errors retain drafts; duplicate
submit events are guarded while the request is pending. The host owns requests, server validation,
authorization, cancellation and idempotency. The recipe focuses the first invalid control, links
the summary to controls, refreshes errors after an attempted submission, and clears feedback on
reset. All feedback strings are supplied by the consumer. Browser-native validation messages use
the browser's language; use host validation when every message needs an application-selected locale.

`OperationalRecordsRecipe` composes DataTable records layouts, expansion, anchored DropdownMenu
actions and Dialog. Supply stable row IDs, localized labels and controlled manual sorting. The
application owns server pagination and the resulting row order. Test menu-to-dialog focus inside
the real scrolling boundary before replacing a consumer's custom menu.
Sorting actions live outside the table so the records layout's visually hidden header contains no
hidden interactive controls on narrow screens.

### Exact formatted amount drafts

```tsx
;<AmountField
  id="amount"
  name="amount"
  locale="es-CO"
  defaultValue="1234.50"
  fractionDigits={2}
  invalidMessage="Escribe un monto completo."
  required
/>
```

Use public Field/Label/FieldError around the field. `value`, `defaultValue` and `onValueChange` use
ASCII decimal strings. Display uses the requested locale; hidden native submission uses a complete
decimal string without grouping. Empty and trailing-decimal drafts have no complete value.
`ui:amount-change` carries `{ draft, value }`, where `value` is undefined until complete. No
floating-point conversion or rounding occurs. Fraction precision is explicit (0–20); the field
rejects unsupported characters, malformed paste grouping and excess precision. Editing can
temporarily disturb existing group separators. Rejected input preserves the previous value and
sets native custom validity until the user edits a valid value. Inputs are bounded to 1024
characters. Native required, disabled, read-only and form reset behavior remain available.
The caret follows the same significant digit while grouping changes; deleting a group separator
removes the adjacent digit, and typing a second decimal separator moves past the existing one.
`min` and `max` take complete ASCII decimal strings, compare exactly and set native custom validity
on the visible input. Localize them with `rangeUnderflowMessage` (`{min}`) and
`rangeOverflowMessage` (`{max}`). The hidden submitted input mirrors `required`, `min`, `max`,
`disabled`, `form` and `name`.

Astro requires UIPrimitives. Elements uses `<lumen-amount-field name="amount" locale="es-CO"
default-value="1234.50" aria-label="Amount COP"></lumen-amount-field>`. A host ID `amount` gives the
visible input ID `amount-input` for labels. React Hook Form uses `LumenAmountFieldController`,
`getLumenManagedFieldState` and host rules; do not register the formatted visible input as an amount.

Currencies, units, business limits beyond `min`/`max`, rounding policy and conversion to minor units belong in the application.
KinJar's explicit minor-unit fields should retain that contract rather than adopting decimal major
units implicitly. The earlier whole-unit money recipe remains useful for that separate contract.

### Reader-owned activity feeds

MessageScroller remains passive by default. `autoScroll` (Elements: `auto-scroll`) enables following
when within `scrollThreshold` pixels of the end (default 32). Give stable keyed rows
`data-ui-message-item` for anchor preservation when prepending history. A public Button with
`data-ui-message-jump` jumps to the end and hides there. `ui:message-scroll-state` reports `{ atEnd }`.
The host owns message IDs, fetching, unread counts and concise status announcements. Do not put an
entire token-streaming feed in an aria-live region. The controller disables browser scroll anchoring while active and restores the previous style on
disposal. Automatic following and anchor correction use instant scrolling, restoring the host's
previous scroll behavior when disposed.

## Asynchronous actions and recovery

Use controlled state and the existing Button, Alert/ErrorState, Progress, and status surfaces:

| State            | Presentation                                           | Application responsibility                                       |
| ---------------- | ------------------------------------------------------ | ---------------------------------------------------------------- |
| Idle             | Enabled action and clear consequence                   | Validate prerequisites                                           |
| Pending          | Loading action; persistent progress for long work      | Guard concurrent calls synchronously; retain request identity    |
| Success          | Persistent completion text and appropriate next action | Confirm the actual result before declaring success               |
| Failure          | Safe inline error and explicit recovery                | Preserve entered data and distinguish retryable failures         |
| Cancelling       | Explain that cancellation is in progress               | Wait for cancellation acknowledgement before returning to idle   |
| Uncertain result | Explain that completion is being checked               | Reconcile with the server before repeating a consequential write |

For React, `Button loading={pending}` blocks activation and exposes busy state. A form should also
prevent repeated submit events and disable relevant fields. Use a ref or request controller to guard
same-turn submissions; visual loading state alone is not an idempotency mechanism. Disable dismissal
only while losing the view would lose required context. Restore focus after a dialog closes and
announce completion once through a polite status region.

### Async buttons

`createLumenAsyncButton` from `@santi020k/lumen-core` handles these rules for one action. It
ignores repeated presses while a run is pending, applies the Button loading state with
`setLumenButtonLoading` (or the `loading` attribute on a `lumen-button`), and passes an
`AbortSignal` to the action. It can retry on its own, and it puts back the button's focus and
disabled state when the run ends. It announces the result once with your localized labels. A
synchronous throw or a rejection both resolve as `{ status: 'error' }`, so `run()` never rejects.
The default error label is generic; map known errors yourself instead of showing raw messages.

```ts
import { createLumenAsyncButton } from '@santi020k/lumen-core'

const button = document.querySelector<HTMLElement>('[data-save]')
const status = document.querySelector<HTMLElement>('[data-save-status]') // role="status"

if (button && status) {
  const save = createLumenAsyncButton({
    button,
    status,
    action: ({ signal }) =>
      fetch('/api/draft', { method: 'PUT', signal }).then(response => {
        if (!response.ok) throw new Error(String(response.status))
      }),
    retries: 2,
    retryDelay: attempt => attempt * 1000,
    labels: { busy: 'Saving…', success: 'Draft saved.', error: 'Could not save the draft.' }
  })

  document.addEventListener('astro:before-swap', save.dispose, { once: true })
}
```

With a button, the controller runs on its clicks. Pass `listen: false` for a submit button and call
`run()` from the form's submit handler. `abort()` cancels a run and announces `labels.aborted`;
`dispose()` cancels silently and removes listeners. You can also pass a `signal` that disposes the
controller when it aborts. Use `shouldRetry` to stop retries for failures that must not repeat,
such as a declined payment.

In React, omit `button` and read the state with `useSyncExternalStore`. Cancel pending work on
unmount with `abort()`; `dispose()` is permanent and would break Strict Mode's second effect run.

```tsx
const [save] = useState(() => createLumenAsyncButton({ action: saveDraft, labels }))
const state = useSyncExternalStore(save.subscribe, save.getState)

useEffect(() => () => { save.abort() }, [save])

<Button loading={state.pending} onClick={() => void save.run()}>Save</Button>
<p role="status">{state.message}</p>
```

For SwiftUI and React Native, use native Lumen loading buttons and progress/status surfaces. Keep
operations owned by the application rather than starting them from visual component initialization.
Cancellation support is explicit: only show Cancel when the operation can honor it. Superseded work
must not clear a newer request's pending state. A completed export can show a persistent saved state;
a later edit can make that action available again.

Undo is an application transaction exposed through a status action. Retain focus and announce its
result. Lumen should not decide what can be reversed, retry payments, restore purchases, publish a
post, or store an idempotency key. See [error handling](error-handling.md) for the existing
cross-platform recovery surfaces and announcement contracts.

## Attachment previews and file lists

Use AttachmentList with native `li` children. Compose each row from Attachment without `href` when
it contains separate download, replace, or remove controls. Avoid nesting controls inside a linked
Attachment. The list is a native `ul` in Astro and React; Elements exposes a list role and preserves
its native `li` children.

AttachmentPreview accepts a browser-owned `src`, required `alt`, optional `contentType`, explicit
`state`, localized `labels`, and `retryKey`. Non-image MIME types show a fallback and do not render an
image in Astro or React. Loading, error, and unavailable states can be controlled by the application.
Changing the source or retry identity clears an earlier image failure. This component does not embed
PDFs, execute document content, optimize private images on the server, or fetch attachment metadata.

React uses `caption` and `actions` nodes. Astro uses named `caption` and `actions` slots. Elements
requires an owned native image marked `data-ui-attachment-preview-image` inside a
`data-slot="attachment-preview-media"` container, plus a status paragraph marked
`data-ui-attachment-preview-message` and `data-slot="attachment-preview-fallback"`. Supply only an
image URL to this child contract. Its host supports `content-type`, `state`, `retry-key`, `error-label`,
`loading-label`, and `unavailable-label`; add an accessible name to the figure host.

DOM adapters emit `ui:attachment-preview-change` with only `{ state }`; React provides
`onStateChange`. Transitions are reported after initialization. File URLs are not included in these
events. The application owns validation, authorization, object URL creation and revocation,
replacement, removal confirmation, and persistence. Fallback text does not disable those independent
actions. Never use real identity documents in demonstration data.

## Page and section headers

Install `page-header` or `section-header` through the separately installed `@santi020k/lumen` CLI for Astro, React or Elements:

```bash
pnpm exec lumen add page-header --target astro
pnpm exec lumen add section-header --target react
pnpm exec lumen add page-header --target elements
```

These recipes wrap the public `PageHeader` and `SectionHeader` components, which own the layout,
typography and responsive action placement. The `page-header` recipe adds ancestor breadcrumbs above
the header, a status badge in the header body, and a named action group. It names the page with an
`h1`. The `section-header` recipe uses an `h2` by default; Astro and React accept a `level` from 2
through 6 to match the surrounding document. Associate the containing section with the same
`headingId` through `aria-labelledby`. The id names the title text, so the count is not part of the
section's name.

Astro recipes accept required `title` and `headingId`, optional `description`, and translated
`actionsLabel`. The page recipe also accepts `breadcrumbs`, `breadcrumbLabel` and `status`. The section
recipe accepts a caller-formatted `count`; `SectionHeader` renders it inside the heading, read as
"Title (count)", and renders nothing for an empty string. Put controls in the `actions` slot. React
uses equivalent props and an `actions` node. Elements recipes author the `lumen-page-header` and
`lumen-section-header` parts with `data-slot` attributes: edit the heading text, level, id,
breadcrumb labels, `count` attribute and action-group names in the copied HTML. Breadcrumb uses a
native `nav` child and Link wraps a native anchor to retain link activation and keyboard semantics.
Supply an accessible, meaningful count such as “12 records” or “12 registros”.

Identity and action groups wrap naturally. The identity column can shrink to the available width
and wraps long tokens. Optional descriptions, badges and actions leave no empty containers.
Action groups use `role="group"`; ordinary Tab order reaches every control. Do not use Toolbar
for these independent actions unless the application intentionally needs its arrow-key contract.
The application owns navigation, export, refresh and record creation. The recipes do not initiate
requests or announce success before the application confirms it.

## Dashboard filters and record details

Use `FilterBar` to group existing SearchField, Select/NativeSelect, date controls, and reset actions.
It does not fetch records or persist filters. In React, `filters` contains stable IDs and display
labels; `onRemoveFilter(id)` and `onReset()` request changes from the host. Keep one
`LumenDataViewState` owner and use `createDataViewServerRequest` for server filtering. Reset the page
when criteria change, abort superseded requests, and ignore responses from older requests. Preserve
URL/storage ownership in the application using the existing data-view helpers.

Pass a complete localized `resultLabel`, such as "0 matching records". Leave it absent while the
count is unknown; do not announce a fabricated zero. `pending` marks the region busy and disables
React removal/reset actions. Disable authored Astro controls in the same state. The native details
control remains keyboard usable without JavaScript. `open` controls the initial Astro disclosure;
React also supports `defaultOpen` and `onOpenChange`. Supply closed mobile defaults only when the
application can reliably determine its layout; hiding active criteria can obscure a filtered view.

Astro provides `active` and `actions` slots. Elements preserves authored native details, controls,
active-filter buttons and a polite status region inside `<lumen-filter-bar aria-label="Filters">`.
Use the public Lumen controls in both adapters. Give each removal action a name containing both
criterion and value. Keep active criteria visible outside the collapsed controls.

React `DataTable` supports `layout="records"`, `column.render(cell, row)`, and
`renderDetails(row)`. Sorting still reads the original cell or its explicit `sortValue`, never a
badge's rendered text. Use stable `rowValue`/`id` values; expanded IDs must not depend on page order.
`expandedRowIds` plus `onExpandedRowIdsChange` controls expansion across paging, and
`defaultExpandedRowIds` starts it uncontrolled. Customize `expandLabel`, `collapseLabel`, and
`detailsLabel` for the current language. Details travel with their record during sorting. The
renderer owns links/actions and should label them by record.

```tsx
const [sort, setSort] = useState<DataTableSort | null>(null)
const columns = [
  { key: 'client', label: 'Client', sortable: true },
  { key: 'balance', label: 'Balance', sortable: true, sort: 'number' as const,
    render: (cell: DataTableCell) => typeof cell === 'number' ? <Badge>{cell}</Badge> : 'Unavailable' }
]
<DataTableSortControls columns={columns} sort={sort} onSortChange={setSort} />
<DataTable columns={columns} rows={serverPage} layout="records" sort={sort}
  sortMode="manual" onSortChange={setSort} renderDetails={row => <p>{String(row.id)}</p>} />
```

The toolbar and headers share one sort state. `sortMode="manual"` preserves the supplied page
order. Astro supports the same mode; Elements uses `sort-mode="manual"`. Both dispatch
`ui:data-table-sort-change` with `{ key, columnIndex, direction }`. Annotate authored headers with
`data-ui-datatable-sort-key` to identify server fields. `direction="none"` requests default order.
Responsive records use the documented `ui-table__label` child contract and retain keyboard access to
sortable headers.

### Expandable records in Astro and Elements

Astro's data-driven DataTable renders a detail row when `detailsKey` names a row field. The
disclosure button sits in the first cell and the detail spans every column, including in
`layout="records"` cards. `expandedRowIds` lists the row values that start open. For rich details,
author the same contract inside Astro's default slot or `<lumen-data-table>`:

```html
<lumen-data-table layout="records" aria-label="Invoices">
  <table role="table">
    <thead role="rowgroup"><tr role="row"><th scope="col">Invoice</th><th scope="col">Total</th></tr></thead>
    <tbody role="rowgroup">
      <tr role="row" data-value="1042">
        <td role="cell"><span class="ui-table__label" aria-hidden="true">Invoice</span>
          <div class="ui-table__value">
            <lumen-button variant="ghost" size="icon" class="ui-data-table__expand" data-ui-datatable-expand
              aria-expanded="false" aria-controls="invoice-1042-details" aria-label="Expand record: Invoice 1042"
              data-ui-datatable-expand-label="Expand record: Invoice 1042"
              data-ui-datatable-collapse-label="Collapse record: Invoice 1042" hidden>…</lumen-button>
            Invoice 1042
          </div>
        </td>
        <td role="cell"><span class="ui-table__label" aria-hidden="true">Total</span>COP 25,000</td>
      </tr>
      <tr role="row" data-ui-datatable-detail>
        <td role="cell" colspan="2" class="ui-table__cell--wide">
          <section id="invoice-1042-details" aria-label="Record details: Invoice 1042">…</section>
        </td>
      </tr>
    </tbody>
  </table>
</lumen-data-table>
```

The disclosure must be a native `button` (Lumen Button). Without JavaScript the button stays
hidden and every detail row remains visible. The runtime then reveals the buttons and hides closed
details. It swaps between the optional expand and collapse labels, and keeps each detail row after its record during sorting.
A selection column widens detail rows by one column. Each toggle dispatches
`ui:data-table-expansion-change` with `{ value, expanded, values }` from the root.

### Row actions

Put row actions in their own column with the existing DropdownMenu. Name each trigger after its
record, for example "Actions for Invoice 1042", so a list of triggers stays distinguishable. In
React, render the menu from `column.render` and set `record: 'actions'` so the column hugs its
trigger and sits at the end of a stacked record's first line. Use `getRowLabel` so disclosure,
selection and action names share one record label:

```tsx
const invoiceLabel = (row: DataTableRow) => `Invoice ${String(row.number)}`
const actions: DataTableColumn = {
  key: 'actions', header: 'Actions', record: 'actions',
  render: (_cell, row) => (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Actions for ${invoiceLabel(row)}`}>Actions</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => openInvoice(row)}>Open</DropdownMenuItem>
        <DropdownMenuItem onClick={() => requestVoid(row)}>Void…</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
<DataTable columns={[...columns, actions]} rows={invoices} getRowLabel={invoiceLabel} selectable />
```

In Astro, place the DropdownMenu inside a `TableCell record="actions"`; in Elements, inside a
`ui-table__cell--actions` cell. Each control
in a record is a separate Tab stop. DataTable adds no row click handler, so menu, selection and
disclosure activation never compete. To make a whole row open its record, give the record's title
link `ui-table__row-link` instead of adding a click handler: the link stays the single keyboard stop
and accessible name for the row, its hit area covers the row, and buttons, inputs and other links in
the row stay above it.

### Multi-column sorting and selection in React

Pass ordered `sorting` with `onSortingChange`, or `defaultSorting`, for multiple criteria. The first
entry is primary: it alone sets `aria-sort` and reaches `onSortChange`. With `multiSort`,
Shift+click or Shift+Enter on a header appends a criterion or reverses an existing one. Each header
then names its priority through `sortPriorityLabel(priority, direction)`. Plain activation resets
to one criterion. Shift is not available on touch: give touch users an explicit control that updates
`sorting`. In manual mode, send the complete ordered criteria to the server.

`selectable` renders a leading checkbox column. Use `selectedRowIds` with
`onSelectedRowIdsChange`, or `defaultSelectedRowIds`. Select-all toggles only the rendered rows and
shows a mixed state; IDs from other server pages remain selected. With `name`, row checkboxes submit
their row values with a form. Localize `selectAllLabel` and `selectRowLabel`; row names add the
record label. `DataTableView` remains the companion for search, filters, pagination, eligibility and
batch actions over a page of records.

## Review proposed changes

Use `ChangeSummary` before confirmation for imports, allocations, or settings. Each item has a
stable `id`, a field `label`, explicit `before` and `after` strings, and an application-owned
`changed` boolean. The component never infers financial equality, parses amounts, or applies the
proposal. Supply `summary` for localized counts and customize the four before/after/state labels.
Both changed and unchanged states use visible text, so meaning is available without color.

```tsx
;<ChangeSummary
  label="Review allocation"
  summary="1 changed field"
  items={[
    { id: 'amount', label: 'Amount', before: 'COP 25,000', after: 'COP 30,000', changed: true },
    { id: 'owner', label: 'Owner', before: 'Example studio', after: 'Example studio', changed: false }
  ]}
/>
```

Astro accepts the same props. Elements accepts `.items` and `label`, `summary`, `before-label`,
`after-label`, `changed-label`, and `unchanged-label` attributes. Its setter validates unique IDs
and typed display values, copies input records, and renders text safely. Authored audit notes remain
intact. Keep original ledger facts in the application; confirmation creates an auditable command.

## Data availability and freshness

Distinguish `available`, `missing`, `pending`, `stale`, and `failed` in the application model. Use
Stat for a value, Badge for the state, FormattedDate for the last successful observation, and
ErrorState/Alert with an explicit recovery action when collection fails. A successful observation
of zero renders zero. Missing metrics render "Unavailable" and chart data uses `y: null`; stale
values retain their last known value and timestamp with a visible stale label. Refreshing should
retain usable prior data rather than replacing it with zero or a misleading empty state.

```tsx
;<Stat label="Downloads" value={metric.value === null ? 'Unavailable' : formatNumber(metric.value)}>
  <Badge variant={metric.stale ? 'warning' : 'outline'}>{metric.stale ? 'Stale' : 'Available'}</Badge>
  {metric.observedAt && <FormattedDate dateTime={metric.observedAt}>{formatDate(metric.observedAt)}</FormattedDate>}
  <Button loading={refreshing} onClick={refresh}>
    Refresh
  </Button>
</Stat>
```

Use timestamps or stable period keys for chart `x`; put localized date text in `xLabel`. Different
periods may have identical display labels. Do not collapse their identities. Freshness thresholds,
permissions, collection schedules, and retry decisions belong to the application.

## Import review flow

Compose FileUpload, Stepper, Alert, DataTable, ChangeSummary, and explicit confirmation actions.
Use the steps Choose file → Review issues → Review changes → Confirm → Result. Keep parsing and
reconciliation in the host. FileUpload validation is input assistance, not proof of safe content.

Hold a versioned proposal separate from current records. Report invalid rows with line numbers and
safe descriptions; show the accepted, rejected, unchanged, and changed counts. Block confirmation
until blocking issues are resolved. Provide an accessible downloadable issue report if the host
supports it. Use `ChangeSummary` for proposed field changes and a responsive record table for row
preview. A retry must reuse/reconcile the application's transaction identity rather than applying
the same proposal twice. Retain the original file/proposal on failure; let the user correct or cancel.

At confirmation, display the destination and consequence, disable concurrent submissions, and
wait for durable acknowledgement before showing success. Keep an audit record of accepted rows and
changes. A timeout is an uncertain result requiring reconciliation, not automatic failure or retry.
Lumen does not implement CSV/XLSX parsing, merge policy, or destructive import semantics.

## Activity inbox

Compose Popover, FloatingBadge, Timeline, Pagination, and Empty/ErrorState. Count unread events in
the host; omit the badge while the count is unknown. Name the trigger, such as "Activity, 3 unread",
and use a region/list inside Popover rather than a menu role for non-menu content. Each event needs
a stable ID, meaningful action, timestamp, and visible read/unread state. Use an explicit mark-read
command; opening the panel should not silently discard notifications.

Keep unread changes and page requests independently pending. Announce a successful mark-read once,
retain the item and count on failure, and preserve focus while pages load. Preserve historical events
and distinguish empty history from a failed request. The host owns read cursors, permissions,
pagination, subscription cleanup, and durable persistence.

React Popover/DropdownMenu now promote panels to the browser top layer when the Popover API is
available. Placement defaults to `bottom-start`, flips vertically, and clamps to the visual viewport.
Logical start/end follows text direction; `offset` and `collisionPadding` adjust safe spacing.
`positioning="none"` opts out for specialized application layout. The fixed-position fallback cannot
escape every transformed ancestor in older browsers. Cleanup restores styles and owned focus;
focus moved into a newly opened dialog is retained.

## Changelog list

Compose `Timeline` for release order, one `TimelineItem` per version, a heading with a stable id
that links to itself, `FormattedDate` for the release date, and `Badge` for change kinds and the
"Latest" marker. Keep releases newest first and mark only the first one as latest. Badges show
words such as Added, Fixed, and Breaking; color only repeats them. Format the date in the host
with a fixed time zone and keep the ISO date in `datetime` so server and client agree.

```astro
<Timeline aria-label="Release history">
  <TimelineItem aria-labelledby="changelog-v6-0-0">
    <Stack gap="sm">
      <Stack align="center" direction="horizontal" gap="sm" wrap>
        <h3 id="changelog-v6-0-0"><Link href="#changelog-v6-0-0">Version 6.0.0</Link></h3>
        <Badge variant="outline">Latest</Badge>
      </Stack>
      <FormattedDate datetime="2026-12-01">December 1, 2026</FormattedDate>
      <Typography><ul><li><Badge variant="success">Added</Badge> Segmented Meter for quotas.</li></ul></Typography>
    </Stack>
  </TimelineItem>
</Timeline>
```

`ChangeSummary` reviews before-and-after field values and is not a release-notes list. Lumen ships
no `ReleaseList` component: Timeline and Stack already provide the layout, so a component would
only add API surface. The live example is in the web docs under Changelog and notifications.

## Notification bell

Compose `Popover` with a `PopoverTrigger` that holds a decorative bell `Icon` and a
`FloatingBadge`, and a `PopoverPanel` with a heading, a list of notification links, and a "See all"
link. Put the unread count in the trigger name, such as "Notifications, 2 unread", and set
`aria-hidden="true"` on the badge so the count is read once. Cap the visible badge at "9+" and keep
the exact count in the name; omit the badge while the count is zero or unknown. Set
`aria-haspopup="dialog"` on the trigger and `role="dialog"` with `aria-labelledby` on the panel,
because the panel holds links rather than menu items.

```astro
<Popover>
  <PopoverTrigger aria-haspopup="dialog" aria-label="Notifications, 2 unread" style="position: relative;">
    <Icon name="bell" decorative />
    <FloatingBadge aria-hidden="true" placement="top-end">2</FloatingBadge>
  </PopoverTrigger>
  <PopoverPanel aria-labelledby="notifications-title" role="dialog">
    <h3 id="notifications-title">Notifications</h3>
    <ul role="list"><li><Link href="/invites/42">Ana invited you to Billing</Link> <Badge>Unread</Badge></li></ul>
    <Link href="/notifications">See all notifications</Link>
  </PopoverPanel>
</Popover>
<VisuallyHidden aria-live="polite"></VisuallyHidden>
```

Announce new arrivals once through the separate polite live region instead of relying on the
changed button name, which screen readers do not announce reliably. Show read state as text and
mark items read with an explicit action. Paging, empty history, failures, and read cursors follow
the activity inbox guidance above and stay in the host.

## Persistent Kanban moves

Use the existing `useKanban` move request or Astro/Elements `ui:kanban-move-request` event as an
application command. Track stable item IDs, source/destination columns, order, and a server revision.
Prefer pessimistic persistence for consequential workflows: keep the item in its confirmed column,
disable a second move for that item, and announce pending status. Apply the returned canonical board
only after the server acknowledges success. On failure retain confirmed state, explain recovery,
and restore focus to the item or its move action.

For optimistic boards, store a rollback snapshot with the request ID. A rejected or superseded
request must not overwrite newer board state. Reconcile conflicts from the server rather than
replaying stale order. Guard duplicate submissions, cancel listeners on unmount, and offer keyboard
move actions alongside drag interaction. Announce the resulting column after success. Persisting,
reordering, authorization, retries, and audit history belong to the application, not to Lumen.

## Numeric relationships and dashboard quadrants

ScatterChart accepts `formatX` and `formatY` independently; `formatValue` remains the fallback for
Y/size presentation. `xDomain` and `domain` define explicit X/Y bounds. `xScale="log"` places positive
raw X values logarithmically; zero, negative, or missing X and unavailable Y are omitted. Explicit log
bounds must be positive, finite, and increasing. Empty log charts use finite fallback bounds.

```tsx
;<ScatterChart
  aria-label="Reach and momentum"
  xScale="log"
  xDomain={{ min: 1, max: 100000 }}
  domain={{ min: -10, max: 10 }}
  formatX={value => formatNumber(Number(value))}
  formatY={value => `${value}%`}
  series={growthSeries}
  references={[
    { id: 'reach', label: 'Reach threshold: 1,000', x: 1000 },
    { id: 'momentum', label: 'No change: 0%', y: 0 },
    { id: 'target', label: 'High reach and positive momentum', x: 1000, xEnd: 100000, y: 0, yEnd: 10 }
  ]}
/>
```

References are descriptive lines (`x` or `y`) or regions (`x`, `xEnd`, `y`, `yEnd`). Visible reference
labels accompany the plot for nonvisual access. Keep thresholds, momentum calculations, audience
normalization, and quadrant classification in the host. Astro has the same props. Elements uses
`x-scale`, `x-min`, `x-max`, `domain-min`, and `domain-max`; set `.references`, `.categoryFormatter`,
and `.valueFormatter` for reference geometry and independent axis presentation. No application
business formula belongs in the chart component.

## Installable operational workflows

The React consumer-workflows preview now includes saved views, inclusive numeric/date ranges,
page-scoped selection, exact whole-unit entry, review-before-confirm, import reconciliation and
record history. All examples use synthetic data and explicit application callbacks.

```bash
lumen add review-workflow --target react
lumen add import-review --target react
lumen add record-workspace --target react
```

`ReviewWorkflowRecipe` uses the [form review lifecycle](powerful-forms.md#review-and-commit-a-proposal).
Supply localized labels, validation, an allowlisted proposal builder and submission/reconciliation
callbacks. Uncertain results require checking the original command before another attempt.

`ImportReviewRecipe` receives a localized summary, stable issue/record IDs and proposed field
changes. It exposes source locations, distinguishes blocking findings from warnings, navigates one
record at a time and prevents confirmation while blocking findings remain, while pending, or when
there are no records. `onIssue` optionally moves to the application's source location. `onConfirm`
requests the host's confirmation/commit flow; the host owns file parsing, matching, proposal
revisions, full-batch review policy, idempotency and durable success. Do not mark a file safe simply
because its displayed issue list is empty. Supply a separate result state after a confirmed import.

`RecordWorkspaceRecipe` composes responsive facts and an event timeline. Supply already formatted
values, event order, timestamps, state labels and links/actions connecting corrections to original
events. `historyFeedback` replaces history with application-owned loading/error feedback when it is
unavailable; an empty event list alone means confirmed empty history. Permissions, balances,
financial calculations and the ledger remain outside the recipe.

These operational recipes are React-specific. Their component foundations remain available to
Astro and Elements; no React controller or TanStack dependency is introduced into those adapters.

## Public feedback board

Install the editable Astro composition with `lumen add feedback-board --target astro`.
`FeedbackBoard` requires an instance `id` and translated `labels` for every visible message.
It composes Card, Badge, Button, Select and labeled form fields. Mount UIPrimitives once in the
layout. The sorting Select retains its native fallback.

Import `initializeFeedbackBoard` from the installed `src/lumen/feedback-board.ts`. Pass the rendered
section and application callbacks `load(sort, signal)`, `submit(FormData, signal)` and
`vote(id, signal)`. Load returns public items with `id`, `title`, `description`, `status`, formatted
`votes` and boolean `voted`. Validate network responses in these callbacks. Supply approved public
records only. Labels, statuses, endpoints, authentication, moderation, vote identity and submission
receipts belong to the application.

```ts
import { initializeFeedbackBoard } from './lumen/feedback-board'

// Implement these callbacks in the application API adapter.
import { loadPublicIdeas, submitFeedback, voteForIdea } from './feedback-api'

const root = document.querySelector<HTMLElement>('#product-feedback')
if (root) {
  const dispose = initializeFeedbackBoard(root, {
    load: loadPublicIdeas,
    submit: submitFeedback,
    vote: voteForIdea
  })
  document.addEventListener('astro:before-swap', dispose, { once: true })
}
```

Initialize on each `astro:page-load` when using ClientRouter. Reinitializing the same section disposes
its previous listeners. Submission stays disabled until callbacks are connected. Supply the named
`fallback` slot with a contact or direct-feedback link for visitors using the page without JavaScript.
Submission receipts and board refresh failures use separate status regions, so a successful write
stays confirmed when refreshing fails. The recipe aborts replaced loads and ignores stale results, preserves form
text, exposes failures with retry, serializes mutations, and returns focus to its status after a
mutation. Aborting a request requires the application to reconcile uncertain submissions before
retrying. The recipe performs a fresh load after a successful mutation. It supports multiple boards.

## Responsive navigation

Install `lumen add responsive-navigation --target astro`. The editable header wraps `SiteHeader`, so
mount `UIPrimitives` once in the root layout. Supply an instance `id`, `home` link, `links` with
optional `current`, and translated `labels.navigation`, `labels.open`, `labels.close`.

`collapse="sheet"`, the recipe default, opens the links and actions in an off-canvas native popover
from the inline-end edge below a 40rem header width. Focus moves to the close button inside the
sheet; Escape, the close button, and a click on the backdrop close it and return focus to the menu
button. `collapse="panel"` opens them below the brand instead, and Escape returns focus to the
toggle. Both close on link activation and when the header widens past 40rem. The sheet toggle works
through the Popover API without JavaScript, the panel keeps its links inline until the runtime
loads, and browsers without the Popover API keep the sheet's links inline. The runtime releases
its listeners during Astro navigation. Tune the sheet width with `--ui-site-header-sheet-width`.

Compose this header into the marketing or docs shell below with the application's brand,
search, language and theme controls. Desktop links retain ordinary browser keyboard navigation.

## Context navigation

Use `ContextNavigation` below a primary header when the available links change with a selected
workspace, product, or platform. `lumen add context-navigation --target astro|react|elements`
installs a workspace switcher above the links for the chosen workspace; import the installed
`context-navigation.css` once. Pass an array of workspaces, each with an `id`, a `label`, and its
own `links`, and mark the current page's link `current` so it gets `aria-current="page"`.

The select keeps one accessible name, and each link menu is named after its workspace. Choosing a
workspace only changes which links are shown; following a link is what navigates, so the page never
changes while someone is still choosing. Without JavaScript, a **Switch** button submits
`?workspace=<id>`, which Astro pages rendered on demand and server-rendered React pages (through
`defaultWorkspace`) can read; the Elements starter needs JavaScript. Long link sets scroll inside the
bar, and the page itself never scrolls sideways.

## Application shells

Shells are editable frames that wrap your own pages. Install one with
`lumen add dashboard-shell|docs-shell|marketing-shell --target astro|react|elements`. Each install
writes the frame and a stylesheet scoped to `.lumen-<shell>`. Import that stylesheet once in the
application layout, next to the adapter foundation. Pass page content as the Astro default slot or
React `children`; the Elements starter marks its content region with a comment. Without content,
each shell renders a short example so the frame is visible right after installation.

In Astro and React, navigation, table-of-contents, feature and footer entries are typed arrays at
the top of each file; the Elements starters write the same entries as static markup. Every shell
starts with a `SkipLink` to `#main-content`, labels each navigation landmark, and marks the current
page with `aria-current="page"`. Update the current entry per route. Astro shells need the
`UIPrimitives` runtime mounted once in the root layout to close the navigation sheet after a link,
collapse the header menu, and show `BackToTop`; the sheet itself opens and closes without script.

- `dashboard-shell`: a sticky `AppHeader` with search and account, a `Sidebar` of `SidebarItem`
  links, a `PageHeader`, and an `Empty` example. The same navigation appears as a full sidebar from
  64rem, an icon and label rail between 48rem and 64rem, and a sheet below 48rem. On phones the
  **Open navigation** trigger opens the sheet. Links keep their labels and active state at every width.
  The same search field stays in the header so resizing preserves the query and cursor. When the
  menu or close button disappears, focus moves to the current page link or the first visible link.
- `docs-shell`: a `SiteHeader` with `ThemeToggle`, grouped sidebar navigation, `Breadcrumb`,
  `Prose`, `PageNav`, and an "On this page" outline from 80rem. Below 48rem the sidebar collapses
  and **Browse documentation** opens it as a sheet.
- `marketing-shell`: a `SiteHeader` that collapses its links behind its own menu, an example `Hero`
  and feature cards, a `SiteFooter` with `SiteFooterGroup` link groups and a colophon, and
  `BackToTop`.

Each shell renders its navigation once. The collapsing sidebar and its trigger share Lumen's fixed
48rem breakpoint, so the shell stylesheets switch their grid at the same width; keep them in step if
you edit the layout. The React shells render on the server, and only the sidebar controller runs on
the client. Use
the [complete product recipes](../packages/lumen/README.md) when you want finished pages rather
than a frame.

## Hosted payment fields

Lumen has no card-number, expiry or security-code component, on purpose. Collect card details with
your payment provider's hosted fields, such as Stripe's Payment Element or the hosted fields from
Adyen or Braintree. They render inside the provider's iframes, so card numbers never reach your page,
which keeps your PCI DSS scope as small as it can be. A card input in your own DOM moves that data,
and the compliance work that comes with it, onto your site.

Hosted fields can't read Lumen CSS, and providers accept only concrete values: Stripe's color
variables reject `var()` and translucent colors. Install the theme helper to bridge the two:

```bash
pnpm exec lumen add hosted-payment-fields --target react
```

Every target installs the same `src/lumen/hosted-payment-fields.ts`, with no new dependencies:

- `resolveLumenPaymentTheme(container?)` reads the public `--ui-color-*` aliases in effect at
  `container` (the document by default) and returns opaque `#rrggbb` colors, the `--ui-font` stack,
  the root font size and Lumen's input radius. It throws a clear error when the Lumen stylesheet
  isn't loaded or a token is translucent.
- `toStripeAppearance(theme)` maps that theme to Stripe's Appearance API: the `stripe` or `night`
  base theme, color, font and radius variables, Lumen's field focus ring, and input, label, error and
  tab states. The result is assignable to `Appearance` from `@stripe/stripe-js` without importing it.
- `observeLumenPaymentTheme(onChange, container?)` calls back with new values after a `ThemeToggle`
  switch, a palette or preset attribute change, or a system color-scheme change, and returns a
  function that stops observing.

In React, resolve the theme on the client, then keep the fields in step with theme changes. The form
itself is a Lumen `Card` with an order summary, the Payment Element and one submit `Button`:

```tsx
'use client'

import {
  Alert,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  FormattedNumber,
  Separator,
  Stack
} from '@santi020k/lumen-react'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { type FormEvent, useEffect, useState } from 'react'

import {
  type LumenStripeAppearance,
  observeLumenPaymentTheme,
  resolveLumenPaymentTheme,
  toStripeAppearance
} from './lumen/hosted-payment-fields'

const stripePromise = loadStripe(import.meta.env.PUBLIC_STRIPE_KEY)

const CheckoutForm = ({ returnUrl, total }: { returnUrl: string; total: number }) => {
  const stripe = useStripe()
  const elements = useElements()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!elements) return undefined

    return observeLumenPaymentTheme(theme => {
      elements.update({ appearance: toStripeAppearance(theme) })
    })
  }, [elements])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!stripe || !elements) return

    setSubmitting(true)

    // confirmPayment redirects on success, so it only returns when the shopper must act.
    const { error: failure } = await stripe.confirmPayment({ elements, confirmParams: { return_url: returnUrl } })

    setError(failure.message ?? 'The payment didn’t go through. Check your details and try again.')
    setSubmitting(false)
  }

  return (
    <Card as="form" aria-labelledby="checkout-title" onSubmit={submit}>
      <CardHeader>
        <CardTitle as="h2" id="checkout-title">
          Payment
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Stack gap="group">
          <Stack direction="horizontal" justify="between">
            <span>Pro plan, billed annually</span>
            <FormattedNumber currency="USD" format="currency" value={total} />
          </Stack>
          <Separator />
          <PaymentElement />
          {error ? <Alert variant="destructive">{error}</Alert> : null}
        </Stack>
      </CardContent>
      <CardFooter>
        <Button disabled={!stripe} loading={submitting} type="submit">
          Pay <FormattedNumber currency="USD" format="currency" value={total} />
        </Button>
      </CardFooter>
    </Card>
  )
}

export const Checkout = ({
  clientSecret,
  returnUrl,
  total
}: {
  clientSecret: string
  returnUrl: string
  total: number
}) => {
  const [appearance, setAppearance] = useState<LumenStripeAppearance>()

  // The theme comes from computed styles, so resolve it in the browser after the stylesheet loads.
  useEffect(() => {
    setAppearance(toStripeAppearance(resolveLumenPaymentTheme()))
  }, [])

  if (!appearance) return null

  return (
    <Elements options={{ appearance, clientSecret }} stripe={stripePromise}>
      <CheckoutForm returnUrl={returnUrl} total={total} />
    </Elements>
  )
}
```

Astro and Elements use Stripe.js directly in a client script. Pass the element that contains the
form when a section sets its own `data-theme`:

```ts
import { loadStripe } from '@stripe/stripe-js'

import { observeLumenPaymentTheme, resolveLumenPaymentTheme, toStripeAppearance } from './lumen/hosted-payment-fields'

// The server renders the payment intent's client secret into data-client-secret.
const container = document.querySelector<HTMLElement>('#checkout')
const stripe = await loadStripe(import.meta.env.PUBLIC_STRIPE_KEY)
const clientSecret = container?.dataset.clientSecret

if (stripe && container && clientSecret) {
  const appearance = toStripeAppearance(resolveLumenPaymentTheme(container))
  const elements = stripe.elements({ appearance, clientSecret })

  elements.create('payment').mount('#payment-element')

  const stop = observeLumenPaymentTheme(theme => {
    elements.update({ appearance: toStripeAppearance(theme) })
  }, container)

  // In Astro, release the observer before a view transition replaces the page.
  document.addEventListener('astro:before-swap', stop, { once: true })
}
```

Fonts and limits:

- The fields render inside the provider's iframe, so your page's fonts aren't available there. System
  font stacks work as they are. For Lumen's bundled fonts, host the files on an `https` URL and pass
  them through Stripe's `fonts` option, either as `{ cssSrc }` for a stylesheet of `@font-face` rules
  or as `{ family, src, weight }`, where `weight` is a string. Use the first family name in
  `--ui-font`, such as `Lumen Inter`. Otherwise the fields fall back to the next font in the stack.
- The Appearance API covers the Payment, Address and Express Checkout Elements. The legacy Card
  Element ignores it and takes a `style` object instead.
- For another provider, map the `LumenPaymentTheme` fields to its style options the same way; the
  resolved values are plain strings.

The application owns everything that touches money: the provider script and keys, creating the payment
intent on the server, `confirmPayment`, 3-D Secure and other redirects, error recovery, receipts and
refunds. The helper only reads computed styles; it never loads a provider or sees card data. Pair it
with the [`interactive-pricing`](visual-interactions.md#installable-product-blocks) recipe, whose
`ui:plan-select` event or `onSelect` callback can start your checkout.
