# Layout components

<!-- cspell:words dblclick usize -->

Disclosure, page structure, headers, content lists, panes, carousels, kanban boards, and message
scrolling. The components render the same markup as `@santi020k/lumen-react` (checked by
`tests/parity_layout.rs`), so Lumen's stylesheet styles them. Every first example below compiles
as a test and appears on the Lumen documentation site.

Dioxus Native (Blitz) delivers click, mouse, keyboard, and input events, but no pointer, scroll,
drag-and-drop, double-click, or mounted events, and it cannot scroll or measure an element from
code. The renderer notes say how each component handles that.

## Accordion

A stack of `details` disclosures with single or multiple open items. Compose it with
`AccordionItem`, `AccordionTrigger` (the `summary`), and `AccordionContent`. A `Collapsible` with a
`value` also joins the accordion's state.

| Prop              | Type                        | Default    | Description                                      |
| ----------------- | --------------------------- | ---------- | ------------------------------------------------ |
| `variant`         | `AccordionVariant`          | `Default`  | `Default`, `Flush`, or `Hairline`                |
| `icon`            | `AccordionIcon`             | `Chevron`  | `Chevron`, `None`, or `Plus` for every item      |
| `r#type`          | `AccordionType`             | `Multiple` | `Single` keeps at most one item open             |
| `collapsible`     | `bool`                      | `true`     | In single mode, whether the open item can close  |
| `value`           | `Option<Vec<String>>`       | `None`     | Open item values; makes the accordion controlled |
| `default_value`   | `Vec<String>`               | `[]`       | Initially open values when uncontrolled          |
| `on_value_change` | `EventHandler<Vec<String>>` |            | Called with the next open values                 |

`AccordionItem` takes a required `value`. `AccordionTrigger` and `AccordionContent` take `class`
and global attributes.

```rust
let mut open = use_signal(|| vec!["billing".to_string()]);

rsx! {
    Accordion {
        r#type: AccordionType::Single,
        value: open(),
        on_value_change: move |next| open.set(next),
        AccordionItem { value: "billing",
            AccordionTrigger { "Billing" }
            AccordionContent { p { "Invoices, receipts, and payment methods." } }
        }
        AccordionItem { value: "team",
            AccordionTrigger { "Team" }
            AccordionContent { p { "Members, roles, and pending invitations." } }
        }
    }
}
```

Renderer notes: Blitz neither toggles nor hides `details` content, so the open state lives in
Rust. The trigger toggles on click, Enter, and Space and prevents the browser's own toggle on the
web; the content wrapper is `hidden` while closed. Deviations from lumen-react, which has no
part components: the trigger has `tabindex="0"` (Blitz does not focus `summary`), and the content
is wrapped in `div[data-slot="collapsible-content"]`. Plain `details` children still work and keep
the browser's native behavior on the web only.

## AspectRatio

Keeps content at a fixed width-to-height ratio.

| Prop    | Type             | Default    | Description              |
| ------- | ---------------- | ---------- | ------------------------ |
| `ratio` | `String`         | `"16 / 9"` | CSS `aspect-ratio` value |
| `style` | `Option<String>` | `None`     | Appended after the ratio |

```rust
rsx! {
    AspectRatio { ratio: "4 / 3",
        img { alt: "Workspace preview", src: "/preview.png" }
    }
}
```

Renderer notes: identical on every renderer.

## Collapsible

A single `details` disclosure. Compose it with `CollapsibleTrigger` and `CollapsibleContent`.

| Prop             | Type                      | Default | Description                                                     |
| ---------------- | ------------------------- | ------- | --------------------------------------------------------------- |
| `open`           | `Option<bool>`            | `None`  | Open state; makes it controlled                                 |
| `default_open`   | `bool`                    | `false` | Initial state when uncontrolled                                 |
| `on_open_change` | `EventHandler<bool>`      |         | Called with the next state                                      |
| `icon`           | `Option<CollapsibleIcon>` | `None`  | `Chevron`, `None`, or `Plus`; unset inherits the accordion icon |
| `value`          | `Option<String>`          | `None`  | Joins the surrounding `Accordion` under this value              |

```rust
let mut open = use_signal(|| false);

rsx! {
    Collapsible { open: open(), on_open_change: move |next| open.set(next),
        CollapsibleTrigger { "Advanced filters" }
        CollapsibleContent { p { "Environment, region, and framework filters." } }
    }
}
```

