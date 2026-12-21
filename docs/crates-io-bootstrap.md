# crates.io name bootstrap

Lumen publishes five Rust crates from GitHub Actions with
[Trusted Publishing](https://crates.io/docs/trusted-publishing). Each new crate name needs one
manual upload before crates.io accepts a Trusted Publisher.

Only `lumen-gpui-fonts` is new in v7. The other four names were bootstrapped for v6. Keep their
existing publishers in place. Once the new publisher is registered, GitHub handles releases
as described in the [Dioxus](dioxus-release.md) and [GPUI](gpui-release.md) runbooks.

This runbook does not authorize uploading, creating tokens, or changing crates.io settings; each of
those external actions needs the maintainer's explicit approval.

## Why `0.0.0`

- It sits outside the shared major line. Every real release follows the
  [shared major versions](../CONTRIBUTING.md#shared-major-versions) policy, starting at 6.0.0.
- The theme's optional font dependency requires at least `7.0.0`.
- The placeholder has no dependencies or executable code. Yank it after the first real release
  so it stays out of new dependency resolution.

The [crates.io usage policy](https://crates.io/policies) requires actual use of the crate name.
Bootstrap only when the approved release is ready to merge.

## Before the first release

1. Build the placeholder outside the repository without registry credentials and perform a dry run.

   ```sh
   unset CARGO_REGISTRY_TOKEN
   bootstrap="$(mktemp -d)"
   crate=lumen-gpui-fonts
   mkdir -p "$bootstrap/$crate/src"
   cat > "$bootstrap/$crate/Cargo.toml" <<EOF
   [package]
   name = "$crate"
   version = "0.0.0"
   edition = "2024"
   description = "Name placeholder for the Lumen UI crate. Depend on $crate 7.0 or later."
   license = "MIT"
   authors = ["Santiago Molina (https://santi020k.com)"]
   repository = "https://github.com/santi020k/lumen"
   homepage = "https://lumen.santi020k.com"
   readme = "README.md"
   EOF
   cat > "$bootstrap/$crate/README.md" <<EOF
   # $crate

   This \`0.0.0\` version only reserves the name for Lumen UI's Trusted Publishing setup. It contains
   no code. Depend on \`$crate = "7.0"\` or later. See https://github.com/santi020k/lumen.
   EOF
   printf '//! Name placeholder for `%s`. Depend on version 7.0 or later.\n' "$crate" \
     > "$bootstrap/$crate/src/lib.rs"
   (cd "$bootstrap/$crate" && cargo publish --dry-run)
   ```

   Resolve any dry-run failure before proceeding.

2. Create one crates.io API token with only the `publish-new` scope, limited to
   `lumen-gpui-fonts`, with a short expiry. Store it directly in the repository's Infisical project
   `89542d7e-c3fa-475a-bbd1-91eeb388cc71` (Lumen UI), environment `prod`, path
   `/release/crates-bootstrap`, as the shared secret `CARGO_REGISTRY_TOKEN`. Check the token's scope
   and expiry in crates.io before use, and record the expiry in the secret metadata.

3. From the same shell, upload the placeholder with an authenticated Infisical CLI session
   that injects the token only into the upload command.

   ```sh
   (cd "$bootstrap/$crate" && infisical run \
     --projectId 89542d7e-c3fa-475a-bbd1-91eeb388cc71 \
     --env prod \
     --path /release/crates-bootstrap \
     --include-imports=false \
     --secret-overriding=false \
     -- cargo publish --no-verify)
   ```

   The explicit environment and path avoid the repository's default `dev` environment, and the two
   flags keep imports and personal overrides out of the upload. `--no-verify` skips a second build
   while the token exists; the dry run already built this package. Do not use `cargo login`, put the
   token in command arguments or shell history, write it to local credential files, or add it to
   GitHub Actions. After a timeout check crates.io before retrying, because an upload can succeed
   before the connection times out.

4. Revoke the token in crates.io right after the upload. With authorization, delete the revoked
   `CARGO_REGISTRY_TOKEN` from the same Infisical project, environment, and path. Deleting the
   Infisical secret alone does not revoke the token.

5. Register the new crate's Trusted Publisher in crates.io with GitHub owner `santi020k`,
   repository `lumen`, workflow `publish-gpui-fonts.yml`, and no environment. The table lists
   every publisher for reference.

   | Crate              | Workflow                 |
   | ------------------ | ------------------------ |
   | `lumen-dioxus`     | `publish-dioxus.yml`     |
   | `lumen-gpui-fonts` | `publish-gpui-fonts.yml` |
   | `lumen-gpui-theme` | `publish-gpui-theme.yml` |
   | `lumen-gpui`       | `publish-gpui.yml`       |
   | `lumen-gpui-ce`    | `publish-gpui-ce.yml`    |

## The first release

Merge the approved release through the normal process. The Release workflow creates
`gpui-fonts-v7.0.0` on the approved commit and dispatches `publish-gpui-fonts.yml`.
The theme waits for the fonts on crates.io. Both GPUI runtimes wait for the theme.

If the new name is missing, the fonts launch step fails. Finish the bootstrap and rerun the
Release workflow while `main` still points at the approved release commit. Already published
packages and immutable tags stay in place.

## After the first release

1. Follow the [GPUI post-release checks](gpui-release.md#post-release-checks). Confirm the first
   Trusted Publishing upload succeeded. A rerun that skips the upload cannot prove the publisher works.
2. With authorization, yank only version `0.0.0` from the `lumen-gpui-fonts` versions page.
