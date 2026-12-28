<h1 align="center">Lumen UI · gpui-ce</h1>

<p align="center">Live themes · Lucide icons · Accessible buttons · Theme picker · AI workbench widgets for GPUI Community Edition</p>

<p align="center">
  <a href="https://crates.io/crates/lumen-gpui-ce"><img src="https://img.shields.io/crates/v/lumen-gpui-ce?style=flat-square" alt="crates.io version"></a>
  <a href="https://docs.rs/lumen-gpui-ce"><img src="https://img.shields.io/docsrs/lumen-gpui-ce?style=flat-square" alt="docs.rs"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

[Lumen GPUI Community Edition setup](https://lumen.santi020k.com/docs/frameworks/gpui#lumen-gpui-ce-title)

**Crate:** `lumen-gpui-ce` · **Builds on:** `gpui-ce` 0.3, `gpui_ce_elements` 0.3, and
[`lumen-gpui-theme`](https://crates.io/crates/lumen-gpui-theme)

`lumen-gpui-ce` brings [Lumen UI](https://lumen.santi020k.com) to desktop apps built on
[GPUI Community Edition](https://gpui-ce.github.io) (`gpui-ce`). It gives `gpui-ce` apps the same
widgets as [`lumen-gpui`](https://crates.io/crates/lumen-gpui), which can't run there: `gpui-kit` and
`gpui-component` use Zed's `gpui` 0.3. This crate draws them with `gpui-ce`'s own elements, its
accessibility tree, and `gpui_ce_elements`'s text area instead.

- `init` registers Lumen's bundled fonts, installs the key bindings, and installs a preset.
- `apply_preset`, `apply_palette`, `set_scheme`, and `toggle_scheme` switch themes live. Widgets
  read the `LumenTheme` global through `cx.theme()`.
- `LumenAssets` serves the Lucide catalog, and `LumenIcon` draws an icon from it.
- `Button`, `Badge`, and `Spinner` are the primitives the widgets share, ready for your own views.
  Use `Badge::new("Online").dot(true)` for a leading status dot. An explicit icon takes priority.
- `LumenThemePicker` switches the ten presets and light or dark mode.
- `Reasoning`, `ToolActivity`, `ApprovalCard`, `StreamMessage`, `PromptComposer`, and `Stat`
  follow the same contracts as Lumen's web, Dioxus, `lumen-gpui`, and native components.
- `DotField`, `DotSurface`, `DotStatus` and `DotShape` draw backgrounds, loading and text
  with moving dots. See [Dot components](#dot-components).

Every control publishes its role, name, and state to the platform's accessibility API, works from
the keyboard, and shows a focus ring during keyboard navigation.

## Install

On Linux and FreeBSD, check your application's desktop backend for
[RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html). If it still uses
zbus 4 or 5, apply the [D-Bus backport](https://github.com/santi020k/lumen/tree/v7.1.0/vendor/zbus)
in your workspace root. Cargo does not inherit patches from libraries.

In a `gpui-ce` 0.3 project with Rust 1.95 or newer,
install the published crate from crates.io.

```sh
cargo add lumen-gpui-ce
```

The `Cargo.toml` example below uses Lumen 7. For an app that stays on v6, use the
[v6 examples](https://github.com/santi020k/lumen/tree/v6.1.0/packages/gpui-ce#install).
The examples call `gpui-ce` and `gpui_ce_platform` by their aliases below.

```toml
[dependencies]
gpui = { package = "gpui-ce", version = "0.3" }
gpui_platform = { package = "gpui_ce_platform", version = "0.3" }
lumen-gpui-ce = "7.2"
```

The default features are `fonts` and `icons`. Set `default-features = false` for system fonts and
the small set of icons used by the widgets. Add `features = ["icons"]` for the full catalog.

Run the examples and tests from the
[GitHub checkout](https://github.com/santi020k/lumen/tree/v7.1.0/packages/gpui-ce).
The published crate includes only the library and its documentation.

## Usage

```rust
use gpui::{
    AppContext as _, AsyncApp, Bounds, Context, IntoElement, ParentElement as _, Render, Window,
    WindowBounds, WindowOptions, px, size,
};
use lumen_gpui_ce::prelude::*;

struct Home;

impl Render for Home {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        lumen_gpui_ce::root(cx)
            .child(LumenThemePicker::new("theme"))
            .child(Stat::new("Pass rate", "98.4%").trend("+2.1%", StatTrendTone::Success))
    }
}

fn main() {
    gpui_platform::application()
        .with_assets(LumenAssets)
        .run(|cx| {
            lumen_gpui_ce::init_with(LumenGpuiOptions::new(LumenPreset::Studio), cx);
            // gpui-ce 0.3.0 on macOS deadlocks when `run` opens a window directly, so open it
            // from a task.
            cx.spawn(async |cx: &mut AsyncApp| {
                cx.update(|cx| {
                    let bounds = Bounds::centered(None, size(px(960.), px(640.)), cx);
                    cx.open_window(
                        WindowOptions {
                            window_bounds: Some(WindowBounds::Windowed(bounds)),
                            ..WindowOptions::default()
                        },
                        |_, cx| cx.new(|_| Home),
                    )
                    .expect("the window opens");
                });
            })
            .detach();
        });
}
```

`LumenGpuiOptions::new(preset)` follows the system's light or dark appearance; add
`.scheme(LumenScheme::Dark)` to choose one.

`lumen_gpui_ce::root(cx)` paints the theme's canvas, ink, font, and text size, and moves focus on
Tab and Shift+Tab. Use it as the root of each window, or handle the `FocusNext` and
`FocusPrevious` actions on your own root.

An application with its own assets chains them with `LumenAssets::with_fallback(app_assets)`.

## Themes at runtime

```rust
use lumen_gpui_ce::prelude::*;
use lumen_gpui_theme::palette::starters;

fn brand(cx: &mut gpui::App) {
    let palette = create_palette(LumenPaletteSeeds::from_hex("#2563EB").unwrap_or(starters::studio()));
    apply_palette("Acme", &palette, LumenPreset::Studio, LumenScheme::Light, cx);
    toggle_scheme(cx);
}
```

`current_theme(cx)` returns the preset, scheme, and custom palette name, for example to save the
choice. Read colors, radii, typography, and control sizes from `cx.theme()`, which follows custom
palettes too. `follow_system_appearance(Some(window), cx)` matches the window's appearance; call it
from `window.observe_window_appearance` to keep following it.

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

`PromptComposer` sends on `Enter`, inserts a newline on `Shift+Enter`, and moves focus on `Tab`.
It never sends a blank prompt or one over its limit (4000 UTF-16 code units by default, like the
browser's `maxlength`). `StreamMessage` announces its status politely to screen readers.

`ReasoningDisclosure` opens while the stream runs and closes once when it ends, unless the person
opened or closed it themselves. `resolve_reasoning_open` gives the same answer as
`resolveLumenReasoningOpen` in `@santi020k/lumen-core`. The state module is shared with
`lumen-gpui` word for word, and CI checks that the copies match.

Status text defaults to English. Pass localized text with `status_label`, `approve_label`,
`reject_label`, `send_label`, `stop_label`, `PromptComposer::label`, and
`LumenThemePicker::scheme_labels`.

## Dot components

Four components draw with moving dots, like their namesakes on the web and in Dioxus.

| Component    | Usage                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `DotField`   | A slow wave of dots behind a welcome screen or an empty area. The dots fade out around content. |
| `DotSurface` | Loose dots in place of pending content. They settle into it, or turn red and shake on an error. |
| `DotStatus`  | A mark that loads, then settles into a check or a cross. The small one fits a button.           |
| `DotShape`   | A line of text or an SVG in dots. A new value sends the same dots to the new shape.             |

```rust
use gpui::{ParentElement as _, Styled as _, px};
use lumen_gpui_ce::{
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
still frame and each status at once. `gpui-ce` doesn't read the system's reduced motion setting, so
pass your own preference to `cx.set_reduce_motion(true)`.

## Text fields and forms

`Input` is a single-line text field on `gpui_ce_elements`'s editable text. Keep its text in an
`InputState` entity and subscribe to `InputEvent::Change` and `InputEvent::PressEnter`. `Tab` and
`Shift+Tab` move focus, and the usual editing keys work once `init` has installed the key bindings.
`field_variant` picks one of six looks: `Outline`, the default box, `Filled`, tinted with a line
along the bottom, `Underline`, only a line, `Quiet`, with no frame until the field is hovered or
focused, `Soft`, a brand tint with rounder corners that deepens under the pointer, and `Inset`, a
box with a stronger border and a shade along its top edge. Every look keeps focus and errors
visible, and the text stays in place as they change.

`LumenTextField` puts a visible label above an `Input`, with an optional `hint`, a `required`
asterisk and an inline `error`. The label names the input and pressing it focuses the text. The error
replaces the hint, turns the frame to the danger color and is announced when it appears. Screen
readers get the error, hint and required state as the input's description.

`LumenFormState` holds a form's errors and its pending submit, while your app keeps the values,
the validation and the request. `submit` takes your validation result and starts at most one
submit, so a double click or a held Enter sends once. `finish` and `fail` end it with the server's
result and ignore a result the form no longer waits for, after `reset` or a newer submit. `edit`
clears a field's errors when the person changes it. `first_invalid_field` names the field to focus
after a failed submit, and `first_error` is the message to show first. The state module is shared
with `lumen-gpui` word for word.

```rust
use gpui::{AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Window};
use lumen_gpui_ce::prelude::*;

struct Signup {
    email: Entity<InputState>,
    form: LumenFormState,
}

impl Signup {
    fn new(cx: &mut Context<Self>) -> Self {
        let email = cx.new(|cx| InputState::new(cx).placeholder("you@example.com"));
        cx.subscribe(&email, |signup, _, event: &InputEvent, cx| match event {
            InputEvent::Change => {
                if signup.form.edit("email") {
                    cx.notify();
                }
            }
            InputEvent::PressEnter => signup.submit(cx),
        })
        .detach();
        Self { email, form: LumenFormState::new() }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        let email = self.email.read(cx).value(cx).trim().to_owned();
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
}

impl Render for Signup {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        lumen_gpui_ce::root(cx)
            .child(
                LumenTextField::new("email", "Email", Input::new(&self.email))
                    .required(true)
                    .hint("We send one message a month.")
                    .error(self.form.field_error("email")),
            )
            .child(
                Button::new("subscribe")
                    .primary()
                    .label("Subscribe")
                    .loading(self.form.is_pending())
                    .on_click(cx.listener(|signup, _, _, cx| signup.submit(cx))),
            )
    }
}
```

Labels and messages default to English. Pass localized text to `LumenTextField::required_label`
and to the errors your validation returns.

## Summary charts

The nine static dashboard charts from the Astro `summary-charts` entry point, drawn with the
`LumenTheme` chart and status colors.

```rust
use lumen_gpui_ce::prelude::*;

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
elements are shared source with `lumen-gpui`.

## Example

Run the workbench, which uses every widget and streams a simulated reply. Pass a preset slug and
`light` or `dark` to start in another theme:

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-ce-target cargo run --example workbench --manifest-path packages/gpui-ce/Cargo.toml -- paper light
```

## Versioning

`lumen-gpui-ce` shares Lumen's major version, like `lumen-gpui-theme` and `lumen-gpui`. Moving to a
`gpui-ce` release with breaking changes waits for the next Lumen major.

## Development

`gpui-ce` 0.3 needs Rust 1.95 or later; CI builds on the latest stable. From `packages/gpui-ce`
(keep `CARGO_TARGET_DIR` outside the repository):

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-ce-target cargo test --all-features
CARGO_TARGET_DIR=/tmp/lumen-gpui-ce-target cargo clippy --all-targets --all-features -- -D warnings
```

The tests render every widget in `gpui-ce`'s headless test windows, then press keys and perform
accessibility actions to check the events and accessibility tree they report.

## License

MIT. Fonts and icons come from `lumen-gpui-theme`; see its notices. `gpui-ce` and
`gpui_ce_elements` are Apache-2.0.

## Response controls

`MessageActions::new("reply-actions").feedback(rating).on_action(handler)` emits
`MessageAction::Copy`, `Regenerate` or `Feedback`. Store the returned rating in the host view.
Pressing the same rating twice clears it. Localize the four button labels with `.labels(...)`.

Use `PromptSuggestions::new("starters", [PromptSuggestion::new("Summarize")]).on_select(handler)`
to receive the original index, label and prompt. Blank labels are skipped.
`SourceCitation::new("manual", "Manual", "doc:123").on_open(handler)` passes the title and
source to the app. Resolve destinations in the host before opening them. Without handlers,
the widgets render disabled buttons.
