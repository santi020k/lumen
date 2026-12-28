# Migrate a Lumen application

Confirm the requested target, resolved versions, framework and affected products. Preserve
unrelated work. For a plan, stop after describing the changes, risks and verification steps.
Only change the application within an explicitly requested upgrade.

Keep private source, project paths, personal data and credentials out of catalog queries.
Compare public versions with `lumen_check_compatibility`. Read the matching release notes and
verify availability of the target versions. For Lumen 6 or 7, request `lumen_get_migration`
with `targetVersion` set to `6.0.0` or `7.0.0` before narrowing to individual packages.
If the catalog lacks that target, use the release's published contracts.

Work through each major in order. Separate required changes from optional adoption.

- For Lumen 4, use the historical migration guide and any supplied preview. The current catalog
  has no v4 contract. Check date triggers, button activation, hidden content and native sheets.
- For Lumen 5, use the historical guide and the Lumen 6 CLI preview. The Lumen 7 catalog
  has no v5 contract. Check asynchronous Astro enhancement, toast timing and focus.
  Full stylesheets remain supported. Companion packages can stay on v4.
- For Lumen 6, every package shares the major version. Minor and patch versions may differ.
  Review retired icons with `lumen_search_icons`, theme replacements, Card glass styling and
  PhoneInput country options. Check dynamic names and spreads by hand. Verify native signatures
  and Rust enum changes against the actual target.
- For Lumen 7, complete the Lumen 6 migration first. Check moved phone, flag, icon and Elements
  imports against the `7.0.0` contract. Verify interactions that depend on deferred loading.
  Review static React Native icon conversions and handle dynamic names separately. Check the
  Swift package URL, resource products, Compose add-ons and font choices. Review Dioxus font
  features and GPUI palette types. Confirm whether MCP clients need structured results.
- Within Lumen 7, review web fields that now follow the preset's field style, the focused
  error summary on invalid submits, the controlled React `Rating` value, the wider `WorldMap`
  `animated` type, new cases in exhaustive Swift and Kotlin enum switches, and components
  deprecated in 7.1 with their replacements.

Review the diff and keep workarounds until equivalent behavior is verified. Check types,
interaction evidence, platform compilation, keyboard focus and responsive layout as applicable.
Identify unresolved decisions and describe how to restore the prior versions and related edits
together. Distinguish planned changes, completed edits and verified outcomes.
