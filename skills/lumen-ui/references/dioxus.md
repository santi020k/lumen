# Dioxus Setup

Use the stable `lumen-dioxus` crate for Dioxus 0.7 on web, desktop, mobile, and Dioxus
Native. It covers every web registry component and renders the same markup as `lumen-react`.

```toml
[dependencies]
dioxus = { version = "0.7", features = ["web"] }
lumen-dioxus = "7.2"
```

Pick the renderer in the application's own `dioxus` dependency: `web`, `desktop`, `mobile`, or
`native`. Render `LumenStyles` once near the root, wrap the app in `LumenTheme`, and import the
prelude:

```rust
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

#[component]
fn SaveAction() -> Element {
    rsx! {
        LumenStyles {}
        LumenTheme {
            Button { onclick: move |_| {}, "Save" }
        }
    }
}
```

- Lumen 7 uses system fonts by default. Enable the crate's `fonts` feature for `LumenStyles` to
  include the bundled faces. If you embed `LUMEN_CSS` directly, also include `LUMEN_FONTS_CSS`.
- `LumenTheme` takes `scheme` and `preset` (`LumenPreset::Default`, `Classic`, `Paper`, `Luminous`,
  `Voltage`, `Signal`, `Studio`, `Mono`, `Aura`, or `Dots`) and can be nested to theme one section.
  Mono uses JetBrains Mono with `fonts`. Glass stays opt-in per component through `glass`.
  For Native SVG colors, pass the same `ThemeBuilderTokens` to the theme's
  `native_svg_palette` and `theme_builder_style`.
- Stateful components accept a controlled value (`value`, `checked`, `open`) or a default
  (`default_value`, `default_checked`, `default_open`) and report changes through
  `on_value_change`-style handlers, like the React adapter.
- Prefer icon constants such as `Icon { icon: &icons::lucide::SEARCH, label: "Search" }`. The
  default `icon-names` feature still links the whole Lucide catalog, so only used icons reach the
  binary after `lumen-dioxus = { version = "7.2", default-features = false }`. Runtime names
  (`Icon { name: "trash" }`) need `icon-names` and stop resolving without it; brand icons need the
  `brand-icons` feature.
- Lumen 7 enables `locale-data` by default for localized numbers, currency, units and percentages.
  If you disable default features, add `features = ["locale-data"]` to retain localized output
  in `FormattedNumber`, `ImageComparison` and `MediaViewport`. Without it, they use English.
- Dioxus Native does not move DOM focus for roving tab stops yet. Server-rendered HTML that must
  hydrate needs explicit `id` props.

When Lumen MCP is connected, batch known names in `lumen_get_components` with
`framework: "dioxus"` for the Rust props, example, and renderer notes, and `lumen_get_setup` with
`target: "dioxus"` for installation. Confirm names against the installed crate's documentation
(`cargo doc --open`) when its version differs from the catalog. `lumen_validate` does not check
Rust. Earlier experimental builds name `ToggleProps` what 6.0 calls `CheckboxProps`.

Preserve the application's crate and renderer pins for ordinary UI work; verify crates.io
availability before adopting a requested release. Use Cargo compilation/tests with the app's
selected features and inspect that renderer. An SSR markup check does not prove Native behavior.
Dioxus Native/Blitz has documented event, focus, SVG, clipboard, native-picker, and rendering
limits; read the component's renderer notes before promising parity. For example, use `Select`
instead of `NativeSelect` on Native, and keep clipboard or suggestion behavior in the documented
application callback when the web API is unavailable.
