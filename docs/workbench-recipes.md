# Complete React workbenches

The optional workbench recipes compose Lumen's existing public primitives into editable application
flows. They are React-specific; Astro and Elements retain their existing contracts. Install the React
adapter in the application and the CLI separately:

```bash
pnpm add @santi020k/lumen-react react react-dom
pnpm add -D @santi020k/lumen
pnpm exec lumen add records-workbench --target react
pnpm exec lumen add ai-workbench --target react
pnpm exec lumen add tauri-ai-workbench --target react
pnpm exec lumen add collection-movement --target react
```

Import `@santi020k/lumen-react/styles.css` once in the host and the opt-in
`@santi020k/lumen-react/styles/data-table-view.css` for record views. The installed source includes
`RecordsWorkbenchDemo`, `AIWorkbenchDemo`, and `CollectionMovementDemo`. These examples use
illustrative data and local state. They do not connect to a database, AI provider, or upload service.
Mount them as React components; an Astro host must hydrate them with its React integration.

## Editable records

`RecordEditor` and `useLumenRecordEditor` are available from the React root and the optional
`@santi020k/lumen-react/components/record-editor` entry. Provide a record with a stable `id`, opaque
`revision`, and string `values`, plus an explicit editable field list. A field list can cover an entire
row or a single cell. Drafts remain in memory and never replace the original row during editing.

Pass `available={false}` when a refreshed list loses a record: its editor retains the draft and blocks
saving without unmounting pending or uncertain work. The records recipe retains its selected snapshot
for this case. The workflow validates native constraints, applies optional application validation, presents a change
summary, and submits an immutable command containing only changed editable values. The command's
`expectedRevision` enables the server to reject concurrent edits. Editing after review invalidates the
proposal. A changed record revision preserves the draft and blocks saving until explicit reload.

`submit` returns success, a confirmed failure with safe feedback, or an uncertain outcome. Confirmed
failures retain the proposal for explicit retry. Thrown errors become uncertain: editing, dismissal,
and resubmission remain blocked. The optional `reconcile(command)` callback checks the durable result
without repeating the mutation. The demonstration includes both a rejected-save toggle and a lost
acknowledgement toggle; checking the latter returns its recorded local outcome.

The host owns authorization, revision checks, domain validation, idempotency, requests and durable
storage. Retain an editor while its command is pending or uncertain, even if a list refresh changes
which records are visible. Unmounting any component discards its in-memory draft.

## Optional table layout

Pass `layout` to `DataTableView` to expose width, order and logical start/end pin controls. The
render callback receives `view.layout.columnKeys` and `view.layout.style(key)`. Render headers and
cells in that order and apply the style to both. Use a fixed table layout so declared widths match
sticky offsets; the records recipe demonstrates the complete markup. Keyboard and touch users use
the same explicit controls. Logical offsets work in RTL without translating start/end to left/right.

Layout is independent of row data and existing view state. Control it with `state` and `onChange`, or
initialize it with `defaultState`. `parseDataTableLayoutState(unknown)` validates saved preferences,
including unique column keys and finite widths between 64 and 1200 pixels. Removed or hidden columns
do not contribute to rendered pin offsets. The host decides whether preferences should be saved.

## AI conversation workbench

`AIWorkbench` accepts a provider-neutral `transport(request)` returning an async sequence of events.
The host converts provider output into `reasoning`, `delta`, `source`, `tool`, and `approval` events;
the recipe validates these before rendering. Reasoning, content, and tool details are plain text. `SourceCitation` rejects
unsafe link schemes. Do not render arbitrary provider HTML.

The request contains the prompt, confirmed conversation history, attachment references and an
`AbortSignal`. Stop aborts the signal and ignores late results even if a provider ignores cancellation.
Retries archive the failed response and keep one user message. Editing an earlier message creates a
new version with only its preceding history; the previous transcript remains available. Restoring a
version swaps the current and saved transcript. Threads retain separate histories while mounted.
The existing `MessageScroller` follows streaming content only when the reader is near the end and
uses stable message IDs to retain reading anchors.

When the provider sends `reasoning` text, the response shows it in a `Reasoning` disclosure above the
answer. It opens while reasoning arrives and closes once when the first answer text appears, unless
the reader opened or closed it. The label reads "Thinking…" and then "Thought for N seconds", timed in
the view. A restored response uses the `thought` label instead. Reasoning is never sent back in the
conversation history. Tool steps stay in `ToolActivity` below the answer.

