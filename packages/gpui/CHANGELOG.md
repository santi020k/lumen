# Changelog

All notable changes to `lumen-gpui` are documented in this file.

`lumen-gpui` shares the Lumen major version and follows semantic versioning within it.

## 7.2.0

- Divide a progress bar into equal cells with `.segments(8)`. Badge dots follow the reading direction.

## 7.1.0

- Moved the GPUI Kit application backend to examples and tests. The library uses the same
  GPUI types and components without bringing in the backend's older D-Bus dependency.
- The examples and tests now run only from a GitHub checkout. The published crate leaves them out.
- Added `DotField`, a background of moving dots, `DotSurface`, which shows loose dots until its
  content is ready, `DotStatus`, a loading mark that settles into a check or a cross, and
  `DotShape`, which draws text or an SVG in dots. They stay still with reduced motion.
- Added `field_variant` to `Input` with the `Filled`, `Underline`, `Quiet`, `Soft` and `Inset` looks
  of `LumenFieldVariant`, and `invalid` to mark a value as invalid. The default look is unchanged.
- Added `LumenFieldSet` for related inputs in one frame, `LumenFormSection` for a title beside its
  fields and `LumenFormActions` for the closing row of a form.
- Added `LumenTextField`, which gives an `Input` a visible label, a hint, a required mark and an
  inline error that is announced, read as the field's description, and shown in every look.
- Added `LumenFormState`, `LumenFormErrors` and `LumenFieldError` in the new `form` module. The form
  state takes the app's validation and request results, normalizes field and whole-form errors,
  sends one submit at a time, ignores stale results, clears a field's errors when it is edited, and
  names the first error and the first field to focus.

## 7.0.0

- Upgraded to `gpui-kit` 1.0 and Zed's `gpui` 0.3. Open windows with
  `gpui_kit::open_window(...).detach_and_log_err(cx)` or await the returned task.
  Custom text selections now preserve the full alpha of `brand_soft`.
- Added `Filmstrip` for picking frames by thumbnail, `ChangeMinimap` for jumping to marked regions
  and `CodeDiff` for displaying large patches with line numbers and inline highlights.
- Added `ImageComparison` for revealing, blending and viewing two images side by side, and
  `StepNavigation` for moving through an ordered collection with the mouse or keyboard.
- Added `apply_brand` and `LumenBrandColors` to customize primary actions and selections across
  light and dark appearances. On macOS, Lumen looks for an installed monospace font if the
  requested code font is missing.
- Added the controlled `Tree` and `TreeNode` components and `LumenAssets::with_fallback`.
- Added `Button`, `Badge`, `Switch`, `Input`, `Spinner`, `Card`, `Empty`, `Alert`, `Progress`,
  `SidebarItem`, `StatusDot`, `Eyebrow` and `Kbd` for `gpui-kit`.
- Added `DropdownMenu` and `Segmented`. Use `compact(true)` to show the same choices in a menu
  when the toolbar is narrow.

## 6.0.0

- First release of `lumen-gpui`, Lumen UI for `gpui-kit` 0.12 (`gpui-component` on Zed's
  `gpui-pre`) desktop applications, published to crates.io alongside `lumen-gpui-theme`.
- `init` and `init_with` set up `gpui-kit`, register Lumen's bundled fonts, and install a preset
  in the system's or a chosen light or dark scheme.
- `apply_preset`, `apply_palette`, `set_preset`, `set_scheme`, `toggle_scheme`, and
  `follow_system_appearance` switch themes live. Lumen's configs replace `gpui-component`'s light
  and dark themes, so its own mode switches and system-appearance sync keep Lumen's colors.
- `LumenAssets` serves the Lucide catalog next to `gpui-kit`'s icons, and `LumenIcon` names a
  Lucide icon for `gpui-component`'s `Icon` and `Button`.
- `LumenThemePicker` switches the eight presets and light or dark mode for every window.
- AI workbench widgets match Lumen's web, Dioxus, and native contracts: `Reasoning` with
  `ReasoningDisclosure`, `ToolActivity`, `ApprovalCard`, `StreamMessage`, and the
  `PromptComposer` view. `Stat` shows a labeled metric with a trend.
