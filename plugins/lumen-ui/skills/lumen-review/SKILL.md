---
name: lumen-review
description: Review an existing Lumen interface or proposed UI change for component contracts, setup, semantic tokens, accessibility, and responsive behavior. Use for requested Lumen UI audits and reviews.
---

# Review a Lumen interface

Review the requested surface and return actionable findings with file locations, observable
consequences, and suggested fixes. Preserve the user's explicit review scope. A review request
does not authorize edits or dependency upgrades.

Identify the framework and resolved installed Lumen versions. Compare them with
`lumen_check_compatibility` when MCP is connected. Read installed public types and documentation
when versions differ; a healthy server is not proof that its catalog matches the application.
Without MCP, use installed types: the Astro, React, Elements, and React Native packages ship an
`AGENTS.md` that says where each component's API lives. `lumen show <component>` covers the web catalog.

Inspect public component imports and props, theme/style ownership, and the framework's setup:
Astro runtime once, React hooks/controllers, Elements registration, Dioxus `LumenStyles` and
`LumenTheme` once, or native providers/themes.
Read only the matching setup reference from
[framework contracts](../lumen-ui/references/frameworks.md) when checking adapter-specific details.
For Astro, React, and Elements from v5, check component CSS coverage, await Astro enhancement where
applicable, and account for lazy first interactions and navigation cleanup. Full stylesheet usage
is supported, not automatically a defect.
Keep source-only setup findings separate from measured route requests.
Flag visible stock browser or platform controls when the adapter or a project component built on
Lumen covers the interaction. Check required children, fallback behavior, and platform support first.
Don't flag a control whose native behavior the product requires, such as `NativeSelect` for a
required native picker.
For forms, check that `Form` and labelled `Field` own labels, errors, pending state and the
`ErrorSummary` instead of hand-written markup. For dot, liquid and scroll effects, check that
content stays readable without JavaScript, under reduced motion and in forced colors, and that
controls inside a pending `DotSurface` are not reachable before it settles.
Look for duplicate primitive implementations, incorrect compound children, raw palettes,
application CSS that breaks public slots, and unsupported adapter APIs. When the local MCP catalog
matches the installed versions, use `lumen_validate` only for Astro, React, and Elements
files as a first pass, then confirm each reported issue in context before listing it as a finding.
Its composition warnings (nested cards, competing primary actions, glass on dense forms, literal
font sizes and spacing, skipped heading levels, excess motion) are design findings, not defects.
It does not validate Dioxus Rust or native source. Inspect their compiler results and actual target
rendering when available; never treat a web validation result as native evidence.

Review actual interactions and states: keyboard/focus and dismissal, accessible names, validation,
loading/error/empty feedback, touch targets, reduced motion, and phone/desktop layout. Use existing
project checks and rendered evidence when permitted; distinguish source findings from verified
behavior. Native reviews use platform semantics and `supportedPlatforms`: WidgetKit is a separate
Swift product, Wear OS is a separate Compose artifact, and ArkUI is a pilot on ohpm. Do not
apply iPhone or Android phone contracts to every Apple or wearable target. Use
[the interaction checklist](../lumen-ui/references/verification.md) for the reviewed behavior;
report unavailable checks without treating source inspection as rendered verification.

When reviewing a web layout, read the project's [design brief](../lumen-ui/references/design-brief.md)
if present, including `docs/design-brief.md`, and compare the result with supplied references and
nearby pages. Distinguish agreed constraints from proposals. Follow the first task at wide and
narrow widths with realistic content. Try a longer title, a missing image or an extra record
where placeholders make the layout look unusually tidy.

- Check whether repeated cards, badges and uniform three-column grids help people compare
  choices or make priority harder to see. Trace captions and actions when columns stack.
- Check whether a template hero or oversized header pushes the main task behind supporting
  content. Look for repeated effects or animations that distract from a change or delay input.

Respect intentional repetition. Report only a demonstrated consequence, with the affected
viewport or state and the smallest fix that serves the task. A missing brief or a different
aesthetic alone is no defect.

When the surface is a new page or a sibling app, compare it with the existing pages: root
appearance attributes (`data-theme`, `data-lumen-preset`, `data-lumen-palette`, `data-ui-density`),
control heights, variants and tones used for the same meaning, and spacing. On the local stdio
server, `lumen_get_project` lists attributes, runtime setters and variants, and `lumen_validate`
with `projectPath` flags values the app never uses as `new-variant`. With a hosted catalog,
inspect the files locally or use `lumen context` when available. Report defaults that
exist only in runtime code, and `aria-label` values that don't start with the element's visible text.

For visualization, check that the encoding answers the product question, the selected chart exists
in the installed adapter, and its data shape preserves unique identities, missing values, and real
zeros. Verify localized context, readable exact data, and supported keyboard inspection. Applications
own aggregation, conversion rates, binning, and statistical policy; charts must not invent them.

Use `lumen doctor --json` or `lumen doctor-native --json` for existing diagnostics when installed.
Doctor reports deprecated components (`Particles`, `AnimatedPortrait`, `Affix`, `Direction`,
`Marker`, `Note`) as notices with their replacements; `lumen doctor --fix --dry-run` previews only
the fixes that can't change behavior. `lumen audit-unused` lists unused wrappers, unused Lumen
packages and local components that duplicate a Lumen role. Explain applicability instead of
treating every advisory as a defect. Keep private source,
project paths, credentials and user data out of the public catalog service.

Report only evidence-backed issues in priority order. Say when no actionable findings remain,
list the checks performed, and identify any unverified behavior. Do not claim WCAG certification
from an automated accessibility scan.
