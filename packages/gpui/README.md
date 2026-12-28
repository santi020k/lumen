<h1 align="center">Lumen UI · GPUI</h1>

<p align="center">One-line setup · Live preset and palette switching · Core controls · Lucide assets · Theme picker · AI workbench widgets for gpui-kit</p>

<p align="center">
  <a href="https://crates.io/crates/lumen-gpui"><img src="https://img.shields.io/crates/v/lumen-gpui?style=flat-square" alt="crates.io version"></a>
  <a href="https://docs.rs/lumen-gpui"><img src="https://img.shields.io/docsrs/lumen-gpui?style=flat-square" alt="docs.rs"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

[Lumen gpui-kit setup and widgets](https://lumen.santi020k.com/docs/frameworks/gpui#lumen-gpui-title)

**Crate:** `lumen-gpui` · **Builds on:** `gpui-kit` 1.0 and [`lumen-gpui-theme`](https://crates.io/crates/lumen-gpui-theme)

`lumen-gpui` brings [Lumen UI](https://lumen.santi020k.com) to desktop apps built on
[`gpui-kit` / `gpui-component`](https://gpui-kit.com). `lumen-gpui-theme` supplies tokens without
requiring GPUI. This crate adds the runtime pieces that need `gpui-kit`.

- `init` sets up `gpui-kit`, registers Lumen's bundled fonts, and installs a preset.
- `apply_preset`, `apply_palette`, `set_scheme`, and `toggle_scheme` switch themes live. They
  replace `gpui-component`'s light and dark themes, so its own mode switches and
  system-appearance sync keep Lumen's colors.
- `LumenAssets` serves the Lucide catalog next to `gpui-kit`'s icons, and `LumenIcon` names one.
- `LumenThemePicker` switches the ten presets and light or dark mode.
- `Reasoning`, `ToolActivity`, `ApprovalCard`, `StreamMessage`, `PromptComposer`, and `Stat`
  follow the same contracts as Lumen's web, Dioxus, and native components.
- `DotField`, `DotSurface`, `DotStatus` and `DotShape` draw backgrounds, loading and text
  with moving dots. See [Dot components](#dot-components).
- Lumen 7 adds desktop controls for forms, navigation, [image comparison](#reviewing-images)
  and [code review](#reviewing-code).

`gpui-kit` uses Zed's `gpui` 0.3, so this crate does not run on GPUI Community Edition
(`gpui-ce`). On `gpui-ce`, use [`lumen-gpui-ce`](https://crates.io/crates/lumen-gpui-ce) for the theme picker,
AI workbench widgets and dot components.

## Install

On Linux and FreeBSD, check your application's desktop backend for
[RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html). If it still uses
zbus 4 or 5, apply the [D-Bus backport](https://github.com/santi020k/lumen/tree/v7.1.0/vendor/zbus)
in your workspace root. Cargo does not inherit patches from libraries.

Use stable Rust for `gpui-kit` 1.0. The Linux backend depends on `oo7`, which requires Rust 1.95
or newer. Install the published crate from crates.io.

```sh
cargo add lumen-gpui
```

The `Cargo.toml` example below uses Lumen 7. For an app that stays on v6, use the
[v6 examples](https://github.com/santi020k/lumen/tree/v6.1.0/packages/gpui#install).

```toml
[dependencies]
gpui-kit = "1.0"
lumen-gpui = "7.2"
```

The `fonts` and `icons` features are on by default. Turn them off with
`default-features = false` to leave the fonts and Lucide SVGs out of the binary; the presets then
fall back to the system font.

Run the examples and tests from the
[GitHub checkout](https://github.com/santi020k/lumen/tree/v7.1.0/packages/gpui).
The published crate includes only the library and its documentation.

## Usage

```rust
use gpui_kit::{
    AppContext as _, Bounds, Context, IntoElement, ParentElement as _, Render, TaskExt as _,
    Window, WindowBounds, WindowOptions, div, px, size,
};
use lumen_gpui::prelude::*;

struct Home;

impl Render for Home {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
            .child(LumenThemePicker::new("theme"))
            .child(Stat::new("Pass rate", "98.4%").trend("+2.1%", StatTrendTone::Success))
    }
}

fn main() {
    gpui_kit::application()
        .with_assets(LumenAssets)
        .run(|cx| {
            lumen_gpui::init_with(LumenGpuiOptions::new(LumenPreset::Studio), cx);
            let bounds = Bounds::centered(None, size(px(960.), px(640.)), cx);
            gpui_kit::open_window(
                WindowOptions {
                    window_bounds: Some(WindowBounds::Windowed(bounds)),
                    ..WindowOptions::default()
                },
                cx,
                |_, cx| cx.new(|_| Home),
            )
            .detach_and_log_err(cx);
        });
}
```

`gpui_kit::open_window` returns a task in Kit 1.0. Import `gpui_kit::TaskExt` to detach it
and log failures, or await the task to get the window handle and view. Move any captured data
into the window builder so it can run on a later turn of the event loop.

`LumenGpuiOptions::new(preset)` follows the system's light or dark appearance; add
`.scheme(LumenScheme::Dark)` to choose one.

## Themes at runtime

```rust
use lumen_gpui::prelude::*;
use lumen_gpui_theme::palette::starters;

fn brand(cx: &mut gpui_kit::App) -> Result<(), lumen_gpui::LumenThemeError> {
    let palette = create_palette(LumenPaletteSeeds::from_hex("#2563EB").unwrap_or(starters::studio()));
    apply_palette("Acme", &palette, LumenPreset::Studio, LumenScheme::Light, cx)?;
    toggle_scheme(cx);
    Ok(())
}
```

`current_theme(cx)` returns the preset, scheme, and custom palette name, for example to save the
choice. Read colors from `cx.theme()`, which follows custom palettes too.

### Brand colors and code fonts

Use `apply_brand` after initialization when the application needs its own buttons, focus rings,
caret and selections on the preset's existing surfaces. The two color sets survive changes
between light and dark mode. Installing another preset or palette replaces them.

```rust
use lumen_gpui::prelude::*;

fn brand_actions(cx: &mut gpui_kit::App) {
    let light = LumenBrandColors {
        brand: LumenColor::rgb(63, 71, 193),
        brand_soft: LumenColor::rgb(231, 233, 255),
        on_brand: LumenColor::rgb(255, 255, 255),
        hover: LumenColor::rgb(49, 58, 171),
        active: LumenColor::rgb(39, 46, 146),
    };
    let dark = LumenBrandColors {
        brand: LumenColor::rgb(174, 184, 255),
        brand_soft: LumenColor::rgb(39, 43, 81),
        on_brand: LumenColor::rgb(17, 22, 64),
        hover: LumenColor::rgb(194, 201, 255),
        active: LumenColor::rgb(150, 163, 255),
    };
    apply_brand(light, dark, cx);
}
```

On macOS, register your own code fonts before `init` or `init_with`. Lumen reads the list of
families once at the first theme installation. If the requested family is missing it tries
SF Mono, Menlo, Monaco and Courier New in order. Code views can read
`cx.theme().mono_font_family` directly.

## AI workbench widgets

The widgets show application-owned state; none of them calls a model or performs the requested
operation. Each emits a typed request that the application must still authorize.

| Widget           | Kind            | State it reports                                          |
| ---------------- | --------------- | --------------------------------------------------------- |
| `PromptComposer` | View (`Entity`) | `PromptComposerEvent::Submit`, `Stop`, `Change`           |
| `StreamMessage`  | Element         | Status line, actions, and sources around streamed content |
| `Reasoning`      | Element         | `on_toggle`; keep a `ReasoningDisclosure` in your view    |
| `ToolActivity`   | Element         | `on_toggle` for its body                                  |
| `ApprovalCard`   | Element         | `on_response` with an `ApprovalCardResponseDetail`        |
| `Stat`           | Element         | None                                                      |

`PromptComposer` sends on `Enter` and inserts a newline on `Shift+Enter`. It never sends a blank
prompt or one over its limit (4000 UTF-16 code units by default, like the browser's `maxlength`).

`ReasoningDisclosure` opens while the stream runs and closes once when it ends, unless the person
opened or closed it themselves. `resolve_reasoning_open` gives the same answer as
`resolveLumenReasoningOpen` in `@santi020k/lumen-core`.

Status text defaults to English. Pass localized text with `status_label`, `approve_label`,
`reject_label`, `send_label`, `stop_label`, and `LumenThemePicker::scheme_labels`.

## Dot components

Four components draw with moving dots, like their namesakes on the web and in Dioxus.

| Component    | Usage                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `DotField`   | A slow wave of dots behind a welcome screen or an empty area. The dots fade out around content. |
| `DotSurface` | Loose dots in place of pending content. They settle into it, or turn red and shake on an error. |
| `DotStatus`  | A mark that loads, then settles into a check or a cross. The small one fits a button.           |
| `DotShape`   | A line of text or an SVG in dots. A new value sends the same dots to the new shape.             |

```rust
use gpui_kit::{ParentElement as _, Styled as _, px};
use lumen_gpui::{
    DotField, DotShape, DotStatus, DotStatusSize, DotStatusState, DotStatusTone, DotSurface,
    DotSurfaceStatus,
};

let welcome = DotField::new("welcome")
    .h(px(320.))
    .items_center()
    .justify_center()
    .child(DotShape::text("total", "1,204").size(px(96.)));

let card = DotSurface::new("card")
    .status(DotSurfaceStatus::Pending)
    .label("Adding card")
    .child("Visa ending in 4242");

let saved = DotStatus::new("save")
    .size(DotStatusSize::Sm)
    .tone(DotStatusTone::Inherit)
    .status(DotStatusState::Success)
    .label("Saved");
```

The id of each component keeps its motion between frames, so give it the same one for every status
and value.

- `DotField` without content fills its parent. Add `.absolute().inset_0()` to use it as a
  background. The pointer pushes its dots and a press sends a ripple; its content and parents still
  get every press and scroll.
- `DotSurface` always has the size of its content. Until the content is ready, it can't be seen,
  pressed, focused or read by a screen reader, so set a `label`. Pass its corner radius with
  `radius`.
- `DotStatus` and an SVG `DotShape` are decorative without a `label`. Text in a `DotShape` reads as
  normal text.
- With the `fonts` feature, `DotShape` draws text in the theme's font. Another font has to be
  installed on the system, or the dots use a similar one.

A scene asks for frames only while it moves and while it is in or near the visible part of the
window. A slow wave runs at about 30 frames a second. With reduced motion, each component shows one
still frame and each status at once. `gpui-kit` follows the system's reduced motion setting, and
`cx.set_reduce_motion(true)` sets it for the app.

## Core controls in Lumen 7

These controls ship in `lumen-gpui` 7 for `gpui-kit` 1.0. The 6.x crate and `lumen-gpui-ce`
do not include them.

For file navigation, use `TreeNode::new(id, label).with_children(children)` for each branch.
Up and Down skip disabled rows, Left and Right close or enter branches, and Home and End move to
the first and last enabled rows. Enter and Space activate the focused row. Keep the set of open
IDs in the application so closing a directory preserves the state of its descendants.

Use `LumenAssets::with_fallback(app_assets)` for local files. Lumen icons resolve first, followed
by the app and then the built-in kit assets.

A toolbar can show the same choices in a row or a dropdown menu. Set `compact` from the layout
and keep one selected value in the view. The callback receives the option value, even if the
display label changes with the locale. In the full layout, Tab enters the group once and arrow
keys skip disabled options. In compact mode, Enter opens the menu and Escape closes it.

```rust
use lumen_gpui::{ControlSize, Segmented, SelectOption};

let mode = Segmented::new("view")
    .aria_label("View mode")
    .size(ControlSize::Sm)
    .options([
        SelectOption::new("list", "List"),
        SelectOption::new("grid", "Grid"),
    ])
    .value("list")
    .compact(true)
    .on_value_change(|value, _, _| println!("Selected {value}"));
```

| Component          | Usage                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| `Button`           | Choose a variant, tone and size. Give icon-only actions an `aria_label`.                                    |
| `DropdownMenu`     | Supply a `Button` and `DropdownMenuItem` actions with optional status, checked and disabled states.         |
| `Segmented`        | Use the same `SelectOption` values in the full and compact layouts.                                         |
| `Switch`           | Supply `checked` and handle the next state in `on_change`.                                                  |
| `Input`            | Keep an `InputState` in the view. Set `visual_size`, `field_variant` and `invalid` as needed.               |
| `LumenTextField`   | Give an `Input` a visible label, `hint`, `required` mark and inline `error`.                                |
| `LumenFieldSet`    | Join related inputs in one frame. Give an item a half or third row with `span`.                             |
| `LumenFormSection` | Set a title and description beside the fields. Pass `divider(false)` to the last section.                   |
| `LumenFormActions` | Close a form with its buttons and an announced `status`.                                                    |
| `Card`             | Set the density and variant. Use `on_click` and `aria_label` for a whole-card action.                       |
| `Tree`             | Supply stable node IDs, expanded branches and a selected leaf. Handle `on_expanded_change` and `on_select`. |
| `SidebarItem`      | Mark a destination as current and add a description, icon or badge.                                         |
| `Badge`            | Pair a short label with a variant and an optional dot.                                                      |
| `Spinner`          | Give it a label to announce progress or leave it decorative beside visible text.                            |
| `Progress`         | Use `.segments(8)` for equal cells, or keep the continuous bar. Both accept a maximum and value label.      |
| `StatusDot`        | Set a tone and provide a label if nearby text doesn't name the state.                                       |
| `Empty`            | Provide a title, description and an optional action.                                                        |
| `Alert`            | Present a status or error with a title, description and optional icon.                                      |
| `Eyebrow`          | Add a short label above a heading or group.                                                                 |
| `Kbd`              | Show a key or shortcut.                                                                                     |
| `ImageComparison`  | Show a pair of images in reveal, overlay, side-by-side or single-image mode.                                |
| `StepNavigation`   | Step through an ordered collection and announce the current position.                                       |
| `Filmstrip`        | Pick a frame from a horizontal row of labeled thumbnails.                                                   |
| `ChangeMinimap`    | Show the visible region of a document and jump to a change.                                                 |
| `CodeDiff`         | Display a read-only unified diff with line numbers and inline highlights.                                   |

### Form looks

`field_variant` changes how an `Input` draws its frame. `Outline` is the default box, `Filled` is
tinted with a line along the bottom, `Underline` is only a line, and `Quiet` shows no frame until
the field is hovered or focused. `Soft` is a brand tint with rounder corners that deepens under the
pointer and shows its frame on focus or an error. `Inset` keeps a stronger border and a shade along
the top edge. Every look keeps its focus and `invalid` state visible. Color is
the only sign an invalid field gives, so explain the problem in text beside it.

`LumenFieldSet` joins related inputs in one frame. Each label sits above its text inside the frame
and names the input. Half and third spans move to the next row when the form gets narrow.

`LumenFormSection` puts a title and description beside its fields from about 640 px of width, and
above them otherwise. Pass `divider(false)` to the last one. `LumenFormActions` announces its status
politely and keeps the buttons at the end of the row. `sticky(true)` adds the background and
hairline for a bar under a scrolling form. Place that bar outside the scrolling element.

```rust
use gpui_kit::{Entity, ParentElement as _};
use lumen_gpui::{
    Button, Input, InputState, LumenFieldSet, LumenFieldSetItem, LumenFieldSpan, LumenFieldVariant,
    LumenFormActions, LumenFormSection,
};

fn shipping(city: &Entity<InputState>, code: &Entity<InputState>) -> LumenFormSection {
    LumenFormSection::new("shipping", "Shipping address")
        .description("Where we send the order.")
        .divider(false)
        .child(
            LumenFieldSet::new("address")
                .legend("Address")
                .field(LumenFieldSetItem::new("City", Input::new(city)).span(LumenFieldSpan::Half))
                .field(
                    LumenFieldSetItem::new("Postal code", Input::new(code))
                        .span(LumenFieldSpan::Half),
                ),
        )
}

fn note(state: &Entity<InputState>) -> Input {
    Input::new(state)
        .field_variant(LumenFieldVariant::Filled)
        .aria_label("Delivery note")
}

fn actions() -> LumenFormActions {
    LumenFormActions::new("actions")
        .status("Unsaved changes")
        .child(Button::new("save").label("Save"))
}
```

### Labelled fields, errors and submit

`LumenTextField` puts a visible label above an `Input`, with an optional `hint`, a `required`
asterisk and an inline `error`. The label names the input and pressing it focuses the text. The error
replaces the hint, turns the frame to the danger color in every look and is announced when it
appears. Screen readers get the error, hint and required state as the field's description.

`LumenFormState` holds a form's errors and its pending submit, while your app keeps the values,
the validation and the request. `submit` takes your validation result and starts at most one
submit, so a double click or a held Enter sends once. `finish` and `fail` end it with the server's
result and ignore a result the form no longer waits for, after `reset` or a newer submit. `edit`
clears a field's errors when the person changes it. `first_invalid_field` names the field to focus
after a failed submit, and `first_error` is the message to show first. The state module is shared
with `lumen-gpui-ce` word for word. Pass localized text to `LumenTextField::required_label`.

```rust
use gpui_kit::{AppContext as _, Context, Entity, ParentElement as _, Window};
use lumen_gpui::prelude::*;

struct Signup {
    email: Entity<InputState>,
    form: LumenFormState,
}

impl Signup {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let email = cx.new(|cx| InputState::new(window, cx));
        cx.subscribe(&email, |signup, _, event: &InputEvent, cx| match event {
            InputEvent::Change => {
                if signup.form.edit("email") {
                    cx.notify();
                }
            }
            InputEvent::PressEnter { .. } => signup.submit(cx),
            _ => {}
        })
        .detach();
        Self { email, form: LumenFormState::new() }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        let email = self.email.read(cx).value().trim().to_owned();
        let mut validation = LumenFormErrors::new();
        if !email.contains('@') {
            validation = validation.field("email", "Enter an email address.");
        }
        if let LumenFormSubmit::Started(submission) = self.form.submit(validation) {
            cx.spawn(async move |signup, cx| {
                // Your request: no errors on success, or the server's field and form errors.
                let result = LumenFormErrors::new().field("email", "That address is taken.");
                signup
                    .update(cx, |signup, cx| {
                        signup.form.finish(submission, result);
                        cx.notify();
                    })
                    .ok();
            })
            .detach();
        }
        cx.notify();
    }

    fn fields(&self, cx: &mut Context<Self>) -> LumenFormSection {
        LumenFormSection::new("account", "Account")
            .divider(false)
            .child(
                LumenTextField::new("email", "Email", Input::new(&self.email))
                    .required(true)
                    .hint("We send one message a month.")
                    .error(self.form.field_error("email")),
            )
            .child(
                LumenFormActions::new("actions")
                    .status(self.form.first_error().unwrap_or_default().to_owned())
                    .child(
                        Button::new("subscribe")
                            .label("Subscribe")
                            .loading(self.form.is_pending())
                            .on_click(cx.listener(|signup, _, _, cx| signup.submit(cx))),
                    ),
            )
    }
}
```

### Reviewing images

`ImageComparison` fills its parent. Give the parent a width and height, and supply two
noninteractive layers. For a single capture use `img(path).size_full()`. For a tall page pass
a column of tiles at the display width and size the frame to the taller column. Keep the
scroll container outside the comparison so both layers scroll together.

| Mode              | What the user sees                                                                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `Reveal`          | The after layer from the start edge to the divider. Moving the divider clips the layer at full size. |
| `Overlay`         | The after layer at the selected opacity over the original.                                           |
| `SideBySide`      | The original and result in equal columns in reading order.                                           |
| `Before`, `After` | One layer filling the frame.                                                                         |

Store one percentage for reveal and overlay. A click or drag changes the percentage and a
double-click resets it to 50. Tab focuses the slider. Arrow keys move one point, Page Up and
Page Down move ten, and Home and End select the limits. Static modes preserve the host value.
Use `aria_label` to name the capture and `value_label` to localize the spoken value.

`StepNavigation::new(id, current, total)` takes a zero-based index or `None`. Without a
selection, Next chooses the first item and Previous chooses the last. Once selected, navigation
stops at either end. Use `labels` for the button names, `tooltips` for app shortcuts and
`value_label` for the announced position. A `center` element can replace the count with a
`DropdownMenu` that jumps straight to an item.

The [comparison example](https://github.com/santi020k/lumen/blob/v7.1.0/packages/gpui/examples/comparison.rs) combines these controls with a toolbar that
collapses to a menu on narrow windows. Run it with sample content, or append
`-- before.png after.png next.png` to compare successive local images.

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-target cargo run --example comparison --manifest-path packages/gpui/Cargo.toml
```

Capture, image tiling, diff calculation and live browser views stay in the application.

### Selecting frames and changes

Keep one zero-based frame index for `StepNavigation` and `Filmstrip`. Give each strip a stable
ID and each thumbnail a descriptive name. A selection from another control scrolls the frame
into view without moving keyboard focus.

```rust
use std::path::PathBuf;

use gpui_kit::{Styled as _, img};
use lumen_gpui::{Filmstrip, FilmstripItem};

let frames = Filmstrip::new("frames")
    .aria_label("Loading animation")
    .items([
        FilmstripItem::new("Start", img(PathBuf::from("start.png")).size_full()),
        FilmstripItem::new("100 ms", img(PathBuf::from("100.png")).size_full()),
    ])
    .selected(0)
    .on_change(|index, _, _| println!("Show frame {index}"));
```

Place `ChangeMinimap` beside a scrolling view. Divide each marker's top and bottom positions
by the full content height. Use the same scale for the viewport and update it on scroll.

```rust
use lumen_gpui::{ChangeMarker, ChangeMinimap};

let markers = [
    ChangeMarker::new(0.08..0.12, "Header"),
    ChangeMarker::new(0.82..0.90, "Footer"),
];
let rail = ChangeMinimap::new("changes", markers)
    .viewport(0.0..0.25)
    .selected(0)
    .on_select(|index, _, _| println!("Scroll to change {index}"));
```

Both callbacks receive a zero-based index. Store it in the view and pass it back to `selected`
on the next render. A marker can request another jump even when already selected.

### Reviewing code

Build a `CodeDiffState` from the parsed patch once per revision. Keep it in the view to
preserve the scroll position. Give the parent a definite width and height so the list can
limit rendering to rows near the viewport.

```rust
use lumen_gpui::{CodeDiff, CodeDiffRow, CodeDiffState};

let patch = CodeDiffState::new([
    CodeDiffRow::hunk("@@ -1 +1 @@"),
    CodeDiffRow::removed(1).text("limit = ").changed("3"),
    CodeDiffRow::added(1).text("limit = ").changed("5"),
]);
let diff = CodeDiff::new("patch", &patch).aria_label("Changes in config.toml");
```

Line numbers start at one. Keep the original text in the app. Displayed lines expand tabs to
four spaces and show up to 2,000 UTF-8 bytes followed by an ellipsis for longer lines.

### Keyboard shortcuts

GPUI dispatches window shortcuts before a control's key handler. If your window binds Down,
register this binding after it to let the focused minimap or diff handle Down.

```rust
use gpui_kit::{KeyBinding, NoAction};

let controls = "LumenChangeMinimap || LumenCodeDiff";
let binding = KeyBinding::new("down", NoAction {}, Some(controls));
```

| Key context            | Navigation                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `LumenTree`            | Up and Down move between rows. Left and Right close or enter branches.             |
| `LumenSegmented`       | Arrow keys change the selection in the full layout, skipping disabled options.     |
| `LumenImageComparison` | Arrows and Page Up or Page Down adjust the slider. Home and End select its limits. |
| `LumenFilmstrip`       | Left and Right skip disabled frames. Home and End select the first and last.       |
| `LumenChangeMinimap`   | Up, Down, Home and End jump to changes. Enter or Space repeats the jump.           |
| `LumenCodeDiff`        | Up and Down scroll by line, Page Up and Page Down by page. Home and End jump.      |

## Summary charts

The nine static dashboard charts from the Astro `summary-charts` entry point, drawn with the
installed theme's chart and status colors.

```rust
use lumen_gpui::prelude::*;

let channels = [
    SummaryDatum::new("Search", 48.),
    SummaryDatum::new("Direct", 32.),
    SummaryDatum::new("Referral", 20.),
];

let waffle = WaffleChart::new("Visits per 100", channels.clone());
let treemap = Treemap::new("Traffic sources", channels);
let legend = DataLegend::new("Visits", [LegendItem::new("Search", 48.)]).horizontal();
let slope = SlopeChart::new(
    "Weekly visits",
    [SlopeDatum::new("Search", 38., 48.), SlopeDatum::new("Direct", 42., 32.)],
);
let radar = RadarChart::new(
    "Review scores",
    [SummaryDatum::new("Speed", 4.), SummaryDatum::new("Quality", 5.), SummaryDatum::new("Cost", 3.)],
)
.max(5.);
let scale = ColorScale::new(
    "Load",
    [ColorScaleStop::new("Low", ChartTone::Success), ColorScaleStop::new("High", ChartTone::Danger)],
);
let gauge = GaugeChart::new("Storage used", 64.);
let ring = ProgressRing::new("Completed", 18.).max(24.);
let card = MetricComparisonCard::new("Reviews", 18., 14., "Last week").better(MetricBetter::Higher);
```

- `WaffleChart` assigns 100 cells by share with the largest remainder method. Set `total` above the
  sum to leave cells unfilled. `Treemap` sizes tiles by positive value. Both reject negative or
  non-finite amounts.
- `SlopeChart` puts both columns on one domain. Pass `None` for a missing endpoint. A fixed
  `domain` that would clip a value is invalid. `RadarChart` needs three or more axes and clamps
  the plot to the range from zero to `max`, which defaults to 100.
- `DataLegend` takes numbers, text and `LegendValue::Missing`. `ColorScale` spaces two or more
  stops evenly. A stop takes a `ChartTone` or a fixed `Hsla`.
- `GaugeChart` and `ProgressRing` default to 0–100. They clamp the value and show the percentage
  of the range. Pass `format_value` for a short reading in the original units. They expose a
  meter or progress role with the reading as the accessible value.
- `MetricComparisonCard` wraps `Stat` and shows the signed change from the previous value. Set
  `better` to color it. The default is neutral.

Every chart shows its values as visible text and gives assistive technology a labelled summary.
Empty or invalid data shows a status message instead of a misleading chart. Change the English
defaults with `empty_label`, `invalid_label` and `not_available_label`. The data models and
elements are shared source with `lumen-gpui-ce`.

## Example

Run the workbench to see the AI widgets stream a simulated reply.

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-target cargo run --example workbench --manifest-path packages/gpui/Cargo.toml
```

## Versioning

`lumen-gpui` shares Lumen's major version, like `lumen-gpui-theme`. Moving to a `gpui-kit` release
with breaking changes waits for the next Lumen major. Releases publish to crates.io from GitHub
Actions; see the [GPUI release runbook](../../docs/gpui-release.md).

## Development

CI builds on the latest stable Rust release. From
`packages/gpui` (keep `CARGO_TARGET_DIR` outside the repository):

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-target cargo test
CARGO_TARGET_DIR=/tmp/lumen-gpui-target cargo clippy --all-targets -- -D warnings
```

The tests render every widget in `gpui-kit`'s headless test windows, then click, type, and press
keys to check the events and accessibility state they report.

## License

MIT. Fonts and icons come from `lumen-gpui-theme`; see its notices.

## Response controls

`MessageActions::new("reply-actions").feedback(rating).on_action(handler)` emits
`MessageAction::Copy`, `Regenerate` or `Feedback`. Store the returned rating in the host view.
Pressing the same rating twice clears it. Localize the four button labels with `.labels(...)`.

Use `PromptSuggestions::new("starters", [PromptSuggestion::new("Summarize")]).on_select(handler)`
to receive the original index, label and prompt. Blank labels are skipped.
`SourceCitation::new("manual", "Manual", "doc:123").on_open(handler)` passes the title and
source to the app. Resolve destinations in the host before opening them. Without handlers,
the widgets render disabled buttons.
