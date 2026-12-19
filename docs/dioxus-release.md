# lumen-dioxus release runbook

`lumen-dioxus` is the Lumen crate for [Dioxus](https://dioxuslabs.com). Like the npm packages and
the Compose artifacts, it shares the Lumen major version and publishes to
[crates.io](https://crates.io/crates/lumen-dioxus). This runbook does not authorize publishing,
tagging, or changing crates.io settings; each of those external actions needs the maintainer's
explicit approval.

Consumers depend on it as:

```toml
[dependencies]
lumen-dioxus = "6.2"
```

## Versioning

- The version lives in `packages/dioxus/Cargo.toml`. `node scripts/sync-dioxus-version.mjs`
  rewrites every documented `lumen-dioxus` requirement to its major and minor version, and
  `pnpm run check:dioxus-version` fails on drift.
- The crate follows the [shared major versions](../CONTRIBUTING.md#shared-major-versions) policy:
  its major always matches `@santi020k/lumen`, and a Lumen major publishes it at exactly `X.0.0`.
  Minor and patch releases follow semantic versioning for the public Rust API. A breaking change,
  such as upgrading Dioxus across a breaking line (for example 0.7 to 0.8), waits for the next
  Lumen major.
- `publish-dioxus.yml` checks the approved revision only when the umbrella release is a new major,
  such as 6.0.0. The crate never starts a major on its own.
- Record user-visible changes in `packages/dioxus/CHANGELOG.md` in the same pull request.
- `registry/release-manifest.json` lists the crate version under `release.dioxus`.

## Automated release

After the one-time [name bootstrap](#initial-publication-one-time-bootstrap), every release runs from
GitHub, including the first one, 6.0.0:

1. Merge the release pull request into `main` through the normal release process.
2. The Release workflow tags the umbrella release. Its **Create and launch Dioxus release** step
   then checks crates.io. When the crate version is new, it creates the immutable
   `dioxus-v<version>` tag on the release commit and dispatches `publish-dioxus.yml`.
3. `publish-dioxus.yml` runs three jobs. `verify`, without an OIDC permission, checks that the
   tag matches `Cargo.toml` and points to `main`, checks the approved release revision and release
   contract, then runs `cargo fmt --check`, Clippy with `-D warnings`, the tests, and
   `cargo package`. `publish` is the only job with `id-token: write`: it fails on any crates.io
   answer other than found or not found, exchanges its OIDC token for a 30-minute crates.io token
   with Trusted Publishing, and runs `cargo publish --locked --no-verify`, so no dependency build
   script runs while the token exists. `smoke` then adds the published crate to a fresh consumer
   project and renders a component.

The workflow never uses a long-lived crates.io token. A version that crates.io already serves is
skipped, so reruns are safe.

## Initial publication (one-time bootstrap)

crates.io only allows Trusted Publishing for a crate that already exists. Before the first release,
follow the [crates.io name bootstrap](crates-io-bootstrap.md): it uploads a `0.0.0` placeholder of
`lumen-dioxus` by hand and registers `publish-dioxus.yml` as its Trusted Publisher. The Release
workflow then publishes 6.0.0 like any later version. The placeholder is the only manual upload, and
it is yanked once 6.0.0 ships.

## Post-release checks

- crates.io shows the version, its README, and the
  `MIT AND ISC AND OFL-1.1 AND CC-BY-4.0 AND Unicode-3.0` license expression from `Cargo.toml`,
  with `FONT_NOTICES.md`, `THIRD_PARTY_NOTICES.md`, and `LOCALE_NOTICES.md` in the package.
- docs.rs built the documentation with the `brand-icons` and `fonts` features.
- The smoke-test step of `publish-dioxus.yml` passed.

## Recovery

Published crate versions are immutable. If a release is broken, publish a fixed patch version
through the normal flow. Yank the broken version with `cargo yank --version <version> lumen-dioxus`
only when it is harmful to install; yanking keeps existing lock files working. Never move or delete
a published `dioxus-v*` tag.
