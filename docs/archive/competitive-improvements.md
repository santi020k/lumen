# Competitive workflow improvements

This work targets `release/v5.3.0`. It develops the November 16, 2026 competitor review into existing
Lumen package boundaries and editable application recipes.

## Entry points

| Workflow                        | Entry point                                                               |
| ------------------------------- | ------------------------------------------------------------------------- |
| Configure a project             | `/create`, `lumen create --dry-run`                                       |
| Paired themes                   | `/docs/theme-packs`, Core theme-pack functions                            |
| Reviewed row/cell edits         | `/docs/web/workbenches`, `lumen add records-workbench --target react`     |
| AI conversations                | `/docs/web/workbenches`, `lumen add ai-workbench --target react`          |
| Collection movement             | `/docs/web/workbenches`, `lumen add collection-movement --target react`   |
| Adaptive dialog/sheet           | `/docs/web/adaptive-overlay`, `lumen add adaptive-overlay --target astro` |
| Customization                   | Each component page's Customize section                                   |
| Verification scope              | `/docs/accessibility-evidence`                                            |
| React registry interoperability | `/r/registry.json`, `docs/shadcn-interoperability.md`                     |

## Contracts

Create is additive to `init`. It previews files, rejects conflicts and reuses the installer protections;
it does not install dependencies, build, sign or publish. Web recipes remain editable application
source. Expo produces an application starter; SwiftUI produces a screen package and Compose produces
a screen with dependency/setup instructions for an Android application.

The optional React table layout adds controlled sizing, ordering and logical pinning. Reviewed edits
retain the source revision and draft, require review after changes, preserve confirmed failures and
require reconciliation for uncertain outcomes. Applications retain persistence and authorization.

Conversation transport, attachments and approval callbacks are explicit host boundaries. Demonstration
responses are local and contain no model integration. Collection movement requests retain stable IDs;
invalid destinations and descendant cycles are rejected before the host receives a proposal.

Theme JSON preserves supported appearance tokens and both modes. Figma output includes color,
numeric and string variables. Native source maps supported adapter settings and lists unsupported
tokens; browser previews do not establish native visual equivalence. Shared messages and date labels
support English, Spanish, French, Portuguese and Arabic with caller overrides. Calendars retain their
Gregorian contract.

## Verification

Use the package tests beside each implementation and `tests/a11y/competitive-workflows.spec.ts` for
export recovery, responsive overlay state and focus, customization and record-save recovery.
`tests/a11y/date-controls.spec.ts` includes inherited locale, override and RTL interaction regressions.
Run `node scripts/check-theme-pack-native.mjs <target>` following its usage for generated native source.
Generate registry assets with `pnpm run generate:shadcn-registry` and check with
`pnpm run check:shadcn-registry`.

Visual evidence is temporary and excluded from package contents. Human assistive-technology results,
public registry directory inclusion, publication and production adoption require their own evidence.

## Recovery

These additions preserve existing setup and component contracts. Consumers can retain prior package
versions and remove optional recipes or subpath imports when rolling back. Keep application-owned
data and credentials outside generated starters and recipe files. Published versions and tags are
never replaced.
