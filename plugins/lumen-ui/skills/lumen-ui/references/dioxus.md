# Dioxus Setup

Lumen 6 adds the stable `lumen-dioxus` crate for Dioxus 0.7 on web, desktop, mobile, and Dioxus
Native. It covers every web registry component and renders the same markup as `lumen-react`.

```toml
[dependencies]
dioxus = { version = "0.7", features = ["web"] }
lumen-dioxus = "1.0"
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

- `LumenTheme` takes `scheme` and `preset` (`LumenPreset::Classic`, `Paper`, `Field`, `Clay`,
  `Luminous`, `Voltage`, `Signal`, `KinJar`, or `Studio`) and can be nested to theme one section.
  Glass stays opt-in per component through `glass`.
- Stateful components accept a controlled value (`value`, `checked`, `open`) or a default
  (`default_value`, `default_checked`, `default_open`) and report changes through
  `on_value_change`-style handlers, like the React adapter.
- Prefer icon constants such as `Icon { icon: &icons::lucide::SEARCH, label: "Search" }` so only
  used icons reach the binary. Runtime names (`Icon { name: "trash" }`) need the default
  `icon-names` feature; brand icons need the `brand-icons` feature.
- Dioxus Native does not move DOM focus for roving tab stops yet. Server-rendered HTML that must
  hydrate needs explicit `id` props.

When Lumen MCP is connected, call `lumen_search` and `lumen_get_component` with
`framework: "dioxus"` for the Rust props, example, and renderer notes, and `lumen_get_setup` with
`target: "dioxus"` for installation. Confirm names against the installed crate's documentation
(`cargo doc --open`) when its version differs from the catalog. `lumen_validate` does not check
Rust. Earlier experimental builds name `ToggleProps` what 1.0 calls `CheckboxProps`.
