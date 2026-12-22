# Agent workflows and benchmarks

Lumen ships portable build, review and migration skills, a plugin, and an MCP catalog for AI
agents. This page covers the deterministic gates that keep them consistent and the opt-in
benchmarks that run real, authenticated agents against synthetic fixtures. Past results are kept in
the [Lumen 4 verification record](archive/lumen-4-ai.md).

## Sources and deterministic gates

- `registry/lumen-6-contract.json` and `registry/lumen-7-contract.json` supply the MCP migration
  tool's `6.0.0` and `7.0.0` contracts.
- Root `skills/`, portable `plugins/lumen-ui/plugin.json`, and `mcp.json` generate client wrappers.
- The official portable plugin and MCP JSON schemas are vendored under `scripts/schemas/`, preserving
  their upstream identifiers. AJV validates the portable manifests; mutation tests reject drifting
  client versions, floating catalogs, and unsupported fields.
- MCP schemas validate nested component, recipe, and native usage for every catalog entry and detail
  level. Compatibility checks require exact resolved versions, including native platform packages.
- Search evaluation includes English and Spanish requests, accents, and target platform filters.
- The deterministic MCP evaluation retrieves setup and all three workflow prompts for every
  catalog setup target, including WidgetKit, Wear OS, and the ArkUI pilot. Hosted release smoke
  checks also retrieve representative web, Rust, native, widget and wearable contracts. These
  checks establish catalog routing and response contracts, not generated-app or device quality.

```bash
pnpm run check:plugin-package
pnpm run test:plugin-package
pnpm run check:mcp-evaluation
claude plugin validate plugins/lumen-ui --strict
claude plugin validate . --strict
```

## Portable skill routing and verification

Use `lumen-ui` for building and restyling, `lumen-review` for read-only audits, and
`lumen-migrate` for explicitly requested upgrades. The build skill loads only the matching
framework setup reference. SwiftUI guidance preserves existing pins and verifies published tags
before initial adoption; branch tracking is reserved for requested development evaluation.

Build, review, and migration workflows share a scoped interaction and rendered-evidence checklist.
It covers overlay focus and dismissal, form state and recovery, keyboard selection, async states,
and chart data. Material visual changes use matched captures when the consumer can run locally.
Version-specific migration details live in conditional references rather than the reusable
workflow. Regenerate client copies and run the plugin gates after editing canonical skills.

## Actual agent benchmarks

For the matched scratch/documentation/skill-and-MCP token comparison, use
[the AI efficiency protocol](ai-efficiency.md). Its token totals, repair attempts, and quality
checks are separate from the contract-conformance fixtures below.

`pnpm run eval:agents` invokes installed Codex and Claude CLIs with the existing authenticated
sessions, serially. It can consume account usage. It runs synthetic local fixtures, leaves agent
transcripts and evidence outside the repository, and never publishes or commits generated fixtures.
Build `core`, `react`, `elements`, `lumen`, and `mcp` before running it.

The screen fixtures copy the workspace adapters' public types and agent guides. Before starting
an agent, the harness checks the React, Elements and MCP versions against the bundled catalog.
Connected cases use `--target all` so both clients can call `lumen_get_meta` and
`lumen_check_compatibility` even when the fixture has current dependencies. The disconnected
Elements case has no MCP server. The host bundles the selected adapter's full stylesheet and
resolves component imports through its public exports.

The older-version fixture requires the extracted official `@santi020k/lumen-react@3.0.1` artifact.
Download that exact npm tarball and verify its registry integrity before supplying its `package`
directory. The harness checks the package name and version before either agent runs. The review
compares React 3.0.1 with the catalog's React version, which can differ from the MCP server version.
Other cases can run individually without that artifact.

```bash
pnpm run eval:agents --provider codex --older-package /absolute/path/to/react-3.0.1/package
pnpm run eval:agents --provider claude --older-package /absolute/path/to/react-3.0.1/package
```

Use `--case <id>` to run one case and `--output <directory>` to select the evidence directory.
`results.json` records each fixture's dependency versions and, for connected cases, the server
version and catalog hash. Use `--verify-only --output <directory>` with the same cases, providers
and adapter versions to recheck saved output without invoking an agent. It writes
`verification.json` separately from the original generation report.

| Case                           | Contract being tested                                                                                                               |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `react-dialog`                 | Public React composition and behavior hooks, focus, Escape, draft persistence, and close action.                                    |
| `elements-spanish-without-mcp` | Spanish request, installed types/README fallback, public registration and dialog behavior.                                          |
| `react-content-flow`           | Token-owned page gutters and related/group/section spacing, long field labels, hidden Card parts, and preserved edits.              |
| `react-appearance-presets`     | Default/Studio/Glass in light and dark, keyboard selection, explicit supporting glass, opaque primary content, and preserved edits. |
| `older-version-review`         | Version mismatch, rejection of a fabricated component, installed contract fallback, unchanged application source.                   |

The host independently checks types in generated code, confirms a public adapter is bundled, and runs
browser assertions at 390px and 1440px. It checks horizontal overflow, runtime errors, accessible
names, keyboard closing, focus restoration, preserved edits, and axe WCAG checks. Screenshots are
verification artifacts. Protected dependency metadata, installed files, configuration, and skill
content are hashed before and after generation. Review output is checked independently of its prose.

These fixtures provide bounded evidence, not a universal quality score. They do not cover every
component, native platform, model, or client version, and automated accessibility checks do not
replace assistive-technology review. Strict plugin validation is separate from published installation
and hosted endpoint evidence. The optional reviewer has a read-only tool allowlist; user-invoked
build and migration skills remain scoped editing workflows. Account-authenticated benchmarks are
opt-in and separate from deterministic CI and public publication evidence.
