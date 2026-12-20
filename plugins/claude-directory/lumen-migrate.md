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
- For Lumen 5, check asynchronous Astro enhancement, toast timing and focus. Full stylesheets
  remain supported. Companion packages can stay on v4. Check each release pin separately.
- For Lumen 6, every package shares the major version. Minor and patch versions may differ.
  Review retired icons with `lumen_search_icons`, theme replacements, Card glass styling and
  PhoneInput country options. Check dynamic names and spreads by hand. Verify native signatures
  and Rust enum changes against the actual target.
- For Lumen 7, move phone helpers and flag sources to the `@santi020k/lumen-core` subpaths that
  the `7.0.0` contract names. Finish the v5 step with the Lumen 6 CLI first. In React Native apps,
  review the static icon conversion preview and handle dynamic names separately.

Review the diff and keep workarounds until equivalent behavior is verified. Check types,
interaction evidence, platform compilation, keyboard focus and responsive layout as applicable.
Identify unresolved decisions and describe how to restore the prior versions and related edits
together. Distinguish planned changes, completed edits and verified outcomes.
