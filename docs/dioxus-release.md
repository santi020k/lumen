# lumen-dioxus release runbook

`lumen-dioxus` is the Lumen crate for [Dioxus](https://dioxuslabs.com). Like the npm packages and
the Compose artifacts, it shares the Lumen major version and publishes to
[crates.io](https://crates.io/crates/lumen-dioxus). This runbook does not authorize publishing,
tagging, or changing crates.io settings; each of those external actions needs the maintainer's
explicit approval.

Consumers depend on it as:

```toml
[dependencies]
lumen-dioxus = "6.0"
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

After the initial publication below, every release runs from GitHub:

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

crates.io only allows Trusted Publishing for a crate that already exists, so the first upload of
`lumen-dioxus` is the documented manual exception to the automated release policy.

1. Merge the release that contains `lumen-dioxus` 6.0.0 into `main` and let the Release workflow
   tag the umbrella release. The Dioxus launch step reports that the crate is not on crates.io yet.
2. On a clean checkout of the tagged release commit, run the crate checks:

   ```sh
   cd packages/dioxus
   cargo fmt --check
   cargo clippy --all-targets --locked -- -D warnings
   cargo test --locked --features brand-icons
   cargo package --locked
   ```

3. Create a crates.io API token scoped to `publish-new` for the `lumen-dioxus` crate name, with a
   short expiry. Keep it out of shell history and files, for example by letting `cargo login`
   prompt for it, then run `cargo publish --locked` from `packages/dioxus`.
4. Revoke the token immediately after the upload.
5. Tag the published commit as `dioxus-v6.0.0` and push the tag, so later releases can compare
   against it.
6. In the crate's crates.io settings, add a Trusted Publisher: GitHub, owner `santi020k`,
   repository `lumen`, workflow `publish-dioxus.yml`, no environment.
7. Confirm the release: `cargo add lumen-dioxus@=6.0.0` in a scratch project resolves and renders
   (the smoke test in `publish-dioxus.yml` shows the steps).

## Post-release checks

- crates.io shows the version, its README, and the MIT license with `FONT_NOTICES.md` and
  `THIRD_PARTY_NOTICES.md` in the package.
- docs.rs built the documentation with the `brand-icons` feature.
- The smoke-test step of `publish-dioxus.yml` passed.

## Recovery

Published crate versions are immutable. If a release is broken, publish a fixed patch version
through the normal flow. Yank the broken version with `cargo yank --version <version> lumen-dioxus`
only when it is harmful to install; yanking keeps existing lock files working. Never move or delete
a published `dioxus-v*` tag.