Renderer notes: same as `Accordion`.

## Container

Centers page content and caps its width.

| Prop   | Type               | Default | Description                                    |
| ------ | ------------------ | ------- | ---------------------------------------------- |
| `size` | `ContainerSize`    | `Lg`    | `Sm`, `Md`, `Lg`, or `Full`                    |
| `r#as` | `ContainerElement` | `Div`   | The rendered element, like the React `as` prop |

```rust
rsx! {
    Container { r#as: ContainerElement::Main, size: ContainerSize::Md,
        h1 { "Settings" }
    }
}
```

Renderer notes: identical on every renderer. `r#as` offers `Div`, `Section`, `Main`, `Article`,
`Aside`, `Header`, `Footer`, `Nav`, `Ul`, `Ol`, `Li`, `Form`, and `Span` instead of any tag.

## Direction

Sets `dir` on a wrapper and shares the direction with descendants through `use_direction()`.
`Resizable`, `KanbanBoard`, and `Carousel` read it to flip horizontal arrow keys.

| Prop  | Type             | Default | Description             |
| ----- | ---------------- | ------- | ----------------------- |
| `dir` | `DirectionValue` | `Ltr`   | `Ltr`, `Rtl`, or `Auto` |

```rust
rsx! {
    Direction { dir: DirectionValue::Rtl,
        p { "نص" }
    }
}
```

Renderer notes: lumen-react reads the computed CSS `direction` when a key is pressed; Dioxus reads
the nearest `Direction` instead, because Blitz exposes no computed styles. A `dir` attribute set
elsewhere does not flip the keys.

## FeatureGrid

A responsive list of product features. Compose it with `FeatureGridItem`.

| Prop      | Type                 | Default | Description                                    |
| --------- | -------------------- | ------- | ---------------------------------------------- |
| `columns` | `u8`                 | `3`     | Most columns on wide containers; clamps to 2-4 |
| `variant` | `FeatureGridVariant` | `Plain` | `Plain` or `Card`                              |

`FeatureGridItem` takes `title: Element` and optional `description`, `href`, `icon`, `index`, and
`heading_level` (default 3).

```rust
rsx! {
    FeatureGrid { variant: FeatureGridVariant::Card,
        FeatureGridItem {
            description: rsx! { "One token document drives every adapter." },
            index: rsx! { "01" },
            title: rsx! { "Shared tokens" },
        }
        FeatureGridItem { href: "/docs", title: rsx! { "Markup parity" } }
    }
}
```

Renderer notes: identical on every renderer.

## Hero

A landing hero labelled by its own heading.

| Prop                                                     | Type              | Default   | Description                              |
| -------------------------------------------------------- | ----------------- | --------- | ---------------------------------------- |
| `title`                                                  | `Element`         | required  | The title; its id names the section      |
| `eyebrow`, `description`, `actions`, `footnote`, `aside` | `Option<Element>` | `None`    | Optional parts                           |
| `layout`                                                 | `HeroLayout`      | `Split`   | `Split` or `Centered`                    |
| `heading_level`                                          | `Option<i64>`     | `1`       | Clamps to 1-6                            |
| `id`                                                     | `Option<String>`  | generated | Section id; the title id is `{id}-title` |

```rust
rsx! {
    Hero {
        actions: rsx! { Button { "Get started" } },
        description: rsx! { "Accessible primitives for every renderer." },
        eyebrow: rsx! { "Lumen" },
        title: rsx! { "Build calm interfaces" },
    }
}
```

Renderer notes: identical on every renderer.

## PageHeader

The top of a page or app view: eyebrow, title, description, actions, and a leading tile. Children
render in a body row under the header.

| Prop                                           | Type              | Default  | Description    |
| ---------------------------------------------- | ----------------- | -------- | -------------- |
| `title`                                        | `Element`         | required | The page title |
| `eyebrow`, `description`, `actions`, `leading` | `Option<Element>` | `None`   | Optional parts |
| `heading_level`                                | `Option<i64>`     | `1`      | Clamps to 1-6  |

```rust
rsx! {
    PageHeader {
        actions: rsx! { Button { "Invite" } },
        description: rsx! { "Manage who can edit this workspace." },
        title: rsx! { "Team" },
    }
}
```

