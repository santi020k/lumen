# GPUI crates release runbook

Lumen publishes four GPUI crates to crates.io.

- `lumen-gpui-fonts` distributes the six OFL variable TrueType faces and their notices.
- `lumen-gpui-theme` supplies tokens, `ThemeSet` JSON, palettes and icons for
  [GPUI](https://www.gpui.rs) and [`gpui-component`](https://longbridge.github.io/gpui-component/).
  It has no required dependencies. Its `fonts` feature enables `lumen-gpui-fonts`.
- `lumen-gpui` builds on `gpui-kit` 1.0 and `lumen-gpui-theme`: setup, live theme switching, the
  theme picker, and the AI workbench widgets. Its release is described in
  [`lumen-gpui`](#lumen-gpui) below.
- `lumen-gpui-ce` builds on GPUI Community Edition (`gpui-ce` 0.3) and `lumen-gpui-theme`: the same
  setup, theme picker, and AI workbench widgets as `lumen-gpui`, without `gpui-component`. Its
  release is described in [`lumen-gpui-ce`](#lumen-gpui-ce) below.

Like the npm packages, the Compose artifacts, and `lumen-dioxus`, all four crates share the Lumen
major version. This runbook does not authorize publishing, tagging, or changing crates.io settings; each
of those external actions needs the maintainer's explicit approval.

Most apps depend on the theme crate directly.

```toml
[dependencies]
lumen-gpui-theme = "7.1"
```

Enable variable TrueType fonts and Lucide SVG assets with Cargo features.

```toml
[dependencies]
lumen-gpui-theme = { version = "7.1", features = ["fonts", "icons"] }
```

## Versioning

- The version lives in `packages/gpui-theme/Cargo.toml`. `node scripts/sync-gpui-version.mjs`
  rewrites every documented `lumen-gpui-theme` requirement to its major and minor version, and
  `pnpm run check:gpui-version` fails on drift.
- The crate follows the [shared major versions](../CONTRIBUTING.md#shared-major-versions) policy:
  its major always matches `@santi020k/lumen`, and a Lumen major publishes it at exactly `X.0.0`.
  Minor and patch releases follow semantic versioning for the public Rust API. The theme crate has
  no dependency on a specific GPUI runtime.
- `publish-gpui-theme.yml` checks the approved revision only when the umbrella release is a new
  major, such as 7.0.0. The crate never starts a major on its own.
- Record user-visible changes in `packages/gpui-theme/CHANGELOG.md` in the same pull request.
- `registry/release-manifest.json` lists the crate version under `release.gpuiTheme`.

## Optional fonts and CI

The font crate version lives in `packages/gpui-fonts/Cargo.toml`. Run
`pnpm run sync:gpui-version` after changing it. This updates the optional path dependency
and the documented requirement. The release manifest records it under `release.gpuiFonts`.
After a font change, regenerate with `pnpm run generate:platform-fonts` and
`pnpm run generate:gpui-theme`.

The GPUI workflow packages both archives together in a temporary workspace before publication.
It verifies the extracted packages together and rejects TrueType or WOFF2 files in the theme.
The Rust dependency audit runs on changes to Cargo manifests or lockfiles and every Monday.
It checks every tracked Rust lockfile against the RustSec advisory database.

## Automated release

After the one-time [name bootstrap](#initial-publication-one-time-bootstrap), GitHub runs the releases.

1. Merge the approved release pull request into `main` through the normal release process.
2. The Release workflow tags the umbrella release. It dispatches `publish-gpui-fonts.yml` from
   `gpui-fonts-v<version>`, then `publish-gpui-theme.yml` from `gpui-theme-v<version>` on that
   same commit. Each step skips an already published version.
3. Both workflows verify their immutable tag, the commit on `main`, the approved major revision,
   and the release contract. The `verify` jobs run formatting, Clippy and tests against local
   paths while upstream crates publish. Before packaging, the theme waits for the exact font
   version on crates.io. All these steps run without registry credentials.
4. Only the `publish` jobs have `id-token: write`. Trusted Publishing supplies a short-lived
   token to `cargo publish --locked --no-verify`. Each `smoke` job then installs the exact
   published version in a fresh consumer without credentials. The fonts consumer reads each
   face. The theme consumer enables `fonts` and `icons` and exercises the public API.
5. Both runtime crates wait for the theme before packaging. See
   [`lumen-gpui`](#lumen-gpui) and [`lumen-gpui-ce`](#lumen-gpui-ce).

## Initial publication (one-time bootstrap)

For v7, follow the [crates.io name bootstrap](crates-io-bootstrap.md) for the new
`lumen-gpui-fonts` name only. Register `publish-gpui-fonts.yml` as its Trusted Publisher
before merging the approved release. The fonts launch step fails if the name is missing.
Keep the existing Trusted Publishers for the other crates.

## Post-release checks

- The `lumen-gpui-fonts` package has `MIT AND OFL-1.1`, `FONT_NOTICES.md` and six TrueType files.
- The `lumen-gpui-theme` package has `MIT AND ISC` and `THIRD_PARTY_NOTICES.md`.
- docs.rs built the theme documentation with `all-features = true` and the font crate documentation.
- Both `publish-gpui-fonts.yml` and `publish-gpui-theme.yml` completed their smoke jobs.

## lumen-gpui

Consumers depend on it with `gpui-kit`:

```toml
[dependencies]
gpui-kit = "1.0"
lumen-gpui = "7.2"
```

### lumen-gpui versioning

- The version lives in `packages/gpui/Cargo.toml`. `node scripts/sync-gpui-version.mjs` keeps the
  documented `lumen-gpui` requirements in step with it, and keeps the crate's own
  `lumen-gpui-theme` dependency requirement in step with `packages/gpui-theme/Cargo.toml`.
  `node scripts/sync-gpui-version.mjs --print --crate lumen-gpui` prints its version.
- It follows the same shared-major policy as `lumen-gpui-theme`, and `check:package-majors` checks
  it. A `gpui-kit` release with breaking changes waits for the next Lumen major.
- Record user-visible changes in `packages/gpui/CHANGELOG.md`.
- `registry/release-manifest.json` lists the crate version under `release.gpui`.

### lumen-gpui automated release

The Release workflow's **Create and launch lumen-gpui release** step runs after the GPUI theme
step. When the crate version is new on crates.io, it creates the immutable `gpui-v<version>` tag
on the release commit and dispatches `publish-gpui.yml`, which has the same verify, publish, and
smoke jobs as the theme workflow, with two differences:

- `verify` and `smoke` run on macOS, because `gpui-kit` builds on Zed's `gpui` 0.3.
- Before packaging, `verify` waits until crates.io serves the `lumen-gpui-theme` version from the
  same commit. `cargo package` resolves that dependency from crates.io, so `lumen-gpui` always
  publishes after the theme crate it needs.

### lumen-gpui initial publication

`lumen-gpui`'s `0.0.0` placeholder is part of the same
[crates.io name bootstrap](crates-io-bootstrap.md). Its 6.0.0 publication waits for
`lumen-gpui-theme` 6.0.0 on crates.io.

### lumen-gpui post-release checks

- crates.io shows the version, its README, and the `MIT` license.
- The smoke job of `publish-gpui.yml` passed.
- docs.rs built the documentation. It builds on Linux, where `gpui-kit`'s dependencies may need
  system libraries docs.rs lacks; if the build fails, point `documentation` in
  `packages/gpui/Cargo.toml` at the GPUI guide in the next release.

## lumen-gpui-ce

Consumers depend on it with `gpui-ce`, which they rename to `gpui`:

```toml
[dependencies]
gpui = { package = "gpui-ce", version = "0.3" }
gpui_platform = { package = "gpui_ce_platform", version = "0.3" }
lumen-gpui-ce = "7.2"
```

### lumen-gpui-ce versioning

- The version lives in `packages/gpui-ce/Cargo.toml`. `node scripts/sync-gpui-version.mjs` keeps the
  documented `lumen-gpui-ce` requirements in step with it, and keeps the crate's own
  `lumen-gpui-theme` dependency requirement in step with `packages/gpui-theme/Cargo.toml`.
  `node scripts/sync-gpui-version.mjs --print --crate lumen-gpui-ce` prints its version.
- It follows the same shared-major policy as the other GPUI crates, and `check:package-majors`
  checks it. A `gpui-ce` release with breaking changes waits for the next Lumen major.
- It needs Rust 1.95 or later, the `rust-version` in its `Cargo.toml`.
- `src/ai/state.rs` stays identical to `lumen-gpui`'s; CI and the publication compare them.
- Record user-visible changes in `packages/gpui-ce/CHANGELOG.md`.
- `registry/release-manifest.json` lists the crate version under `release.gpuiCe`.

### lumen-gpui-ce automated release

The Release workflow's **Create and launch lumen-gpui-ce release** step runs after the `lumen-gpui`
step. When the crate version is new on crates.io, it creates the immutable `gpui-ce-v<version>` tag
on the release commit and dispatches `publish-gpui-ce.yml`. That workflow has the same verify,
publish, and smoke jobs as `publish-gpui.yml`: `verify` and `smoke` run on macOS, and `verify`
waits until crates.io serves the `lumen-gpui-theme` version from the same commit before it packages
the crate. `lumen-gpui-ce` doesn't depend on `lumen-gpui`, so it doesn't wait for it. Its `smoke`
job adds the published crate and `gpui-ce` (renamed to `gpui`) to a fresh consumer and runs
headless checks; it never opens a window.

### lumen-gpui-ce initial publication

`lumen-gpui-ce`'s `0.0.0` placeholder is part of the same
[crates.io name bootstrap](crates-io-bootstrap.md). Its 6.0.0 publication waits for
`lumen-gpui-theme` 6.0.0 on crates.io, not for `lumen-gpui`.

### lumen-gpui-ce post-release checks

- crates.io shows the version, its README, and the `MIT` license.
- The smoke job of `publish-gpui-ce.yml` passed.
- docs.rs built the documentation. It builds on Linux, where `gpui-ce`'s dependencies may need
  system libraries docs.rs lacks; if the build fails, point `documentation` in
  `packages/gpui-ce/Cargo.toml` at the GPUI guide in the next release.

## Recovery

Published crate versions are immutable. If a release is broken, publish a fixed patch version
through the normal flow. Yank the broken version with
`cargo yank --version <version> <crate>` only when it is harmful to install; yanking keeps
existing lock files working. Never move or delete a published `gpui-fonts-v*`, `gpui-theme-v*`, `gpui-v*`, or `gpui-ce-v*` tag.
