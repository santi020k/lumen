# Overlay components

<!-- cspell:words usize -->

Feedback states, page progress bars, toasts, dialogs, site search, menus, and anchored panels. They
render the same classes and attributes as `@santi020k/lumen-react`, so they share Lumen's
stylesheet. Except `ToastProvider`, every component also takes `class` (appended after Lumen's
classes) and any global or element attribute; the tables below list only the component's own props.
Every example compiles as a test and appears on the Lumen documentation site.

Dioxus Native has no top layer and no document listeners, so floating panels stay in the normal
tree and Lumen's CSS places them with its absolute-positioning fallback. They close through a
transparent `DismissLayer` (from `lumen_dioxus::overlay`) rendered behind the open panel, through
Escape while focus is inside, and through their own controls. Dialogs render `<dialog open>` with
a modal dismiss layer instead of calling `showModal()`. lumen-react's `placement`, `offset`,
`collisionPadding`, and positioning props are not supported. Dioxus Native (Blitz 0.2) does not
dispatch hover, focus, `contextmenu`, or scroll events yet; each section says what changes there.
Mounted element handles are also unavailable there: references below to moving, trapping, or
restoring DOM focus describe web and webview behavior. Native keeps Rust selection/open state and
keyboard handling on the control that already has focus. Its `position: fixed` behaves like
`absolute`, so an outside press beyond a positioned ancestor may miss the dismiss layer; explicit
close controls and the component's keyboard paths remain available.

## Callout

A highlighted note set apart from the surrounding content.

| Prop       | Type             | Default | Description                           |
| ---------- | ---------------- | ------- | ------------------------------------- |
| `label`    | `Option<String>` | `None`  | Emphasized label shown above the text |
| `children` | `Element`        |         | Callout content                       |

```rust
rsx! {
    Callout { label: "Heads up",
        "Billing moves to the new plan on the first of next month."
    }
}
```

Renderer notes: identical markup to lumen-react on every renderer.

## Empty

An empty state for lists, searches, and panels with nothing to show yet.

| Prop       | Type           | Default   | Description                                                          |
| ---------- | -------------- | --------- | -------------------------------------------------------------------- |
| `variant`  | `EmptyVariant` | `Default` | `Default` or `Compact` (tighter spacing for panels and table bodies) |
| `glass`    | `Glass`        | `Off`     | `Off`, `On`, `Subtle`, or `Strong`; also accepts a `bool`            |
| `children` | `Element`      |           | Heading, description, and actions                                    |

```rust
rsx! {
    Empty {
        h3 { "No projects yet" }
        p { "Create a project to start tracking releases." }
        Button { "New project" }
    }
}
```

Renderer notes: identical markup to lumen-react on every renderer. Glass needs a renderer with
`backdrop-filter` support.

## ErrorState

A recoverable failure: an illustration, a titled explanation, an optional reference, and recovery
actions. `kind: ErrorStateKind::NotFound` is the missing-page state.

| Prop                | Type                 | Default       | Description                                                         |
| ------------------- | -------------------- | ------------- | ------------------------------------------------------------------- |
| `title`             | `String`             | required      | Heading, and the section's accessible name; optional for `NotFound` |
| `description`       | `Option<String>`     |               | Supporting sentence under the title                                 |
| `kind`              | `ErrorStateKind`     | `Error`       | `Error`, `Offline`, or `NotFound`; picks the default artwork        |
| `layout`            | `ErrorStateLayout`   | `Default`     | `Compact`, `Default`, or `Page`                                     |
| `announce`          | `ErrorStateAnnounce` | `Off`         | `Off`, `Polite` (`role="status"`), or `Assertive` (`role="alert"`)  |
| `heading_level`     | `u8`                 | `2`           | Title heading level, clamped to 1..=6                               |
| `id`                | `Option<String>`     |               | Section id; the title gets `{id}-title` and labels the section      |
| `reference`         | `Option<String>`     |               | A support reference, such as a request id                           |
| `reference_label`   | `String`             | `"Reference"` | Label before the reference                                          |
| `home_href`         | `Option<String>`     |               | Adds a primary link home before `actions`; unsafe URLs add nothing  |
| `home_label`        | `Option<String>`     |               | Text of the home link; defaults to "Go to the home page"            |
| `actions`           | `Option<Element>`    |               | Recovery actions, usually buttons                                   |
| `graphic`           | `Option<Element>`    |               | Artwork in place of the default illustration                        |
| `hide_graphic`      | `bool`               | `false`       | Hides the illustration                                              |
| `aria_live`, `role` | `Option<String>`     |               | Override the values `announce` sets                                 |
| `children`          | `Element`            |               | Extra details under the description                                 |

```rust
rsx! {
    ErrorState {
        title: "We couldn't load your projects",
        description: "Check your connection and try again.",
        reference: "REQ-2048",
        announce: ErrorStateAnnounce::Polite,
        actions: rsx! {
            Button { "Try again" }
            Button { variant: ButtonVariant::Ghost, "Contact support" }
        },
    }
}
```

A not-found state defaults its title to "Page not found", its description to "This page does not
exist or has moved." and its artwork to the `file-question-mark` icon. Pass `title`, `description`
(`""` for none) and `home_label` to localize it:

```rust
rsx! {
    ErrorState {
        kind: ErrorStateKind::NotFound,
        layout: ErrorStateLayout::Page,
        heading_level: 1,
        home_href: "/",
        actions: rsx! { ButtonLink { href: "/search", variant: ButtonLinkVariant::Secondary, "Search the site" } },
    }
}
```

Renderer notes: identical on every renderer. Differences from lumen-react: `graphic` takes an
`Element` that replaces the default illustration, and `hide_graphic: true` matches React's
`graphic={false}`; `heading_level` is a number clamped to 1..=6; `actions` is an `Element`.

## StatusDot

A small colored dot for presence and health. It is decorative unless it has a `label`.

| Prop    | Type             | Default   | Description                                                                               |
| ------- | ---------------- | --------- | ----------------------------------------------------------------------------------------- |
| `tone`  | `StatusDotTone`  | `Current` | `Brand`, `Current` (follows the text color), `Danger`, `Neutral`, `Success`, or `Warning` |
| `label` | `Option<String>` |           | Accessible name; omit it when nearby text states the status                               |
| `pulse` | `bool`           | `false`   | Animates a soft ring, suppressed under reduced motion                                     |

```rust
rsx! {
    span { style: "display: inline-flex; align-items: center; gap: 8px;",
        StatusDot { tone: StatusDotTone::Success, pulse: true }
        "API online"
    }
    StatusDot { tone: StatusDotTone::Danger, label: "Payments offline" }
}
```

Renderer notes: identical markup to lumen-react on every renderer. A labeled dot gets
`role="img"`; an unlabeled one gets `aria-hidden="true"`.

## Skeleton