Renderer notes: identical on every renderer.

## Prose

Styles plain HTML content such as rendered Markdown.

| Prop         | Type              | Default   | Description              |
| ------------ | ----------------- | --------- | ------------------------ |
| `appearance` | `ProseAppearance` | `Default` | `Default` or `Editorial` |

```rust
rsx! {
    Prose {
        h2 { "Release notes" }
        p { "Adapters share one class contract." }
    }
}
```

Renderer notes: identical on every renderer.

## SectionHeader

A heading row for a section, with an optional neutral count read as "Title (count)".
Use `size: SectionHeaderSize::Sm` for a compact card title, or `Md` (the default) for a section.
The `heading_level` remains independent and still controls document semantics.
Set `help` for a contextual popover and `help_label` for localized trigger text. Use
`inline_help: true` for an in-page disclosure. Whitespace-only help adds no action.
On Dioxus Native, both modes use an inline button with Enter and Space activation.

| Prop                                           | Type              | Default  | Description                                     |
| ---------------------------------------------- | ----------------- | -------- | ----------------------------------------------- |
| `title`                                        | `Element`         | required | The section title                               |
| `count`                                        | `Option<String>`  | `None`   | Count after the title; blank values are ignored |
| `eyebrow`, `description`, `actions`, `leading` | `Option<Element>` | `None`   | Optional parts                                  |
| `heading_level`                                | `Option<i64>`     | `2`      | Clamps to 1-6                                   |

```rust
rsx! {
    SectionHeader {
        actions: rsx! { Button { variant: ButtonVariant::Secondary, "Add" } },
        count: "12",
        title: rsx! { "Projects" },
    }
}
```

Renderer notes: browser popovers use the top layer. Blitz shows help in the document flow.

## Stack

A one-dimensional flex layout on Lumen's spacing scale.

| Prop        | Type           | Default    | Description                                                                                          |
| ----------- | -------------- | ---------- | ---------------------------------------------------------------------------------------------------- |
| `direction` | `Orientation`  | `Vertical` | Main axis                                                                                            |
| `gap`       | `StackGap`     | `Group`    | `None`, `Xs` to `Xl5`, or a role: `Related`, `Group`, `Section`, or `Page` (grows with the viewport) |
| `align`     | `StackAlign`   | `Stretch`  | `Start`, `Center`, `End`, or `Stretch`                                                               |
| `justify`   | `StackJustify` | `Start`    | `Start`, `Center`, `End`, or `Between`                                                               |
| `wrap`      | `bool`         | `false`    | Wraps children                                                                                       |
| `r#as`      | `StackElement` | `Div`      | The rendered element                                                                                 |

```rust
rsx! {
    Stack { direction: Orientation::Horizontal, gap: StackGap::Sm, justify: StackJustify::End,
        Button { variant: ButtonVariant::Secondary, "Cancel" }
        Button { "Save" }
    }
}
```

Renderer notes: identical on every renderer.

## Grid

A responsive CSS grid on Lumen's spacing scale.

| Prop             | Type             | Default | Description                                               |
| ---------------- | ---------------- | ------- | --------------------------------------------------------- |
| `columns`        | `GridColumns`    | `Auto`  | `One`, `Two`, `Three`, `Four`, `Six`, `Twelve`, or `Auto` |
| `gap`            | `GridGap`        | `Group` | Same scale as `Stack`                                     |
| `min_item_width` | `Option<String>` | `None`  | Minimum item width for automatic columns                  |
| `r#as`           | `GridElement`    | `Div`   | The rendered element                                      |

```rust
rsx! {
    Grid { min_item_width: "12rem",
        Card { "First" }
        Card { "Second" }
        Card { "Third" }
    }
}
```

Renderer notes: identical on every renderer.

## Steps

Numbered documentation or quick-start steps. Compose it with `StepsItem`. Numbering is CSS only.

| Prop     | Type          | Default | Description                                                       |
| -------- | ------------- | ------- | ----------------------------------------------------------------- |
| `layout` | `StepsLayout` | `List`  | `List` or `Rail`                                                  |
| `start`  | `Option<i64>` | `1`     | First number; values beyond one million in either direction use 1 |

`StepsItem` takes `title: Element`, an optional `marker`, `announce_marker` (exposes a custom
marker to screen readers), and `heading_level` (default 3).

