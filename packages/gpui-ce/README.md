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
- `LumenThemePicker` switches the nine presets and light or dark mode.
- `Reasoning`, `ToolActivity`, `ApprovalCard`, `StreamMessage`, `PromptComposer`, and `Stat`
  follow the same contracts as Lumen's web, Dioxus, `lumen-gpui`, and native components.
- `DotField`, `DotSurface`, `DotStatus` and `DotShape` draw backgrounds, loading and text
  with moving dots. See [Dot components](#dot-components).

Every control publishes its role, name, and state to the platform's accessibility API, works from
the keyboard, and shows a focus ring during keyboard navigation.

## Install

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
lumen-gpui-ce = "7.0"
```

The default features are `fonts` and `icons`. Set `default-features = false` for system fonts and
the small set of icons used by the widgets. Add `features = ["icons"]` for the full catalog.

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
