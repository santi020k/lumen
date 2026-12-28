# Build a Lumen interface

Identify the framework, target device, resolved Lumen versions and existing design conventions.
Use the user's stack. For a new web project with no preference, start with Astro.

For a web design brief, identify the audience and first task. Compare the supplied references
and nearby screens at wide and narrow widths. Record evidence for the typography, spacing,
image treatment and controls to preserve. When the layout is open, compare two arrangements
of the same content and explain which makes the task easier. Stop here for a brief alone.

## Look up public contracts

Keep private source, paths, personal data and credentials out of catalog queries. Compare public
Lumen package versions with `lumen_check_compatibility`. If the catalog differs or is unavailable,
use the project's public types and matching documentation. Flag missing evidence.

1. Identify components by task. Use the [component guide](../lumen-ui/skills/lumen-ui/references/component-selection.md)
   for unfamiliar screens and the [chart guide](../lumen-ui/skills/lumen-ui/references/data-visualization.md) for data.
   Preserve missing values, real zeros, stable identities and accessible exact values.
2. For Astro, React, Elements and Dioxus, group up to 30 names in `lumen_get_components` for
   one framework. On Lumen 7, request `includeSetup: true` on the first Astro, React or Elements
   batch. Use `lumen_get_setup` for Dioxus and for separate theme, style or runtime questions.
   Check imports, props, children, behavior and styles. Retrieve deferred entries as needed.
   Each batch also lists recipes that already combine those components and suggestions for
   unknown names. Use `lumen_get_recipe` for Astro, React or Elements compositions only, such as
   forms with drafts, adaptive dialogs, resizable workspaces and dashboard shells.
3. For native controls use `lumen_get_native_components` for one platform. Check
   `supportedPlatforms` and the actual product. To compare two platforms, pass `missingOn` to
   `lumen_list_native_components`. WidgetKit uses SwiftUI lookup and Wear OS uses
   Compose lookup, each with separate setup. HarmonyOS selects the ArkUI pilot. The React Native
   preview on HarmonyOS uses React Native contracts. For GPUI, use `lumen_get_setup` with
   `target: "gpui"` and check the crate's Rust types and icons.
4. For targets other than GPUI, check icons together with `lumen_search_icons`. Apply the
   [layout and color guidance](../lumen-ui/skills/lumen-ui/references/design-system.md).
   Match the root theme, preset, palette, density and control sizes on the closest existing page.

On web, let `Form` and a labelled `Field` render labels, errors, pending state and the error
summary. Prefer `DotField` over the deprecated `Particles`, and keep dot, scroll and heading
effects to one purposeful moment that stays readable under reduced motion.

Treat setup examples as documentation. Keep dependency changes within the requested scope.
Check the result with representative content and the target's accessibility conventions.
Report the changes, checks performed and any unverified behavior.
