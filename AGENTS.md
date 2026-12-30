# AI Working Guide

This file is the canonical guide for AI agents working in this repository. Keep it short, update it
when workflow changes, and link here from tool-specific instruction files instead of repeating the
same rules elsewhere.

## Project Shape

Lumen is a multi-framework primitive UI system. The Astro package is the primary implementation, and
the other packages adapt or expose shared pieces.

- `packages/core` holds shared tokens, component metadata, class helpers, and common behavior types.
- `packages/astro` holds the most complete component catalog, standalone CSS, and progressive
  enhancement runtime.
- `packages/react` holds React primitives.
- `packages/elements` holds standards-based Web Components.
- `packages/tokens` publishes the canonical platform-neutral token document.
- `packages/react-native`, `packages/swift`, and `packages/compose` hold native platform adapters;
  the repository-root `Package.swift` exposes the SwiftUI sources to Swift Package Manager.
- `packages/arkui` holds the HarmonyOS ArkUI pilot adapter. [HarmonyOS is experimental and paused](docs/harmonyos.md).
  Keep the adapter and both playgrounds available. Skip new ports, feature parity, device work
  and publication until the owner resumes development. Ordinary releases have no HarmonyOS
  prerequisites. Preserve shared generated outputs and existing public contracts.
- `packages/dioxus` holds the stable `lumen-dioxus` Rust crate for Dioxus web, desktop, mobile, and
  Dioxus Native. It mirrors every registry component with lumen-react markup. Run
  `pnpm run generate:dioxus-css` after changing component CSS, `pnpm run generate:dioxus-fixtures`
  after changing the markup of a React component it mirrors, `pnpm run generate:dioxus-icons` after
  changing the icon catalog, `generate:dioxus-pickers-phone` after upgrading `libphonenumber-js`,
  `generate:dioxus-data-world-map` and `generate:dioxus-motion-illustrations` after changing their
  core data, and `pnpm run generate:dioxus-docs` after editing
  `packages/dioxus/docs/components/*.md`. New registry components need a Dioxus port
  (`pnpm run check:dioxus-coverage`). Releases follow [docs/dioxus-release.md](docs/dioxus-release.md).
  The optional [gallery comparison](packages/dioxus/README.md#compare-the-gallery-in-chromium-and-blitz)
  has its own lockfile under `packages/dioxus/visual`. Keep it aligned when changing the crate version.
  Build the crate with `CARGO_TARGET_DIR` outside the repository, or run `cargo clean` before
  committing: a large `packages/dioxus/target` exceeds `pawl check`'s directory scan limit.
- `packages/gpui-fonts` holds the optional `lumen-gpui-fonts` crate with variable TrueType fonts
  and OFL notices. Run `pnpm run sync:gpui-version` after changing its `Cargo.toml`. Publish it
  before the theme crate as described in [docs/gpui-release.md](docs/gpui-release.md).
- `packages/gpui-theme` holds the `lumen-gpui-theme` Rust crate for Zed's
  GPUI and `gpui-component`: typed tokens, complete `gpui-component` `ThemeSet` JSONs (100+ color
  keys + Zed-compatible syntax highlighting) for all ten presets, pure-Rust runtime custom
  palettes (`create_palette`), optional bundled OFL variable fonts (`fonts` feature), and optional
  Lucide SVG icon assets (`icons` feature). Run `pnpm run generate:platform-fonts` after changing
  fonts, `pnpm run generate:gpui-theme` after changing `tokens/lumen.tokens.json` or
  `fonts/lumen.fonts.json`, `pnpm run generate:gpui-icons` after changing `icons/lumen.icons.json`,
  and `pnpm run sync:gpui-version` after changing `packages/gpui-theme/Cargo.toml`. Releases follow
  [docs/gpui-release.md](docs/gpui-release.md). Build or test it with `CARGO_TARGET_DIR` outside
  the repository.
- `packages/gpui` holds the `lumen-gpui` Rust crate on `gpui-kit` 1.0: `init`, live preset and
  palette switching, `LumenAssets`, `LumenThemePicker`, desktop controls and AI widgets. Run
  `pnpm run sync:gpui-version` after changing `packages/gpui/Cargo.toml`; releases follow
  [docs/gpui-release.md](docs/gpui-release.md). Its tests run in `gpui-kit`'s headless test
  windows; build and test it with `CARGO_TARGET_DIR` outside the repository.
- `packages/gpui-ce` holds the `lumen-gpui-ce` Rust crate: the `lumen-gpui` setup, theme picker,
  and AI workbench widgets for GPUI Community Edition (`gpui-ce` 0.3), drawn without
  `gpui-component`. Keep `src/ai/state.rs` identical to `packages/gpui/src/ai/state.rs`; CI and
  the publish workflow compare them. Run `pnpm run sync:gpui-version` after changing its
  `Cargo.toml`; releases follow [docs/gpui-release.md](docs/gpui-release.md). Its tests run in
  `gpui-ce`'s headless test windows; build and test it with `CARGO_TARGET_DIR` outside the
  repository.
- `packages/lumen` is the umbrella package and public package map.
- `apps/docs` is the Astro documentation and demo site.

Open work is tracked only in the [open backlog](docs/feature-roadmap.md#open-backlog). Files in
[docs/archive/](docs/archive/README.md) are historical records; do not treat them as current API or
release guidance, and do not add new top-level backlog files.

Use [README.md](README.md) for the public overview, [docs/ai-usage.md](docs/ai-usage.md) for
AI-facing consumption examples, and [docs/brand-guidelines.md](docs/brand-guidelines.md) for voice
and visual guidance.

## Working Rules

- Prefer the existing package boundaries. Shared contracts belong in `packages/core`; framework
  details belong in the matching framework package.
- Treat `tokens/lumen.tokens.json` as the canonical native foundation source. Run
  `pnpm run generate:platform-tokens` after changing it and commit the generated adapter sources.
- Paper, Luminous, Voltage, Signal, Classic, Studio, Mono, Aura and Dots share colors and radii in the canonical token
  document’s `readingThemes` extension.
  Regenerate platform tokens before component CSS when changing these themes.
- Add a style preset only when it changes typography, shape, elevation or density. Color-only looks are
  palettes: generate them with `createLumenPalette` in `packages/core/src/theme-palette.ts`, and add a
  `lumenPaletteStarters` entry if the starting point is worth sharing.
- The santi020k web and mobile palettes come from the pinned `@santi020k/theme/site.css`. After a palette
  update, run `generate:platform-tokens`, `generate:critical-web-css`, and `generate:component-css`
  and review the two santi020k modes in `registry/figma-theme-tokens.json`. The `santi020k-mono-*` themes in
  `packages/lumen/styles.css` copy the published violet by hand; update their `--ui-website-brand` and
  violet chart values in the same change.
- Treat `icons/lumen.icons.json` as the canonical shared native icon catalog and
  `icons/THIRD_PARTY_NOTICES.md` as its license source. Run `pnpm run generate:platform-icons` after
  changing either file and commit the generated native sources, resources, and package notices.
- Maintain shared labels in `tokens/lumen.strings.json`. Run `pnpm run generate:native-strings`
  after changing shared labels or Swift default strings. The Swift catalog belongs to the host app.
- Treat `fonts/lumen.fonts.json` and the `fonts/<id>/` binaries as the canonical theme font catalog. Run
  `pnpm run generate:platform-fonts` after changing them, then `generate:platform-tokens` and
  `generate:component-css`, and commit the generated fonts and `FONT_NOTICES.md` files.
- Treat `registry/native-playground-catalog.json` as the canonical phone-playground category map.
  Run `pnpm run generate:native-playground-catalogs` after changing it and commit the generated
  React Native, SwiftUI, and Compose catalogs.
- Import phone helpers from `@santi020k/lumen-core/phone`, never the core root entry. Browser code
  loads flags with `loadLumenPhoneFlagSource` from `/phone-flags`; only server rendering and native
  code may use the eager `/phone-flag-sources` map. Browser components load the phone engine with
  `loadLumenPhoneEngine` and take country helpers from `/phone-loader`; a browser chunk that loads
  only with a phone field, such as the Astro phone controller, may import `/phone`.
- Treat the installed `libphonenumber-js` max metadata as the source for Lumen's dependency-free
  Swift and ArkUI phone engines. Run `pnpm run generate:swift-phone-metadata` after upgrading it and
  commit both generated resources and notices.
- Run `pnpm run generate:dioxus-dots` after changing the web dot runtime, including the renderer,
  worker or sampling dependencies. This refreshes both the lazy worker source and the Dioxus bundle.
- Treat `packages/core/src/dot-model.ts` as the canonical dot math. After changing it, run
  `pnpm run generate:dot-fixtures` and `generate:dioxus-dots`, then port the change to the Swift, Compose and GPUI
  models, whose tests read the generated values. Keep `src/dots/model.rs` identical in both GPUI crates.
- Treat `registry/arkui-examples/` as the canonical ArkUI consumer examples. Run
  `pnpm run generate:arkui-examples` after changing examples or public ArkUI properties, then
  regenerate the MCP snapshot. This updates both native examples and documentation API data.
- Share semantic roles and behavior contracts across native adapters, but use SwiftUI, Compose, and
  React Native conventions instead of reproducing DOM APIs.
- Treat Astro as the reference surface unless the task explicitly targets another framework.
- Keep public APIs small and stable. Add exports intentionally and update the package README when
  the usage story changes.
- Ship a composition as a component when it saves consumers real work, native-only included. Keep
  product-specific flows as recipes. See the [recipe-or-component rule](CONTRIBUTING.md#recipe-or-component).
- Preserve user work. Check `git status --short` before editing and do not overwrite unrelated
  local changes.
- Add a change file with `pnpm changeset` (`quality release add`) for user-visible package changes.
  Documentation-only and internal maintenance work usually does not need one.
- A major release moves every published package and app to `X.0.0`. For minor and patch releases,
  bump only changed packages and apps, each from its own version. Follow
  [Shared major versions](CONTRIBUTING.md#shared-major-versions).
- When a new feature increases size, compare the before and after measurements. If the feature
  justifies the growth, raise only the affected budget and document the measurements, reason and
  new limit with the change. Keep size checks enabled. Avoid optimizations that risk breaking
  functionality, accessibility or the user experience just to meet the previous limit.
- Keep generated or built output out of commits unless the repo already tracks it.
- Playwright screenshot baselines live in `santi020k/lumen-visual-baselines`, not in this
  repository. After `test:visual:update`, run `pnpm run push:visual-baselines` and commit the
  updated `tests/visual/baselines.json` pin with the change.

## Commands

Use `pnpm` from the repo root.

```bash
pnpm install
pnpm run dev
pnpm run build
pnpm run typecheck
pnpm run test
pnpm run lint
pnpm run validate
swift test
(cd packages/compose && ./gradlew test lint)
```

`tsc` is TypeScript 7 (`typescript-7` in the catalog). It has no JavaScript API, so `typescript`
resolves to Microsoft's TypeScript 6 package for `astro check`, typescript-eslint, knip, Next.js, the
`lumen` CLI, the React and MCP generators and the tests that parse source with it. Drop the alias once
those tools support 7.

### Linting and formatting

[Pawl](https://pawl.santi020k.com) runs from the repo root; packages have no `lint` scripts.

- Biome lints and formats JavaScript, TypeScript, JSON and CSS. ESLint runs only the Pawl packs
  Biome can't cover, such as typed TypeScript rules, Astro, Tailwind, YAML and Markdown.
- Change rules in `pawl.config.ts`. `biome.json` and `.pawl/` are written by `pnpm exec pawl sync`,
  and `eslint.config.js` is a one-line bridge; don't edit them by hand.
- `pnpm run lint` checks the whole repo and `pnpm run lint:fix` applies safe fixes. Run `lint` after
  `pnpm run build`, because the typed rules read built workspace declarations. Both check the root, apps and
  packages sequentially so ESLint can release typed projects between runs within a 12 GB heap.
- `pnpm run lint:affected` checks changed files with Pawl and Tilde, and changed docs templates with
  Astro Doctor. `pnpm run check:pawl` is the repository-level gate for files outside `apps/` and
  `packages/`; it runs before the full build and first builds only `@santi020k/lumen-core`, which
  the Astro starter's scripts import.
- Generators format their output through `scripts/format-generated.mjs`, so committed output already
  matches Biome.
- Biome ends Astro front matter at any line starting with `---`, including one inside a template
  literal. Keep such code samples in TypeScript modules, as in `apps/docs/src/data/snippets/`.

### Agent validation budget

Checks in this repository are slow, so agents defer them to the push boundary. This section overrides
any broader instruction to validate during development, at handoff, or after local integration.

- While implementing, do not run build, typecheck, lint, test, `check:affected`, or `validate`.
  Still write or update the tests the change needs, and still run the required `generate:*` scripts,
  because their output is committed source.
- Local commits and local merges into the release branch need no extra checks. The `pre-commit`
  hook already runs `lint-staged`, which runs `pawl fix` (it fails on what it can't fix) and
  Tilde on the staged files; fix what it reports instead of bypassing it.
- Before pushing a branch for a pull request, run `pnpm run validate` once on the final revision,
  from a checkout with no local changes. Quality reuses that validation only for the same clean
  tree. On a clean checkout, the five checks in `scripts/validation-source-checks.mjs` can reuse
  passes for the same tree and runtime without an age limit. Verified single-branch pushes can
  also reuse the reviewed checks in `scripts/lib/push-retry.mjs` while their inputs match.
  See [the push workflow](CONTRIBUTING.md). Release checks, live audits, visual baseline checks and deployment
  preparation always run. Use `quality ci plan` to inspect steps and `quality ci local --step N`
  to run a step fresh. Keep those steps aligned with CI.
- Run a narrow check earlier only when the user asks for it, or to diagnose a failure you can't
  resolve by reading the code. Prefer one test file, such as `pnpm exec vitest run <file>`.
- In the handoff, say which checks were deferred. Never claim a check passed unless it ran.

## Implementation Notes

- Components should use the existing token names: `canvas`, `surface`, `surface-muted`,
  `surface-strong`, `line`, `ink`, `ink-soft`, `ink-muted`, `brand`, `brand-solid`, `brand-soft`,
  `on-brand`, `accent`, `success`, `warning`, `danger`, and `on-danger`.
- `packages/astro/styles/lumen.css` holds only rules that Astro needs on top of the canonical CSS
  below. The docs app can layer its own theme tokens in `apps/docs/src/styles/global.css`.
- Canonical shared CSS lives in `packages/lumen/styles.css` and the Paper, Luminous, Voltage, Signal,
  Classic, Studio, Mono, Aura and Dots stylesheets it imports from `packages/lumen/styles/themes/`; `registry/web-css.json` declares
  component style dependencies, including dynamically inserted markup. Run
  `pnpm run generate:component-css` after changing either source. Do not edit generated core or
  adapter component styles. Astro imports them automatically; React and Elements import the shared
  foundation once and the styles for their components.
- Interactive Astro primitives should keep working without requiring Tailwind configuration from
  consumers.
- Treat all library input as uncontrolled. Avoid backtracking-prone regular expressions and
  single-occurrence replacements used as escaping or structural transforms; prefer linear scans
  and add adversarial-length regression tests for parsers.
- In Lumen-owned apps and documentation, always use the public Lumen component when an equivalent
  exists. Do not recreate a component by applying `ui-*` classes directly to a native element.
- Keep native HTML only when it is required by a Lumen compound component's documented child
  contract or no Lumen equivalent exists. Add reusable missing UI to Lumen first, then consume the
  public component.
- Default to `Select` for web product option lists and `Combobox` for searchable choices. Keep
  `NativeSelect` supported for an explicit native picker requirement and preserve native fallbacks.
  Consumer guidance lives in [docs/ai-usage.md](docs/ai-usage.md).
- Use accessible names, keyboard paths, focus states, and semantic markup for every primitive.
- Tests live beside package code as `*.test.ts`. Add or update tests when behavior, exported
  metadata, or component contracts change.

## Documentation Rules

- The root README explains what Lumen is and how to start.
- Package READMEs explain package-specific install and usage details.
- AI usage examples for downstream app generation live in [docs/ai-usage.md](docs/ai-usage.md).
- Brand guidance lives only in [docs/brand-guidelines.md](docs/brand-guidelines.md).
- Contributor workflow lives in [CONTRIBUTING.md](CONTRIBUTING.md).
- The MCP server for AI agents lives in [packages/mcp](packages/mcp/README.md); regenerate its bundled
  snapshot with `pnpm --filter @santi020k/lumen-mcp run generate` after changing components, tokens,
  the root `README.md`, `docs/ai-usage.md`, or `llms.txt`.
- Figma workflows: implementing Figma designs with Lumen follows
  [docs/figma-design-to-code.md](docs/figma-design-to-code.md); token export to Figma lives in
  [docs/figma.md](docs/figma.md); reusable AI maintenance instructions for the library live in
  [docs/figma-ai-working-guide.md](docs/figma-ai-working-guide.md).
- Tool-specific AI files should be tiny pointers back to this file.

## Imported Claude Cowork project instructions

<!-- santi020k-quality-policy:start -->
## Lint and TypeScript quality policy

- Treat every Pawl diagnostic (Biome or ESLint) and every TypeScript diagnostic as work to resolve,
  not successful output.
- Run the repository's canonical lint and type-check commands at the push boundary described in the
  agent validation budget. Pawl enforces zero warnings through `maxWarnings: 0` in `pawl.config.ts`;
  keep it there, never accept a Pawl baseline, and never use `--quiet` to hide warnings. Any direct
  ESLint invocation still uses `--max-warnings=0`.
- Fix the underlying implementation. Do not lower rule severity, widen ignores, or add
  `biome-ignore`, `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `any`, unsafe casts, or
  non-null assertions merely to make a check pass.
- A narrow suppression is acceptable only when the root cause cannot be fixed safely. Give it a
  one-line reason, scope it to the smallest surface, and leave a tracking path.
- Fix all safe and feasible diagnostics you encounter, including pre-existing ones exposed by the
  work. Never finish while feasible warnings or type errors remain.
- If an external or unrelated blocker cannot be resolved safely, report the exact command, file,
  and diagnostic instead of hiding it.
- Do not add Pawl, Biome, ESLint, or TypeScript to a repository that does not use that toolchain
  solely for uniformity; apply this policy when that toolchain exists or is introduced for project
  reasons.
<!-- santi020k-quality-policy:end -->

<!-- commitprompt:start -->
## Commit generation

- Inspect the repository instructions, status, staged diff, and unstaged diff
  before proposing a commit message.
- Do not stage files unless the user explicitly asks you to.
- Run `commitprompt types --json`, `commitprompt scopes --json`, and
  `commitprompt instructions --json` to load the repository rules.
- Pass string fields type, scope, subject, body, breaking and issues to
  `commitprompt format --json`, then validate
  the exact message with `commitprompt validate --json`.
- Only run `commitprompt commit --yes --json` when the user explicitly
  authorizes a commit. Never stage unrelated files or bypass Git hooks.
- Review messages generated by Zed or VS Code. The `commit-msg` hook is the
  final authority and rejected messages must be corrected, not forced through.
<!-- commitprompt:end -->

## Turborepo guidance

Before changing Turborepo configuration or commands, read `node_modules/turbo/docs/README.md`
and the relevant bundled reference. Those documents match the installed version.
Automatic guidance updates are disabled in `turbo.json` because the generated block adds a second
level-one heading that violates this repository's Markdown rules. Maintain this section here.

## AI workflow sources

- Root `skills/` and `plugins/lumen-ui/plugin.json` plus `mcp.json` are canonical; run
  `pnpm run generate:plugin-package`, then `pnpm run check:plugin-package` after changing them.
- The [Claude directory bundle](docs/claude-code-plugin.md#preview-the-directory-bundle) combines
  `plugins/claude-directory/` with selected skill sections. Keep local setup instructions out of it.
- Prepare the [plugin distributions](CONTRIBUTING.md#plugin-distributions) with
  `pnpm run package:plugin-release`. Keep the library maintenance installer out of submissions.
- Release CI selects the contract for the umbrella package's major, now
  `registry/lumen-7-contract.json`. A version bump alone does not
  establish publication. The MCP migration tool also serves `registry/lumen-6-contract.json`.
  Regenerate the MCP snapshot after changing either contract. Document each v7 breaking change
  in the v7 contract and [the migration guide](docs/migrating-v6-to-v7.md).
- Actual authenticated agent benchmarks are opt-in; see `docs/agent-benchmarks.md`. They are separate
  from deterministic CI and public publication evidence.

## Apple CI and delivery policy

Public open-source repositories use standard GitHub-hosted macOS runners for Apple checks,
archive, signing, and App Store uploads. Private repositories use Xcode Cloud. Do not use larger
paid runners or run duplicate pipelines. Keep signing credentials in Infisical and restrict their
injection to protected releases from merged main. Preserve all existing validation and exact-revision
release approval gates when changing providers.

## Code quality

- Run `quality doctor` after changing quality tooling or `quality.yml`.
- Run `quality hooks status` after changing hook steps and `quality hooks install`
  once after cloning the repository. Use `quality pull` to run the pre-pull gate.
- Follow the validation policy above while editing. Run the full validation once for a release or push.
- Treat every reported diagnostic as work to resolve.
- Use `quality fix` only when modifications are intended, then inspect its changes.
- Do not bypass configured checks or weaken `quality.yml` merely to obtain a passing result.
- Keep Git hook behavior in `quality.yml`; do not add a package-manager-specific hook manager.

## Pull requests

- Open or edit a pull request only when the user asks.
- Fill in the repository's pull request template, such as
  `.github/PULL_REQUEST_TEMPLATE.md`, and keep every heading.
- Write the summary from the branch itself, compared with its base branch, such as
  `git log --oneline origin/main..HEAD` and `git diff origin/main...HEAD`. Say what
  changed for users and why.
- When the repository has `quality-impact.json`, run
  `quality impact plan --base origin/main` to see which checks the change affects.
- Report a check as passed only after you see it pass on the final commit.
  List every other check as not run, with the reason.
- When `quality.yml` has a `release` section, run
  `quality release status --since origin/main`. Mention a change file only when one
  describes this change.
- Pass the body from a file, such as `gh pr create --body-file`, instead of inlining
  it in the command.

## Local browser check

Run `pnpm --dir apps/docs exec astro dev --ignore-lock --host 127.0.0.1 --port 4515` from the repository root. Open `http://127.0.0.1:4515` and confirm the page belongs to this checkout. The launch profile is in `.claude/launch.json`.

Live scripts check `.agents/guard-live.mjs` before running. Use the release workflow. A local override needs explicit approval for that exact action. Never persist the override.
