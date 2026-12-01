# Kanban composition and movement

Lumen provides layout and interaction contracts for status-based boards without owning product data,
workflow names, persistence, authorization, or API updates.

## Scope

- `KanbanBoard` provides horizontal overflow, responsive column sizing, scroll snapping, focus treatment,
  and the `ui:kanban-move-request` behavior boundary.
- `KanbanColumn` provides a semantic column surface identified by `value`.
- Use the existing `Card` for items, `Badge` for visible status text, `Empty variant="compact"` for empty
  columns, and `Skeleton` to preserve column geometry while loading.
- The first contract moves items between columns. Applications that support ordering may add `beforeId`
  when requesting a move; Lumen does not calculate or persist ranks.
- Large boards remain server-backed. Paginate or incrementally load each column rather than mounting
  hundreds of cards or assuming virtualization can preserve drag, focus, and screen-reader context.

## Controlled movement

Mark each item with `data-ui-kanban-item="stable-id"` and place a dedicated button inside it with
`data-ui-kanban-handle`. Do not make the entire card draggable. Astro's `UIPrimitives`, registered Web
Components, and React's `useKanban` support mouse drag, touch pointer movement, and Left/Right Arrow
movement from the focused handle.

Lumen emits a cancellable `ui:kanban-move-request` event:

```ts
interface LumenKanbanMoveDetail {
  beforeId?: string
  fromColumn: string
  input: 'keyboard' | 'pointer'
  itemId: string
  toColumn: string
}
```

The event never moves the item. The application should prevent the event when the move is invalid,
set `aria-busy="true"` and a visible pending state while saving, update its own data after success, and
restore the previous state with an error announcement after failure. Status names, moderation rules,
visibility, optimistic data, and rollback stay in the host application.

### Keyboard moves and announcements

Left and Right Arrow on a focused handle request a move to the adjacent column in visual order,
including right-to-left layouts. Edge columns do not wrap, and an item with `aria-busy="true"` cannot
request another move. When the request is not prevented, Astro and Web Components announce
`Move requested to <column>.` in a polite live region inside the board. The column name comes from
its `aria-label`, then its first `h2`, `h3`, or `[data-ui-kanban-column-label]` element, then its
`value`. That text is English and reports the request, not the result. Announce success or failure
from the host application. React's `useKanban` adds no live region, so React hosts render their own
status message.

### Persisting moves on the server

The move detail is the request payload. Keep the board in host state, update it optimistically,
send `itemId`, `toColumn`, and an optional `beforeId` to the server, and restore the previous state
when the request fails:

```tsx
import { useKanban } from '@santi020k/lumen-react'

const kanban = useKanban({
  onMoveRequest: async ({ itemId, toColumn, beforeId }) => {
    const previous = cards
    setPending(itemId)
    setCards(moveCard(previous, itemId, toColumn))
    try {
      await api.updateStatus({ beforeId, itemId, status: toColumn })
      setStatus(`Moved to ${columnLabel(toColumn)}.`)
    } catch {
      setCards(previous)
      setStatus('Could not move the card. It is back in its previous column.')
    } finally {
      setPending(undefined)
    }
  }
})
```

Set `aria-busy="true"` on the pending item so it cannot be moved again before the request settles.
In Astro and Web Components, listen for `ui:kanban-move-request` on the board. Call
`preventDefault()` synchronously when your rules reject the move, then run the same optimistic
update and rollback.

## Column counts

Lumen does not count cards for web columns, because a paginated or incrementally loaded column does
not mount every card. Render the total from host data next to the heading. Keep the heading text
equal to the column name so the move announcement stays short:

```astro
<KanbanColumn value="active">
  <h3>In progress</h3>
  <Badge variant="secondary">{activeTotal} cards</Badge>
  …
</KanbanColumn>
```

On React Native, SwiftUI, and Compose, `LumenKanbanColumn` renders its count through `formatCount`,
with an optional capacity. `LumenKanbanBoard` exposes localized accessibility move actions through
`formatMove`. Both report a move as the complete next column set (`onColumnsChange` or a SwiftUI
binding), not as a move event. To persist a native move, compare the next set with the previous one
to find the card's new column and position, then send that to the server.

## Layout customization

Customize the layout without replacing its behavior:

```css
.product-board {
  --ui-kanban-column-width: clamp(17rem, 32vw, 24rem);
  --ui-kanban-column-min-height: 24rem;
  --ui-kanban-gap: 1rem;
}
```

## Loading and empty states

Render every expected column during loading and put card-shaped `Skeleton` blocks inside each one.
This preserves the workspace geometry and avoids replacing the board with a page-level spinner. Use a
compact `Empty` inside a column after loading completes; use the default `Empty` only when the entire
board has no meaningful columns or next action.

## Validation matrix

Before shipping a board, verify:

| Surface         | Required evidence                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| Keyboard        | Every move is possible from the dedicated handle; edge columns do not wrap unexpectedly; focus remains stable.       |
| Screen reader   | Board, columns, handles, pending state, successful move, and failed move have understandable names or announcements. |
| Mouse and touch | Drag starts only from the handle, scrolling remains possible outside it, and invalid targets do not accept a move.   |
| Direction       | Left/Right movement follows both LTR and RTL visual order.                                                           |
| Motion          | Reduced motion removes decorative transitions without hiding state changes.                                          |
| Reflow          | Columns and controls remain usable at 200% and 400% zoom without page-level horizontal overflow.                     |
| Localization    | Long translated headings, counts, empty copy, and status text wrap without clipping.                                 |
| Failure         | Slow, rejected, repeated, and out-of-order requests expose pending state and roll back deterministically.            |
| Scale           | Pagination or incremental loading bounds DOM size while counts and empty states remain accurate.                     |
