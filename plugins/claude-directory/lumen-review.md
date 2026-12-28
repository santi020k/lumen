# Review a Lumen interface

## Check public contracts

Keep project paths, private source, personal data and credentials out of public catalog queries.
Use `lumen_check_compatibility` with public Lumen versions. When they match, check web and Dioxus
contracts with `lumen_get_components` or native contracts with `lumen_get_native_components`.
For GPUI, use `lumen_get_setup` with `target: "gpui"` and verify the crate's public Rust types.
If versions differ or the catalog is unavailable, use matching public types and documentation.

## Inspect the requested surface

Review only the requested surface. Leave files and dependencies unchanged. Identify the target
platform and resolved versions. Compare the implementation with matching public types and the
project's existing components. Distinguish source observations from rendered evidence.

Check public imports, required children, event handling and style ownership. Look for duplicate
controls and broken fallbacks. Check Astro enhancement and cleanup, React state and focus,
Elements registration, Dioxus styles and theme, or the native provider and target availability.
Check the separate products for widgets and wearables. Flag hand-written form labels, errors or
pending state that `Form` and `Field` already provide, and deprecated components such as
`Particles`, `Affix` or `Note` in new work. Check that dot and scroll effects keep content
readable without scripts, under reduced motion and in forced colors.

Follow the user's first task at wide and narrow widths. Compare the result with the supplied
brief and nearby pages. Try long text, missing images and extra records. Flag a repeated layout
or animation only when it obscures priority, separates an action from its item or delays input.
For charts, verify missing values, real zeros, exact data and keyboard inspection.

Report findings by impact. Give the location, affected state, observable consequence and
smallest useful fix for each. Say when no actionable issues remain. List evidence and checks
that could not be performed.