A placeholder block shown while content loads. It is decorative unless named.

| Prop              | Type                | Default     | Description                                                 |
| ----------------- | ------------------- | ----------- | ----------------------------------------------------------- |
| `shape`           | `SkeletonShape`     | `Rectangle` | `Rectangle`, `Text`, or `Circle`                            |
| `pattern`         | `SkeletonPattern`   | `Solid`     | `Solid` or `Dots` for any shape and animation               |
| `animation`       | `SkeletonAnimation` | `Shimmer`   | `Shimmer`, `Pulse`, or `None`                               |
| `width`, `height` | `SkeletonSize`      | `Auto`      | Pixels (`48`) or a CSS length (`"60%"`)                     |
| `aria_label`      | `Option<String>`    |             | Accessible name; a named skeleton becomes a `status` region |
| `aria_labelledby` | `Option<String>`    |             | Id of the element that names the skeleton                   |
| `aria_hidden`     | `Option<bool>`      |             | Overrides the computed `aria-hidden`                        |
| `role`            | `Option<String>`    |             | Overrides the computed role                                 |
| `loaded`          | `Option<bool>`      |             | Wraps `children`: `false` hides them, `true` crossfades in  |

```rust
rsx! {
    div { style: "display: flex; align-items: center; gap: 12px;",
        Skeleton {
            shape: SkeletonShape::Circle,
            pattern: SkeletonPattern::Dots,
            width: 40,
            height: 40,
        }
        div { style: "display: flex; flex: 1; flex-direction: column; gap: 8px;",
            Skeleton { shape: SkeletonShape::Text, pattern: SkeletonPattern::Dots, width: "60%" }
            Skeleton {
                shape: SkeletonShape::Text,
                pattern: SkeletonPattern::Dots,
                width: "40%",
                animation: SkeletonAnimation::Pulse,
            }
        }
    }
}
```

Renderer notes: identical markup to lumen-react on every renderer. `width` and `height` accept
numbers (pixels) or CSS strings and convert them into `SkeletonSize`. Sizes follow lumen-core's
rules: negative or non-finite numbers, strings longer than 64 characters, comments, `url(…)`, and
characters outside ASCII letters, digits, and math symbols are dropped instead of written to the
style.

## RouteProgress

A thin loading bar fixed to the top of the viewport for page transitions.

| Prop     | Type               | Default          | Description                                                     |
| -------- | ------------------ | ---------------- | --------------------------------------------------------------- |
| `active` | `bool`             | required         | Shows the bar while true and completes it when it turns false   |
| `delay`  | `Option<Duration>` | 150 ms           | Wait before showing the bar, so fast transitions never flash it |
| `label`  | `Option<String>`   | `"Loading page"` | Accessible name while the bar is visible                        |

```rust
let mut loading = use_signal(|| false);

rsx! {
    RouteProgress { active: loading() }
    Button {
        onclick: move |_| loading.set(!loading()),
        if loading() { "Finish loading" } else { "Start loading" }
    }
}
```

In an app, set `active` from the router's pending state and tune `delay` if needed:

```rust
rsx! {
    RouteProgress { active: navigating(), delay: std::time::Duration::from_millis(300) }
}
```

Renderer notes: the same state machine as lumen-core on every renderer. The bar is pending for
`delay`, then shows at 8% and trickles every 200 ms without passing 99.4%; when `active` turns
false it fills, holds for 250 ms, and returns to idle. It is a named `progressbar` only while
visible. Timers run on `lumen_dioxus::time::sleep`, so they work on Dioxus Native too. Differences
from lumen-react: `delay` is a `Duration` instead of milliseconds, and the root carries
`data-ui-owner="dioxus"` instead of `"react"`. Reduced motion is left to Lumen's CSS: the bar does
not animate, but the trickle timer still runs.

## ScrollProgress

A reading progress bar fixed to the top or bottom of the viewport.

| Prop         | Type                     | Default              | Description                                                                        |
| ------------ | ------------------------ | -------------------- | ---------------------------------------------------------------------------------- |
| `value`      | `Option<f64>`            |                      | Progress from 0 to 1; set it to drive the bar yourself (required on Dioxus Native) |
| `target_id`  | `Option<String>`         |                      | Measures progress through this element instead of the whole page                   |
| `position`   | `ScrollProgressPosition` | `Top`                | `Top` or `Bottom`                                                                  |
| `tone`       | `ScrollProgressTone`     | `Brand`              | `Brand`, `Accent`, `Success`, `Warning`, `Danger`, or `Ink`                        |
| `aria_label` | `String`                 | `"Reading progress"` | Accessible name                                                                    |

```rust
rsx! {
    ScrollProgress { target_id: "release-notes", tone: ScrollProgressTone::Accent }
    article { id: "release-notes",
        h1 { "Release notes" }
        p { "Lumen 6 adds Dioxus components for every renderer." }
    }
}
```

To drive the bar from a scroll container, pass `value` and compute it with
`scroll_progress_ratio`:

```rust
let mut progress = use_signal(|| 0.0_f64);

rsx! {
    ScrollProgress { value: progress(), position: ScrollProgressPosition::Bottom }
    div {
        style: "height: 240px; overflow-y: auto;",
        onscroll: move |event| {
            progress.set(scroll_progress_ratio(
                event.scroll_top(),
                event.scroll_height(),
                event.client_height(),
            ));
        },
        article { style: "height: 960px;", "Release notes" }
    }
}
```

Renderer notes: without `value`, the bar follows the page (or the `target_id` element) on the web
and desktop through `document::eval`, with the same measurement as lumen-core; the target id is
sent to the script as data, never interpolated into it. Dioxus Native runs no JavaScript and Blitz
0.2 reports no scroll events, so pass `value` there, for example from your own reading position.
An uncontrolled bar keeps its track hidden until the first finite measurement. Unsupported
renderers or a failed tracking script reveal the static fallback; a supplied `value` is visible
immediately.

## Toast

A notification surface. Use it statically inside a `ToastViewport`, or create timed toasts with
`ToastProvider` and `use_toast`.

| Prop        | Type                    | Default                                         | Description                                                                               |
| ----------- | ----------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `variant`   | `ToastVariant`          | `Default`                                       | `Default`, `Success`, `Warning`, or `Destructive`                                         |
| `announce`  | `Option<ToastAnnounce>` | Variant default                                 | `Off`, `Polite`, or `Assertive`; `Off` keeps a visible toast without another announcement |
| `glass`     | `Glass`                 | `Off`                                           | Glass intensity                                                                           |
| `role`      | `Option<String>`        | `alert` for destructive, otherwise `status`     | Overrides the role                                                                        |
| `aria_live` | `Option<String>`        | `assertive` for destructive, otherwise `polite` | Overrides the politeness                                                                  |
| `children`  | `Element`               |                                                 | Usually a `strong` title and a short paragraph                                            |

