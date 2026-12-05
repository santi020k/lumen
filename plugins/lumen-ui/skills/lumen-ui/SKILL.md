---
name: lumen-ui
metadata:
  guidance-version: "6.0.0"
description: Build or restyle product interfaces with Lumen UI across web, Dioxus, React Native, Apple, Android, and HarmonyOS targets, including widgets and wearables. Use for implementation requests using Lumen packages, components, or tokens. Use lumen-review for requested audits and lumen-migrate for version upgrades.
---

# Lumen UI

Build interfaces from Lumen's real component contracts, semantic tokens, and framework adapters.
Treat Astro as the reference surface, while following the user's existing stack.

## Workflow

1. Inspect the app before editing. Identify the framework, package manager, global style entry,
   resolved installed Lumen versions, theme overrides, and local component conventions.
2. Choose the matching target:
   - Astro: `@santi020k/lumen-astro`
   - React: `@santi020k/lumen-react`
   - Web Components or framework-neutral HTML: `@santi020k/lumen-elements`
   - Dioxus (Rust) on web, desktop, mobile, or Dioxus Native: the `lumen-dioxus` crate
   - GPUI (Rust native desktop): the zero-dependency `lumen-gpui-theme` crate (tokens, 100+ `gpui-component` ThemeSet colors + syntax highlighting, runtime custom palettes, optional `fonts` and `icons`)
   - Tauri v2 (Rust desktop): `@santi020k/lumen-react` (with `lumen add tauri-ai-workbench --target react`), `@santi020k/lumen-elements`, or `lumen-dioxus` (`web` feature)
   - React Native or Expo: `@santi020k/lumen-react-native`; HarmonyOS through RNOH is a preview
   - SwiftUI on iOS, macOS, tvOS, visionOS, or watchOS: `LumenUI`
   - WidgetKit on iOS, macOS, or watchOS: the separate `LumenWidgetUI` product
   - Jetpack Compose or Android: `lumen-compose`; Wear OS: `lumen-compose-wear`
   - Native HarmonyOS ArkUI: `@santi020k/lumen-arkui`, an unpublished pilot
3. Retrieve current contracts before guessing:
   - Start discovery with `limit: 5` and the requested `framework` or native `platform`. Add
     `kind: "component"` or `kind: "native-component"` when choosing primitives; use
     `kind: "recipe"` for an Astro, React, or Elements composition. Recipe starters are web-only;
     compose other targets from their public component contracts. Widen the search only when those
     results do not cover the requirement. Read `detail: "usage"` for the selected contracts; request source only
     to resolve a specific missing detail. Reuse retrieved contracts within the same matching
     catalog version instead of listing the full catalog for every component.
   - When Lumen MCP is connected, compare resolved installed versions with
     `lumen_check_compatibility` for the chosen adapter. This skill already carries the agent rules;
     call `lumen_get_rules` only when you need the full documentation index.
     For Astro, React, Elements, and Dioxus, search with the target framework, then read the selected
     component's usage contract and tokens. For a project without Lumen yet, call `lumen_get_setup`
     for the target and its supported package-manager and theme options instead of guessing install
     commands, style imports, or runtime setup.
     Retain the catalog manifest when the client supports caching so a later catalog diff identifies
     only the contracts that changed.
   - Keep context lean: every result stays in context for the rest of the task. Plan the screens
     first, call `lumen_get_setup` once with every component you expect to use, and read the
     remaining usage contracts in one `lumen_get_components` call with the target framework. It
     lists shared hooks and attribute rows once; request any `deferred` names when you build the
     screen that uses them. When it lists a recipe that covers a screen, install it with
     `pnpm exec lumen add <recipe> [<recipe>...] --target <framework>`, apply the imports and setup
     steps it prints, and edit the starter. When compatibility matches, treat those contracts as the
     installed API. For one missing React detail, read the contract's `typesFile`, such as
     `node_modules/@santi020k/lumen-react/dist/types/dialog.d.ts`, instead of the package README,
     `dist/components.d.ts`, or compiled source. Pass `framework` to `lumen_search_icons`, collect
     icon needs into few searches, and call `lumen_get_tokens` without a theme unless you are
     applying one.
   - For native targets, prefer `lumen_list_native_components` and `lumen_get_native_component`.
     WidgetKit uses `platform: "swiftui"`, Wear OS uses `platform: "compose"`, and the ArkUI pilot
     uses `platform: "harmonyos"`. React Native on HarmonyOS still uses `platform: "react-native"`.
     Check `supportedPlatforms` and the selected product/artifact before using a native component;
     a shared adapter does not make every control available on every OS or in widgets.
     A missing or empty platform list means availability is unspecified, not universal; inspect the
     installed source or product documentation for the requested OS.
     Verify installed adapter source/types when the local package version may differ.
   - Otherwise inspect installed package types/source or use the Lumen CLI and online docs.
   - On a version mismatch, use a matching published MCP version or installed public types and package documentation. Do not apply a newer catalog as the installed API or silently upgrade the app.
   - For a requested upgrade, use the `lumen-migrate` workflow; for a requested audit, use `lumen-review`. Ordinary UI changes retain their requested scope.
   - Never invent a component, prop, variant, event, icon name, or import path from memory. Look up
     icon names with `lumen_search_icons`; Lumen 6 removed the renamed Lucide aliases.