`MessageActions` under the answer offers Copy, a good or bad rating for a complete response, and
Retry on a failed or stopped last response. It is disabled while a response streams or a decision is
submitting; Copy stays available. Ratings stay in memory. Pass `onFeedback(messageId, value)` to
store them; `null` clears a rating. The host asks any follow-up question and decides what a rating
changes.

Pass `suggestions` (`{ label, value? }[]`) to show `PromptSuggestions` above the composer while a
thread is empty. Choosing one fills the composer and moves focus there; nothing is sent until the
person sends it. Localize every new label through `labels`, including `thoughtFor(seconds)`.

Generation transports must be read-only. Side effects use the explicit `onApproval(requestId,
decision)` callback, after the displayed proposal is approved or rejected. A request cannot be
submitted twice in the same thread, including after restoring an older version. A thrown callback
becomes uncertain and disables another action attempt. The host must check durable action status
before offering recovery. Server authorization and idempotency remain mandatory across sessions.

Optional `uploads` supplies an explicit upload callback, an acceptance hint, byte/count limits and
application validation. File selection starts the callback. Pending or failed uploads block sending;
users can retry failures or remove files. Removal and unmount abort pending work, and late completion
cannot reattach a removed file. Only returned attachment references enter conversation history. The
demonstration returns references locally and never uploads bytes. The production host owns file type
inspection, authorization, malware checks, storage lifecycle and deletion of abandoned uploads.

No history, drafts, file bytes, approvals or messages are persisted or logged by these recipes. The
host should set its own thread/version limits and storage policies before using unbounded sessions.

## Tauri v2 desktop AI workbench

Install `tauri-ai-workbench` (`lumen add tauri-ai-workbench --target react`) when hosting a Lumen
AI workbench inside a Tauri v2 desktop app with a Rust backend. The installed files stay under
`src/lumen/` and include:

- `src/lumen/tauri-ai-workbench.tsx` and `src/lumen/tauri-ai-workbench.css`: a Studio-themed
  desktop workbench (`data-lumen-preset="studio"`) with scheme toggling, streaming reasoning,
  tool status, source citations, and explicit approval cards.
- `src/lumen/tauri-ai-transport.ts`: a zero-dependency structural bridge (`createTauriAiTransport`
  and `createTauriApprovalHandler`) that accepts `{ Channel, invoke }` from `@tauri-apps/api/core`,
  validates every Rust stream frame, forwards `AbortSignal` to `lumen_cancel_stream`, and falls back
  to `uncertain` if an approval command throws or returns an unrecognized status.
- `src/lumen/tauri-ai-commands.rs` and `src/lumen/tauri-ai-capability.json`: copy-ready Tauri v2
  Rust command handlers (`lumen_stream_prompt`, `lumen_cancel_stream`, `lumen_resolve_approval`)
  with `CancellationRegistry` and a least-privilege `core:default` capability definition.

Copy the Rust module into `src-tauri/src/lumen_ai.rs` and merge the capability into
`src-tauri/capabilities/` manually. Keep local inference, provider credentials, filesystem access,
and side effects owned by Rust behind explicit approvals.

## Collection movement

`orderLumenCollection` and `moveLumenCollectionItem` in core accept flat nodes with unique IDs and
nullable parent IDs. Before, after and inside moves preserve whole subtrees and domain fields,
reject missing targets and descendant cycles, and return new arrays without mutating the input.
Forest validation is iterative so deeply nested input does not overflow the call stack.

`useCollectionMovement` in React adds controlled move requests, cancellation, desktop drag handles
and localized announcements. Its move button opens the recipe's destination controls so keyboard,
touch and assistive-technology users can perform the same reorder and folder moves without dragging.
The optional `canMove` callback prevents application-invalid destinations. Desktop drops are accepted
only for a drag started within that hook instance. The host applies accepted order, permissions,
pending state and persistence; the hook announces requests rather than claiming a server save.

This extension supports ordinary rendered collections. It does not claim drag scrolling or virtualized
tree/grid movement; use bounded or paginated data and verify focus and screen-reader output in the
actual application.