```rust
rsx! {
    ToastViewport {
        Toast { variant: ToastVariant::Success,
            strong { "Changes saved" }
            p { "Your profile is up to date." }
        }
    }
}
```

For timed toasts, wrap the app in `ToastProvider` and call `use_toast()` in a component inside it.
`ToastProvider` takes `placement` (`ToastPlacement`, default `BottomRight`) and `max_count` (the
most open toasts per stack, default 5), and renders one live region per placement after its
children.

```rust
#[component]
fn App() -> Element {
    rsx! {
        ToastProvider { placement: ToastPlacement::TopRight, max_count: 3,
            ArchiveButton {}
        }
    }
}

#[component]
fn ArchiveButton() -> Element {
    let toast = use_toast();
    let mut restored = use_signal(|| false);

    rsx! {
        Button {
            onclick: move |_| {
                toast.create(
                    ToastDetail::new("Draft archived")
                        .with_description("You can restore it for 30 days.")
                        .with_variant(ToastVariant::Success)
                        .with_duration(std::time::Duration::from_secs(8))
                        .with_action(ToastAction::new("Undo", move |_id| restored.set(true))),
                );
            },
            "Archive draft"
        }
    }
}
```

`use_toast()` returns a `Copy` `ToastApi`:

| Method                                  | Returns            | Description                                                                   |
| --------------------------------------- | ------------------ | ----------------------------------------------------------------------------- |
| `create(detail)`                        | `String`           | Shows a toast and returns its id; creating an existing id replaces that toast |
| `update(&id, detail)`                   | `()`               | Changes a toast and reopens it if it was closing                              |
| `dismiss(Some(&id))` or `dismiss(None)` | `()`               | Closes that toast, or the newest open one                                     |
| `toasts()`                              | `Vec<ToastRecord>` | The current toasts, oldest first; reading subscribes the component            |

`ToastDetail::new(title)` builds the detail; chain `with_description`, `with_variant`,
`with_duration`, `with_placement`, `with_action`, `with_announce`, and `with_id`, or set the public `max` field to
limit that toast's stack.

Use `announce: ToastAnnounce::Off` on a static toast or
`ToastDetail::new("Saved").with_announce(ToastAnnounce::Off)` when an application-owned status
region already announces the outcome. Content updates retain the explicit mode. An explicit
static `aria_live` overrides `announce`, and an explicit `role` remains authoritative. Otherwise
the role follows the resolved mode: `Off` uses `group`, `Polite` uses `status`, and `Assertive`
uses `alert`. Viewports default to `aria-live="off"` so each toast owns its announcement.

Renderer notes: static `Toast` and `ToastViewport` match lumen-react on every renderer. Provider
toasts dismiss themselves after 5 seconds by default; `Duration::ZERO` or `Duration::MAX` keeps
them open. The countdown runs in 100 ms steps on `lumen_dioxus::time::sleep` and pauses while the
toast is hovered or focused on the web and desktop; Dioxus Native reports no hover or focus events,
so toasts there always count down. Escape inside a toast or its Dismiss button closes it, and a
closed toast is removed after 240 ms so its exit can play. Differences from lumen-react:
`ToastAction::new(label, handler)` takes a closure that receives the toast id, and no
`ui:toast-action` DOM event is dispatched. The toast owns the handler, so it still runs after the
component that created the toast unmounts; it runs in the provider's scope, so tasks it spawns
outlive the toast. Signals it captures must still exist then, so capture state that outlives the
toast rather than state of a component that may unmount first. `use_toast()` panics outside a
`ToastProvider`.

## ToastViewport

A fixed notification region that stacks static `Toast`s. `ToastProvider` renders one per placement.
On web and webviews, existing toasts glide when another toast joins or leaves the stack.
Provider toasts use the toast id for identity. Give manually rendered toasts stable keys.
Reduced motion and Dioxus Native show the new positions immediately.

| Prop          | Type             | Default           | Description                                                                        |
| ------------- | ---------------- | ----------------- | ---------------------------------------------------------------------------------- |
| `placement`   | `ToastPlacement` | `BottomRight`     | `TopLeft`, `TopCenter`, `TopRight`, `BottomLeft`, `BottomCenter`, or `BottomRight` |
| `max_count`   | `usize`          | `3`               | Written to `data-ui-toast-max`                                                     |
| `aria_label`  | `String`         | `"Notifications"` | Accessible name                                                                    |
| `aria_live`   | `String`         | `"off"`           | Each toast owns its announcement; an explicit override is preserved                |
| `aria_atomic` | `String`         | `"false"`         | Whether the region is read as a whole                                              |
| `children`    | `Element`        |                   | Static `Toast`s                                                                    |

```rust
rsx! {
    ToastViewport { placement: ToastPlacement::TopCenter,
        Toast { variant: ToastVariant::Warning,
            strong { "Storage almost full" }
            p { "You have used 92% of your plan." }
        }
        Toast {
            strong { "New comment" }
            p { "Jordan replied to your release notes." }
        }
    }
}
```

Renderer notes: identical markup to lumen-react on every renderer. `max_count` is only written to
`data-ui-toast-max`; static children are not removed.

## Dialog

A modal dialog with Lumen's dialog surface.

| Prop                       | Type                         | Default                       | Description                                                                                          |
| -------------------------- | ---------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| `dialog`                   | `Option<DialogController>`   |                               | A controller from `use_dialog()`; it owns the open state and gives focus back to its `DialogTrigger` |
| `open`                     | `Option<bool>`               |                               | Controlled open state                                                                                |
| `default_open`             | `bool`                       | `false`                       | Initial open state when uncontrolled                                                                 |
| `on_open_change`           | `Option<EventHandler<bool>>` |                               | Called with the requested open state                                                                 |
| `alert`                    | `bool`                       | `false`                       | Uses the `alertdialog` role and ignores outside clicks by default                                    |
| `dismiss_on_escape`        | `bool`                       | `true`                        | Closes on Escape                                                                                     |
| `dismiss_on_outside_press` | `Option<bool>`               | `true`, or `false` for alerts | Closes on a click outside the dialog                                                                 |
| `layout`                   | `DialogLayout`               | `Centered`                    | `Centered`, `Fullscreen`, or `Responsive` (a bottom sheet on narrow screens)                         |
| `glass`                    | `Glass`                      | `Off`                         | Glass intensity                                                                                      |
| `children`                 | `Element`                    |                               | `DialogHeader`, `DialogBody`, `DialogFooter`, or any content                                         |

`DialogTrigger` is a Lumen button that opens the dialog of its `dialog` controller. It takes
`dialog` (required), `variant`, `size`, `disabled`, and `onclick`; call `prevent_default()` in
`onclick` to keep the dialog closed. `DialogController` also has `is_open()`, `open()`,
`close()`, `set_open(bool)`, and `toggle()`.

