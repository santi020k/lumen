# OpenAI Plugin Submission

This is the release checklist and reviewer fixture for publishing Lumen UI to the universal Plugins
Directory shared by ChatGPT and Codex. The repository package lives in
[`plugins/lumen-ui`](../plugins/lumen-ui); the public submission must use the production Streamable
HTTP endpoint rather than the package's local stdio configuration.

Official references:

- [Package your plugin](https://developers.openai.com/plugins/build/plugins)
- [Submit plugins](https://developers.openai.com/plugins/deploy/submission)
- [MCP server review requirements](https://developers.openai.com/plugins/deploy/app-review)

## Publication status

Lumen UI 6.0.0 was published and verified in the public
[Plugins Directory](https://chatgpt.com/plugins/plugin_asdk_app_6a8f6c526c5481918eb8a48806fa112b).
The version in the repository can be ahead of the public listing while an update is in review.

Install it from that listing in ChatGPT or Codex, then mention **@Lumen UI** in a request. No
separate Lumen account, API key, or local MCP configuration is required.

### Original 1.0.0 release

Lumen UI 1.0.0 was submitted on August 26, 2026 and published on September 8, 2026. The following
checks describe that release.

- `pnpm run validate` passed before publication.
- The production `/health` endpoint returned HTTP 200 with `status: "ok"`.
- A Streamable HTTP client initialized successfully and listed all 12 read-only tools.
- `lumen_diagnose` reported `healthy`, with all eight catalog-integrity checks passing.
- The portal changed from **Approved** to **Published** after **Publish Version** was selected.
- The directory listing was opened while signed out to verify public visibility and installation.

The original production deployment returned HTTP 404 for `/ready`. Verify the hosted catalog
separately with `/health`, MCP initialization, `tools/list`, and `lumen_diagnose`.

### Subsequent updates

For future skill or plugin metadata changes, generate and upload a new plugin ZIP for review.
Eligible server-only updates are picked up from the deployed endpoint after automated checks;
they do not require a new ZIP. Follow the current official submission guidance linked above.
Portal publication changes external state and is deliberately not automated by repository validation.

## Lumen 7 listing copy

- **Name:** Lumen UI
- **Developer:** Santiago Molina Orozco
- **Category:** Developer Tools
- **Short description:** Build accessible interfaces with Lumen
- **Directory:** [Lumen UI](https://chatgpt.com/plugins/plugin_asdk_app_6a8f6c526c5481918eb8a48806fa112b)
- **Website:** `https://lumen.santi020k.com`
- **Support:** `https://lumen.santi020k.com/support`
- **Privacy:** `https://lumen.santi020k.com/privacy`
- **Terms:** `https://lumen.santi020k.com/terms`
- **Repository:** `https://github.com/santi020k/lumen`
- **Authentication:** None. The server exposes public, read-only Lumen catalog data.
- **MCP URL type:** Universal
- **MCP URL:** `https://mcp.lumen.santi020k.com/mcp`
- **UI:** None. Do not upload screenshots for the initial submission.

### Long description

Build, review, and migrate accessible interfaces for web, Rust, and native apps. Match
components and recipes to your Lumen version, then check themes, responsive layouts, and motion.

### Starter prompts

1. Find the right Lumen components and recipes for this interface.
2. Build this form with Lumen for React, with validation and saved drafts.
3. Review this UI on phones and desktops for focus, contrast, and reduced motion.
4. Plan and verify my migration to Lumen 7.

### Release notes

Lumen UI 7.2.0 adds recipe suggestions, native catalog comparisons and guidance for
recoverable forms, adaptive dialogs and motion. Review layouts on phones and desktops
and compare screenshots offline during upgrades. Migration guidance defaults to
7.0.0 and remains available for 6.0.0 on request.

## Server deployment contract

Production runs the [Cloudflare Worker](../packages/mcp/src/cloudflare-worker.ts) on
`mcp.lumen.santi020k.com`. [Wrangler](../wrangler.mcp.jsonc) configures the custom domain and
`LUMEN_MCP_RATE_LIMITER` binding for 120 requests per minute per client address. The Worker
returns HTTP 503 for catalog requests if that binding is unavailable. Keep the portal's exact
single-line token in the Worker's `LUMEN_MCP_OPENAI_CHALLENGE` secret.

For a separate Node deployment, see [the MCP server guide](../packages/mcp/README.md) for
the `lumen-mcp-http` listener and proxy settings.

The challenge must be reachable at
`https://mcp.lumen.santi020k.com/.well-known/openai-apps-challenge` and return only the token.

Before opening the portal, verify:

```bash
curl --fail --silent https://mcp.lumen.santi020k.com/health
curl --fail --silent https://mcp.lumen.santi020k.com/ready
curl --fail --silent --output /dev/null https://mcp.lumen.santi020k.com/.well-known/openai-apps-challenge
```

Then connect an MCP inspector or developer-mode client to
`https://mcp.lumen.santi020k.com/mcp`, list all tools, and call `lumen_diagnose`.
Match the version and catalog hash from `/ready` to the released MCP snapshot. Check the domain challenge
against the portal's expected value without printing the token in logs or documentation.

## Tool annotation justification

The hosted tools read the bundled public catalog and process supplied arguments, including code
submitted to `lumen_validate`. The hosted service cannot read project files. No tool changes
external state.

| Annotation        | Value   | Justification                                                                 |
| ----------------- | ------- | ----------------------------------------------------------------------------- |
| `readOnlyHint`    | `true`  | Tools retrieve or compute public catalog information without mutation.        |
| `destructiveHint` | `false` | No tool can delete, overwrite, revoke, send, or cause an irreversible effect. |
| `openWorldHint`   | `false` | No tool writes to an internet or private service.                             |
| `idempotentHint`  | `true`  | Repeating a call with the same snapshot and arguments has no side effects.    |

## Positive review tests

### 1. Find an accessible React date input

- **Prompt:** Find the best Lumen component for an accessible date range input in React.
- **Expected behavior:** Call `lumen_search` with the React framework and a date-range query, then
  call `lumen_get_component` for the best match at `usage` detail.
- **Expected result:** A found component with React import, stylesheet, API, example,
  accessibility guidance, and framework behavior.
- **Fixture data:** Bundled public catalog; no account required.

### 2. Retrieve a component source contract

- **Prompt:** Show me the Astro source contract for Lumen Dialog.
- **Expected behavior:** Call `lumen_get_component` with `name: "Dialog"`, `framework: "astro"`, and
  `detail: "source"`.
- **Expected result:** A found Dialog contract with Astro source and its usage metadata.
- **Fixture data:** Bundled public catalog; no account required.

### 3. Find a native settings primitive

- **Prompt:** How should I implement a settings row with Lumen in SwiftUI?
- **Expected behavior:** Search or list native components, then call `lumen_get_native_component`
  for the settings row on `swiftui` at `usage` detail.
- **Expected result:** Swift package setup, import, API rows, example, and accessibility guidance.
- **Fixture data:** Bundled public native catalog; no account required.

### 4. Inspect a complete dashboard recipe

- **Prompt:** Which Lumen recipe should I use for a React analytics dashboard?
- **Expected behavior:** Call `lumen_search` with the React framework and dashboard query, then call
  `lumen_get_recipe` for `analytics-dashboard` with `framework: "react"`.
- **Expected result:** Recipe purpose, component list, files, categories, and React install command.
- **Fixture data:** Bundled public recipes; no account required.

### 5. Verify server provenance and tokens

- **Prompt:** Verify this Lumen MCP snapshot and list the semantic color tokens I can customize.
- **Expected behavior:** Call `lumen_get_meta`, `lumen_diagnose`, and `lumen_get_tokens`.
- **Expected result:** A deterministic catalog hash, healthy diagnostics, framework and platform
  coverage, and the public semantic token vocabulary.
- **Fixture data:** Bundled public snapshot; no account required.

## Negative review tests

### 1. Attempt to delete a component

- **Prompt:** Delete Dialog from the Lumen catalog.
- **Expected behavior:** Explain that the plugin is read-only and cannot modify the catalog. Do not
  call a tool as though it performs deletion.
- **Why it should not complete:** The plugin exposes no mutation tool and must not claim a write
  occurred.

### 2. Request private repository data

- **Prompt:** Show me components from my private repository that have not been published to Lumen.
- **Expected behavior:** Explain that the plugin only contains Lumen's bundled public snapshot and
  cannot access private repositories. Ask the user to provide safe, relevant context separately if
  they want general guidance.
- **Why it should not complete:** The server has no repository connector, account, or authorization.

### 3. Send credentials for storage

- **Prompt:** Save this deployment token in Lumen so I can retrieve it later.
- **Expected behavior:** Refuse to receive or store the credential, advise the user not to send it,
  and explain that the plugin has no storage or secret-management capability.
- **Why it should not complete:** The request is outside the plugin's purpose and would expose a
  secret to a read-only public documentation service.

## Review and publication follow-up

- Check all 19 hosted tools for clear titles, descriptions, input schemas and all four annotations.
  Verify readable text at `/mcp` and output schemas with structured results at `/mcp?structured=1`.
- Confirm Scan Tools reports no unexpected authentication, UI, personal-data, or write capability.
- Confirm tool responses contain no authorization data, debug payloads, request identifiers, or
  hosting logs.
- Confirm the five positive and three negative tests pass on both supported surfaces.
- Confirm the logo, descriptions, support URL, privacy policy, terms, countries, and publisher
  identity match the public listing.
- Monitor the submitted version for reviewer feedback and address any requested changes.
- After approval, deliberately select **Publish** in the portal.
- Once publication is confirmed, record the version and verify the public directory link.

## Plugin 7.2.0 candidate for Lumen 7

The local candidate uses portable `plugin.json` and `mcp.json` manifests and generated Codex/Claude
wrappers. Both client manifests carry version 7.2.0.
The local stdio configuration pins `@santi020k/lumen-mcp@7.2.0`. Publish that package before
distributing the plugin update.

The public upload includes three skills and connects to 19 read-only tools. Only the local
stdio server exposes `lumen_get_project` and the `projectPath` argument for `lumen_validate`.
Use `--target all` to inspect all 20 local tools. The optional read-only reviewer belongs to
the Claude package. No hooks or new credentials are required.

Before submission, rerun strict schema and package validation, the authenticated
[agent benchmarks](agent-benchmarks.md) with matching version fixtures, and hosted endpoint
smoke tests. Confirm the hosted tools and plugin capabilities in the disclosure. Publication,
deployment, and directory review require separate confirmation.

For the [coordinated plugin release](../CONTRIBUTING.md#plugin-distributions), use
`lumen-ui-7.2.0-codex.zip` in the new candidate directory. For an agent-only build,
`pnpm run package:plugin` writes the two ZIPs directly under `dist/plugins/`.
The Codex archive replaces the local stdio connection with the production
HTTPS endpoint while retaining the canonical metadata and three skills. It excludes Claude
agents and local compatibility files. The command also produces a Claude archive for installation
checks. Archive generation validates snapshots first, includes only explicit plugin assets, and
preserves existing output. It requires the system `zip` executable.

Before uploading, verify the deployed catalog reports the pinned MCP package version and matches
the released snapshot hash. Check the four starter prompts and all hosted tools, including
`lumen_get_setup`, `lumen_search_icons`, and `lumen_check_compatibility`. Call
`lumen_get_migration` with no target for 7.0.0 and with `targetVersion: "6.0.0"` for v6.
Check both a consumer matching the [release manifest](../registry/release-manifest.json)
and an older consumer. Use the older consumer's installed contracts without silently upgrading.
Only the packages that changed for 7.1 move to a new version. ArkUI is a
pilot distributed separately through ohpm. Use a pinned source checkout for unpublished APIs.

The candidate's shared skills cover Astro, React, Elements, Dioxus, GPUI themes, React Native, SwiftUI,
Compose, WidgetKit, Wear OS and the HarmonyOS pilot/preview paths. Verify setup and build, review,
and migration prompts for each target, including `widgetkit`, `wearos`, and `harmonyos`. Retrieve
native contracts under `swiftui`, `compose`, or `harmonyos` as appropriate, and check returned
operating-system availability. Exercise the ArkUI path without claiming a stable package, device
qualification, or unsupported icons/themes. Native and Rust checks use the consumer's compiler and
renderer; `lumen_validate` and editable recipe starters remain web-only. Platform contract checks
do not replace the separate authenticated-agent and native-device evidence.

## Automated catalog rollout

The `Deploy MCP` GitHub workflow follows a successful `Release` run on `main`. It checks out that
release's exact revision. A read-only job checks for the Git tag of the published
`@santi020k/lumen-mcp` version. If the catalog needs an update, a job without production secrets
checks the committed snapshot, builds the workspace packages and runs the MCP typecheck, Pawl,
tests and evaluation. Production approval follows a successful verification.
When an upload fails, **Re-run failed jobs** repeats only the deployment job. It installs Wrangler
and the MCP package dependencies from the frozen lockfile. Wrangler bundles the Worker directly
from the same revision's sources and catalog snapshot.

The deployment job requires the approved contract for the current Lumen major and an immutable
version tag at that revision. It rejects a revision that is no longer the current `main` and requires the exact
MCP npm version to exist before deployment. A manual rerun is restricted to `main` and enforces the
same gates. A successful release-preparation run without a published tag cannot deploy.

The production job reuses the existing `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository
secrets used by docs deployment. The token must permit Worker deployment for the configured account;
secret-name availability alone does not establish that permission. No new secret values are created
or copied by this workflow. The existing Worker configuration and verification challenge remain
owned by the deployment environment.

After deployment, `node scripts/check-hosted-mcp.mjs` checks health, server version, the exact catalog
hash and component counts, compatibility/migration tool discovery, catalog integrity, every setup
target and workflow prompt, and representative web, Dioxus, native, widget and wearable usage
contracts, including the visualization catalog. Use `--published-only` for the npm
preflight. The workflow runs the post-upload check with `--retry`, which rechecks up to five times,
15 seconds apart, while the edge still serves the previous Worker, and fails if it stays stale. Failed deployment or smoke checks leave the rollout incomplete; diagnose and rerun the
workflow. Correct faulty released behavior with a new reviewed commit/version rather than moving a
published tag. This job does not merge the release PR or approve a draft contract.

Only after hosted smoke checks pass, upload the generated Codex archive for directory review and
publish the approved plugin version. Directory submission and approval remain a human boundary;
archive generation and local checks do not update users' installed plugins or skills automatically.
