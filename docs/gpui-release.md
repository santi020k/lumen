# GPUI crates release runbook

Lumen publishes three GPUI crates to crates.io:

- `lumen-gpui-theme` is the zero-dependency crate for [GPUI](https://www.gpui.rs) and
  [`gpui-component`](https://longbridge.github.io/gpui-component/): tokens, `ThemeSet` JSON,
  palettes, fonts, and icons.
- `lumen-gpui` builds on `gpui-kit` 0.12 and `lumen-gpui-theme`: setup, live theme switching, the
  theme picker, and the AI workbench widgets. Its release is described in
  [`lumen-gpui`](#lumen-gpui) below.
- `lumen-gpui-ce` builds on GPUI Community Edition (`gpui-ce` 0.3) and `lumen-gpui-theme`: the same
  setup, theme picker, and AI workbench widgets as `lumen-gpui`, without `gpui-component`. Its
  release is described in [`lumen-gpui-ce`](#lumen-gpui-ce) below.

Like the npm packages, the Compose artifacts, and `lumen-dioxus`, all three crates share the Lumen
major version. This runbook does not authorize publishing, tagging, or changing crates.io settings; each
of those external actions needs the maintainer's explicit approval.

The sections up to [`lumen-gpui`](#lumen-gpui) cover `lumen-gpui-theme`.

Consumers depend on it as:

```toml
[dependencies]
lumen-gpui-theme = "6.0"
```

Optional variable TrueType fonts and Lucide SVG assets are opt-in Cargo features:

```toml
[dependencies]
lumen-gpui-theme = { version = "6.0", features = ["fonts", "icons"] }
```

## Versioning

- The version lives in `packages/gpui-theme/Cargo.toml`. `node scripts/sync-gpui-version.mjs`
  rewrites every documented `lumen-gpui-theme` requirement to its major and minor version, and
  `pnpm run check:gpui-version` fails on drift.
- The crate follows the [shared major versions](../CONTRIBUTING.md#shared-major-versions) policy:
  its major always matches `@santi020k/lumen`, and a Lumen major publishes it at exactly `X.0.0`.
  Minor and patch releases follow semantic versioning for the public Rust API. Keeping the crate
  zero-dependency insulates it from upstream GPUI or `gpui-component` churn.
- `publish-gpui-theme.yml` checks the approved revision only when the umbrella release is a new
  major, such as 6.0.0. The crate never starts a major on its own.
- Record user-visible changes in `packages/gpui-theme/CHANGELOG.md` in the same pull request.
- `registry/release-manifest.json` lists the crate version under `release.gpuiTheme`.

## Automated release

After the one-time [name bootstrap](#initial-publication-one-time-bootstrap), every release runs from
GitHub, including the first one, 6.0.0:

1. Merge the release pull request into `main` through the normal release process.
2. The Release workflow tags the umbrella release. Its **Create and launch GPUI theme release** step
   then checks crates.io. When the crate version is new, it creates the immutable
   `gpui-theme-v<version>` tag on the release commit and dispatches `publish-gpui-theme.yml`.
3. `publish-gpui-theme.yml` runs three jobs. `verify`, without an OIDC permission, checks that the
   tag matches `Cargo.toml` and points to `main`, checks the approved release revision and release
   contract, then runs `cargo fmt --check`, Clippy with `-D warnings`, the tests with
   `--all-features`, and `cargo package --locked`. `publish` is the only job with `id-token: write`:
   it fails on any crates.io answer other than found or not found, exchanges its OIDC token for a
   30-minute crates.io token with Trusted Publishing, and runs `cargo publish --locked --no-verify`,
   so no build or test code runs while the token exists. `smoke` then adds the published crate with
   `fonts` and `icons` features to a fresh consumer project and exercises its public APIs.

The workflow never uses a long-lived crates.io token. A version that crates.io already serves is
skipped, so reruns are safe.

## Initial publication (one-time bootstrap)

crates.io only allows Trusted Publishing for a crate that already exists. Before the first release,
follow the [crates.io name bootstrap](crates-io-bootstrap.md): it uploads a `0.0.0` placeholder of
each GPUI crate by hand and registers `publish-gpui-theme.yml`, `publish-gpui.yml`, and
`publish-gpui-ce.yml` as their Trusted Publishers. The Release workflow then publishes 6.0.0 of all
three, theme first. The placeholders are the only manual uploads, and they are yanked once 6.0.0
ships.

## Post-release checks

- crates.io shows the version, its README, and the `MIT AND ISC AND OFL-1.1` license expression
  from `Cargo.toml`, with `FONT_NOTICES.md` and `THIRD_PARTY_NOTICES.md` in the package.
- docs.rs built the documentation with `all-features = true` (`fonts` and `icons` documented).
- The smoke-test step of `publish-gpui-theme.yml` passed.

## lumen-gpui

Consumers depend on it with `gpui-kit`:

```toml
[dependencies]
gpui-kit = "0.12"
lumen-gpui = "6.0"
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

- `verify` and `smoke` run on macOS, because `gpui-kit` builds on Zed's `gpui-pre`.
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
lumen-gpui-ce = "6.0"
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
existing lock files working. Never move or delete a published `gpui-theme-v*`, `gpui-v*`, or `gpui-ce-v*` tag.
