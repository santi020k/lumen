# Navigation

Links, menus, site and app chrome, pagination, command lists, copy and share actions, toggles, and
gesture cards. Every component renders the same elements, classes, ARIA, and data attributes as
`@santi020k/lumen-react`, so Lumen's stylesheet styles it, and its interactions run in Rust.

Shared renderer notes:

- Components that own their behavior mark their root with `data-ui-owner="dioxus"` where
  lumen-react writes `"react"`. The attribute only tells Lumen's web runtime to leave the element
  alone.
- Server rendering matches lumen-react's server markup. Markup that lumen-react adds after
  hydration (roving `tabindex`, the panel `SiteHeader`'s menu toggle, `SwipeCard`'s focusable
  card) appears once the component mounts.
- Optional web and desktop (webview) enhancements use `dioxus::document::eval`: clipboard writes,
  window scrolling, the page location, scroll observers, the `SiteHeader` sheet controller, and
  setting attributes on the document root. Dioxus Native has no JavaScript, so these fail quietly there; each section says what
  happens instead.
- Dioxus Native 0.7 does not deliver `onmounted`, so programmatic focus (roving focus, returning
  focus to a trigger) only moves on web and desktop. Clicks and keys work everywhere.
- Text templates take `{name}` placeholders. Inside `rsx!` string literals, write them as
  `{{name}}`, or build the string outside `rsx!`.

## AppHeader

The top bar of an application shell.

```rust
rsx! {
    AppHeader {
        sticky: true,
        leading: rsx! { Button { aria_label: "Toggle sidebar", size: ButtonSize::Icon, variant: ButtonVariant::Ghost, "≡" } },
        status: rsx! { Badge { variant: BadgeVariant::Success, "Live" } },
        actions: rsx! { Button { size: ButtonSize::Sm, "New project" } },
        Breadcrumb { items: vec![BreadcrumbItem::link("Workspace", "/"), BreadcrumbItem::text("Projects")] }
    }
}
```

| Prop       | Type              | Default | Notes                                 |
| ---------- | ----------------- | ------- | ------------------------------------- |
| `leading`  | `Option<Element>` | none    | Usually the sidebar trigger.          |
| `status`   | `Option<Element>` | none    | Badges or metadata.                   |
| `actions`  | `Option<Element>` | none    | Trailing controls.                    |
| `sticky`   | `bool`            | `false` | Pins the bar to its scroll container. |
| `children` | `Element`         |         | The title or a breadcrumb.            |

Renders identically on every renderer.

## BackToTop

A button that returns to the top of the page.

```rust
rsx! {
    BackToTop { aria_label: "Back to top", reveal_after: 400.0, focus_target: "#main", "↑" }
}
```

| Prop           | Type                               | Default | Notes                                             |
| -------------- | ---------------------------------- | ------- | ------------------------------------------------- |
| `reveal_after` | `Option<f64>`                      | none    | Hidden and inert until the page scrolls this far. |
| `focus_target` | `Option<String>`                   | none    | CSS selector focused after activation.            |
| `onclick`      | `Option<EventHandler<MouseEvent>>` | none    | Called before scrolling.                          |

With `reveal_after` or `focus_target` set, activation scrolls the window to the top (smoothly
unless the user prefers reduced motion) and focuses the target on web and desktop. Dioxus Native
has no window scroll position, so there the button stays visible and only calls `onclick`; scroll
your own container from it.

## Breadcrumb

The path from the site root to the current page.

```rust
rsx! {
    Breadcrumb {
        items: vec![
            BreadcrumbItem::link("Home", "/"),
            BreadcrumbItem::link("Docs", "/docs"),
            BreadcrumbItem::text("Navigation"),
        ],
    }
}
```

| Prop         | Type                          | Default      | Notes                                                                                         |
| ------------ | ----------------------------- | ------------ | --------------------------------------------------------------------------------------------- |
| `items`      | `Option<Vec<BreadcrumbItem>>` | none         | Data mode. The first item marked `current`, or the last, is the current page and never links. |
| `aria_label` | `String`                      | `Breadcrumb` | Landmark name.                                                                                |
| `children`   | `Element`                     |              | Slot mode, used when `items` is unset.                                                        |

`breadcrumb_items` exposes the current-page resolution.

## ButtonGroup

Joins related buttons into one segmented control.

```rust
rsx! {
    ButtonGroup { aria_label: "Alignment", role: "group",
        Button { variant: ButtonVariant::Outline, "Left" }
        Button { variant: ButtonVariant::Outline, "Right" }
    }
}
```

| Prop       | Type      | Default | Notes                                                     |
| ---------- | --------- | ------- | --------------------------------------------------------- |
| `children` | `Element` |         | The buttons. Name the group with `role` and `aria_label`. |

## ButtonLink

A link styled as a button.

```rust
rsx! {
    ButtonLink { href: "/start", "Get started" }
    ButtonLink { href: "/docs", variant: ButtonLinkVariant::Secondary, "Docs" }
    ButtonLink { href: "/blog/rss.xml", variant: ButtonLinkVariant::Outline, "Follow via RSS" }
}
```