```rust
let dialog = use_dialog();

rsx! {
    DialogTrigger { dialog, "Edit profile" }
    Dialog { dialog, aria_labelledby: "profile-title",
        DialogHeader {
            DialogTitle { id: "profile-title", "Edit profile" }
            p { "Changes appear on your public page." }
        }
        DialogBody { "Update your display name and avatar." }
        DialogFooter {
            DialogClose { variant: ButtonVariant::Secondary, "Cancel" }
            DialogClose { "Save" }
        }
    }
}
```

Without a controller, use controlled or uncontrolled state:

```rust
let mut open = use_signal(|| false);

rsx! {
    Button { onclick: move |_| open.set(true), "Open settings" }
    Dialog { open: open(), on_open_change: move |next| open.set(next), aria_label: "Settings",
        DialogBody { "Settings" }
    }
}
```

Renderer notes: lumen-react opens dialogs with `showModal()`. Dioxus Native has no top layer, so
lumen-dioxus renders `<dialog open>` in the tree with a modal `DismissLayer` behind it, on every
renderer. Escape closes the dialog through a key handler on the dialog element
(`dismiss_on_escape: false` opts out), and a click on the dismiss layer closes it unless
`dismiss_on_outside_press` is false. While open, the dialog gets `tabindex="-1"` and focus moves
to it. When it closes, focus returns only to a `DialogTrigger` that shares the `use_dialog()`
controller (pass the same controller as `dialog` to both); with `open` or `default_open` alone,
focus is not restored. Tab is not trapped inside the dialog. A `dialog` controller takes
precedence over `open`. A pending `DialogForm` marks the dialog `data-dismiss-locked`, and Escape
and outside clicks leave it open until the request settles.

## DialogHeader

The `<header>` of a dialog, usually a `DialogTitle` and a short description.

| Prop       | Type      | Default | Description           |
| ---------- | --------- | ------- | --------------------- |
| `children` | `Element` |         | Title and description |

```rust
let dialog = use_dialog();

rsx! {
    DialogTrigger { dialog, "Invite teammates" }
    Dialog { dialog, aria_labelledby: "invite-title",
        DialogHeader {
            DialogTitle { id: "invite-title", "Invite teammates" }
            p { "They get access to every project in this workspace." }
        }
    }
}
```

Renderer notes: identical markup to lumen-react on every renderer.

## DialogTitle

The title of a dialog. Give it an `id` and point the dialog's `aria_labelledby` at it.

| Prop       | Type               | Default | Description         |
| ---------- | ------------------ | ------- | ------------------- |
| `level`    | `DialogTitleLevel` | `H2`    | `H2`, `H3`, or `H4` |
| `children` | `Element`          |         | Title text          |

```rust
let dialog = use_dialog();

rsx! {
    DialogTrigger { dialog, variant: ButtonVariant::Outline, "Rename" }
    Dialog { dialog, aria_labelledby: "rename-title",
        DialogHeader {
            DialogTitle { id: "rename-title", level: DialogTitleLevel::H3, "Rename project" }
        }
    }
}
```

Renderer notes: identical markup on every renderer. `level` replaces lumen-react's `as` prop.

## DialogBody

The main content of a dialog.

| Prop       | Type      | Default | Description |
| ---------- | --------- | ------- | ----------- |
| `children` | `Element` |         | Content     |

```rust
let dialog = use_dialog();
let mut notify = use_signal(|| true);

rsx! {
    DialogTrigger { dialog, "Notification settings" }
    Dialog { dialog, aria_label: "Notification settings",
        DialogBody {
            label {
                Switch { checked: notify(), onchange: move |next| notify.set(next) }
                " Email me when a release ships"
            }
        }
    }
}
```

Renderer notes: identical markup to lumen-react on every renderer.

## DialogFooter

The `<footer>` of a dialog, usually its actions.

| Prop       | Type      | Default | Description |
| ---------- | --------- | ------- | ----------- |
| `children` | `Element` |         | Actions     |

```rust
let dialog = use_dialog();

rsx! {
    DialogTrigger { dialog, "Publish" }
    Dialog { dialog, aria_label: "Publish release",
        DialogBody { "Publish version 6.0 to every workspace?" }
        DialogFooter {
            DialogClose { variant: ButtonVariant::Secondary, "Cancel" }
            DialogClose { "Publish" }
        }
    }
}
```

Renderer notes: identical markup to lumen-react on every renderer.

## DialogClose

A Lumen button that closes the dialog it is in.

| Prop       | Type                               | Default   | Description                                                  |
| ---------- | ---------------------------------- | --------- | ------------------------------------------------------------ |
| `variant`  | `ButtonVariant`                    | `Default` | Visual treatment                                             |
| `size`     | `ButtonSize`                       | `Default` | Control size                                                 |
| `disabled` | `bool`                             | `false`   | Disables the button                                          |
| `onclick`  | `Option<EventHandler<MouseEvent>>` |           | Runs first; call `prevent_default()` to keep the dialog open |
| `children` | `Element`                          |           | Button label                                                 |

```rust
let dialog = use_dialog();
let mut accepted = use_signal(|| false);

rsx! {
    DialogTrigger { dialog, "Review terms" }
    Dialog { dialog, aria_label: "Terms of service",
        DialogBody {
            label {
                Checkbox { checked: accepted(), onchange: move |next| accepted.set(next) }
                " I accept the terms"
            }
        }
        DialogFooter {
            DialogClose {
                onclick: move |event: MouseEvent| {
                    if !accepted() {
                        event.prevent_default();
                    }
                },
                "Continue"
            }
        }
    }
}
```

Renderer notes: identical on every renderer. It closes the nearest `Dialog`, `AlertDialog`,
`Sheet`, or `Drawer` unless its `onclick` calls `prevent_default()`; outside a dialog it does
nothing. Inside a `DialogForm` whose request is pending, it is disabled and the dialog stays open.

## DialogForm

The form of a `Dialog` or `AlertDialog`. Submitting runs an `async` request; while it is pending,
Escape, outside clicks, and `DialogClose` leave the dialog open. Returned errors keep the dialog
open with every value, and success closes it.

| Prop              | Type                                                   | Default                            | Description                                                                         |
| ----------------- | ------------------------------------------------------ | ---------------------------------- | ----------------------------------------------------------------------------------- |
| `submit`          | `Option<Callback<DialogFormValues, DialogFormFuture>>` |                                    | Starts the request; without it, submitting closes the dialog                        |
| `on_success`      | `Option<EventHandler<()>>`                             |                                    | Called after the request resolves without errors, once the dialog starts closing    |
| `failure_message` | `String`                                               | `Something went wrong. Try again.` | Form error shown when the request fails; a blank message falls back to the default  |
| `render`          | `Option<Callback<DialogFormState, Element>>`           |                                    | Renders the content from `errors`, `pending`, and `submit`; it wins over `children` |
| `children`        | `Element`                                              |                                    | `DialogHeader`, `DialogBody`, and `DialogFooter` when `render` is not used          |

