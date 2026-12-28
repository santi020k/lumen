# Changelog

All notable changes to `lumen-gpui-ce` are documented in this file.

`lumen-gpui-ce` shares the Lumen major version and follows semantic versioning within it.

## 7.2.0

- Add a leading status dot with `Badge::new("Online").dot(true)`. An explicit icon takes priority.

## 7.1.0

- The examples and tests now run only from a GitHub checkout. The published crate leaves them out
  along with the platform backend and its older D-Bus dependency.
- Added `DotField`, a background of moving dots, `DotSurface`, which shows loose dots until its
  content is ready, `DotStatus`, a loading mark that settles into a check or a cross, and
  `DotShape`, which draws text or an SVG in dots. They stay still with reduced motion.
- Added `Input`, a single-line text field kept in an `InputState`, in the `Outline`, `Filled`,
  `Underline`, `Quiet`, `Soft` and `Inset` looks of `LumenFieldVariant`. It reports `InputEvent::Change` and
  `InputEvent::PressEnter`, and `Tab` moves focus.
- Added `LumenTextField`, which gives an `Input` a visible label, a hint, a required mark and an
  inline error that is announced and read as the input's description.
- Added `LumenFormState`, `LumenFormErrors` and `LumenFieldError` in the new `form` module. The form
  state takes the app's validation and request results, normalizes field and whole-form errors,
  sends one submit at a time, ignores stale results, clears a field's errors when it is edited, and
  names the first error and the first field to focus.

## 7.0.0

- Added the default `icons` feature. With it disabled, CE keeps the glyphs used in its own widgets.
- Deduplicated asset listings when chaining the application source.

## 6.0.0

- First version of `lumen-gpui-ce`, Lumen UI for GPUI Community Edition (`gpui-ce` 0.3)
  desktop applications. It gives `gpui-ce` apps the widgets `lumen-gpui` offers on `gpui-kit`,
  drawn with `gpui-ce`'s own elements and `gpui_ce_elements`'s text area.
- `init` and `init_with` register Lumen's bundled fonts, install the text-editing and focus key
  bindings, and install a preset in the system's or a chosen light or dark scheme.
- `apply_preset`, `apply_palette`, `set_preset`, `set_scheme`, `toggle_scheme`, and
  `follow_system_appearance` switch the `LumenTheme` global live; widgets read it through
  `cx.theme()`.
- `LumenAssets` serves the Lucide catalog, alone or in front of an application's assets, and
  `LumenIcon` draws an icon from it.
- `Button`, `Badge`, and `Spinner` are public primitives; `root` paints a themed window root that
  moves focus on Tab and Shift+Tab.
- `LumenThemePicker` switches the eight presets and light or dark mode for every window.
- AI workbench widgets match Lumen's web, Dioxus, `lumen-gpui`, and native contracts: `Reasoning`
  with `ReasoningDisclosure`, `ToolActivity`, `ApprovalCard`, `StreamMessage`, and the
  `PromptComposer` view. `Stat` shows a labeled metric with a trend.
- Every control publishes its role, name, and state through `gpui-ce`'s accessibility tree, works
  from the keyboard, and shows a focus ring during keyboard navigation. `StreamMessage` announces
  its status politely.
