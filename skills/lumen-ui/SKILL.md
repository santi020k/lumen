---
name: lumen-ui
metadata:
  guidance-version: "7.2.0"
description: Build or restyle product interfaces with Lumen UI on web, Rust (Dioxus, GPUI), React Native, Apple, Android, and HarmonyOS targets, including widgets and wearables. Use for implementation requests that use Lumen packages, components, or tokens, including a web design brief for a Lumen project, derived from an existing site or supplied references. Use lumen-review for audits and lumen-migrate for version upgrades.
---

# Lumen UI

Build interfaces from Lumen's component contracts, semantic tokens, and framework adapters. This
file holds the rules every project needs; read only the reference for the project's kind.

## Pick the Reference

Inspect the app first: framework, package manager, style entry, resolved Lumen versions, theme
overrides, and conventions. Keep its stack; pick Astro only for a new app with no requested framework.
Check that the selected versions are published before adding dependencies. This skill covers
Lumen 7, while the installed app and connected catalog may still use an earlier major.

| Project kind | Read |
| --- | --- |
| Astro | [astro.md](references/astro.md) |
| React | [react.md](references/react.md) |
| Web Components or plain HTML | [elements.md](references/elements.md) |
| Dioxus, any renderer | [dioxus.md](references/dioxus.md) |
| Tauri v2 | [rust-desktop.md](references/rust-desktop.md) |
| GPUI or `gpui-ce` | [gpui.md](references/gpui.md) |
| React Native, Expo, or RNOH | [react-native.md](references/react-native.md) |
| SwiftUI app | [swiftui.md](references/swiftui.md) |
| WidgetKit extension | [widgetkit.md](references/widgetkit.md) |
| Jetpack Compose | [compose.md](references/compose.md) |
| Wear OS | [wearos.md](references/wearos.md) |
| HarmonyOS ArkUI pilot | [arkui.md](references/arkui.md) |

Read these only when the task needs them:
[component-selection](references/component-selection.md) to choose components or work without the
MCP, [design-system](references/design-system.md) for layout, theming and visual polish,
[data-visualization](references/data-visualization.md) for charts, and
[verification](references/verification.md) for interaction and rendered checks.

## Lean Workflow

Each model request sends the whole context again. In one measured React build, 46 of 73 requests
were single lookups made before any code was written.