`submit` returns a `DialogFormFuture`, `Box::pin(async move { ... })`, that resolves to a
`DialogFormResult`: `Ok(FormErrors)` with field or form errors keeps the dialog open and shows
them, an empty `FormErrors` closes it, and `Err(DialogFormFailure)` shows `failure_message`. Any
`std::error::Error` converts into `DialogFormFailure`, so `?` works inside the request.
`DialogFormValues::get(name)` reads a submitted text value and `entries()` lists every entry.

```rust
let dialog = use_dialog();
let mut name = use_signal(|| "Lumen".to_string());

rsx! {
    DialogTrigger { dialog, "Rename project" }
    Dialog { dialog, aria_labelledby: "rename-title",
        DialogForm {
            submit: move |values: DialogFormValues| -> DialogFormFuture {
                let next = values.get("name").unwrap_or_default().trim().to_string();

                Box::pin(async move {
                    if next.is_empty() {
                        return Ok(FormErrors::from(vec![
                            FormFieldError::new("name", "Enter a project name.")
                                .control_id("project-name"),
                        ]));
                    }

                    // Send `next` to your API here; `?` turns its error into a failure.
                    Ok(FormErrors::default())
                })
            },
            render: move |state: DialogFormState| {
                let message = state.errors.field("name").first().map(|error| error.message.clone());

                rsx! {
                    DialogHeader { DialogTitle { id: "rename-title", "Rename project" } }
                    DialogBody {
                        ErrorSummary { errors: state.errors.clone(), id: "rename-errors" }
                        Field { control_id: "project-name", invalid: message.is_some(),
                            Label { r#for: "project-name", "Name" }
                            Input {
                                id: "project-name",
                                name: "name",
                                value: name(),
                                oninput: move |event: FormEvent| name.set(event.value()),
                            }
                            FieldError { message }
                        }
                    }
                    DialogFooter {
                        DialogClose { variant: ButtonVariant::Secondary, "Cancel" }
                        Button { r#type: "submit", loading: state.pending, "Save" }
                    }
                }
            },
        }
    }
}
```

Renderer notes: the markup matches lumen-react's `DialogForm`: `<form class="ui-form ui-dialog-form"
data-slot="dialog-form" data-status method="dialog" data-ui-dialog-form>`, with `aria-busy="true"`
while pending, `data-ui-owner="dioxus"`, and `data-dismiss-locked` on the dialog while the request
runs. lumen-react sets `novalidate` once hydrated and reads native validity first; lumen-dioxus
can't read validity, so it leaves native validation to the browser on the web. Pass
`novalidate: true` to validate only in Rust. On web and desktop, focus moves to the first error
control inside the form (from `FormFieldError::control_id`) or to the form's `ErrorSummary`.
Dioxus Native dispatches no submit or mounted events, so call `state.submit` from the submit
button's `onclick` after `prevent_default()` there; it submits without values, so read them from
your signals, and focus does not move. `render` runs during the form's render: keep hooks in
components it renders.

## AlertDialog

A confirmation dialog with the `alertdialog` role. Outside clicks do not close it.

| Prop                       | Type                         | Default | Description                          |
| -------------------------- | ---------------------------- | ------- | ------------------------------------ |
| `dialog`                   | `Option<DialogController>`   |         | A controller from `use_dialog()`     |
| `open`                     | `Option<bool>`               |         | Controlled open state                |
| `default_open`             | `bool`                       | `false` | Initial open state when uncontrolled |
| `on_open_change`           | `Option<EventHandler<bool>>` |         | Called with the requested open state |
| `dismiss_on_escape`        | `bool`                       | `true`  | Closes on Escape                     |
| `dismiss_on_outside_press` | `Option<bool>`               | `false` | Closes on a click outside            |
| `glass`                    | `Glass`                      | `Off`   | Glass intensity                      |
| `children`                 | `Element`                    |         | Dialog content                       |

```rust
let dialog = use_dialog();
let mut deleted = use_signal(|| false);

rsx! {
    DialogTrigger { dialog, variant: ButtonVariant::Destructive, "Delete project" }
    AlertDialog { dialog, aria_labelledby: "delete-title", aria_describedby: "delete-body",
        DialogHeader {
            DialogTitle { id: "delete-title", "Delete project?" }
        }
        DialogBody { id: "delete-body", "This removes every release and cannot be undone." }
        DialogFooter {
            DialogClose { variant: ButtonVariant::Secondary, "Cancel" }
            DialogClose {
                variant: ButtonVariant::Destructive,
                onclick: move |_| deleted.set(true),
                "Delete"
            }
        }
    }
    if deleted() {
        p { "Project deleted." }
    }
}
```

Renderer notes: as `Dialog`. `AlertDialogProps` is an alias of `DialogSurfaceProps`, shared with
`Sheet` and `Drawer`.

## Sheet

A modal panel that slides in from an inline edge: the end for details and settings, or the start
for panels such as filters. Right-to-left pages mirror both.

| Prop                                               | Type           | Default | Description                               |
| -------------------------------------------------- | -------------- | ------- | ----------------------------------------- |
| `dialog`, `open`, `default_open`, `on_open_change` |                |         | As in `AlertDialog`                       |
| `dismiss_on_escape`                                | `bool`         | `true`  | Closes on Escape                          |
| `dismiss_on_outside_press`                         | `Option<bool>` | `true`  | Closes on a click outside                 |
| `side`                                             | `SheetSide`    | `End`   | Inline edge it docks to: `Start` or `End` |
| `glass`                                            | `Glass`        | `Off`   | Glass intensity                           |
| `children`                                         | `Element`      |         | Panel content                             |

```rust
let sheet = use_dialog();

rsx! {
    DialogTrigger { dialog: sheet, variant: ButtonVariant::Outline, "Project details" }
    Sheet { dialog: sheet, aria_labelledby: "details-title",
        DialogHeader {
            DialogTitle { id: "details-title", "Project details" }
        }
        DialogBody {
            p { "Owner: Platform team" }
            p { "Created: March 2026" }
        }
        DialogFooter {
            DialogClose { variant: ButtonVariant::Secondary, "Close" }
        }
    }
}
```

Renderer notes: as `Dialog`. While open, the sheet gets an inline `z-index: 50` so it sits above
its dismiss layer. `SheetProps` is an alias of `DialogSurfaceProps`.

## Drawer

A modal panel that slides up from the bottom, for filters and quick actions.

| Prop                                               | Type           | Default | Description               |
| -------------------------------------------------- | -------------- | ------- | ------------------------- |
| `dialog`, `open`, `default_open`, `on_open_change` |                |         | As in `AlertDialog`       |
| `dismiss_on_escape`                                | `bool`         | `true`  | Closes on Escape          |
| `dismiss_on_outside_press`                         | `Option<bool>` | `true`  | Closes on a click outside |
| `glass`                                            | `Glass`        | `Off`   | Glass intensity           |
| `children`                                         | `Element`      |         | Panel content             |

```rust
let drawer = use_dialog();
let mut filter = use_signal(|| "All");

