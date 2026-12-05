# crates.io name bootstrap

Lumen publishes four Rust crates to crates.io from GitHub Actions with
[Trusted Publishing](https://crates.io/docs/trusted-publishing): `lumen-dioxus`, `lumen-gpui-theme`,
`lumen-gpui`, and `lumen-gpui-ce`. crates.io only accepts a Trusted Publisher for a crate that
already exists, so each new crate name needs one manual upload first.

That upload is a `0.0.0` placeholder, not a real release. Once all four names exist and each has its
publish workflow registered, the Release workflow publishes 6.0.0 and every later version on its
own, as described in the [Dioxus](dioxus-release.md) and [GPUI](gpui-release.md) runbooks.

This runbook does not authorize uploading, creating tokens, or changing crates.io settings; each of
those external actions needs the maintainer's explicit approval.

## Why `0.0.0`

- It sits outside the shared major line. Every real release follows the
  [shared major versions](../CONTRIBUTING.md#shared-major-versions) policy, starting at 6.0.0.
- No documented requirement matches it. Cargo reads `lumen-gpui-ce = "6.0"` as `>=6.0.0, <7.0.0`.
- It has no dependencies and no code, so it builds nothing and exposes nothing.
- crates.io versions can't be deleted. Yanking `0.0.0` after 6.0.0 ships hides it from new
  dependency resolution.

The [crates.io usage policy](https://crates.io/policies) doesn't allow holding a name without real
use. Upload the placeholders only when the 6.0.0 release is ready to merge, and yank them once it
ships.

## Before the first release

Do this after the release pull request that carries the crates' 6.0.0 versions is approved, and
before it merges into `main`.

1. Build the four placeholder packages without registry credentials, outside the repository, and
   check them with a dry run:

   ```sh
   unset CARGO_REGISTRY_TOKEN
   bootstrap="$(mktemp -d)"
   for crate in lumen-gpui-theme lumen-gpui lumen-gpui-ce lumen-dioxus; do
     mkdir -p "$bootstrap/$crate/src"
     cat > "$bootstrap/$crate/Cargo.toml" <<EOF
   [package]
   name = "$crate"
   version = "0.0.0"
   edition = "2024"
   description = "Name placeholder for the Lumen UI crate. Depend on $crate 6.0 or later."
   license = "MIT"
   authors = ["Santiago Molina (https://santi020k.com)"]
   repository = "https://github.com/santi020k/lumen"
   homepage = "https://lumen.santi020k.com"
   readme = "README.md"
   EOF
     cat > "$bootstrap/$crate/README.md" <<EOF
   # $crate

   This \`0.0.0\` version only reserves the name for Lumen UI's Trusted Publishing setup. It contains
   no code. Depend on \`$crate = "6.0"\` or later; see https://github.com/santi020k/lumen.
   EOF
     printf '//! Name placeholder for `%s`. Depend on version 6.0 or later.\n' "$crate" \
       > "$bootstrap/$crate/src/lib.rs"
     (cd "$bootstrap/$crate" && cargo publish --dry-run) || break
   done
   echo "$bootstrap"
   ```

   Each dry run packages and builds its placeholder and stops before uploading. The loop stops at the
   first failure; fix it before going on.

2. Create one crates.io API token with only the `publish-new` scope, limited to the four exact crate
   names, and a short expiry. Store it directly in the repository's Infisical project
   `89542d7e-c3fa-475a-bbd1-91eeb388cc71` (Lumen UI), environment `prod`, path
   `/release/crates-bootstrap`, as the shared secret `CARGO_REGISTRY_TOKEN`. Check the token's scope
   and expiry in crates.io before use, and record the expiry in the secret metadata.

3. From the same shell, upload the placeholders with an authenticated Infisical CLI session that
   injects the token only into each upload command:

   ```sh
   for crate in lumen-gpui-theme lumen-gpui lumen-gpui-ce lumen-dioxus; do
     (cd "$bootstrap/$crate" && infisical run \
       --projectId 89542d7e-c3fa-475a-bbd1-91eeb388cc71 \
       --env prod \
       --path /release/crates-bootstrap \
       --include-imports=false \
       --secret-overriding=false \
       -- cargo publish --no-verify) || break
   done
   ```

   The explicit environment and path avoid the repository's default `dev` environment, and the two
   flags keep imports and personal overrides out of the upload. `--no-verify` skips a second build
   while the token exists; the dry run already built each package. Do not use `cargo login`, put the
   token in command arguments or shell history, write it to local credential files, or add it to
   GitHub Actions. The loop stops at the first failed upload. If crates.io rate-limits new crates or
   an upload times out, check the crate's page before retrying, because a timeout can follow a
   successful upload, and rerun the loop only for the crates still missing.

4. Revoke the token in crates.io right after the uploads. With authorization, delete the revoked
   `CARGO_REGISTRY_TOKEN` from the same Infisical project, environment, and path. Deleting the
   Infisical secret alone does not revoke the token.

5. In each crate's crates.io settings, add a Trusted Publisher: GitHub, owner `santi020k`,
   repository `lumen`, no environment, and this workflow:

   | Crate              | Workflow                 |
   | ------------------ | ------------------------ |
   | `lumen-dioxus`     | `publish-dioxus.yml`     |
   | `lumen-gpui-theme` | `publish-gpui-theme.yml` |
   | `lumen-gpui`       | `publish-gpui.yml`       |
   | `lumen-gpui-ce`    | `publish-gpui-ce.yml`    |

## The first release

Merge the release pull request through the normal process. The Release workflow tags the umbrella
release, then its crate steps find each name on crates.io without version 6.0.0, create the
`dioxus-v6.0.0`, `gpui-theme-v6.0.0`, `gpui-v6.0.0`, and `gpui-ce-v6.0.0` tags on the release
commit, and dispatch the four publish workflows. `publish-gpui.yml` and `publish-gpui-ce.yml` wait
until crates.io serves `lumen-gpui-theme` 6.0.0 before they package.

If the Release workflow ran before the placeholders existed, its crate steps report that the crate
isn't on crates.io yet and skip it. Finish the steps above, then run the Release workflow again on
`main` while `main` still points at the release commit (`gh workflow run release.yml --ref main`).
The workflow is built for retries: it skips npm packages, tags, and crates that are already
published.

## After the first release

1. Run the post-release checks in the [Dioxus](dioxus-release.md#post-release-checks) and
   [GPUI](gpui-release.md#post-release-checks) runbooks for each crate.
2. Yank `0.0.0` of each crate from its versions page on crates.io. Yanking keeps the placeholder
   out of new dependency resolution; the 6.0.0 releases stay untouched.
3. The first Trusted Publishing upload of each crate confirms its publisher works. A rerun for an
   already published version skips the upload, so it does not prove the publisher settings.