| Prop      | Type                               | Default   | Notes                                                             |
| --------- | ---------------------------------- | --------- | ----------------------------------------------------------------- |
| `variant` | `ButtonLinkVariant`                | `Primary` | `Primary`, `Secondary`, `Outline`, `Ghost`, `Inline`, `Unstyled`. |
| `shape`   | `ButtonLinkShape`                  | `Default` | `Icon` for icon-only links; give them an `aria_label`.            |
| `onclick` | `Option<EventHandler<MouseEvent>>` | none      | Call `prevent_default` to route inside the app.                   |

lumen-react's `asChild` has no Dioxus equivalent.

## Command

A command palette: a search field that filters a list of actions.

```rust
let mut last = use_signal(String::new);

rsx! {
    Command {
        CommandInput { aria_label: "Command search", placeholder: "Type a command..." }
        CommandList {
            CommandItem { onclick: move |_| last.set("docs".into()), "Open documentation" }
            CommandItem { onclick: move |_| last.set("theme".into()), "Toggle theme" }
        }
        CommandEmpty { "No results" }
    }
}
```

| Part           | Key props                      | Notes                                                                                                   |
| -------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `Command`      | `glass`                        | The `ui-command` surface.                                                                               |
| `CommandInput` | `on_value_change`              | A `ui-input` of type `search`; the query filters the items.                                             |
| `CommandList`  |                                | Optional wrapper (`data-slot="command-list"`).                                                          |
| `CommandItem`  | `value`, `disabled`, `onclick` | Hidden while the trimmed, case-insensitive query is not part of `value` (default: the item's own text). |
| `CommandEmpty` |                                | Shown while a query matches nothing.                                                                    |

`ArrowDown` and `ArrowUp` move from the field into the visible items and between them, `Home` and
`End` jump to the ends, and `Escape` returns to the field. lumen-react's `Command` is only the
container and leaves the list to the web runtime; `CommandInput`, `CommandList`, `CommandItem`,
and `CommandEmpty` are Dioxus parts that render the same markup the runtime expects.

## ContextNavigation

Navigation that changes with a context switcher, such as docs for one platform.

```rust
rsx! {
    ContextNavigation {
        context: rsx! { Badge { "Web" } },
        NavigationMenu { aria_label: "Web documentation",
            NavigationMenuLink { current: true, href: "/docs/web", "Overview" }
            NavigationMenuLink { href: "/docs/components", "Components" }
        }
    }
}
```

| Prop      | Type                | Default   | Notes                            |
| --------- | ------------------- | --------- | -------------------------------- |
| `context` | `Option<Element>`   | none      | The switcher, such as a select.  |
| `variant` | `NavigationVariant` | `Default` | `Unstyled` keeps only the hooks. |

## CopyButton

Copies text and shows copied or failed feedback that resets after a moment.

```rust
rsx! {
    CopyButton { value: "cargo add lumen-dioxus", "Copy install command" }
}
```

| Prop                                   | Type                                    | Default              | Notes                                                      |
| -------------------------------------- | --------------------------------------- | -------------------- | ---------------------------------------------------------- |
| `value`                                | `Option<String>`                        | none                 | The text to copy.                                          |
| `target`                               | `Option<String>`                        | none                 | CSS selector read when `value` is unset (web and desktop). |
| `on_copy`                              | `Option<Callback<String, bool>>`        | none                 | Copies through the app; return whether it succeeded.       |
| `label`, `copied_label`, `error_label` | `String`                                | English copy         | Accessible names for each state.                           |
| `copied_content`, `error_content`      | `Option<Element>`                       | the labels           | Visible feedback.                                          |
| `recovery_label`                       | `Option<String>`                        | none                 | After a failure, shows a read-only field with the text.    |
| `reset_after`                          | `u64`                                   | `2000`               | Milliseconds before returning to idle.                     |
| `variant`, `size`                      | `ButtonVariant`, `ButtonSize`           | `Outline`, `Default` | Button styling.                                            |
| `on_state_change`                      | `Option<EventHandler<CopyButtonState>>` | none                 | Reports `Copied` or `Error`.                               |

Web and desktop use `navigator.clipboard`. Dioxus Native has no clipboard API: without `on_copy`
a copy reports an error there. Supply `on_copy`, for example backed by a platform clipboard
crate, to copy on Native. lumen-react's `toast` option is not ported.

## HeadingAnchor

A section heading with a permalink and a copy-link button.

```rust
rsx! {
    HeadingAnchor { id: "install", "Install" }
    HeadingAnchor { id: "usage", level: HeadingAnchorLevel::H3, label: "Usage notes", "Usage" }
}
```

| Prop                          | Type                 | Default             | Notes                                                             |
| ----------------------------- | -------------------- | ------------------- | ----------------------------------------------------------------- |
| `id`                          | `String`             |                     | Heading id and permalink fragment. Blank ids render no permalink. |
| `level`                       | `HeadingAnchorLevel` | `H2`                | `H2` to `H6`.                                                     |
| `label`                       | `Option<String>`     | the children's text | Section name in accessible names.                                 |
| `copy`                        | `bool`               | `true`              | Shows the copy-link button once the page location is known.       |
| `link_label`, `copy_label`    | `Option<String>`     | English templates   | `{heading}` is the section name.                                  |
| `copied_label`, `error_label` | `Option<String>`     | English copy        | Copy feedback.                                                    |

The section name is read from the static and formatted text of `children`; text rendered by
nested components is not visible to it, so pass `label` in that case. The copy button stays hidden
until the browser location is read (web and desktop), then copies the section's absolute URL.
Dioxus Native has no page location, so the button stays hidden there.

## LanguageToggle

A button that switches to the next language in a list. For translated pages, use
`LanguageToggleLocale::new("Español", "es").href("/es/")` for each locale. The default link goes
to the next translation. Set `segmented: true` to show all translations. Links leave the document
language and routing to the destination page.

```rust
let mut language = use_signal(|| "en".to_string());

rsx! {
    LanguageToggle { value: language(), on_value_change: move |next| language.set(next) }
}
```

| Prop                      | Type                           | Default                                    | Notes                                            |
| ------------------------- | ------------------------------ | ------------------------------------------ | ------------------------------------------------ |
| `value` / `default_value` | `Option<String>`               | first locale                               | Controlled or initial language tag.              |
| `on_value_change`         | `Option<EventHandler<String>>` | none                                       | Called with the next tag.                        |
| `locales`                 | `Vec<LanguageToggleLocale>`    | English, Spanish                           | Blank and duplicate entries are dropped.         |
| `label_template`          | `String`                       | `Change language from {current} to {next}` | Accessible name.                                 |
| `apply_to_root`           | `bool`                         | `false`                                    | Also sets the document `lang` (web and desktop). |

Native apps apply the language themselves, for example with `lang: language()` on their root
element. lumen-react's `storageKey` persistence is not ported; persist the value in the app.

## Link

An inline text link.

```rust
rsx! {
    Link { href: "/docs", "Docs" }
    Link { href: "https://santi020k.com", new_tab: true, "santi020k" }
}
```

| Prop            | Type                               | Default   | Notes                                                  |
| --------------- | ---------------------------------- | --------- | ------------------------------------------------------ |
| `new_tab`       | `bool`                             | `false`   | Sets `target="_blank"` and adds `noopener noreferrer`. |
| `variant`       | `LinkVariant`                      | `Default` | `Inherit` follows the text color.                      |
| `rel`, `target` | `Option<String>`                   | none      | Passed through.                                        |
| `onclick`       | `Option<EventHandler<MouseEvent>>` | none      | Call `prevent_default` to route inside the app.        |

## LoadMore

A "Load more" control for a feed. It never fetches; it asks the app to.

```rust
let mut items = use_signal(|| 10_u64);

rsx! {
    ul { id: "feed",
        for index in 0..items() {
            li { key: "{index}", "Item {index}" }
        }
    }
    LoadMore {
        target: "feed",
        item_count: items(),
        has_more: items() < 30,
        on_load_more: move |_| items += 10,
    }
}
```

| Prop                           | Type                                    | Default                  | Notes                                                                                 |
| ------------------------------ | --------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------- |
| `on_load_more`                 | `Option<EventHandler<LoadMoreRequest>>` | none                     | `retry` is true after an error.                                                       |
| `loading`, `has_more`, `error` | `bool`                                  | `false`, `true`, `false` | The app's state.                                                                      |
| `error_message`                | `Option<String>`                        | none                     | Custom error copy; also marks an error.                                               |
| `item_count`                   | `Option<u64>`                           | none                     | Feed length; the added count is announced after each load.                            |
| `target`                       | `Option<String>`                        | none                     | Feed id; marked busy while loading (web and desktop).                                 |
| `focus_new_items`              | `bool`                                  | `false`                  | Focuses the first new feed child (web and desktop).                                   |
| `auto`                         | `bool`                                  | `false`                  | Loads when the end of the feed scrolls into view (web and desktop).                   |
| `href`                         | `Option<String>`                        | none                     | Renders a link for server-rendered pages without JavaScript.                          |
| label props                    | `Option<String>`                        | English copy             | `label`, `loading_label`, `retry_label`, `done_label`, `error_label`, `loaded_label`. |
| `added_label`                  | `SelectionBarCountLabel`                | `{count} item(s) added`  | Pluralized announcement.                                                              |

lumen-react counts the feed's DOM children; Dioxus reads `item_count` instead. With `auto`, the
sentinel gets an `id` so the observer can find it. On Dioxus Native, `auto`, the busy marker, and
`focus_new_items` do nothing; the button and announcements work.

## Menubar

A horizontal bar of application menus with one tab stop and arrow-key movement.

```rust
let mut last = use_signal(String::new);

rsx! {
    Menubar { aria_label: "Application",
        MenubarItem { onclick: move |_| last.set("File".into()), "File" }
        MenubarItem { onclick: move |_| last.set("Edit".into()), "Edit" }
        MenubarItem { disabled: true, "Help" }
    }
}
```

| Part          | Key props             | Notes                              |
| ------------- | --------------------- | ---------------------------------- |
| `Menubar`     | `glass`               | The `nav` landmark.                |
| `MenubarItem` | `disabled`, `onclick` | A `button` with `role="menuitem"`. |

Arrow keys, `Home`, and `End` move focus between items and skip disabled ones, like Lumen's roving
web runtime; once mounted, only the focused item has `tabindex="0"`. lumen-react leaves items to
plain markup; `MenubarItem` is the Dioxus part that joins the roving group. For menus, open your
own panel from an item.

## NavigationMenu

A row of primary navigation links.

```rust
rsx! {
    NavigationMenu { aria_label: "Primary",
        NavigationMenuLink { current: true, href: "/docs", "Docs" }
        NavigationMenuLink { href: "/components", "Components" }
    }
}
```

| Part                 | Key props            | Notes                                         |
| -------------------- | -------------------- | --------------------------------------------- |
| `NavigationMenu`     | `variant`, `glass`   | The `nav` landmark.                           |
| `NavigationMenuLink` | `current`, `onclick` | A link; `current` sets `aria-current="page"`. |

Every link stays in the tab order; arrow keys, `Home`, and `End` also move between
`NavigationMenuLink`s.

## PageNav

Previous and next links between pages of a series.

```rust
rsx! {
    PageNav {
        previous: PageNavLink::new("/docs/alerts", "Alerts"),
        next: PageNavLink::new("/docs/buttons", "Buttons"),
        position: "Part 2 of 5",
    }
}
```

| Prop               | Type                  | Default | Notes                                            |
| ------------------ | --------------------- | ------- | ------------------------------------------------ |
| `previous`, `next` | `Option<PageNavLink>` | none    | Unsafe destinations or blank titles are omitted. |
| `position`         | `Option<String>`      | none    | Such as "Part 2 of 5".                           |
| `labels`           | `PageNavLabels`       | English | `label`, `next`, `previous`.                     |

Destinations follow the pagination rules: relative references and credential-free `http(s)` URLs.

## Pagination

Page navigation for paged content.

```rust
let mut page = use_signal(|| 5_u64);

rsx! {
    Pagination { current: page(), total: 12, on_page_change: move |next| page.set(next) }
}
```

| Prop                     | Type                            | Default        | Notes                                                         |
| ------------------------ | ------------------------------- | -------------- | ------------------------------------------------------------- |
| `current`, `total`       | `Option<u64>`                   | none           | Set both for data mode; otherwise `children` render.          |
| `href`                   | `Option<Callback<u64, String>>` | `?page={page}` | Unsafe results render as disabled entries.                    |
| `on_page_change`         | `Option<EventHandler<u64>>`     | none           | Intercepts link activation for in-app state.                  |
| `siblings`, `boundaries` | `u32`                           | `1`, `1`       | Clamped to 0–100.                                             |
| `labels`                 | `PaginationLabels`              | English        | `navigation`, `previous`, `next`, `page` (`{page}` template). |

`pagination_items` exposes the page window, ported from lumen-core with the same clamping.

## SelectionBar

A floating bulk-action bar for a multi-select list.

```rust
let mut selected = use_signal(|| 3_u64);

rsx! {
    SelectionBar {
        count: selected(),
        label: SelectionBarCountLabel::plural("{count} file selected", "{count} files selected"),
        on_clear: move |()| selected.set(0),
        Button { size: ButtonSize::Sm, "Archive" }
    }
}
```

| Prop              | Type                       | Default            | Notes                                      |
| ----------------- | -------------------------- | ------------------ | ------------------------------------------ |
| `count`           | `u64`                      | `0`                | Hidden at 0.                               |
| `label`           | `SelectionBarCountLabel`   | `{count} selected` | Plural forms; strings convert with `into`. |
| `locale`          | `String`                   | `en`               | Plural rules and digit grouping.           |
| `on_clear`        | `Option<EventHandler<()>>` | none               | Renders the clear button.                  |
| `clear_on_escape` | `bool`                     | `false`            | Escape inside the bar clears.              |
| `placement`       | `SelectionBarPlacement`    | `Container`        | `Viewport` pins to the screen.             |

Count changes are announced politely after `announce_delay` (750 ms). Plural rules and number
grouping cover common languages (English rules otherwise) instead of `Intl`. lumen-react returns
focus to where it came from when the bar hides around the focused control; Dioxus does not.

## ShareLinks

Copy-link, native share, and platform share links for one URL.

```rust
rsx! {
    ShareLinks { title: "Lumen", url: "https://lumen.santi020k.com" }
}
```

| Prop            | Type                    | Default            | Notes                                                       |
| --------------- | ----------------------- | ------------------ | ----------------------------------------------------------- |
| `url`           | `String`                |                    | Absolute `http(s)` URL; anything else renders nothing.      |
| `title`, `text` | `Option<String>`        | none               | Used by the intents.                                        |
| `targets`       | `Vec<ShareLinksTarget>` | LinkedIn, X, email | Duplicates are dropped.                                     |
| `labels`        | `ShareLinksLabels`      | English            | Per-target labels.                                          |
| `copy`          | `bool`                  | `true`             | Shows a `CopyButton`; `on_copy` is passed to it.            |
| `native_share`  | `bool`                  | `false`            | Shows the share-sheet button where the browser supports it. |
| `variant`       | `ShareLinksVariant`     | `Inline`           | `Stacked` for a column.                                     |

URLs are normalized with a small parser (lowercase scheme and host, default port dropped, empty
path becomes `/`) instead of the WHATWG URL parser. The native share button needs the Web Share
API, so it stays hidden on Dioxus Native, which also needs `on_copy` to copy.

## Sidebar

The side panel of an application shell. With `collapse: SidebarCollapse::Sheet` it becomes an
off-canvas sheet below 48rem that a [`SidebarTrigger`](#sidebartrigger) opens.

```rust
rsx! {
    Sidebar { aria_label: "Mail",
        nav {
            SidebarItem { current: true, href: "/inbox", label: "Inbox", badge: "12" }
            SidebarItem { href: "/drafts", label: "Drafts" }
        }
    }
}
```

| Prop       | Type                | Default   | Notes                                               |
| ---------- | ------------------- | --------- | --------------------------------------------------- |
| `variant`  | `NavigationVariant` | `Default` | `Unstyled` keeps only the hooks.                    |
| `glass`    | `Glass`             | `Off`     | Glass intensity.                                    |
| `collapse` | `SidebarCollapse`   | `None`    | `Sheet` collapses below 48rem and requires an `id`. |

`Sheet` renders lumen-react's markup: the `ui-sidebar--sheet` class, `popover="auto"`,
`data-collapse="sheet"`, and `data-ui-sidebar`, with `data-ui-owner="dioxus"` where lumen-react
writes `"react"`. From 48rem the sidebar stays in the page flow. Below that, the browser's Popover
API opens it as a drawer with a scrim, closes it on Escape and outside presses, and returns focus,
without a script. Set `id` yourself: a Rust prop cannot be required only for `Sheet`.

Renderer notes:

- lumen-react's controller also closes the sheet after a link click inside it, when focus leaves
  it, and when the viewport grows past 48rem, and mirrors `data-state` on the root. lumen-dioxus
  leaves the sheet to the Popover API, so it stays open in those cases until it is dismissed. Put
  a `SidebarTrigger` with `action: SidebarTriggerAction::Close` inside it, and after an in-app
  route change on web or desktop close it with
  `document::eval("document.getElementById('app-nav')?.hidePopover?.()")`.
- Dioxus Native has no Popover API: Blitz never matches `:popover-open` and ignores
  `popovertarget`, so below 48rem the sheet stays hidden and its trigger does nothing. Keep
  `collapse` at `None` on Native unless the window is always at least 48rem wide.

## SidebarItem

A sidebar navigation link with an optional icon, a two-line label, and a trailing count.

```rust
rsx! {
    SidebarItem { current: true, href: "/inbox", label: "Inbox", description: "All mail", badge: "12" }
    SidebarItem { disabled: true, href: "/spam", label: "Spam" }
}
```

| Prop                  | Type                               | Default | Notes                                                 |
| --------------------- | ---------------------------------- | ------- | ----------------------------------------------------- |
| `label`               | `String`                           |         | Visible text.                                         |
| `href`                | `Option<String>`                   | none    | Unsafe destinations are dropped.                      |
| `description`         | `Option<String>`                   | none    | Second line.                                          |
| `icon`                | `Option<Element>`                  | none    | Hidden from assistive technology.                     |
| `badge`               | `Option<String>`                   | none    | Read as "Label (badge)"; blank values render nothing. |
| `current`, `disabled` | `bool`                             | `false` | `disabled` drops `href` and sets `aria-disabled`.     |
| `onclick`             | `Option<EventHandler<MouseEvent>>` | none    | Not called while disabled.                            |

## SidebarTrigger

A ghost button that opens or closes a [`Sidebar`](#sidebar) rendered with
`collapse: SidebarCollapse::Sheet`.

```rust
rsx! {
    AppHeader {
        leading: rsx! { SidebarTrigger { target: "app-nav" } },
        span { "Inbox" }
    }
    Sidebar { aria_label: "App", collapse: SidebarCollapse::Sheet, id: "app-nav",
        SidebarTrigger { action: SidebarTriggerAction::Close, target: "app-nav" }
        nav { aria_label: "Workspace",
            SidebarItem { current: true, href: "/inbox", label: "Inbox" }
            SidebarItem { href: "/projects", label: "Projects" }
        }
    }
}
```

| Prop       | Type                               | Default  | Notes                                              |
| ---------- | ---------------------------------- | -------- | -------------------------------------------------- |
| `target`   | `String`                           |          | The `id` of a `Sheet` sidebar.                     |
| `action`   | `SidebarTriggerAction`             | `Toggle` | `Close` hides the sheet from inside it.            |
| `label`    | `Option<String>`                   | `Menu`   | Hidden name of the icon; `Close menu` for `Close`. |
| `disabled` | `bool`                             | `false`  | Disables the button.                               |
| `onclick`  | `Option<EventHandler<MouseEvent>>` | none     | Click handler.                                     |
| `children` | `Element`                          |          | Replaces the icon and its hidden label.            |

It renders lumen-react's `SidebarTrigger` markup: `Button` classes for the ghost variant with
`data-slot="sidebar-trigger"`, `data-action`, `aria-controls`, `popovertarget`, and
`popovertargetaction` (`toggle`, or `hide` for `Close`). Without children it is an icon button,
and a blank `label` falls back to the default; children render at the default button size and
replace the icon and its label. Lumen's CSS hides the trigger from 48rem and in browsers without
the Popover API. Set the target with `target` and `action`, not the `popovertarget` attributes.

Renderer notes: the browser runs the trigger on web and desktop. Dioxus Native has no Popover API,
so the trigger does nothing there; see [`Sidebar`](#sidebar).

## SiteFooter

A website footer with brand, navigation groups, and a bottom row that opens with the colophon and
ends with the legal links.

```rust
rsx! {
    SiteFooter {
        brand: rsx! { strong { "Lumen" } },
        colophon: rsx! { "© 2026 Acme. Built with Lumen." },
        legal: rsx! { Link { href: "/privacy", "Privacy" } },
        SiteFooterGroup {
            title: "Docs",
            links: vec![
                SiteFooterLink::new("Getting started", "/docs"),
                SiteFooterLink::new("Components", "/components"),
            ],
        }
    }
}
```

| Prop        | Type              | Default  | Notes                                                  |
| ----------- | ----------------- | -------- | ------------------------------------------------------ |
| `brand`     | `Option<Element>` | none     | Logo lockup and a short description.                   |
| `colophon`  | `Option<Element>` | none     | Copyright and credit line; opens the bottom row.       |
| `legal`     | `Option<Element>` | none     | Legal links and notices, after the colophon.           |
| `nav_label` | `String`          | `Footer` | Name of the navigation landmark.                       |
| `children`  | `Element`         |          | Navigation groups, usually one `SiteFooterGroup` each. |

## SiteFooterGroup

A titled list of links in a `SiteFooter`.

```rust
rsx! {
    SiteFooterGroup { title: "Company", heading_level: 3,
        li { a { href: "/about", "About" } }
        li { a { href: "/careers", "Careers" } }
    }
}
```

| Prop            | Type                          | Default | Notes                                                          |
| --------------- | ----------------------------- | ------- | -------------------------------------------------------------- |
| `title`         | `String`                      |         | The group heading.                                             |
| `heading_level` | `Option<i64>`                 | `2`     | Values outside 1-6 clamp.                                      |
| `links`         | `Option<Vec<SiteFooterLink>>` | none    | Replaces `children`; blank labels and unsafe URLs are dropped. |
| `children`      | `Element`                     |         | `li` items, for links that need more than an href and a label. |

Renderer notes: identical markup to lumen-react on every renderer.

## Banner

Show a notice above the site navigation. On web and desktop, sticky notices update
`--ui-banner-height` when they wrap, keeping the sticky header below the whole stack.

```rust
rsx! {
    Banner { sticky: true, "aria-label": "Archive",
        "You are reading an archived version. "
        a { href: "/", "View current docs" }
    }
}
```

## SiteHeader

A public website header whose navigation collapses behind a menu toggle on narrow widths, inline
below the brand or as an off-canvas sheet. Pass `items` containing
`SiteHeaderItem::Link(SiteFooterLink::new("Docs", "/docs"))` or
`SiteHeaderItem::Submenu { label, children }` for a disclosure. Set `current_path` for automatic
`aria-current` matching. Use `collapsed` to supply a separate navigation element on narrow screens.
The parent exposes `--ui-site-header-offset` on web and desktop.

```rust
let mut theme = use_signal(|| "light".to_string());

rsx! {
    SiteHeader {
        brand: rsx! { a { href: "/", "Lumen" } },
        actions: rsx! { ThemeToggle { value: theme(), on_value_change: move |next| theme.set(next) } },
        a { href: "/docs", "Docs" }
        a { href: "/components", "Components" }
    }
    SiteHeader { collapse: SiteHeaderCollapse::Sheet, nav_label: "Sheet example site", sticky: false,
        brand: rsx! { a { href: "/", "Lumen" } },
        a { href: "/docs", "Docs" }
        a { href: "/components", "Components" }
    }
}
```

| Prop                      | Type                 | Default        | Notes                                              |
| ------------------------- | -------------------- | -------------- | -------------------------------------------------- |
| `brand`, `actions`        | `Option<Element>`    | none           | Logo and trailing controls.                        |
| `collapse`                | `SiteHeaderCollapse` | `Panel`        | `Sheet` opens the menu as an off-canvas popover.   |
| `menu_label`, `nav_label` | `String`             | `Menu`, `Main` | Accessible names.                                  |
| `close_label`             | `String`             | `Close menu`   | Name of the sheet's close button. Used by `Sheet`. |
| `sticky`                  | `bool`               | `true`         | Pins the header while the page scrolls.            |
| `hide_on_scroll`          | `bool`               | `false`        | Slides a sticky header away while scrolling down.  |
| `id`                      | `Option<String>`     | generated      | The panel id is `{id}-panel`.                      |

With the default `Panel`, server rendering keeps the navigation visible with the toggle hidden;
once mounted the toggle appears. Escape closes the menu and returns focus to the toggle, and
clicking inside the navigation closes it (lumen-react closes on link clicks anywhere in the panel).
On web and desktop the header reports `data-scrolled` after 8 px of scrolling. With
`hide_on_scroll`, a sticky header also slides out of view once the page scrolls down past it and
comes back on any scroll up. It stays in view while it holds focus or its menu is open. lumen-react also
closes the menu when the header grows wide; Dioxus leaves that to the CSS, which shows the full
navigation.

`Sheet` renders lumen-react's sheet markup: the `ui-site-header--sheet` class and
`data-collapse="sheet"` on the root, a toggle with `popovertarget` and no `hidden` or
`aria-expanded`, a `popover="auto"` panel, and a `ui-site-header__close` button with
`popovertargetaction="hide"` as the panel's first child. Below 40rem the browser's Popover API
opens the navigation and actions as a sheet from the inline-end edge, before hydration too, and
closes the sheet on Escape and outside presses. In browsers without the Popover API the toggle
stays hidden and the navigation stays inline.

Renderer notes:

- On web and desktop, once mounted, a script mirrors lumen-core's sheet controller: it sets
  `data-state` and the toggle's `aria-expanded` from the popover, moves focus to the close button
  when the sheet opens and back to the toggle when Escape or the close button hides it, and hides
  the sheet after a plain link click (including a click a client router cancels), when focus
  leaves it, and when the header grows wide enough to show the navigation inline.
- Dioxus Native has no Popover API: Blitz never matches `:popover-open` and ignores
  `popovertarget`, so below 40rem the sheet stays hidden and its toggle does nothing. Keep
  `collapse` at `Panel` on Native unless the header is always at least 40rem wide.

## SkipLink

A link that stays hidden until it receives keyboard focus.

```rust
rsx! {
    SkipLink { href: "#main", "Skip to content" }
}
```

| Prop       | Type      | Default | Notes                                        |
| ---------- | --------- | ------- | -------------------------------------------- |
| `children` | `Element` |         | Link text. Point `href` at the main content. |

## SpeedDial

A floating button that fans out a short menu of related actions.

```rust
let mut last = use_signal(String::new);

rsx! {
    SpeedDial {
        actions: vec![SpeedDialAction::new("Edit").icon("pencil"), SpeedDialAction::new("Share").icon("share-2")],
        on_action: move |value| last.set(value),
    }
}
```

| Prop                             | Type                           | Default       | Notes                                       |
| -------------------------------- | ------------------------------ | ------------- | ------------------------------------------- |
| `actions`                        | `Vec<SpeedDialAction>`         | empty         | Label, Lucide icon name, and value.         |
| `on_action`                      | `Option<EventHandler<String>>` | none          | Called with the value (default: the label). |
| `default_open`, `on_open_change` | `bool`, handler                | `false`, none | Initial state and change reports.           |
| `direction`                      | `SpeedDialDirection`           | `Up`          | `Up`, `Down`, `Left`, `Right`.              |
| `label`                          | `String`                       | `Actions`     | Name of the trigger and the menu.           |

`ArrowDown` or `ArrowRight` on the trigger opens the menu and focuses the first action; `ArrowUp`
or `ArrowLeft` focuses the last. Inside the menu, arrows, `Home`, and `End` move, `Escape` closes
and returns focus, and choosing an action or moving focus away closes it. Extra `children` render
inside the menu but are not part of the arrow-key order.

## Stepper

Progress through an ordered, multi-step process.

```rust
rsx! {
    Stepper {
        current_step: 1,
        steps: vec!["Cart".into(), StepperStep::new("Shipping", "Address and speed"), "Payment".into()],
    }
}
```

| Prop           | Type               | Default      | Notes                                                           |
| -------------- | ------------------ | ------------ | --------------------------------------------------------------- |
| `steps`        | `Vec<StepperStep>` | empty        | `&str` converts with `into`.                                    |
| `current_step` | `i64`              | `0`          | Earlier steps are complete; negative values leave all upcoming. |
| `orientation`  | `Orientation`      | `Horizontal` | Layout direction.                                               |

## Anchor

An "On this page" table of contents that marks the section in view.

```rust
let mut active = use_signal(|| "#install".to_string());

rsx! {
    Anchor {
        value: active(),
        on_value_change: move |href| active.set(href),
        items: vec![AnchorLink::new("#install", "Install"), AnchorLink::new("#usage", "Usage").depth(2)],
    }
}
```

| Prop                        | Type                      | Default        | Notes                                               |
| --------------------------- | ------------------------- | -------------- | --------------------------------------------------- |
| `items`                     | `Vec<AnchorLink>`         | empty          | `href`, `label`, `description`, `depth`, `index`.   |
| `value` / `on_value_change` | `Option<String>`, handler | first link     | Active link by `href`.                              |
| `activation_offset`         | `f64`                     | `96`           | Pixels from the top where a section becomes active. |
| `aria_label`                | `String`                  | `On this page` | Landmark name.                                      |

Activating a link marks it active and, on web and desktop, focuses its section. While the page
scrolls, the section under the activation line becomes active (web and desktop). Dioxus Native has
no scroll position or fragment navigation, so there only activation updates the active link; scroll
your own container from `on_value_change`.

## SwipeCard

A card the user swipes toward the start or end to choose one of two actions.

```rust
let mut card = use_signal(|| 0_u32);

rsx! {
    SwipeCard {
        key: "{card}",
        label: "Recipe suggestion",
        on_swipe: move |_| card += 1,
        "Recipe {card}"
    }
}
```

| Prop                         | Type                                       | Default        | Notes                                                  |
| ---------------------------- | ------------------------------------------ | -------------- | ------------------------------------------------------ |
| `start_action`, `end_action` | `SwipeCardAction`                          | `Skip`, `Save` | Label, announcement, and tone.                         |
| `on_swipe`                   | `Option<EventHandler<SwipeCardDirection>>` | none           | Called once per committed swipe, button, or arrow key. |
| `hint`                       | `String`                                   | English hint   | Screen-reader instructions.                            |
| `label`                      | `Option<String>`                           | none           | Name of the card group.                                |

A swiped card stays dismissed; render the next item with a new `key`. Pointer drags lock to the
horizontal axis after 8 px and commit past 35% of the card width (at least 48 px) or on a flick;
`ArrowLeft` and `ArrowRight` on the focused card and the visible buttons commit too. `dir: "rtl"`
on the card swaps the sides. Differences from lumen-react: there is no pointer capture, so a drag
that leaves the card stops tracking; drags that start on links or buttons inside the card are not
ignored; flick velocity is not measured in browsers built for wasm (distance still commits); and
the card width comes from `onmounted`, so Dioxus Native uses the 48 px minimum.

## ThemeToggle

A sun and moon button that switches between a light and a dark theme.

```rust
let mut theme = use_signal(|| "light".to_string());

rsx! {
    div { "data-theme": theme(),
        ThemeToggle { value: theme(), on_value_change: move |next| theme.set(next) }
    }
}
```

| Prop                        | Type                           | Default              | Notes                                                                               |
| --------------------------- | ------------------------------ | -------------------- | ----------------------------------------------------------------------------------- |
| `value` / `default_value`   | `Option<String>`               | `light_theme`        | Controlled or initial theme name.                                                   |
| `on_value_change`           | `Option<EventHandler<String>>` | none                 | Called with the next theme.                                                         |
| `light_theme`, `dark_theme` | `String`                       | `light`, `dark`      | The two themes it switches between.                                                 |
| `apply_to_root`             | `bool`                         | `false`              | Also sets `data-theme` and the `dark` class on the document root (web and desktop). |
| `transition`                | `ThemeToggleTransition`        | `None`               | `Dots` spreads the new theme from the button as a halftone (web and desktop).       |
| `label`                     | `String`                       | `Toggle color theme` | Screen-reader name.                                                                 |

Unlike lumen-react's presentational button, it renders `aria-pressed` (true while the dark theme,
or any `*-dark` preset, is active). Lumen's theme selectors match `data-theme` on any ancestor, so
Native apps apply the theme by putting `data-theme` on their own root element, as above. The web
runtime's circular reveal transition and `localStorage` persistence are not ported, so without
`transition` the theme switches at once.

With `ThemeToggleTransition::Dots`, `on_value_change` runs about a frame after the press, and presses
are ignored while the dots run. The theme still switches at once without view transitions, with
reduced motion, with forced colors and on Dioxus Native.

## Toggle

A two-state button with `aria-pressed`.

```rust
let mut bold = use_signal(|| false);

rsx! {
    Toggle { pressed: bold(), on_pressed_change: move |next| bold.set(next), aria_label: "Bold", "B" }
}
```

| Prop                          | Type                         | Default | Notes                                                                                 |
| ----------------------------- | ---------------------------- | ------- | ------------------------------------------------------------------------------------- |
| `pressed` / `default_pressed` | `Option<bool>`, `bool`       | `false` | Setting `pressed` also renders `data-ui-controlled`, like lumen-react's `controlled`. |
| `on_pressed_change`           | `Option<EventHandler<bool>>` | none    | Called with the next state.                                                           |
| `disabled`                    | `bool`                       | `false` | Disables the toggle.                                                                  |

## ToggleGroup

A set of related toggles with one tab stop and arrow-key movement.

```rust
rsx! {
    ToggleGroup { aria_label: "Alignment", role: "group",
        Toggle { default_pressed: true, "Left" }
        Toggle { "Center" }
        Toggle { "Right" }
    }
}
```

| Prop       | Type      | Default | Notes                                            |
| ---------- | --------- | ------- | ------------------------------------------------ |
| `children` | `Element` |         | The `Toggle`s; each keeps its own pressed state. |

Once mounted, the first enabled toggle (or the last focused one) has `tabindex="0"`, and arrow
keys, `Home`, and `End` move between toggles, skipping disabled ones.
