# Lumen for Figma

## 7.2.0

- Default all seven export targets to 7.2.0 and keep earlier versions available.
- Preview colors, choose a starting mode and remember settings between sessions. Restored dropdowns
  expose their saved values to assistive technology in Figma Desktop.
- Filter design findings, locate layers in Figma and review deprecated component replacements.
- Export linked SplitText and ViewProgress content on web. Inspect design data before saving
  individual files or downloading a ZIP.

## 7.1.0

- All seven export targets default to Lumen 7.1.0. You can still select 7.0.0 and all earlier
  supported versions.
- Add the Dots web appearance for Lumen 7.1.0 targets. Exports import the Dots theme stylesheet and
  set `data-lumen-preset="dots"`, with optional starting modes and brand palettes. Earlier targets
  don't offer it.
- The generated palette notice in the export settings uses `Callout` instead of the deprecated
  `Note`. The exported colors are unchanged.

## 7.0.0

All seven export targets default to Lumen 7. Native handoffs describe the Swift mirror and
optional resources. Existing v6 targets remain selectable for applications upgrading later.

## 6.2.0

Web and Swift exports default to 6.2.0, the release that adds Hero, PageHeader and SectionHeader styling slots and the mirrored Switch. Compose stays on 6.1.0 and React Native on 6.0.0. The 6.0.0 targets remain available as the Lumen 6 baseline: choose them for a 6.1 web or Swift project, and keep 6.1.0 for a Compose 6.1 project.

## 6.1.0

Web, Compose and Swift exports default to 6.1.0. Existing 6.0.0 targets remain available, including the current React Native adapter.

## 6.0.0

- Follow the Lumen major version. This release, prepared locally as 1.2.0 and never published, ships as 6.0.0 to match Lumen 6. A Lumen major release moves the plugin to `X.0.0`; its minor and patch versions stay independent of the library.
- Add the santi020k Mono appearance (Light or Dark starting mode) for v6 web exports, including the matching ThemeToggle pair.
- Add **Brand palette** for v6 web exports: start from the Field, Clay or KinJar palette, or generate one from a brand color with `createLumenPalette`. Exports set `data-lumen-palette` (the starter name, or `brand-<hex>` for a custom color) over the chosen appearance and include the contrast-checked light and dark CSS; the handoff records the seeds and notes that a palette replaces Aura's gradient with a solid fill.
- Recognize every public component in the canonical Lumen UI Library by its library key: all 239 component families, including SearchDialog, SearchDialogTrigger, DialogForm, InlineEdit and SidebarTrigger and the Pill, Table, DataTable and Skeleton presentation sets. Sheet and SectionHeader resolve through their new component sets and their former standalone keys. Components without a property mapping are no longer reported as unverified; web starters include a named placeholder and the handoff asks the agent to implement them with the public contract, or warns that an older target may predate the component. Renamed instances are still recognized; copied libraries, detached instances and layer names alone still require review.
- Read the v6 Card and Dialog presentation `Glass` axis and the Dialog `Responsive` layout, which exports only for v6 targets. Instances made before the rename keep their Glass Card variants and Dialog Surface axis.
- Recognize the canonical Button / Tone wrapper as one Button, preserving its nested settings and emitting independent danger/success tone only for v6 targets. Reject wrappers with substituted content or an unverified identity.
- Toggle the Web Components ThemeToggle once per Enter or Space press on Lumen 6 Elements, whose switch now handles those keys itself. Lumen 5 Elements keep the same keyboard support.
- Offer the explicit Lumen foundation and Project/Light/Dark starting modes for v6 web exports. Preserve mode choices between supported appearances, validate them at the plugin boundary, and clear them for older or native contracts.
- Default to Lumen 6.0.0 for every web and native target while retaining Lumen 5 and 4.4 web exports and previous native targets. Handoffs still ask the agent to check the installed version first.
- Add Classic, Luminous, Voltage, Signal and Studio web appearances and independent danger/success Button tones for the v6 web and native contracts. Studio exports the v6 product theme; Lumen 5 and 4.4 targets keep their Studio preset.
- Add the Aura web appearance for v6 targets. Exports import the Aura stylesheet and preset, which draw its brand gradient in code. The Figma library previews that gradient through the Theme extension's Aura mode; the exporter reads only the solid brand fill beneath it.
- Match native defaults to the shared Lumen 6 release: React Native 6.0.0, Compose 6.0.0 and Swift v6.0.0; keep native version selection and generated setup aligned.
- Refresh the plugin interface and Community artwork with the Lumen v6 brand.

## 1.1.0

- Polish the Figma export flow with filterable review notes, preserved review and handoff positions,
  clear installation labels, and downloads for every output. Clarify selection and export context
  and keep the branded setup usable in narrow panels.

- Guide the Figma export through Setup, Review and Handoff. Group the santi020k palette under one appearance with a separate starting mode.

- Refresh the Figma plugin’s selection, export settings, design review and handoff panels, and follow the editor’s color theme.

- Show a live format hint for an invalid teammate email on the native Onboarding Invite step.
  Clear it for valid or empty values while preserving the draft across Back and Continue.

- Extend native Onboarding exports through Invite and preserve edits when navigating back.

- Wire the native Onboarding form to its Preferences step and preserve the draft when returning.

- Preserve the teammate email in native Onboarding exports when revisiting Invite.
