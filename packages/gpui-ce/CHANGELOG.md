# Changelog

All notable changes to `lumen-gpui-ce` are documented in this file.

`lumen-gpui-ce` shares the Lumen major version and follows semantic versioning within it.

## 6.0.0

- First version of `lumen-gpui-ce`, Lumen UI for GPUI Community Edition (`gpui-ce` 0.3)
  desktop applications. It gives `gpui-ce` apps the widgets `lumen-gpui` offers on `gpui-kit`,
  drawn with `gpui-ce`'s own elements and `gpui_ce_elements`'s text area. It isn't on crates.io
  yet.
- `init` and `init_with` register Lumen's bundled fonts, install the text-editing and focus key
  bindings, and install a preset in the system's or a chosen light or dark scheme.
- `apply_preset`, `apply_palette`, `set_preset`, `set_scheme`, `toggle_scheme`, and
  `follow_system_appearance` switch the `LumenTheme` global live; widgets read it through
  `cx.theme()`.
- `LumenAssets` serves the Lucide catalog, alone or in front of an application's assets, and
  `LumenIcon` draws an icon from it.
- `Button`, `Badge`, and `Spinner` are public primitives; `root` paints a themed window root that
  moves focus on Tab and Shift+Tab.
- `LumenThemePicker` switches the seven presets and light or dark mode for every window.
- AI workbench widgets match Lumen's web, Dioxus, `lumen-gpui`, and native contracts: `Reasoning`
  with `ReasoningDisclosure`, `ToolActivity`, `ApprovalCard`, `StreamMessage`, and the
  `PromptComposer` view. `Stat` shows a labeled metric with a trend.
- Every control publishes its role, name, and state through `gpui-ce`'s accessibility tree, works
  from the keyboard, and shows a focus ring during keyboard navigation. `StreamMessage` announces
  its status politely.
