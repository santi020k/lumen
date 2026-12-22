# Lumen UI for Claude

Lumen UI is packaged as a Claude Code plugin that combines the portable build, review, and migration skills with the
public, read-only Lumen MCP catalog. The plugin source lives in
[`plugins/lumen-ui`](../plugins/lumen-ui), and this repository publishes its marketplace catalog
from [`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json).

Official references:

- [Create Claude Code plugins](https://code.claude.com/docs/en/plugins)
- [Create and distribute a plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces)
- [Discover and install plugins](https://code.claude.com/docs/en/discover-plugins)

## Connect from the Claude directory

In Claude, open **Customize → Connectors** and search for **Lumen UI**. Open its listing and add
the connector. If the listing is unavailable in your directory, choose **Add → Custom → Web**,
name it **Lumen UI**, and enter `https://mcp.lumen.santi020k.com/mcp`. Select **No sign-in**
when Claude detects authentication.

The connector exposes the public, read-only component catalog over HTTPS without a separate Lumen
account, API key, or local server installation.

Try asking Claude to:

- Find the right Lumen components for an accessible React settings screen.
- Show the SwiftUI Button contract and its accessibility guidance.
- Check whether the catalog includes Lumen 7 and explain the React changes from v6 to v7.

The hosted connector receives catalog queries and tool arguments to return public documentation.
Keep credentials, personal data, and private source out of those arguments. See the
[Lumen privacy policy](https://lumen.santi020k.com/privacy).

The repository plugin described below bundles build, review, and migration skills for Claude Code.
The hosted connector supplies catalog tools. Its directory listing and the plugin bundle have
separate publication and review states.

## Install from the Lumen repository

Add the repository marketplace and install the plugin:

```text
/plugin marketplace add santi020k/lumen
/plugin install lumen-ui@lumen
```

Run `/reload-plugins` if Claude Code asks you to activate the new plugin. The bundled skill is
namespaced as `/lumen-ui:lumen-ui`; Claude can also invoke it automatically when a request matches
its description.

The repository plugin starts its exact MCP package version locally through `npx`. Read
[`plugins/lumen-ui/.mcp.json`](../plugins/lumen-ui/.mcp.json) for the current pin. Node.js 20.20 or
newer is required. The local plugin pins `@santi020k/lumen-mcp@7.0.0`. Confirm the pinned version
is available on npm before distributing the plugin. The marketplace, directory and hosted server
can update at different times.

Lumen 7 returns tool results as text by default. Clients that parse `structuredContent` can
opt in with `--structured` on stdio or `?structured=1` on the hosted URL. Only the local stdio
server exposes `lumen_get_project` and the `projectPath` option of `lumen_validate`.

Call `lumen_check_compatibility` with resolved installed package versions before using catalog
contracts. On a mismatch, use installed public types and README or a matching catalog; never upgrade
an application implicitly.

Use `/lumen-ui:lumen-review` for audits and `/lumen-ui:lumen-migrate` for an explicitly requested
upgrade. The optional `lumen-ui:lumen-reviewer` agent has only Read, Glob, Grep, and Lumen MCP tools.
It cannot edit files or run shell commands. There are no hooks.

## Platform coverage

The Claude and Codex packages share the same skills and catalog contract. Their local v7 guidance
covers Astro, React, Web Components, Dioxus, GPUI, React Native, SwiftUI, Compose, WidgetKit, Wear OS,
and the HarmonyOS ArkUI pilot. SwiftUI contracts identify supported Apple OS targets; widgets and
Wear use their separate products. React Native on HarmonyOS remains a preview and uses React Native
contracts, while `harmonyos` selects the [ArkUI pilot](../packages/arkui/README.md#install)
available through ohpm or a pinned checkout.

See the [plugin platform table](../plugins/lumen-ui/README.md#platform-guidance) for setup targets
and lookup boundaries. Recipe starters and `lumen_validate` cover Astro, React, and Elements only;
other workflows use target compiler and renderer checks. Source coverage does not prove that a
directory or hosted version has been updated, nor that an authenticated agent has passed native
benchmarks. Confirm the connected catalog metadata before relying on new contracts.

## Validate before publishing

Run the repository package check and Claude Code's strict validators:

```bash
pnpm run check:plugin-package
claude plugin validate plugins/lumen-ui --strict
claude plugin validate . --strict
```

Then load the package directly for a session and verify the skill and MCP tools before updating the
public marketplace:

```bash
claude --plugin-dir ./plugins/lumen-ui
```

`pnpm run package:plugin` also creates `dist/plugins/lumen-ui-7.0.0-claude.zip` for a clean
installation fixture. Test a fresh install and an upgrade using a temporary local marketplace
and `--scope local`, then verify all three cached skills and the exact MCP pin. Remove only that
test installation and marketplace after verification. A successful cache install does not prove
that the pinned npm server can start before its publication.

Confirm the plugin starts the `lumen` MCP server and can call `lumen_search` and one web or
native component retrieval tool. In an unscoped session, check `lumen_diagnose` and
`lumen_get_meta`. Verify that `lumen_get_migration` defaults to `7.0.0` and accepts
`targetVersion: "6.0.0"` for the previous major. A local server scoped to a project can omit
these tools. Use `--target all` for the full catalog. The server must remain read-only and
must not request credentials or private repository data.

## Directory publication

The hosted connector and the generated plugin bundle are separate Anthropic submissions. The
connector dashboard shows Published. Check the public directory separately before promoting a
direct listing URL. The installation steps above include a custom connector fallback.
Track plugin bundle review in [Anthropic’s developer portal](https://claude.ai/directory/manage)
before describing that bundle as published.

Before publishing a plugin update, run the strict validators and test its installation from the
public source. Confirm that it exposes three skills, one read-only MCP server, and one optional
read-only reviewer. Build and migration skills edit only within the user-authorized scope.

### Preview the directory bundle

The directory uses the hosted catalog. Its [workflow text](../plugins/claude-directory/) shares
skill names, descriptions, component guidance and review checklists with the local plugin.
The review skill looks up public contracts. Its optional reviewer can only read and search
project files. Keep private source and paths out of catalog requests.

Preview the current checkout in a fresh directory from the repository root.

```bash
preview="$(mktemp -d)/lumen-ui"
node scripts/stage-claude-plugin.mjs . "$preview"
claude plugin validate "$preview" --strict
```

The [staging script](../scripts/stage-claude-plugin.mjs) selects the shared sections by heading.
Keep local setup commands, environment variables and references to configuration files out of
the listing and hosted workflows. Use plain relative links for bundled guides. Keep external
links in the top-level README and structured URL fields. Claude discovers the hosted server,
reviewer and skills at their default paths.

`pnpm run check:plugin-package` also prepares this bundle in memory and checks for known issues.
Only the [directory checks](https://claude.com/docs/plugins/pre-submission-checklist) assess
the submitted revision against Anthropic's full policy. Check pending appeals before the next
release. A new mirror version can close an appeal on the preceding version.

### Automatic directory source updates

Anthropic's scanner downloads the whole GitHub source repository. The standalone
[`santi020k/lumen-claude-plugin`](https://github.com/santi020k/lumen-claude-plugin) repository is a
generated mirror for the directory. Keep its `main` branch dedicated to the generated plugin.

The **Sync Claude plugin** workflow follows a successful **Deploy MCP** run on `main`. Automatic
sync requires the deployment revision to match the latest stable Lumen tag. Both automatic and
manual runs require a successful **Release** on `main` at that tag. Before reading the mirror key,
the workflow verifies both local plugin pins, the MCP package tag in the release history, npm
availability and the live catalog. The [verifier](../scripts/check-claude-plugin-release.mjs)
uses the approved snapshot from the MCP package tag. This also covers releases that reuse an
earlier MCP package and skip deployment.

The workflow exports the tagged Claude plugin with the public HTTPS MCP, directory-compatible
assets and agent metadata, then pushes only changed plugin contents. The original marketplace
keeps its pinned local MCP. The directory mirror sends catalog queries to the hosted service under the
[Lumen privacy policy](https://lumen.santi020k.com/privacy). Anthropic reviews that hosted service
through a separate [connector submission](https://claude.com/docs/connectors/building/submission).

The first sync uses the source plugin version. Later syncs use a newer source version when
available and otherwise increment the mirror's patch version when the contents change. The source
version follows the [Lumen major](../CONTRIBUTING.md#shared-major-versions). Each mirror commit
names the source Lumen tag. For example, [plugin 6.0.0](https://github.com/santi020k/lumen-claude-plugin/commit/ca954ab515bd9703911d899714c5c8fb8fb2f39c)
came from Lumen `v6.1.0`. The staging script requires a release tag containing
`plugins/claude-directory/`. If the deployment fails, restore the matching hosted catalog first.
To retry delivery after `main` has advanced, run **Sync Claude plugin** manually from `main`.
It selects the latest stable release and checks again for a newer release before pushing.

The workflow skips releases from before the directory listing and tags older than the release
recorded in the last mirror commit. To withdraw a bad mirror revision, ship a corrective release that
includes `plugins/claude-directory/`. Reverting the mirror's `main` yourself works only until the
next sync: while the bad release is still the latest stable release, rerunning the workflow restores
it, so don't rerun it until the corrective release ships. Anthropic decides separately whether the
directory publishes a revision.

For one-time setup, create the empty public mirror repository with `main` as its default branch.
Add a write-enabled deploy key restricted to that repository. Store its private key in the dedicated
**Lumen Claude Plugin** Infisical project at `prod:/claude-plugin` as `CLAUDE_PLUGIN_DEPLOY_KEY`. Configure
`INFISICAL_CLAUDE_PLUGIN_IDENTITY_ID` for the GitHub Actions OIDC identity and give it a viewer role
in the dedicated project. Lumen uses the shared `github-actions-secrets` identity, whose existing
OIDC trust covers repositories owned by `santi020k`. Set the
`INFISICAL_CLAUDE_PLUGIN_PROJECT_SLUG` repository variable to the dedicated project's slug and keep
that project limited to the mirror credential.

After the first sync, submit the mirror's repository root in
[Anthropic's developer portal](https://claude.ai/directory/manage) and track `main`. Scheduled
checks pick up later pushes automatically. The initial submission requires the publisher's
compliance acknowledgements. Anthropic controls security review and whether an approved version
can publish automatically. See the [directory submission guide](https://claude.com/docs/plugins/submit).
