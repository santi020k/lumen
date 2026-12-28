# Lumen UI plugin

This directory packages the public build, review, and migration skills for Codex, ChatGPT, and
Claude Code. The 7.2.0 candidate targets Lumen 7. Check the connected catalog with
`lumen_get_meta` before using its contracts.

## Choose a workflow

| Skill                                                                            | Try this request                                                                                            |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| <img src="./skills/lumen-ui/assets/icon.svg" alt="" width="24"> **Build**        | Build a storefront with a product photo, price and quick view. Keep the purchase action in reach on phones. |
| <img src="./skills/lumen-review/assets/icon.svg" alt="" width="24"> **Review**   | Review the quick view with long product names, keyboard navigation and reduced motion. Check both themes.   |
| <img src="./skills/lumen-migrate/assets/icon.svg" alt="" width="24"> **Migrate** | Check the installed version, then migrate the storefront to Lumen 7 while preserving the project palette.   |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/astro-starter/lumen-astro-starter-storefront-dark.jpg">
  <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/astro-starter/lumen-astro-starter-storefront.jpg" alt="Lumen Astro storefront starter featuring the Arc table lamp and a quick view action" width="1200">
</picture>

The Astro storefront starter shows one way to frame the product. Use your own catalog,
brand and checkout flow when adapting it.

## Install in ChatGPT or Codex

Open [Lumen UI in the Plugins Directory](https://chatgpt.com/plugins/plugin_asdk_app_6a8f6c526c5481918eb8a48806fa112b)
and select **Install plugin**. Version 1.0.0 was published on September 8, 2026. Mention **@Lumen UI**
in a request or choose a starter prompt to use the bundled skill and hosted, read-only catalog.
No separate Lumen account, API key, or local MCP configuration is required.

## Package contents

- `plugin.json` and `mcp.json` are the canonical portable package manifests.
- `.codex-plugin/plugin.json` contains install-surface metadata.
- `.claude-plugin/plugin.json` contains Claude Code plugin metadata.
- `.mcp.json` starts the pinned stdio MCP server for local installs once it is available on npm.
- `skills` contains generated snapshots of all three canonical root skills.
- `agents/lumen-reviewer.md` is an optional Claude reviewer with read-only tools.
- `assets` reuses Lumen's public brand artwork.

The public Plugins Directory submission uses the production Streamable HTTP endpoint instead of
the bundled stdio command. Submission copy, test cases, and the release checklist live in
[`docs/openai-plugin-submission.md`](https://github.com/santi020k/lumen/blob/main/docs/openai-plugin-submission.md).

## Install in Claude Code

Install the version available in the repository marketplace with this command.

```text
/plugin install lumen-ui --marketplace santi020k/lumen
```

The candidate pins `@santi020k/lumen-mcp@7.2.0`. The plugin shares the Lumen major
version and has independent minor and patch versions. Stable releases also update the Claude
directory mirror with workflows for the hosted catalog. Directory listing updates need separate
approval. See the
[Claude Code plugin guide](https://github.com/santi020k/lumen/blob/main/docs/claude-code-plugin.md) for installation, validation, and
community-marketplace submission steps.

Run `pnpm run generate:plugin-package`, then `pnpm run check:plugin-package` after changing canonical skills or portable manifests.

## Platform guidance

Codex and the local Claude Code plugin share the canonical build, review, and migration skills.
The Lumen 7 catalog and skills cover the following targets.

| Target                       | Setup target                 | Scope                                                                          |
| ---------------------------- | ---------------------------- | ------------------------------------------------------------------------------ |
| Astro, React, Web Components | `astro`, `react`, `elements` | Web component contracts, recipe starters, and static source validation         |
| Dioxus                       | `dioxus`                     | Rust contracts for web, desktop, mobile, and Native, with renderer limitations |
| GPUI                         | `gpui`                       | Desktop controls, AI widgets and theming for GPUI and GPUI CE                  |
| React Native / Expo          | `react-native`               | Native components; HarmonyOS through RNOH remains a preview                    |
| SwiftUI                      | `swiftui`                    | Apple application controls with per-component OS availability                  |
| WidgetKit                    | `widgetkit`                  | Separate `LumenWidgetUI` presentation product for iOS, macOS, and watchOS      |
| Jetpack Compose              | `compose`                    | Android phone/tablet components                                                |
| Wear OS                      | `wearos`                     | Separate `lumen-compose-wear` artifact and focused wearable contracts          |
| HarmonyOS ArkUI              | `harmonyos`                  | Phone/tablet pilot: 6.0.0 on ohpm, Lumen 7 from pinned source                  |

Native lookup uses `swiftui` for WidgetKit, `compose` for Wear OS, and `harmonyos` for ArkUI;
React Native on HarmonyOS keeps the `react-native` platform. Inspect `supportedPlatforms` and the
returned product or artifact rather than assuming every adapter component supports every device.
`lumen_validate` checks only Astro, React, and Elements; Rust and native workflows use their own
compilers and renderers. Recipe starters remain web-only.

Verify the connected catalog's metadata and the consumer's resolved versions. Directory bundles,
npm packages and the hosted catalog may ship at different times.
The [agent benchmark fixtures](https://github.com/santi020k/lumen/blob/main/docs/agent-benchmarks.md)
cover web workflows. Native agent and device checks need separate evidence.

## Distribution archives

Run `pnpm run package:plugin` to create versioned archives under the ignored `dist/plugins/`
directory. This requires the system `zip` executable. Use `--output /absolute/path` for another
destination; existing archives are preserved and must be moved before generating again.

The Codex archive uses the production HTTPS MCP endpoint and contains the portable manifest,
three skills, and brand assets. The Claude archive retains both compatibility manifests, the
exact npm catalog pin, and the optional read-only reviewer. Upload or install only after the
matching v7 MCP package and hosted catalog have been released and verified. Request
`lumen_get_migration` with `targetVersion: "6.0.0"` for v6 guidance or `"7.0.0"` for v7.
The default is `"7.0.0"`.