```rust
rsx! {
    Steps { layout: StepsLayout::Rail,
        StepsItem { title: rsx! { "Add the crate" }, "Depend on lumen-dioxus." }
        StepsItem { title: rsx! { "Render the styles" }, "Put LumenStyles near the root." }
    }
}
```

Renderer notes: identical on every renderer.

## Toolbar

A labelled group of controls with the `toolbar` role.

| Prop          | Type          | Default      | Description      |
| ------------- | ------------- | ------------ | ---------------- |
| `aria_label`  | `String`      | `"Toolbar"`  | Accessible name  |
| `orientation` | `Orientation` | `Horizontal` | Layout direction |

```rust
rsx! {
    Toolbar { aria_label: "Formatting",
        Button { size: ButtonSize::Sm, variant: ButtonVariant::Ghost, "Bold" }
        Button { size: ButtonSize::Sm, variant: ButtonVariant::Ghost, "Italic" }
    }
}
```

Renderer notes: identical on every renderer. Like lumen-react, it does not add arrow-key focus
movement between controls.

## VisuallyHidden

Hides content visually while keeping it available to assistive technology.

| Prop        | Type   | Default | Description                                          |
| ----------- | ------ | ------- | ---------------------------------------------------- |
| `focusable` | `bool` | `false` | Shows the content while it has focus, for skip links |

```rust
rsx! {
    Button { size: ButtonSize::Icon, "×" VisuallyHidden { "Close" } }
}
```

Renderer notes: identical on every renderer.

## Watermark

Tiles rotated text over its content through a non-interactive overlay.

| Prop      | Type             | Default          | Description                                  |
| --------- | ---------------- | ---------------- | -------------------------------------------- |
| `content` | `Option<String>` | `None`           | Watermark text; takes precedence over `text` |
| `text`    | `String`         | `"Confidential"` | Text when `content` is unset                 |
| `gap`     | `f64`            | `120.0`          | Tile size in pixels; values below 1 use 1    |
| `rotate`  | `f64`            | `-22.0`          | Rotation in degrees                          |

```rust
rsx! {
    Watermark { content: "Draft",
        p { "Quarterly plan" }
    }
}
```

Renderer notes: the overlay uses a CSS `mask-image` data URL. Renderers without mask support,
such as current Blitz, show the content without the tiled text.

## WorkspacePanel

A titled panel that groups a heading, optional controls and the content they describe. The section
is named by its own title.

| Prop            | Type                   | Default   | Description                                            |
| --------------- | ---------------------- | --------- | ------------------------------------------------------ |
| `title`         | `Element`              | required  | The title; its id names the section                    |
| `description`   | `Option<Element>`      | `None`    | Supporting sentence under the title                    |
| `actions`       | `Option<Element>`      | `None`    | Controls at the end of the header                      |
| `layout`        | `WorkspacePanelLayout` | `Stack`   | `Rail` puts the header beside the body from 56rem wide |
| `padded`        | `bool`                 | `false`   | Spaces a group of controls or cards in the body        |
| `heading_level` | `Option<i64>`          | `2`       | Clamps to 1-6                                          |
| `id`            | `Option<String>`       | generated | Section id; the title id is `{id}-title`               |

```rust
rsx! {
    WorkspacePanel {
        actions: rsx! { Button { size: ButtonSize::Sm, "Export" } },
        description: rsx! { "Requests in the last 30 days." },
        padded: true,
        title: rsx! { "Usage" },
        p { "1,284 requests" }
    }
}
```

Renderer notes: the rail layout uses a CSS container query. A renderer without container query
support keeps the header above the body.

## Affix

**Deprecated since 7.1.** Use `position: sticky` in your own CSS. Affix works for the rest of Lumen 7.

Keeps content stuck to an edge of its scroll container with `position: sticky`.

| Prop            | Type                    | Default | Description                                    |
| --------------- | ----------------------- | ------- | ---------------------------------------------- |
| `offset`        | `f64`                   | `0.0`   | Distance in pixels when no edge offset is set  |
| `offset_top`    | `Option<f64>`           | `None`  | Distance from the top                          |
| `offset_bottom` | `Option<f64>`           | `None`  | Distance from the bottom; sticks to the bottom |
| `position`      | `Option<AffixPosition>` | derived | `Top` or `Bottom`                              |

