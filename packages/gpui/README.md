<h1 align="center">Lumen UI · GPUI</h1>

<p align="center">One-line setup · Live preset and palette switching · Core controls · Lucide assets · Theme picker · AI workbench widgets for gpui-kit</p>

[Lumen gpui-kit setup and widgets](https://lumen.santi020k.com/docs/frameworks/gpui#lumen-gpui-title)

**Crate:** `lumen-gpui` · **Builds on:** `gpui-kit` 0.12 and [`lumen-gpui-theme`](../gpui-theme/README.md)

`lumen-gpui` brings [Lumen UI](https://lumen.santi020k.com) to desktop apps built on
[`gpui-kit` / `gpui-component`](https://gpui-kit.com). `lumen-gpui-theme` stays the zero-dependency
token crate; this crate adds the runtime pieces that need `gpui-kit`:

- `init` sets up `gpui-kit`, registers Lumen's bundled fonts, and installs a preset.
- `apply_preset`, `apply_palette`, `set_scheme`, and `toggle_scheme` switch themes live. They
  replace `gpui-component`'s light and dark themes, so its own mode switches and
  system-appearance sync keep Lumen's colors.
- `LumenAssets` serves the Lucide catalog next to `gpui-kit`'s icons, and `LumenIcon` names one.
- `LumenThemePicker` switches the eight presets and light or dark mode.
- `Reasoning`, `ToolActivity`, `ApprovalCard`, `StreamMessage`, `PromptComposer`, and `Stat`
  follow the same contracts as Lumen's web, Dioxus, and native components.
- Lumen 7 adds buttons, fields, menu choices, status indicators and surfaces for desktop apps.

`gpui-kit` pins Zed's `gpui-pre`, so this crate does not run on GPUI Community Edition
(`gpui-ce`). On `gpui-ce`, use [`lumen-gpui-ce`](../gpui-ce/README.md) for the theme picker
and AI workbench widgets.

## Install

```toml
[dependencies]
gpui-kit = "0.12"
lumen-gpui = "6.0"
```

The `fonts` and `icons` features are on by default. Turn them off with
`default-features = false` to leave the fonts and Lucide SVGs out of the binary; the presets then
fall back to the system font.

## Usage

```rust
use gpui_kit::{
    AppContext as _, Bounds, Context, IntoElement, ParentElement as _, Render, Window,
    WindowBounds, WindowOptions, div, px, size,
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
            .expect("the window opens");
        });
}
```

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

## Core controls in Lumen 7

These controls are in the 7.0 development checkout for `gpui-kit`. The published 6.x crate and
`lumen-gpui-ce` do not include them.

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

| Component      | Usage                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| `Button`       | Choose a variant, tone and size. Give icon-only actions an `aria_label`.                                    |
| `DropdownMenu` | Supply a `Button` and `DropdownMenuItem` actions with optional status, checked and disabled states.         |
| `Segmented`    | Use the same `SelectOption` values in the full and compact layouts.                                         |
| `Switch`       | Supply `checked` and handle the next state in `on_change`.                                                  |
| `Input`        | Keep an `InputState` in the view and set `visual_size` with `ControlSize`.                                  |
| `Card`         | Set the density and variant. Use `on_click` and `aria_label` for a whole-card action.                       |
| `Tree`         | Supply stable node IDs, expanded branches and a selected leaf. Handle `on_expanded_change` and `on_select`. |
| `SidebarItem`  | Mark a destination as current and add a description, icon or badge.                                         |
| `Badge`        | Pair a short label with a variant and an optional dot.                                                      |
| `Spinner`      | Give it a label to announce progress or leave it decorative beside visible text.                            |
| `Progress`     | Pass a value, maximum and optional value label.                                                             |
| `StatusDot`    | Set a tone and provide a label if nearby text doesn't name the state.                                       |
| `Empty`        | Provide a title, description and an optional action.                                                        |
| `Alert`        | Present a status or error with a title, description and optional icon.                                      |
| `Eyebrow`      | Add a short label above a heading or group.                                                                 |
| `Kbd`          | Show a key or shortcut.                                                                                     |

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

`gpui-kit` 0.12's dependencies need Rust 1.91 or later; CI builds on the latest stable. From
`packages/gpui` (keep `CARGO_TARGET_DIR` outside the repository):

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-target cargo test
CARGO_TARGET_DIR=/tmp/lumen-gpui-target cargo clippy --all-targets -- -D warnings
```

The tests render every widget in `gpui-kit`'s headless test windows, then click, type, and press
keys to check the events and accessibility state they report.

## License

MIT. Fonts and icons come from `lumen-gpui-theme`; see its notices.