rsx! {
    DialogTrigger { dialog: drawer, variant: ButtonVariant::Outline, "Filter: {filter}" }
    Drawer { dialog: drawer, aria_label: "Filter releases",
        DialogBody {
            for option in ["All", "Published", "Drafts"] {
                DialogClose {
                    key: "{option}",
                    variant: ButtonVariant::Ghost,
                    onclick: move |_| filter.set(option),
                    "{option}"
                }
            }
        }
    }
}
```

Renderer notes: as `Dialog`. While open, the drawer gets an inline `z-index: 50` so it sits above
its dismiss layer. `DrawerProps` is an alias of `DialogSurfaceProps`.

## SearchDialog

A modal site search: a labeled search field, a live status, a retry button after a failure, and
result links from an async provider. A `SearchDialogTrigger`, Ctrl+K or Command+K, or the
controller's `open()` opens it.

| Prop       | Type                                   | Default | Description                                                                          |
| ---------- | -------------------------------------- | ------- | ------------------------------------------------------------------------------------ |
| `id`       | `String`                               |         | Dialog id; a trigger's `target` names it, and the title and field ids derive from it |
| `search`   | `Callback<String, SearchDialogFuture>` |         | Returns the results for a trimmed, non-empty query                                   |
| `dialog`   | `Option<SearchDialogController>`       |         | A controller from `use_search_dialog()`, shared with its triggers                    |
| `labels`   | `SearchDialogLabels`                   | English | Title, field, close, retry, and status text; blank values keep the English default   |
| `shortcut` | `bool`                                 | `true`  | Opens the dialog with Ctrl+K or Command+K outside text fields                        |

`search` returns a `SearchDialogFuture`, a boxed future of `Result<Vec<SearchResult>, String>`.
Every change to the query starts a new request once IME composition ends, and the previous future
is dropped, so a stale response never shows. An `Err` shows the failure status and a retry button.
Results keep a trimmed title and an `http:`, `https:`, or relative link, and a later result that
repeats a link is dropped; build one with `SearchResult::new(title, href)` and
`.with_description(text)`. The status region announces loading, the result count, no results, or
the failure; `{count}` in the `results` label becomes the number of results. ArrowDown and ArrowUp
move between the field and the results, Enter in the field follows the first result, and following
a result closes the dialog unless the click was modified. Closing ends the session; reopening runs
the kept query again. `SearchDialogController` also has `is_open()`, `open()`, `close()`,
`status()` (a `SearchDialogStatus`), and `refresh()`, which runs the open query again after the
data behind `search` changes.

```rust
let site_search = use_search_dialog();

rsx! {
    SearchDialogTrigger { dialog: site_search, fallback_href: "/search", target: "site-search" }
    SearchDialog {
        dialog: site_search,
        id: "site-search",
        search: move |query: String| -> SearchDialogFuture {
            Box::pin(async move {
                let query = query.to_lowercase();
                let pages = [("Getting started", "/docs/start"), ("Theming", "/docs/theming")];
                let results: Vec<SearchResult> = pages
                    .into_iter()
                    .filter(|(title, _)| title.to_lowercase().contains(&query))
                    .map(|(title, href)| SearchResult::new(title, href))
                    .collect();

                Ok(results)
            })
        },
    }
}
```

Renderer notes: the dialog shell is `Dialog`'s, so an open search dialog renders `<dialog open>`
with a modal `DismissLayer`, focus moves to the search field when it opens, and focus returns to
the trigger that opened it. lumen-react's `ui:search-dialog-request` event and
`bindLumenSearchDialog` are replaced by the required `search` provider. Relative result links stay
as written instead of resolving against the page URL, and protocol-relative (`//host`) links and
links longer than 2,048 characters are dropped. The root carries `data-ui-owner="dioxus"`, and
`data-ready` and `data-status` once mounted. On web and desktop the Ctrl+K and Command+K listener
and Enter on the field run through `document::eval`: the shortcut is ignored in text fields and
while another dialog is open, it focuses the field when the dialog is already open, and closing
returns focus to what had it before. Dioxus Native has no script support, so the shortcut and
Enter-to-follow are unavailable there, and arrow keys need mounted element handles; clicking a
result works on every renderer.

## SearchDialogTrigger

A link to the search page that opens its `SearchDialog` once the dialog is mounted. Until then, and
on a modified or middle click, it stays a plain link to `fallback_href`.

| Prop            | Type                     | Default    | Description                                        |
| --------------- | ------------------------ | ---------- | -------------------------------------------------- |
| `dialog`        | `SearchDialogController` |            | The controller of the dialog it opens              |
| `target`        | `String`                 |            | The `id` of that `SearchDialog`                    |
| `fallback_href` | `String`                 |            | Search page for the plain link and modified clicks |
| `label`         | `Option<String>`         | `"Search"` | Visible text when the trigger has no children      |
| `children`      | `Element`                |            | Custom content in place of the label               |

```rust
let docs_search = use_search_dialog();

rsx! {
    SearchDialogTrigger {
        dialog: docs_search,
        fallback_href: "/search",
        label: "Search docs",
        target: "docs-search",
    }
    SearchDialog {
        dialog: docs_search,
        id: "docs-search",
        labels: SearchDialogLabels {
            title: Some("Search the docs".into()),
            ..SearchDialogLabels::default()
        },
        search: move |_query: String| -> SearchDialogFuture { Box::pin(async { Ok(Vec::new()) }) },
    }
}
```

Renderer notes: identical markup to lumen-react before the dialog mounts. Once it mounts, the link
gets `role="button"`, `aria-haspopup="dialog"`, `aria-controls`, and `data-ready`, and a plain
click or Space opens the dialog. While the shortcut listener runs, it also gets
`aria-keyshortcuts="Control+K Meta+K"`, `data-shortcut`, and the platform's hint (`⌘K` on Apple
platforms, `Ctrl K` elsewhere); Lumen's CSS hides the hint otherwise, as on Dioxus Native.

## DropdownMenu

A button that opens a menu of actions. Compose it from `DropdownMenuTrigger`,
`DropdownMenuContent`, `DropdownMenuItem`, and `DropdownMenuSeparator`.

| Prop             | Type                         | Default | Description                                         |
| ---------------- | ---------------------------- | ------- | --------------------------------------------------- |
| `open`           | `Option<bool>`               |         | Controlled open state                               |
| `default_open`   | `bool`                       | `false` | Initial open state when uncontrolled                |
| `on_open_change` | `Option<EventHandler<bool>>` |         | Called with the requested open state                |
| `glass`          | `Glass`                      | `Off`   | Glass intensity                                     |
| `children`       | `Element`                    |         | A `DropdownMenuTrigger` and a `DropdownMenuContent` |