1. For a new web page, redesign or brief, read the project's existing design guidance first.
   [Study existing pages and supplied references](references/design-brief.md) to identify what
   to keep and where the design can change. Identify the audience, first task and phone reading
   order. When the layout is open, [compare two compositions](references/design-system.md#choose-a-web-composition)
   for the same content before picking colors. For additions, follow the existing app.
   For a brief alone, deliver the brief and stop. For implementation, list components, recipes
   and icons before lookup.
2. Send independent lookups together in one message, not one per turn.
3. For Astro, React or Elements, call `lumen_get_components` once with the target `framework`,
   the component names and `includeSetup: true` when you need setup. Omit setup on subsequent
   calls. Use `lumen_get_setup` alone when you only need the install, page base and theme.
   The batch also returns `recipes` that already compose the requested components and up to three
   `suggestions` for each `missing` name; use them before searching again.
   For Dioxus, fetch setup separately from the component batch. For GPUI, use `lumen_get_setup`
   with `target: "gpui"` and the installed Rust types. For native targets, batch up to 30 names
   per platform with `lumen_get_native_components`. Follow up on `deferred` names in each batch.
   `lumen_list_native_components` lists names by category unless you pass a query or
   `detail: "descriptions"`; add `missingOn` (for example `platform: "react-native"`,
   `missingOn: "harmonyos"`) to compare two native catalogs. A missing `supportedPlatforms` list
   means unspecified, not every OS.
4. Start from recipes: `pnpm exec lumen list recipes --target <framework>` lists headers, footers,
   settings, dashboards, forms, error pages and other screens. When a recipe covers a screen, run
   `pnpm exec lumen add <recipe> [<recipe>...] --target <framework>`, apply the imports and setup it
   prints, and edit the starter. `lumen add` recipes are web-only. React adds `recoverable-form` (steps, local
   drafts, retry after a failed send) and `workspace-panels` (resizable, saved layouts); Astro,
   React and Elements share `question-form`, `sentence-form`, `adaptive-overlay` (a dialog that
   becomes a bottom sheet on phones) and `dashboard-shell` (sidebar, tablet rail, phone sheet).
   For a new app, `pnpm exec lumen create --framework <framework> --template <template> --dry-run` previews
   a starter, including six React applications and a `settings` template for React Native,
   SwiftUI and Compose.
5. Collect icon names into one `lumen_search_icons` call with the `framework`. For GPUI, read
   the crate's icon exports.
6. Write several files per turn when they don't depend on each other.
7. Check Astro, React and Elements with a matching local `lumen_validate` or the project's type check. The
   validator names the Lumen form of names from other libraries, such as `DialogContent`,
   `TableRow` or `onCheckedChange`. Fetch a single contract only for a name it keeps rejecting.

Get the contract of every component before you write code with it, including when the app already
uses it: existing code shows one use, not the API. When `lumen_check_compatibility` matches, treat
those contracts as the installed API. Never read
compiled package JS or CSS, and request MCP `source` detail only for one missing fact. React
contracts include their parts' props and the Lumen types they reference; read a `typesFile` only for
a type the contract still leaves out. Use `lumen_search` (`limit: 5`, the target, a `kind`) only for unknown names. Skip
`lumen_get_rules`; this skill carries the rules. Without the MCP, read the installed Astro, React,
Elements, or React Native package's `AGENTS.md`, not its README; `pnpm exec lumen inspect <name>`
prints a web component's imports, stylesheets, props, events, slots and `data-slot` hooks.

The local MCP server registers only the tools and default framework for the project it detects from
`package.json` and other manifests; pass `--target` to override. On the hosted endpoint,
`https://mcp.lumen.santi020k.com/mcp?target=<framework>` registers only that target's tools. With
`--target all`, `lumen_diff_catalog` returns only the contracts changed since a cached
`lumen://catalog-manifest`.

## Rules

- Never invent a component, prop, variant, event, icon name, or import path. Lumen 6 removed the
  renamed Lucide aliases. Check the adapter's icon contract before using app graphics; never use
  emoji as interface icons.
- On a version mismatch, use a matching MCP version or the installed types and docs; don't upgrade
  silently. Upgrades follow `lumen-migrate`; audits follow `lumen-review`.
- For visible controls, reuse the project's component built on Lumen or use the public Lumen
  component for the target. Check the adapter catalog before reaching for a browser or platform
  control. Keep native semantics, required compound children, and progressive fallbacks. Use a
  platform control when the product requires its behavior or the adapter has no equivalent.
- On web, keep Tailwind optional. Use `Select` for option lists and `Combobox` for searchable
  choices; use `NativeSelect` only when the product requires the native picker.
- Use only public semantic tokens; don't hardcode a second palette.
- On web, let `Form` and `Field` with `label` run a form: they render labels, hints, errors,
  pending state and the `ErrorSummary`. Don't hand-write label, error or submitting markup.
  Native adapters have their own labelled fields and form sections; check their contracts.
- Don't start new work with deprecated components: use `DotField` instead of `Particles`, `Image`
  with `Badge` instead of `AnimatedPortrait`, sticky positioning instead of `Affix`, the `dir`
  attribute instead of `Direction`, `Badge` with `dot` or `StatusDot` instead of `Marker`, and
  `Callout` instead of `Note`.
- Treat dot, liquid, scroll and heading effects as opt-in emphasis for one moment, not decoration
  on every surface. They must keep content readable without JavaScript and under reduced motion;
  offer `MotionToggle` when a page runs continuous motion.
- Give every control an accessible name, native semantics, visible focus, and a keyboard path.
  Cover loading, empty, error, success, disabled, and destructive states.
- Let visible text name a link or button. Don't add an `aria-label` to an element that has
  visible text; if it needs more context, the label must start with that text.
- Keep state, navigation, data, and domain logic in the host app. Don't replace working
  architecture or add unrelated dependencies.

## Keep Pages and Apps Consistent

- On web, write the app's default appearance on `<html>` in the root document (`index.html` or the
  root layout): `data-theme`, `data-lumen-preset`, `data-lumen-palette`, and `data-ui-density`. A
  user preference may change them at runtime, but the defaults stay in source for the next page,
  session, or app to read.
- On web, an app's "Comfortable", "Default", or "Normal" density option means no `data-ui-density`
  attribute (40px controls on desktop). `data-ui-density="comfortable"` is a step larger (44px);
  use it only when the app asks for larger controls.
- Before adding a page or a sibling app, use the local stdio server's `lumen_get_project` or
  `lumen context` when available. Read the root document, the global stylesheet, and the closest existing
  page. Copy its root attributes, including values it sets only at runtime, palette, page base, and
  layout spacing variables.
- Give the same meaning the same component, variant, tone, and size the app already uses. Don't
  add a new badge variant, colored metric values, or another control size on a later page.

## Before Handoff

For Astro, React, and Elements, pass each generated file to the matching local `lumen_validate`
with its framework. Include `projectPath` on stdio when it joins an existing app. Fix errors and
review warnings and `new-variant` findings. Keep private source, paths and credentials out of the
hosted catalog. Use the app's own checks when local validation is unavailable. Follow its validation
policy. Confirm imports match the target, providers or themes occur once, and the main interaction
works with keyboard, focus, touch, and assistive technology. Where the CLI is installed,
`lumen doctor --fix --dry-run` lists setup fixes that can't change behavior, such as a repeated
stylesheet import or runtime mount. When the app runs, look at each changed
page at phone and desktop widths in both themes and fix what the
[rendered checks](references/verification.md#rendered-evidence) list.