```rust
rsx! {
    Affix { offset: 64.0,
        Button { "Save changes" }
    }
}
```

Renderer notes: needs `position: sticky`, which web and desktop support; Blitz lays it out as
relative positioning until it supports sticky.

## ScrollArea

A bordered region that scrolls overflowing content.

| Prop    | Type    | Default | Description                 |
| ------- | ------- | ------- | --------------------------- |
| `glass` | `Glass` | `Off`   | `On`, `Subtle`, or `Strong` |

```rust
rsx! {
    ScrollArea { aria_label: "Release notes", style: "max-height: 10rem;",
        p { "Semantic markup stays portable." }
        p { "Tokenized styles stay consistent." }
    }
}
```

Renderer notes: scrolling is the renderer's own; Blitz scrolls overflow containers with the wheel.

## Resizable

Panes split by window-splitter handles. Compose it with `ResizablePanel`; a handle is inserted
before every panel after the first.

| Prop                    | Type                     | Default      | Description                                                                   |
| ----------------------- | ------------------------ | ------------ | ----------------------------------------------------------------------------- |
| `direction`             | `ResizableDirection`     | `Horizontal` | `Horizontal` or `Vertical`                                                    |
| `default_sizes`         | `Vec<f64>`               | even split   | Initial sizes in percent, normalized to 100                                   |
| `min_size`, `max_size`  | `Vec<f64>`               | `12`, `88`   | Per-pane limits; one value applies to all                                     |
| `panel_count`           | `Option<usize>`          | derived      | Number of panels; set it or `default_sizes` for correct server-rendered sizes |
| `reset_on_double_click` | `bool`                   | `true`       | Two presses on a handle restore the default sizes                             |
| `drag_extent`           | `Option<f64>`            | `800`        | Pixels per 100 percent when the container cannot be measured                  |
| `on_sizes_change`       | `EventHandler<Vec<f64>>` |              | Called after every resize or reset                                            |

`ResizablePanel` takes `r#as` (`ContainerElement`), `style`, and `class`.

```rust
let mut sizes = use_signal(|| vec![30.0, 70.0]);

rsx! {
    Resizable {
        aria_label: "Workspace",
        default_sizes: vec![30.0, 70.0],
        on_sizes_change: move |next| sizes.set(next),
        ResizablePanel { r#as: ContainerElement::Aside, "Navigation" }
        ResizablePanel { "Editor" }
    }
}
```

Keyboard: arrow keys move 2 percent (10 with Shift), flipped horizontally inside an RTL
`Direction`; Home and End jump to the limits.

Renderer notes: mouse dragging uses mouse events on every renderer, with a full-window drag layer
while the button is held; touch and pen use pointer events on web and desktop. Web and desktop
measure the container; Blitz cannot, so it converts drag distance with `drag_extent`. Double-click
reset is two presses within 400 ms, because Blitz has no `dblclick` event. Panels are numbered in
mount order, so keep the set of panels stable.

## GradientDivider

A decorative horizontal rule that fades in from both sides.

```rust
rsx! {
    GradientDivider {}
}
```

Renderer notes: identical on every renderer. Like lumen-react, the inner line uses Tailwind
utility classes, so it shows only where those utilities are available.

## Carousel

A horizontally scrolling row of slides. Compose it with `CarouselViewport`, `CarouselItem`
(`article` slides), `CarouselPrevious`, and `CarouselNext`.

| Prop    | Type    | Default | Description                 |
| ------- | ------- | ------- | --------------------------- |
| `glass` | `Glass` | `Off`   | `On`, `Subtle`, or `Strong` |

`CarouselPrevious` and `CarouselNext` take `variant` (default `Outline`), `size` (default `Sm`),
and an optional label (default "Previous" and "Next").

```rust
rsx! {
    Carousel { aria_label: "Featured templates",
        CarouselViewport {
            CarouselItem { "Dashboard" }
            CarouselItem { "Portfolio" }
            CarouselItem { "Storefront" }
        }
        footer {
            CarouselPrevious {}
            CarouselNext {}
        }
    }
}
```

Keyboard: Left and Right arrows inside the carousel move a page (flipped inside an RTL
`Direction`); Home and End jump to the ends. Keys pressed inside a slide, such as in an input or text area, are left to the slide.