`DropdownMenuItem` (also used by `ContextMenuItem`):

| Prop         | Type                               | Default                    | Description                                                     |
| ------------ | ---------------------------------- | -------------------------- | --------------------------------------------------------------- |
| `disabled`   | `bool`                             | `false`                    | Disables the item and skips it during keyboard navigation       |
| `status`     | `Option<String>`                   |                            | Trailing text, such as a shortcut                               |
| `text_value` | `Option<String>`                   | plain text of the children | Text matched by typeahead                                       |
| `onclick`    | `Option<EventHandler<MouseEvent>>` |                            | Runs first; the menu closes unless it calls `prevent_default()` |
| `children`   | `Element`                          |                            | Item label                                                      |

`DropdownMenuTrigger` takes `onclick` and `children`; `DropdownMenuContent` takes `children` and is
named with `aria_label`; `DropdownMenuSeparator` takes no children.

```rust
let mut last = use_signal(|| "Nothing yet".to_string());

rsx! {
    DropdownMenu {
        DropdownMenuTrigger { class: "ui-button ui-button--outline", "Project actions" }
        DropdownMenuContent { aria_label: "Project actions",
            DropdownMenuItem { status: "⌘D", onclick: move |_| last.set("Duplicated".to_string()), "Duplicate" }
            DropdownMenuItem { onclick: move |_| last.set("Renamed".to_string()), "Rename" }
            DropdownMenuSeparator {}
            DropdownMenuItem { disabled: true, "Archive" }
        }
    }
    p { "Last action: {last}" }
}
```

Renderer notes: items register with their menu instead of being found through the DOM, so
ArrowUp, ArrowDown, Home, End, and typeahead (a 500 ms buffer matched against the item's plain
text or `text_value`) work on every renderer, Dioxus Native included. ArrowDown on the trigger
opens the menu and focuses the first item. Escape closes it and returns focus to the trigger, Tab
closes it without moving focus, choosing an item closes it, and a click outside lands on the
dismiss layer and closes it. Text rendered by child components is not visible to typeahead; give
those items a `text_value`. `DropdownMenuTrigger` renders a bare `<button>` like lumen-react, so
pass Lumen button classes such as `ui-button ui-button--outline` for a styled trigger. Difference
from lumen-react: `placement`, `offset`, `collisionPadding`, and positioning props are not
supported, and the panel uses Lumen's CSS absolute-positioning fallback.

## ContextMenu

A menu of actions for an element, opened at the pointer by a `ContextMenuTrigger`.

| Prop       | Type                            | Default | Description                                                                              |
| ---------- | ------------------------------- | ------- | ---------------------------------------------------------------------------------------- |
| `menu`     | `Option<ContextMenuController>` |         | The controller from `use_context_menu()`; without it the menu is static and always shown |
| `glass`    | `Glass`                         | `Off`   | Glass intensity                                                                          |
| `children` | `Element`                       |         | `ContextMenuItem`s and `DropdownMenuSeparator`s                                          |

`ContextMenuTrigger` is a Lumen button that takes `menu` (required), `variant`, `size`, and
`disabled`. `ContextMenuItem` takes the `DropdownMenuItem` props. The controller is `Copy` and has
`is_open()`, `open_at(x, y)`, `close()`, and `id()`, like lumen-react's `useContextMenu`.

```rust
let menu = use_context_menu();
let mut action = use_signal(|| "Right-click the button".to_string());

rsx! {
    ContextMenuTrigger { menu, variant: ButtonVariant::Outline, "Release v6.0" }
    ContextMenu { menu, aria_label: "Release actions",
        ContextMenuItem { onclick: move |_| action.set("Copied link".to_string()), "Copy link" }
        ContextMenuItem { onclick: move |_| action.set("Pinned".to_string()), "Pin" }
        DropdownMenuSeparator {}
        ContextMenuItem { disabled: true, "Delete" }
    }
    p { "{action}" }
}
```

Without a controller, `ContextMenu` renders a static, always visible menu, like lumen-react's
`ContextMenu` on its own:

```rust
rsx! {
    ContextMenu { aria_label: "Project actions",
        ContextMenuItem { "Duplicate" }
        ContextMenuItem { "Delete" }
    }
}
```

Renderer notes: a right-click opens the menu at the pointer on the web and desktop. Dioxus Native
(Blitz 0.2) does not dispatch `contextmenu` events, so there only Shift+F10 and the ContextMenu key
open it, at the trigger's corner; you can also call `menu.open_at(x, y)` yourself. The position is
only kept at least 8 pixels from the top and left edges; the menu is not measured against the
viewport. Keyboard handling, focus return, and outside clicks work as in `DropdownMenu`.

## Popover

A button that toggles a floating panel of rich content. Compose it from `PopoverTrigger` and
`PopoverPanel`.

| Prop             | Type                         | Default | Description                             |
| ---------------- | ---------------------------- | ------- | --------------------------------------- |
| `open`           | `Option<bool>`               |         | Controlled open state                   |
| `default_open`   | `bool`                       | `false` | Initial open state when uncontrolled    |
| `on_open_change` | `Option<EventHandler<bool>>` |         | Called with the requested open state    |
| `glass`          | `Glass`                      | `Off`   | Glass intensity                         |
| `children`       | `Element`                    |         | A `PopoverTrigger` and a `PopoverPanel` |

`PopoverTrigger` is a Lumen button with `variant`, `size`, `disabled`, and `onclick` (call
`prevent_default()` to keep the panel as it is). `PopoverPanel` takes `children`.

```rust
rsx! {
    Popover {
        PopoverTrigger { variant: ButtonVariant::Outline, "Share" }
        PopoverPanel { aria_label: "Share project",
            p { "Anyone with the link can view this project." }
            Button { size: ButtonSize::Sm, "Copy link" }
        }
    }
}
```

