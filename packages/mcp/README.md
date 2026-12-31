<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · MCP Server</h1>

<p align="center">Structured catalog · Component discovery · AI tooling</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen-mcp"><img src="https://img.shields.io/npm/v/@santi020k/lumen-mcp?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/mcp">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen-mcp">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/mcp">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `@santi020k/lumen-mcp`

**On this page:** [Install and connect](#install-and-connect) · [Resources](#resources) · [Further reading](#further-reading)

<details>
<summary>Browse all sections</summary>

- [Install and connect](#install-and-connect)
- [Tools](#tools)
- [Prompts](#prompts)
- [Resources](#resources)
- [AI plugin package](#ai-plugin-package)
- [Recommended agent workflow](#recommended-agent-workflow)
- [Local repository usage](#local-repository-usage)
- [Programmatic use](#programmatic-use)
- [Snapshot generation](#snapshot-generation)
- [License](#license)
- [Spacing contracts](#spacing-contracts)
- [Further reading](#further-reading)

</details>

A [Model Context Protocol](https://modelcontextprotocol.io) server for the Lumen
multi-framework primitive UI system. It gives AI agents structured access to
components, real framework contracts, recipes, design tokens, accessibility
behavior, runtime events, native platform contracts, and Lumen's generation rules.

The published server ships a self-contained catalog snapshot, so consumers do
not need a checkout of the Lumen repository.

## Install and connect

For a local stdio connection, use Node.js 20.20 or newer. Configure your MCP client to
run the published server directly from npm.

```bash
npx -y @santi020k/lumen-mcp
```

Call `lumen_check_compatibility` with resolved versions before using Lumen 7 APIs. The catalog
covers npm packages, Swift products, Compose artifacts and Rust crates in the release manifest.
Check the ArkUI pilot separately against the installed module.
Clients that support Streamable HTTP can also connect to
`https://mcp.lumen.santi020k.com/mcp` without installing Node.js.

### Codex

Register it from the Codex CLI:

```bash
codex mcp add lumen -- npx -y @santi020k/lumen-mcp
codex mcp list
```

Or add a project-scoped `.codex/config.toml`:

```toml
[mcp_servers.lumen]
enabled = true
command = "npx"
args = ["-y", "@santi020k/lumen-mcp"]
startup_timeout_sec = 10.0
tool_timeout_sec = 30.0
```

Start or resume a Codex task after changing MCP configuration so the new tools
are loaded.

### Claude

In Claude, open **Customize → Connectors**, search for **Lumen UI**, and add it. If the listing is
unavailable, choose **Add → Custom → Web**, name it **Lumen UI**, enter
`https://mcp.lumen.santi020k.com/mcp`, and select **No sign-in** when Claude detects authentication.
The hosted catalog requires no Lumen account, API key, or local server installation. Try asking
Claude to find components for an accessible React settings screen or show the SwiftUI Button
contract. Catalog queries and tool arguments are sent over HTTPS to the public Lumen MCP. Keep
credentials, personal data, and private source out of them. See the
[Lumen privacy policy](https://lumen.santi020k.com/privacy).

For a local server in Claude Desktop, add this configuration to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "lumen": {
      "command": "npx",
      "args": ["-y", "@santi020k/lumen-mcp"]
    }
  }
}
```

### Cursor

Add this server to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "lumen": {
      "command": "npx",
      "args": ["-y", "@santi020k/lumen-mcp"]
    }
  }
}
```

### VS Code, Devin Desktop, Zed, Gemini CLI, Cline, and Continue

Each client wraps the same `npx -y @santi020k/lumen-mcp` command in its own configuration file.
Copy the ready-made configuration for your client, or the hosted-endpoint variant that needs no
local Node.js, from [Connect a client](https://lumen.santi020k.com/docs/mcp/clients).

### Any stdio MCP client

Use the equivalent of this generic configuration:

```json
{
  "name": "lumen",
  "transport": "stdio",
  "command": "npx",
  "args": ["-y", "@santi020k/lumen-mcp"]
}
```

Client configuration envelopes differ, but the command and arguments remain
the same.

### Tools for your kind of project

Every tool definition goes out with every model request, so the stdio server registers only the
tools the project in its working directory uses. It reads `package.json` (Lumen adapters first, then
`react`, `astro`, `react-native` or `expo`), `Cargo.toml` (Dioxus), `Package.swift` or an Xcode
project (SwiftUI), Gradle files that use Compose, and `oh-package.json5` (ArkUI). A React project gets
12 of the 20 tools, and `framework` defaults to `react` wherever a tool takes one. The catalog
manifest, diff, metadata and diagnostics tools stay out of a scoped server, and
`lumen_get_migration` stays only while a Lumen package is on an older major or `package.json` is
missing. A range without a version, such as `workspace:*` or `catalog:`, uses the installed package's
version.

Choose the targets yourself with `--target`, or `LUMEN_MCP_TARGET`, as a comma-separated list of
`lumen_get_setup` targets such as `react` or `react,swiftui`. `--target all`, or a directory with
no recognized manifest, keeps every tool:

```json
{
  "command": "npx",
  "args": ["-y", "@santi020k/lumen-mcp", "--target", "react"]
}
```

The hosted server and the Streamable HTTP transport read the same targets from the URL:
`https://mcp.lumen.santi020k.com/mcp?target=react`, or a list such as `?target=react,swiftui`. Without
`?target`, or with `?target=all`, they register every tool, and an unknown target returns `400` with the
valid names. An HTTP server can't read your `package.json`, so a URL scope always keeps
`lumen_get_migration`.

Only the stdio server reads your project: it adds `lumen_get_project` and the `projectPath` argument
of `lumen_validate`, which resolve paths from its working directory. The hosted server and the
Streamable HTTP transport never read their own filesystem, so they register neither and reject
`projectPath`.

### Streamable HTTP

For local network clients or a self-hosted deployment, start the included
Streamable HTTP transport:

```bash
npx -y --package @santi020k/lumen-mcp lumen-mcp-http
```

It binds to `127.0.0.1:3000` by default and exposes stateless JSON-RPC `POST` MCP requests at
`http://127.0.0.1:3000/mcp` (returning `405` with `Allow: POST` for non-`POST` methods such as `GET`
and `DELETE`), a liveness check at `/health`, and a catalog readiness check at `/ready`. Readiness
returns the loaded catalog hash and server version, or a safe 503 response when the catalog cannot
initialize. Configure the transport with `LUMEN_MCP_HOST`, `LUMEN_MCP_PORT`, and a comma-separated
`LUMEN_MCP_ALLOWED_HOSTS`. The transport applies safe response headers and a fixed-window request
limit of 120 requests per minute by default. Malformed request bodies and initialization failures
return bounded JSON errors without stack traces or local paths.

Public deployments can also set:

- `LUMEN_MCP_OPENAI_CHALLENGE` to serve the exact single-line verification token at
  `/.well-known/openai-apps-challenge`.
- `LUMEN_MCP_RATE_LIMIT_MAX` and `LUMEN_MCP_RATE_LIMIT_WINDOW_MS` to tune positive integer rate
  limits.
- `LUMEN_MCP_TRUST_PROXY=true` only behind a controlled proxy that sanitizes forwarded headers.

The process listens over HTTP. Public hosting must terminate TLS, configure the exact allowed host,
and add authentication when the deployed data or operating model requires it. The public Lumen
catalog does not require user authentication.

## Tools

| Tool                           | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lumen_list_components`        | List component names grouped by category, about 3 KB for one framework. A `query`, a `recipe`, or `detail: "descriptions"` adds one-line descriptions; those entries list `frameworks` only when the component is missing from a target. Filter by `framework` (`astro`, `react`, `elements`, or `dioxus` for the `lumen-dioxus` crate), then read contracts with `lumen_get_components`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `lumen_get_component`          | Get a component for `astro`, `react`, `elements`, or `dioxus` at `summary`, `usage`, or `source` detail. Usage includes complete imports, styles, props or attributes, examples, keyboard interactions, guidance, and events. React and Elements usage returns the component stylesheet plus a note to import the foundation once, and `relatedComponents` lists compound parts such as `DialogHeader`. React usage adds `parts`, each public compound part with its props, such as `DropdownMenuItem`; Astro usage and `source` add reference `files`. Dioxus returns crate setup, Rust props, an example, and renderer notes; `source` adds the declaring crate file. A name from another library, such as `Modal`, resolves to the Lumen component (`Dialog`) and says so in `requested`; an unknown name returns up to three close Lumen names in `suggestions`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `lumen_get_components`         | Read up to 30 components in one call (names past 30 come back in `deferred`) for `astro`, `react`, `elements`, or `dioxus` at `summary` or `usage` detail. Returns each contract scoped to that framework, one merged `imports` block for the requested components, their parts, hooks and example icons, `styles` with the foundation first, each shared hook in `hooks` and repeated attribute row in `sharedApiReference` once, names from other libraries resolved in `resolved`, unknown names in `missing` with up to three `suggestions` each, names that did not fit in about 60,000 characters of text (40,000 of JSON for `dioxus` and structured results) in `deferred`, and `recipes` that already compose several of them, with their `lumen add` command. Prefer it to repeated `lumen_get_component` calls.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `lumen_list_native_components` | List native component names grouped by category, about 2.5 KB for one platform, and filter them by `react-native`, `swiftui`, `compose`, or `harmonyos`. A `query` or `detail: "descriptions"` adds descriptions, availability, accessibility, and contract tier. With multiple platforms enabled, use `platform: "react-native", missingOn: "harmonyos"` to find React Native components missing from ArkUI. The `harmonyos` platform covers the phone and tablet ArkUI pilot on ohpm. Widgets and wearables use their own adapters.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `lumen_get_native_component`   | Get native installation, setup, import, API, example, supported operating systems, accessibility guidance, and optional adapter source for one component on one platform.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `lumen_get_native_components`  | Read up to 30 native components for one platform in one call at `summary` or `usage` detail. Each package's install and setup, the imports, and API rows several components share are listed once; unknown names are in `missing`, and names that did not fit in about 40,000 characters in `deferred`. Prefer it to repeated `lumen_get_native_component` calls.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `lumen_get_recipe`             | Get a recipe or component set with its purpose, components, files, categories, and framework-specific install command. Recipes with starter source expose `frameworks`; unsupported framework requests, including `dioxus`, return a domain error and are excluded from filtered searches. The legacy `install` map retains its keys for compatibility.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `lumen_get_setup`              | Get setup for `astro`, `react`, `elements`, `dioxus`, `gpui`, `react-native`, `swiftui`, `compose`, `widgetkit`, `wearos`, or `harmonyos`. Includes install commands at exact catalog versions for pnpm, npm, Yarn, or Bun, optional `lumen` CLI commands, style imports, one-time runtime setup, theme steps, and a verification checklist. React and Elements add `styles.pageBase`, the body rule for canvas, ink, and `--ui-font`. Web targets add `appearance` with light by default, dark mode through `data-theme="dark"`, theme toggle wiring, preset attributes, and `data-ui-density`. Optional `components`, `recipe`, and `theme` (an id from `lumen_get_tokens`); unknown names return suggestions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `lumen_search`                 | Rank natural-language matches across web and Dioxus contracts, recipes, tokens, and agent rules. Supply `platform` to search native contracts; optionally filter web results by `framework` (a `dioxus` search excludes recipes) and matches by `kind`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `lumen_get_meta`               | Return deterministic snapshot provenance, package versions, schema version, component count, and catalog hash.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `lumen_get_catalog_manifest`   | Return stable web component, native component, and recipe fingerprints that clients can retain between upgrades.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `lumen_diff_catalog`           | Compare a retained manifest with the current snapshot and report added, changed, removed, and unchanged entries.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `lumen_diagnose`               | Verify snapshot integrity and report web framework, Dioxus, and native platform coverage when testing a connection.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `lumen_get_tokens`             | Return canonical spacing dimensions and role aliases, semantic colors, glass tokens, the theme attribute, and compact `themes` summaries: the core presets and the optional Lumen stylesheet themes (Classic, Paper, Luminous, Voltage, Signal, Studio, Aura, and santi020k) with their attributes and stylesheets. Pass `theme` (an id or label) for that theme's stylesheet imports, fonts, key colors, and native APIs; an unknown id returns the valid ids.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `lumen_search_icons`           | Find canonical Lucide and brand icon names by name or keyword. Pass `framework` for one snippet per match, such as the static React import from `@santi020k/lumen-react/icons`; without it each match carries usage for every web and native target. Returns the replacement for names Lumen 6 removed, such as `trash-2` or `brand:x`. A list of names, such as `menu, plus, folder`, returns an exact match for each name first.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `lumen_check_compatibility`    | Compare resolved installed Lumen versions with the catalog; report mismatches without upgrading.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `lumen_get_migration`          | Read the latest migration contract by default (v7 here), or explicitly select `targetVersion: "6.0.0"` or `"7.0.0"`. Separate compatibility reviews from optional adoption without changing files. The v5 contract is retired; projects older than Lumen 5 run the Lumen 5 CLI migrations from their version (`npx @santi020k/lumen@5 migrate v2`, then `v3` and `v4`), then `npx @santi020k/lumen@6 migrate v5`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `lumen_get_project`            | Local stdio server only. Summarize an existing app before adding a page or a sibling app: Lumen packages and installed versions, adapters, the `data-theme`, `data-lumen-preset`, `data-lumen-palette` and `data-ui-density` attributes on `<html>` with their file, the code that sets them at runtime (with a note when a value exists only at runtime), Lumen stylesheet imports and the page base rule, global custom properties and `ui-*` override counts, and each component with its count, files, and `variant`, `tone`, `size`, `density`, `layout` and `appearance` values. `path` defaults to the server's working directory. The directory needs a `package.json` at its root; the file system root and the home directory are refused. Reads at most 500 source files of up to 256 KB each, skips `node_modules`, build output and dot folders, and never follows symbolic links.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `lumen_validate`               | Statically check an Astro, React, or Elements snippet against the bundled contracts. Reports recreated `ui-*` components, unsupported literal prop values, missing required props, alt text and accessible names, an `aria-label` that doesn't start with the visible text (`label-content-mismatch`), palette classes and raw colors, wrong-framework imports, native controls with a Lumen equivalent (React compound parts and the native `<table>` or `<dialog>` a Lumen wrapper requires are accepted), missing Astro runtime or Elements registration, Lumen 6 removals (removed icon names, `Card variant="glass"`, PhoneInput `countries`, and removed exports), Lumen 7 import moves and retired migration APIs, unknown icon names, and names and props from shadcn/ui or Radix such as `DialogContent`, `TableRow` or `onCheckedChange`, each with the Lumen form and an example (`unknown-component`, `unknown-prop`). Design-composition warnings follow the brand guidelines: a contained Card inside another (`nested-card`), a second primary action in one group (`multiple-primary-actions`), glass on a form or behind three or more fields (`glass-dense-form`), literal font sizes and spacing outside the `--ui-text-*` and `--ui-space-*` scales (`raw-font-size`, `raw-spacing`), a heading that skips a level on the way down (`heading-level-skip`), and more than three motion components in one source (`excess-motion`). On the local stdio server, `projectPath` compares the snippet with an existing app and reports a `variant`, `tone`, `size`, `density`, `layout` or `appearance` value that app never uses as `new-variant`, with the values it does use. Returns line and column positions with suggestions; `valid` is false only when errors are found. It reads files only for `projectPath` and never renders markup. |
| `lumen_get_rules`              | Return the full Lumen agent rules and documentation index from `llms.txt`. A loaded Lumen skill already carries these rules.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

Every tool returns readable text written for a model. Pass `--structured` (or set
`LUMEN_MCP_STRUCTURED=1`, or add `structured=1` to an HTTP URL) to also declare each tool's output
schema and return validated `structuredContent`. It's off by default because clients such as Claude
Code give the model the structured JSON instead of the text, and the JSON is larger and harder to
read. Turn it on for programmatic clients that parse results.

On the local stdio server, `lumen_get_setup` and `lumen_get_components` start with a short
`## This project` section when the app already sets Lumen appearance attributes or uses Lumen
components: the `<html>` defaults, values set only at run time, and the variants in use.
Inline context has a 2,000-character limit and shows up to four frequent values per prop.
`lumen_get_project` limits the text and compact JSON to 32,000 characters each. Larger reports
carry a note and `scan.truncated` in JSON. The CLI's `lumen context` uses the same summary and
adds indentation to JSON. `lumen_validate` still compares every scanned variant and shows up to
five examples in each finding.

Record keys must match the canonical catalog or package names without surrounding whitespace.
Malformed keys are rejected instead of trimmed, so distinct entries cannot silently collide.

For Astro, React and Elements, `lumen_get_components` accepts `includeSetup: true`. The `setup`
string then includes package versions, peers, the runtime for the returned components, the page
base where needed and appearance guidance. At `usage` detail this mode keeps the examples, prop
signatures, defaults, keyboard support and shared types together. The text drops selection guidance
and repeated descriptions, budgeting about 40,000 characters for the entries before shared imports
and setup. Structured entries keep their fields. Omit the flag for the usual detail or when picking
up deferred names. For Elements, registration and CSS include the nested tags in the examples.
Dioxus keeps its crate setup.

For a whole screen, pass `task` to `lumen_get_components` instead of, or along with, `names`. The
tasks are `editable-customer-dashboard`, `settings-form` and `filterable-records-table`. Spaces,
camelCase and aliases such as `customer dashboard` are accepted. The call adds the task's components
after any requested names and returns `task`: numbered composition steps, `avoid` (invalid
compositions with their safe replacement), a wiring note for the framework, the task's icon snippets
for that framework, and starter recipes with their `lumen add` command. Components a framework
doesn't ship are listed in `task.unavailable`. An unknown task appears in `missing` with the closest
task ids. A call needs `names`, `task`, or both. Calls without `task` return the same result as
before.

```json
{
  "name": "lumen_get_components",
  "arguments": { "task": "editable-customer-dashboard", "framework": "react", "includeSetup": true }
}
```

`lumen_validate` corrects invented names too. For a misspelled component name, the report suggests the
closest catalog name and where to import it. A prop one or two edits away from a documented
prop, such as `variants` on Button, is reported as `unknown-prop` with the
prop to rename it to and its allowed values. Browser attributes, DOM events, `aria-*` and `data-*`
attributes are never reported. `orphan-part` warns when a compound part renders outside every
element of its component in the same render tree, such as a `TabsContent` after `</Tabs>`, and says
where to move it. A file that holds only the parts, or a part in another component of the same file,
isn't reported.

When installing the optional CLI, follow the TypeScript peer range in `lumen_get_setup` under
`cli.notes`. The [CLI README](../lumen/README.md#install) shows how to keep the TypeScript 6
compiler API alongside `tsc` 7.

At `usage` detail, `lumen_get_components` lists each icon used by the Astro, React or Elements
examples once in `icons`. React examples import static Lucide definitions from
`@santi020k/lumen-react/icons`. For custom navigation and action triggers, suggestions such as
`menu` and `ellipsis` have `optional: true`. Add `optionalIconImports` only if you use those suggestions.

`lumen_get_setup` includes the selected recipe's components in its runtime, registration, and
stylesheet requirements. Explicit component selections extend those requirements; overlapping
components appear only once.

With `target: "gpui"`, omit `components` for the `lumen-gpui-theme` setup and Community Edition
guidance. To use [desktop controls](../gpui/README.md#core-controls-in-lumen-7) in a gpui-kit 1.0
application, pass `components: ["Button", "Tree"]`. The result includes the `lumen-gpui` dependency,
window setup, control imports and usage notes. Check method signatures in the installed crate.

SwiftUI and Compose examples using catalog icons include guidance on the optional `LumenIcons`
product and `lumen-compose-icons` artifact. Skip those dependencies for SF Symbols or an
application-provided `ImageVector`.

WidgetKit setup links the `LumenWidgetUI` Swift product to the widget extension; Wear OS setup
uses `com.santi020k:lumen-compose-wear` and `LumenWearTheme`. Their component lookups use
`platform: "swiftui"` and `platform: "compose"`, respectively. Wear's `availableThemes` follows
its source API: a theme-enabled `LumenWearTheme` exposes the exported named themes, while older
catalogs retain default-only setup. Explicit theme values override a named theme's palette.
Native summaries and usage responses
expose known `supportedPlatforms`; a missing or empty list means OS availability is unspecified,
so consult the installed adapter. Apple app code retains the public component's availability limits
across iOS, macOS, tvOS, visionOS and watchOS.

`harmonyos` setup and native lookup select the [ArkUI pilot](https://github.com/santi020k/lumen/tree/main/packages/arkui#install).
Setup distinguishes the public ohpm command from the pinned source dependency for preview APIs.
React Native on HarmonyOS uses React Native guidance and the repository's pinned Harmony consumer.
Both integrations still need device verification.

Static validation and editable recipe starters are scoped to Astro, React and Elements. Dioxus and
native setup/prompts guide the installed compiler, renderer, accessibility and platform checks.
Catalog coverage does not mean every adapter offers identical APIs or has physical-device evidence.

## Prompts

Clients that support MCP prompts list these as commands. Each mirrors one of the Lumen agent skills,
so clients without Agent Skills still follow the same workflows.

| Prompt          | Arguments                                                  | Workflow                                                                                          |
| --------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `lumen-build`   | `request` (required), `target`                             | Check versions, set up, search, read usage contracts, apply tokens and icons, then validate.      |
| `lumen-review`  | `scope` (required), `target`                               | Check versions, validate web files, then review setup, contracts, accessibility, and v6 removals. |
| `lumen-migrate` | `targetVersion` (`7.0.0` by default, or `6.0.0`), `target` | Read the migration contract, run the doctor and consumer audit, then verify.                      |

`target` accepts `astro`, `react`, `elements`, `dioxus`, `react-native`, `swiftui`, `compose`,
`widgetkit`, `wearos`, or `harmonyos` and completes from those values. Free-text arguments are limited to 4,000 characters.

## Resources

| Resource                           | Contents                                                               |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `lumen://meta`                     | Snapshot provenance, package versions, and deterministic catalog hash. |
| `lumen://catalog-manifest`         | Stable component and recipe fingerprints for change detection.         |
| `lumen://diagnostics`              | Snapshot integrity results and framework coverage.                     |
| `lumen://rules`                    | Full agent rules and docs index; not needed with a Lumen skill loaded. |
| `lumen://tokens`                   | Structured design tokens with compact theme summaries.                 |
| `lumen://components`               | Compact component catalog.                                             |
| `lumen://components/{name}`        | Component metadata and default Astro usage.                            |
| `lumen://native-components`        | Compact native component catalog with platform availability.           |
| `lumen://native-components/{name}` | Native component metadata and usage for an available platform.         |
| `lumen://recipes/{name}`           | Recipe metadata and install commands.                                  |

## AI plugin package

Install [Lumen UI from the Plugins Directory](https://chatgpt.com/plugins/plugin_asdk_app_6a8f6c526c5481918eb8a48806fa112b)
in ChatGPT or Codex, then mention **@Lumen UI** in a request. The published plugin uses the hosted,
read-only catalog and requires no separate Lumen account, API key, or local MCP configuration.

The repository includes the plugin package in [`plugins/lumen-ui`](https://github.com/santi020k/lumen/tree/main/plugins/lumen-ui).
It combines the portable `lumen-ui`, `lumen-review` and `lumen-migrate` skills with this MCP server
for Codex, ChatGPT, and Claude Code. Local stdio installs use the exact MCP package version in
[`plugins/lumen-ui/.mcp.json`](https://github.com/santi020k/lumen/blob/main/plugins/lumen-ui/.mcp.json). Hosted catalog deployment and plugin directory
approval are separate from local package validation.
The public OpenAI Plugins Directory version uses a hosted Streamable HTTP endpoint; see the
[publication record and checklist](https://github.com/santi020k/lumen/blob/main/docs/openai-plugin-submission.md) for deployment requirements, listing
copy, annotation justifications, and reviewer test cases.

Claude Code uses the package's stdio configuration and the repository marketplace in
[`.claude-plugin/marketplace.json`](https://github.com/santi020k/lumen/blob/main/.claude-plugin/marketplace.json). See the
[Claude Code plugin guide](https://github.com/santi020k/lumen/blob/main/docs/claude-code-plugin.md) for installation and validation.

## Recommended agent workflow

1. Call `lumen_check_compatibility` with exact installed versions. If a version differs, use a
   matching catalog or the installed types and README. For a new connection, `lumen://meta` and
   `lumen://diagnostics` identify and verify the bundled snapshot.
2. Plan the components and request independent lookups together. For unknown names use
   `lumen_search` with the target, `limit: 5` and a focused `kind`.
3. For Astro, React or Elements, send the names to `lumen_get_components` with
   `includeSetup: true` on the first call. Aliases and repeated names for the same component
   use a single slot in the batch of 30. For a screen with a task recipe, such as
   `editable-customer-dashboard`, also pass `task`. Use `lumen_get_setup` separately for
   specific install commands, a named theme or a recipe. For native, send the names to
   `lumen_get_native_components` with `detail: "usage"`.
4. Reuse project defaults and the merged imports. Fetch `deferred` names when needed. For an
   existing app, `lumen_get_project` gives more detail on root attributes, runtime setters and
   variants. React batches include related parts and their props. The shared type
   map covers requested components and the parts their examples render. To expand another part’s
   types, include its name in the request or consult its `typesFile`.
5. Use `lumen_get_recipe` for a matching starter, `lumen_get_tokens` for custom styling and
   `lumen_search_icons` with `framework` for missing icons. Write the screen before requesting
   source for a specific unresolved detail.
6. Check generated web code with `lumen_validate`. On a local server, pass `projectPath` to
   compare the new code with existing variants. Review keyboard behavior and appearance on
   phones and desktops in both themes.
7. For catalog updates, cache `lumen://catalog-manifest` and use `lumen_diff_catalog` to refresh
   changed contracts. A loaded skill already carries the rules in `lumen://rules`.

Example calls:

```json
{ "name": "lumen_search", "arguments": { "query": "accessible date input", "framework": "react", "limit": 5 } }
```

```json
{
  "name": "lumen_get_components",
  "arguments": {
    "names": ["DateRangePicker", "Button", "Dialog"],
    "framework": "react",
    "includeSetup": true
  }
}
```

```json
{
  "name": "lumen_get_recipe",
  "arguments": {
    "name": "advanced-fields",
    "framework": "react"
  }
}
```

```json
{
  "name": "lumen_get_native_components",
  "arguments": {
    "names": ["Settings row", "Button", "Toggle"],
    "platform": "swiftui",
    "detail": "usage"
  }
}
```

## Local repository usage

This repository includes a project-scoped Codex configuration that launches:

```bash
pnpm --filter @santi020k/lumen-mcp local
```

The local launcher builds the MCP package when `dist` is missing or older than
the TypeScript source, then starts the server without writing build logs to the
MCP stdout channel. It keeps every tool, because the repository root installs several adapters;
set `LUMEN_MCP_TARGET` to try a scoped server.

Useful development commands:

```bash
pnpm --filter @santi020k/lumen-mcp generate
pnpm --filter @santi020k/lumen-mcp build
pnpm --filter @santi020k/lumen-mcp test
pnpm --filter @santi020k/lumen-mcp test:coverage
pnpm --filter @santi020k/lumen-mcp check:snapshot
pnpm --filter @santi020k/lumen-mcp eval
pnpm --filter @santi020k/lumen-mcp smoke:package
```

## Programmatic use

The reusable handlers return readable text plus typed data:

```ts
import { getComponent, getMeta, getNativeComponent, getRecipe, search } from '@santi020k/lumen-mcp/tools'

const matches = search({ limit: 5, query: 'date input' }).data.results
const snapshot = getMeta().data.meta

const component = getComponent({
  detail: 'usage',
  framework: 'react',
  name: 'DateRangePicker'
}).data.component

const nativeComponent = getNativeComponent({
  detail: 'usage',
  name: 'Settings row',
  platform: 'react-native'
}).data.component

const recipe = getRecipe({
  framework: 'react',
  name: 'advanced-fields'
}).data.recipe
```

The project scanner behind `lumen_get_project` and `lumen context` is exported separately and reads
only the directory you pass, which needs a `package.json` at its root:

```ts
import { getProject, scanLumenProject } from '@santi020k/lumen-mcp/project'

const summary = await scanLumenProject('apps/web', { cwd: process.cwd() })
const { text } = await getProject({ path: 'apps/web' }, process.cwd())
```

You can also embed the server:

```ts
import { createLumenServer, parseScopeTargets } from '@santi020k/lumen-mcp'

const server = createLumenServer()
// Only the tools a React project uses, with framework defaulting to react.
const reactServer = createLumenServer({ scope: parseScopeTargets('react') })
// Add lumen_get_project and projectPath only for a local server that may read this directory.
const localServer = createLumenServer({ project: { cwd: process.cwd() } })
```

Since Lumen 4, the server uses the stable MCP TypeScript SDK v2. The embedded server is an
`McpServer` from `@modelcontextprotocol/server`; use v2 transports from that
package (or `@modelcontextprotocol/server/stdio`) when connecting it. Rebuild
programmatic integrations that previously imported SDK objects from
`@modelcontextprotocol/sdk`, following the
[official SDK migration guide](https://ts.sdk.modelcontextprotocol.io/v2/migration/upgrade-to-v2).
Existing CLI commands, the stateless HTTP endpoint, argument schemas, and resource URIs remain
available. Version checks and migration discovery are additive tools; component and recipe results
now expose concrete nested output schemas. Existing MCP clients can keep using the
`2025-11-25` protocol handshake.

## Snapshot generation

`scripts/generate-data.mjs` builds `data/lumen-data.json` from:

- The shared component catalog and registry metadata.
- Astro and React component declarations.
- The Web Component definition registry.
- The native registry and React Native, SwiftUI, Compose, and ArkUI (pilot) adapter sources.
- Native documentation examples, API rows, accessibility, and platform guidance.
- Documentation examples, API rows, guidance, keyboard interactions, and runtime events.
- Design tokens, recipes, the root `README.md`, `docs/ai-usage.md`, and `llms.txt`.

The output is deterministic and carries the package version used by the MCP
initialization response. It also includes every framework package version, a
schema version, and a SHA-256 catalog hash. CI regenerates the snapshot and
fails when the committed file is stale. The release group versions the MCP
alongside Lumen framework packages, and the package smoke test installs the
packed artifact into a temporary consumer project before making a real stdio
handshake.

The deterministic evaluation gate runs English and Spanish natural-language search benchmarks,
calls every available component/framework contract through MCP, parses all
Astro and custom-element examples, and type-checks every React example against
the built React package. A generated example that is syntactically valid but
uses an unsupported React prop therefore fails before release.

Actual Codex and Claude fixture runs are an opt-in authenticated benchmark, separate from deterministic
CI. See [agent benchmarks](https://github.com/santi020k/lumen/blob/main/docs/agent-benchmarks.md) for commands, evidence, and limitations.

## License

MIT © Santiago Molina

## Spacing contracts

`lumen_get_tokens` returns `spacing` (canonical numeric pixel dimensions) and `spacingRoles`
(aliases such as `related: "sm"`, `group: "lg"`, `section: "2xl"`, `inset: "xl"`). CSS uses rem.
The readable result explains ownership and CSS variables; `lumen_search` also finds spacing roles.
Its `themes` are summaries; pass `theme` for one theme's fonts, key colors, imports, and native APIs.
Snapshot schema 8 includes these fields and complete framework recipe examples. Read component contracts for supported gap and density
props; the inset token is for padding and is not a Stack/Grid gap prop.

## Further reading

| [AI usage examples](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md) | Setup and composition contracts for coding agents. |
| [Portable agent skill](https://github.com/santi020k/lumen/blob/main/skills/lumen-ui/SKILL.md) | Portable agent skill guidance and examples. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md) | Setup, checks, and contribution workflow. |
| [Release history](https://github.com/santi020k/lumen/releases) | Published releases and version notes. |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.