Renderer notes: lumen-react renders only the section and leaves paging to Lumen's web runtime; the
parts render the same `data-ui-carousel-*` markup and page in Rust. Web and desktop scroll the
viewport by its width. Blitz cannot scroll from code, so it pages instead: slides before the
current page get `hidden`.

## KanbanBoard

A horizontally scrolling board that reports move requests. Compose it with `KanbanColumn`,
`KanbanItem` (`article[data-ui-kanban-item]`), and `KanbanHandle`. The app owns the data and
applies each `KanbanMoveDetail`.

| Prop              | Type                             | Default | Description                                                    |
| ----------------- | -------------------------------- | ------- | -------------------------------------------------------------- |
| `on_move_request` | `EventHandler<KanbanMoveDetail>` |         | Called with `item_id`, `from_column`, `to_column`, and `input` |
| `tabindex`        | `String`                         | `"0"`   | Tab order of the scrollable board                              |

`KanbanItem` takes `item_id`, `busy` (sets `aria-busy` and ignores moves), and `id` (defaults to
`item_id`). `KanbanHandle` renders a ghost, small button with
`aria-keyshortcuts="ArrowLeft ArrowRight"`. `adjacent_kanban_column` exposes the column rule.

```rust
let mut column = use_signal(|| "planned".to_string());

rsx! {
    KanbanBoard {
        aria_label: "Editorial workflow",
        on_move_request: move |detail: KanbanMoveDetail| column.set(detail.to_column),
        for value in ["planned", "done"] {
            KanbanColumn { key: "{value}", value,
                h3 { "{value}" }
                if column() == value {
                    KanbanItem { item_id: "notes",
                        KanbanHandle { aria_label: "Move release notes", "Move" }
                        "Release notes"
                    }
                }
            }
        }
    }
}
```

Keyboard: Left and Right arrows on a handle request a move to the adjacent column, flipped inside
an RTL `Direction`.

Renderer notes: pointer moves press a handle and release over a column, using mouse events on
every renderer instead of HTML drag and drop, which Blitz lacks. The handle therefore has no
`draggable` attribute, unlike the lumen-react hook. Touch dragging on the web is not implemented.

## KanbanColumn

One column of a `KanbanBoard`, highlighted as a drop target while an item is dragged over it.

| Prop    | Type     | Default  | Description                                 |
| ------- | -------- | -------- | ------------------------------------------- |
| `value` | `String` | required | Column identifier reported in move requests |

```rust
rsx! {
    KanbanBoard { aria_label: "Review",
        KanbanColumn { value: "review", h3 { "Review" } }
        KanbanColumn { value: "done", h3 { "Done" } }
    }
}
```

Renderer notes: same as `KanbanBoard`.

## MessageScroller

A scrolling conversation that can keep the newest message in view. `MessageScrollerJump` renders a
button that appears when the reader scrolls away and returns to the newest message.

| Prop               | Type                 | Default | Description                                         |
| ------------------ | -------------------- | ------- | --------------------------------------------------- |
| `auto_scroll`      | `bool`               | `false` | Follows new messages while the reader is at the end |
| `scroll_threshold` | `f64`                | `32.0`  | Pixels from the end that still count as the end     |
| `on_at_end_change` | `EventHandler<bool>` |         | Called when the reader reaches or leaves the end    |
| `glass`            | `Glass`              | `Off`   | `On`, `Subtle`, or `Strong`                         |

```rust
let mut messages = use_signal(|| vec!["Hello".to_string()]);

rsx! {
    MessageScroller { aria_label: "Conversation", auto_scroll: true, style: "max-height: 12rem;",
        for (index, message) in messages.read().iter().enumerate() {
            p { key: "{index}", "{message}" }
        }
        MessageScrollerJump {}
    }
    Button { onclick: move |_| messages.write().push("New message".to_string()), "Send" }
}
```

Renderer notes: web and desktop scroll through the mounted element after every render while at
the end, and add `tabindex="0"` and `data-at-end` once mounted, like the lumen-react controller.
It follows when the scroller re-renders; content that grows inside a child component without
re-rendering the scroller is not followed. Blitz has no element scrolling or scroll events, so on
Dioxus Native the scroller renders the same markup and the reader scrolls by hand.
