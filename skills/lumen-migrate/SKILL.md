---
name: lumen-migrate
description: Plan and implement an explicitly requested Lumen version upgrade, including version-specific migration diagnostics and consumer verification. Use when updating an application's Lumen dependencies or replacing older Lumen contracts.
---

# Migrate a Lumen consumer

Resolve the installed versions from package metadata and lock files, the requested target, the
framework/platform, and the application's integration boundaries. Preserve existing user changes.
Do not infer an upgrade request from ordinary UI work or pick a newer major than the user requested.

Send only resolved public Lumen package versions to `lumen_check_compatibility`. Keep private
source, paths and credentials out of hosted requests. The latest catalog is
not the installed API. For another version, use a matching published MCP package or installed public
types and release documentation. Verify target publication independently of workspace package metadata.

Read the migration guide and release notes for the requested source and target versions. Determine
which preview/apply commands the target CLI actually supports; do not assume every major has the
same automation. Read [references/v4.md](references/v4.md) for Lumen 4,
[references/v5.md](references/v5.md) for Lumen 5, [references/v6.md](references/v6.md) for
Lumen 6, or [references/v7.md](references/v7.md) for Lumen 7. When MCP
is connected, read the migration contract without a package filter before narrowing to affected
packages so cross-package changes are not missed. Lumen 7 MCP accepts `targetVersion: "6.0.0"`
or `"7.0.0"` and defaults to `"7.0.0"`. A project-scoped local server can omit
`lumen_get_migration` when it detects no older Lumen dependency. Use `--target all` to expose it.
For Lumen 6 or 7, use a matching local `lumen_validate` on changed Astro,
React, and Elements files to find removed props, exports, and icon aliases, and resolve icon
replacements with `lumen_search_icons`. From the 7.2 CLI, `lumen upgrade --preview --version
<target>` prints the dependency diff, moved or removed imports and the next commands without
changing files; it exits 1 when a source change is required. For a visual check, pass matching
`--before` and `--after` screenshots with `--out` for an offline comparison; the report embeds
both images, so treat it as private when they show private data. If shell execution is unavailable, inspect a supplied target-CLI
preview and report remaining commands as unverified.

Apply only the reviewed migration scope. Use `--apply` for supported deterministic edits; inspect
their diff. Use the target release manifest for individual package pins and update the lock file with the
consumer's package manager. V5 companions can remain on v4. From Lumen 6 every package shares the
Lumen major, but exact minor and patch pins still come from the manifest.
Review the changed public contracts and affected consumer workarounds. Keep ambiguous expressions
and application-owned policy for explicit review.
Never remove a workaround until the equivalent target behavior is verified. For changed setup,
read only the matching target from [framework contracts](../lumen-ui/references/frameworks.md).
Retain the correct Swift product or Compose artifact for widgets and wearables. Check native
`supportedPlatforms` before replacing an API. ArkUI pilot revisions and the React Native HarmonyOS
preview have separate compatibility limits; an npm or catalog update does not qualify a native app.

Follow the consumer's validation policy for relevant types, tests, lint, build, and rendered
interaction checks. Include phone/desktop and keyboard/focus for web changes; use native compilation and accessibility checks
for native adapters. Dioxus needs Rust compilation and checks on the application's selected renderer;
`lumen_validate` covers neither Rust nor native source. Re-run a supported migration preview only
where that adapter has one to establish idempotence. Read
[the interaction checklist](../lumen-ui/references/verification.md) for affected UI behavior.
Report remaining manual findings and local versus published/deployed evidence accurately.