4. Plan the interface as product structure and states, then map each part to the smallest suitable
   Lumen primitive. Read [references/component-selection.md](references/component-selection.md)
   when choosing components or composing a full screen.
   For charts or analytics, read [references/data-visualization.md](references/data-visualization.md)
   to choose the encoding and verify its data and accessibility contract.
5. Read only the matching setup and runtime reference:
   [Astro](references/astro.md), [React](references/react.md),
   [Elements](references/elements.md), [Dioxus](references/dioxus.md),
   [GPUI](references/gpui.md), [Tauri v2](references/rust-desktop.md),
   [React Native / Expo](references/react-native.md),
   [SwiftUI](references/swiftui.md), [WidgetKit](references/widgetkit.md),
   [Compose](references/compose.md), [Wear OS](references/wearos.md), or
   [ArkUI pilot](references/arkui.md).
   Keep Tailwind optional on web, use public named imports, and retain state in the host application.
6. Implement with Lumen components and platform-native semantics. Follow the installed version's
   style contract: from v5, Astro imports component CSS automatically; React/Elements load the foundation
   once and selected component CSS. Full styles.css remains supported. Preserve the app's state, navigation, data, and domain logic.
7. Customize through Lumen tokens and public props. Read
   [references/design-system.md](references/design-system.md) when theming, polishing, or reviewing
   visual quality.
8. When Lumen MCP is connected, pass each generated Astro, React, or Elements file to
   `lumen_validate` with its framework and fix reported errors before handing off. Treat warnings
   as review prompts; the check is static and does not replace rendered verification. It does not
   validate Rust, React Native, Swift, Kotlin, or ArkTS; use the target's compiler and renderer checks.
9. Follow the consumer's validation policy for relevant compilation, tests, zero-warning lint,
   and build. Read [references/verification.md](references/verification.md) for interaction
   and rendered checks; apply only the checks relevant to the changed behavior.

## Non-negotiable Rules

- Prefer existing Lumen primitives over hand-built replacements.
- For web product choices, default to `Select` for custom option lists and `Combobox` for
  searchable choices. Use `NativeSelect` only when the product explicitly requires the native
  platform picker. Keep Select's native fallback and verify the enhanced list, keyboard paths,
  focus, and mobile layout with the matching framework runtime enabled.
- Prefer Astro only for a new project with no requested framework; do not migrate an existing app
  merely because Astro is the reference implementation.
- Match CSS setup to the installed major version. From v5, prefer component CSS on Astro, React,
  and Elements; keep full styles.css for existing setup or deliberate catalog-wide use. Dioxus uses
  `LumenStyles`, including its Native renderer. React Native, SwiftUI, Compose, and ArkUI do not use CSS.
- Install the optional @santi020k/lumen CLI separately as a development dependency from v5 only
  when its web tooling is needed.
- Use verified public granular exports where available. Catalog fallbacks may traverse more code;
  measure built and requested assets before claiming that a route loads only its components.
- Mount `UIPrimitives` once in an Astro root layout when interactive primitives are present.
- Use React behavior hooks for behavior-heavy React primitives; do not mount the Astro runtime.
- Register Lumen custom elements once before using `lumen-*` elements.
- Use `CodeTabs` for related commands, languages, or configuration examples instead of building a
  parallel tab controller.
- Use accessible names, native semantics, visible focus, keyboard paths, and meaningful empty,
  loading, error, success, disabled, and destructive states.
- Use canonical Lucide names: web `Icon name="search"` (React build-time icons: `Icon icon={Search}`
  from `@santi020k/lumen-react/icons`), Dioxus `icons::lucide::SEARCH`, and the
  React Native, SwiftUI, Compose, and ArkUI `LumenIcon` name catalogs (`LumenIconName` in SwiftUI,
  Compose, and ArkUI). WidgetKit uses its documented SF Symbol treatments.
  Check the selected product's public icon contract before using app-provided graphics,
  SF Symbols, or `ImageVector`. Do not substitute emoji for interface icons.
- Use only the public semantic color vocabulary. Do not hardcode a second palette into component
  markup.
- Keep glass surfaces selective and legible. Decorative styling must not obscure behavior.
- Do not replace working app architecture or add dependencies unrelated to the requested interface.

## Discovery Without MCP

If Lumen is installed, inspect its exported types and package README. For the catalog, otherwise use:

```bash
pnpm exec lumen list
pnpm exec lumen show Button
```

Use the project's package-manager equivalent of `lumen show <name>` before relying on an unfamiliar
web component. Component names also accept kebab-case aliases such as `data-table`. For a native
component, use the MCP native list/get tools or inspect the matching adapter and documentation. If the CLI is
not installed, use the public documentation or GitHub source below.

Current public documentation:

- `https://lumen.santi020k.com/docs`
- `https://lumen.santi020k.com/docs/components`
- `https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md`

## Completion Check

Before handing off, confirm that the chosen components and props exist, imports match the target,
required providers or themes occur once, semantic tokens replace ad hoc colors, and the primary
interaction works with the target's keyboard, focus, touch, pointer, and assistive-technology paths.