Renderer notes: while open, a `DismissLayer` renders before the root and the root gets an inline
`z-index: 50`, so the panel (Lumen's panel z-index is 40) sits above the layer. Escape in the panel
or on the trigger closes it and returns focus to the trigger, and ArrowDown on the trigger opens
it. Focus is not moved into the panel. lumen-react's placement props are not supported; the panel
uses Lumen's CSS absolute-positioning fallback. It works the same on Dioxus Native.

## HoverCard

A preview card that opens while the pointer or focus is on its trigger. It uses `PopoverTrigger`
and `PopoverPanel`.

| Prop             | Type                         | Default | Description                             |
| ---------------- | ---------------------------- | ------- | --------------------------------------- |
| `open`           | `Option<bool>`               |         | Controlled open state                   |
| `default_open`   | `bool`                       | `false` | Initial open state when uncontrolled    |
| `on_open_change` | `Option<EventHandler<bool>>` |         | Called with the requested open state    |
| `glass`          | `Glass`                      | `Off`   | Glass intensity                         |
| `children`       | `Element`                    |         | A `PopoverTrigger` and a `PopoverPanel` |

```rust
rsx! {
    HoverCard {
        PopoverTrigger { variant: ButtonVariant::Link, "@lumen-ui" }
        PopoverPanel {
            strong { "Lumen UI" }
            p { "Primitive components for Astro, React, and Dioxus." }
        }
    }
}
```

Renderer notes: on the web and desktop it opens when the pointer enters or focus moves inside,
closes 150 ms after the pointer leaves unless focus is inside, and closes when focus leaves or on
Escape. A disabled trigger
does not open it on hover. The trigger also toggles it on click. Dioxus Native (Blitz 0.2)
dispatches no hover or focus events, so there it only toggles through the trigger click, and it has
no outside-click dismissal.

## Tooltip

A short label shown while the pointer or focus is on a control. Put the control and a
`TooltipContent` inside it.

| Prop             | Type                         | Default | Description                                        |
| ---------------- | ---------------------------- | ------- | -------------------------------------------------- |
| `open`           | `Option<bool>`               |         | Controlled open state                              |
| `default_open`   | `bool`                       | `false` | Initial open state when uncontrolled               |
| `on_open_change` | `Option<EventHandler<bool>>` |         | Called with the requested open state               |
| `delay`          | `Option<Duration>`           | 250 ms  | Hover delay before opening; focus opens it at once |
| `children`       | `Element`                    |         | The described control and a `TooltipContent`       |

```rust
rsx! {
    Tooltip {
        Button { variant: ButtonVariant::Outline, "Publish" }
        TooltipContent { "Publishes to every workspace" }
    }
}
```

Renderer notes: focus opens it immediately and hover after `delay`; leaving, blur, or Escape closes
it. While open, the root carries `aria-describedby` pointing at the `tooltip` element, like
lumen-react. `TooltipContent` has no class by default, like lumen-react; the `ui-tooltip` root
styles it. On Dioxus Native, click the trigger or press F1 to toggle the tooltip. Escape dismisses it.
A controlled tooltip reports the requested change through `on_open_change`.

## Popconfirm

A trigger button with a small confirmation panel, for actions that need a second click.

| Prop             | Type                               | Default           | Description                                                             |
| ---------------- | ---------------------------------- | ----------------- | ----------------------------------------------------------------------- |
| `title`          | `String`                           | `"Are you sure?"` | The question in the panel                                               |
| `cancel_label`   | `String`                           | `"Cancel"`        | Cancel button label                                                     |
| `confirm_label`  | `String`                           | `"Confirm"`       | Confirm button label                                                    |
| `disabled`       | `bool`                             | `false`           | Disables the trigger                                                    |
| `on_confirm`     | `Option<EventHandler<MouseEvent>>` |                   | Called on Confirm; the panel closes unless it calls `prevent_default()` |
| `on_cancel`      | `Option<EventHandler<MouseEvent>>` |                   | Called on Cancel; the panel closes unless it calls `prevent_default()`  |
| `open`           | `Option<bool>`                     |                   | Controlled open state                                                   |
| `default_open`   | `bool`                             | `false`           | Initial open state when uncontrolled                                    |
| `on_open_change` | `Option<EventHandler<bool>>`       |                   | Called with the requested open state                                    |
| `children`       | `Element`                          |                   | The trigger label                                                       |

```rust
let mut removed = use_signal(|| 0_u32);

rsx! {
    Popconfirm {
        title: "Remove this member?",
        confirm_label: "Remove",
        on_confirm: move |_| removed += 1,
        "Remove member"
    }
    p { "Members removed: {removed}" }
}
```

Renderer notes: opening moves focus to Cancel. ArrowUp, ArrowDown, Home, and End switch between
Cancel and Confirm; ArrowLeft and ArrowRight are not used. Escape, a click outside, Cancel, or
Confirm closes the panel and returns focus to the trigger; Tab closes it without moving focus.
Like `Popover`, a `DismissLayer` renders before the root and the root gets an inline `z-index: 50`
while open. Differences from lumen-react: the children are the trigger's label rather than an
`asChild` element, and `title` is text.

## Tour

A guided walkthrough: a backdrop and a panel that steps through tips anchored to page elements.

| Prop             | Type                          | Default         | Description                                                      |
| ---------------- | ----------------------------- | --------------- | ---------------------------------------------------------------- |
| `steps`          | `Vec<TourStep>`               | `[]`            | The steps, in order                                              |
| `open`           | `Option<bool>`                |                 | Controlled open state                                            |
| `default_open`   | `bool`                        | `false`         | Initial open state when uncontrolled                             |
| `on_open_change` | `Option<EventHandler<bool>>`  |                 | Called with the requested open state                             |
| `on_step_change` | `Option<EventHandler<usize>>` |                 | Called with the index of the step that becomes current           |
| `close_label`    | `String`                      | `"Done"`        | Close button label                                               |
| `next_label`     | `String`                      | `"Next"`        | Next button label                                                |
| `prev_label`     | `Option<String>`              | `None`          | Back button label; steps after the first show Back only when set |
| `label`          | `String`                      | `"Guided tour"` | Accessible name of the tour panel                                |
| `children`       | `Element`                     |                 | Extra content at the end of the panel                            |

Build steps with `TourStep::new(target, content)`, where `target` is a CSS selector such as
`"#search"`, and add a heading with `.with_title(title)`.

```rust
let mut open = use_signal(|| false);

rsx! {
    div { style: "display: flex; gap: 8px;",
        Input { id: "tour-search", aria_label: "Search projects" }
        Button { id: "tour-create", "New project" }
    }
    Button { variant: ButtonVariant::Ghost, onclick: move |_| open.set(true), "Take the tour" }
    Tour {
        open: open(),
        on_open_change: move |next| open.set(next),
        steps: vec![
            TourStep::new("#tour-search", "Find any project by name or owner.").with_title("Search"),
            TourStep::new("#tour-create", "Start a new project from a template.").with_title("Create"),
        ],
    }
}
```

Renderer notes: lumen-react's `Tour` is static markup driven by Lumen's Astro runtime; lumen-dioxus
manages it itself. Opening starts at the first step and focuses its first button. Next moves to the
following step; Done, Escape, or a click on the backdrop closes the tour. Every close, including a
controlled `open` turning `false`, resets it to the first step and reports step 0 through
`on_step_change` when it moved. Focus is not restored when the tour closes. On the web and desktop
the panel is placed under the current step's target, measured by selector through
`document::eval`; Dioxus Native cannot measure elements by selector, so the panel is centered there.
