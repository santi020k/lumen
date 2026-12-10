# Lumen UI plugin

This directory packages the public build, review, and migration skills and the published
`@santi020k/lumen-mcp` server for Codex, ChatGPT, and Claude Code.

## Install in ChatGPT or Codex

Open [Lumen UI in the Plugins Directory](https://chatgpt.com/plugins/plugin_asdk_app_6a8f6c526c5481918eb8a48806fa112b)
and select **Install plugin**. Version 1.0.0 was published on September 8, 2026. Mention **@Lumen UI**
in a request or choose a starter prompt to use the bundled skill and hosted, read-only catalog.
No separate Lumen account, API key, or local MCP configuration is required.

## Package contents

- `plugin.json` and `mcp.json` are the canonical portable package manifests (plugin 6.0.0).
- `.codex-plugin/plugin.json` contains install-surface metadata.
- `.claude-plugin/plugin.json` contains Claude Code plugin metadata.
- `.mcp.json` starts the published stdio MCP server for local installs.
- `skills` contains generated snapshots of all three canonical root skills.
- `agents/lumen-reviewer.md` is an optional Claude reviewer with read-only tools.
- `assets` reuses Lumen's public brand artwork.

The public Plugins Directory submission uses the production Streamable HTTP endpoint instead of
the bundled stdio command. Submission copy, test cases, and the release checklist live in
[`docs/openai-plugin-submission.md`](../../docs/openai-plugin-submission.md).

Claude Code users can add this repository as the `lumen` marketplace and install
`lumen-ui@lumen`. The package pins `@santi020k/lumen-mcp@6.1.0` so both clients receive the same catalog contract. The plugin shares the Lumen major version: a Lumen major release moves it to `X.0.0`, and its minor and patch versions stay independent of the library. Stable Lumen release tags publish the Claude Code mirror, so plugin 6.0.0 reaches it with the first stable release that contains this manifest. Directory listing updates need separate approval. See the
[`Claude Code plugin guide`](../../docs/claude-code-plugin.md) for installation, validation, and
community-marketplace submission steps.

Run `pnpm run generate:plugin-package`, then `pnpm run check:plugin-package` after changing canonical skills or portable manifests.

## Platform guidance

Codex and Claude receive the same canonical build, review, and migration skills. The local v6
catalog and skills cover these targets:

| Target                       | Setup target                 | Scope                                                                          |
| ---------------------------- | ---------------------------- | ------------------------------------------------------------------------------ |
| Astro, React, Web Components | `astro`, `react`, `elements` | Web component contracts, recipe starters, and static source validation         |
| Dioxus                       | `dioxus`                     | Rust contracts for web, desktop, mobile, and Native, with renderer limitations |
| React Native / Expo          | `react-native`               | Native components; HarmonyOS through RNOH remains a preview                    |
| SwiftUI                      | `swiftui`                    | Apple application controls with per-component OS availability                  |
| WidgetKit                    | `widgetkit`                  | Separate `LumenWidgetUI` presentation product for iOS, macOS, and watchOS      |
| Jetpack Compose              | `compose`                    | Android phone/tablet components                                                |
| Wear OS                      | `wearos`                     | Separate `lumen-compose-wear` artifact and focused wearable contracts          |
| HarmonyOS ArkUI              | `harmonyos`                  | Full phone/tablet source coverage; pilot installed from source                     |

Native lookup uses `swiftui` for WidgetKit, `compose` for Wear OS, and `harmonyos` for ArkUI;
React Native on HarmonyOS keeps the `react-native` platform. Inspect `supportedPlatforms` and the
returned product or artifact rather than assuming every adapter component supports every device.
`lumen_validate` checks only Astro, React, and Elements; Rust and native workflows use their own
compilers and renderers. Recipe starters remain web-only.

This is source coverage, not proof that the directory bundle, pinned npm package, or hosted MCP
already contains it. Verify the connected catalog's metadata and the consumer's resolved versions.
The [agent benchmark fixtures](../../docs/agent-benchmarks.md) provide bounded web evidence;
they do not establish native agent or device results.

## Distribution archives

Run `pnpm run package:plugin` to create versioned archives under the ignored `dist/plugins/`
directory. This requires the system `zip` executable. Use `--output /absolute/path` for another
destination; existing archives are preserved and must be moved before generating again.

The Codex archive uses the production HTTPS MCP endpoint and contains the portable manifest,
three skills, and brand assets. The Claude archive retains both compatibility manifests, the
exact npm catalog pin, and the optional read-only reviewer. Upload or install only after the
matching v6 MCP package and hosted catalog have been released and verified. Request
`lumen_get_migration` with `targetVersion: "5.0.0"` for v5 guidance or `"6.0.0"` for v6.
The default is `"6.0.0"`.
